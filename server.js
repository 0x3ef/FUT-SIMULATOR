const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { randomBytes } = require('node:crypto');
const { existsSync } = require('node:fs');
const path = require('node:path');
const { openDatabase } = require('./server/database');
const { cards, formations, validateSquad, squadStats } = require('./server/game');
const { hashPassword, verifyPassword, newSession, readSession, sessionCookies } = require('./server/auth');

const buildDirectory = path.join(__dirname, 'build');
const placeholderHash = `${randomBytes(16).toString('hex')}:${randomBytes(64).toString('hex')}`;
const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const validMatchId = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

function profile(user, database) {
  const totals = database.getTotals(user.id);
  const league = totals.score >= 30 ? 'Gold Division' : totals.score >= 10 ? 'Silver Division' : 'Bronze Division';
  return { id: user.id, name: user.name, email: user.email, league, ...totals };
}

function createApp({ database, secureCookies = false, serveFrontend = false }) {
  const app = express();
  const api = express.Router();
  const cookies = sessionCookies(secureCookies);
  app.disable('x-powered-by');

  const fail = (res, status, error) => res.status(status).json({ error });
  const limit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many sign-in or registration attempts. Please try again later.' },
  });

  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (['POST', 'PUT'].includes(req.method) && req.get('X-FUT-Request') !== '1') {
      return fail(res, 403, 'The X-FUT-Request header is required.');
    }
    next();
  });
  api.use(express.json({ limit: '8kb' }));

  const asyncRoute = handler => (req, res, next) => Promise.resolve(handler(req, res)).catch(next);
  const requireUser = (req, res, next) => {
    const hash = readSession(req);
    req.user = hash && database.getUser(hash);
    if (!req.user) return fail(res, 401, 'Please log in to continue.');
    next();
  };

  api.get('/health', (_req, res) => res.json({ status: 'ok' }));

  api.post('/auth/register', limit, asyncRoute(async (req, res) => {
    const { email, name, password } = req.body ?? {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const displayName = typeof name === 'string' ? name.trim() : '';
    if (normalizedEmail.length > 254 || !validEmail.test(normalizedEmail) ||
        !displayName || displayName.length > 80 ||
        typeof password !== 'string' || password.length < 8 || password.length > 128) {
      return fail(res, 400, 'Enter a name, a valid email address and a password of 8 to 128 characters.');
    }
    const passwordHash = await hashPassword(password);
    const session = newSession();
    const user = database.createAccount(normalizedEmail, displayName, passwordHash, session);
    if (!user) return fail(res, 409, 'An account with this email already exists.');
    cookies.set(res, session);
    res.status(201).json({ user: profile(user, database) });
  }));

  api.post('/auth/login', limit, asyncRoute(async (req, res) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || email.length > 254 || typeof password !== 'string' || password.length > 128) {
      return fail(res, 400, 'Enter your email address and password.');
    }
    const user = database.findUser(email.trim().toLowerCase());
    const validPassword = await verifyPassword(password, user?.password_hash ?? placeholderHash);
    if (!user || !validPassword) return fail(res, 401, 'Incorrect email or password.');
    const session = newSession();
    database.startSession(user.id, session, readSession(req));
    cookies.set(res, session);
    res.json({ user: profile(user, database) });
  }));

  api.post('/auth/logout', (req, res) => {
    const hash = readSession(req);
    if (hash) database.endSession(hash);
    cookies.clear(res);
    res.sendStatus(204);
  });

  api.get('/me', requireUser, (req, res) => res.json({ user: profile(req.user, database) }));
  api.get('/cards', requireUser, (_req, res) => res.json({ cards }));
  api.get('/formations', requireUser, (_req, res) => res.json({ formations }));

  api.get('/squad', requireUser, (req, res) => {
    const squad = database.getSquad(req.user.id);
    res.json({ squad: squad && { ...squad, ...squadStats(squad) } });
  });
  api.put('/squad', requireUser, (req, res) => {
    const squad = validateSquad(req.body ?? {});
    if (!squad) return fail(res, 400, 'Select 11 different players in the correct positions and choose a captain.');
    database.saveSquad(req.user.id, squad);
    res.json({ squad: { ...squad, ...squadStats(squad) } });
  });

  api.get('/matches', requireUser, (req, res) => res.json({ matches: database.getHistory(req.user.id) }));
  api.post('/matches', requireUser, (req, res) => {
    const { id } = req.body ?? {};
    if (typeof id !== 'string' || !validMatchId.test(id)) return fail(res, 400, 'A match UUID is required.');
    const result = database.play(req.user.id, id.toLowerCase());
    if (!result) return fail(res, 409, 'Save a squad before simulating a match.');
    res.status(result.created ? 201 : 200).json({ match: result.match });
  });

  api.use((_req, res) => fail(res, 404, 'API endpoint not found.'));
  api.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.status === 413) return fail(res, 413, 'Request body is too large.');
    if (error.status === 400) return fail(res, 400, 'Invalid JSON request.');
    if (error.status === 415) return fail(res, 415, 'Unsupported JSON encoding.');
    console.error(error);
    fail(res, 500, 'An unexpected server error occurred.');
  });

  app.use('/api', api);
  if (serveFrontend) {
    app.use(express.static(buildDirectory));
    app.get('*', (_req, res) => res.sendFile(path.join(buildDirectory, 'index.html')));
  }
  return app;
}

if (require.main === module) {
  const serveFrontend = !process.argv.includes('--api-only');
  if (serveFrontend && !existsSync(path.join(buildDirectory, 'index.html'))) {
    console.error('Run npm run build before starting the full application.');
    process.exit(1);
  }

  const port = process.env.PORT || (serveFrontend ? 3000 : 3001);
  const host = process.env.HOST || '127.0.0.1';
  const database = openDatabase(process.env.DB_PATH || path.join(__dirname, 'data', 'fut.sqlite'));
  const app = createApp({ database, serveFrontend, secureCookies: process.env.SECURE_COOKIES === 'true' });
  app.listen(port, host, () => console.log(`FUT Simulator listening at http://${host}:${port}`));
}

module.exports = { createApp };
