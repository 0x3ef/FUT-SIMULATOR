const { createHash, randomBytes, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');

const deriveKey = promisify(scrypt);
const cookieName = 'fut_session';
const sessionDuration = 8 * 60 * 60 * 1000;

async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const key = await deriveKey(password, salt, 64);
  return `${salt}:${key.toString('hex')}`;
}

async function verifyPassword(password, storedHash) {
  const [salt, key] = storedHash.split(':');
  const derived = await deriveKey(password, salt, 64);
  return timingSafeEqual(Buffer.from(key, 'hex'), derived);
}

const hashToken = token => createHash('sha256').update(token).digest('hex');

function newSession() {
  const token = randomBytes(32).toString('hex');
  return { token, hash: hashToken(token), expiresAt: Date.now() + sessionDuration };
}

function readSession(req) {
  const match = req.headers.cookie?.match(/(?:^|;\s*)fut_session=([a-f0-9]{64})(?:;|$)/);
  return match ? hashToken(match[1]) : null;
}

function sessionCookies(secure) {
  const options = { httpOnly: true, sameSite: 'strict', secure, path: '/' };
  return {
    set: (res, session) => res.cookie(cookieName, session.token, { ...options, maxAge: sessionDuration }),
    clear: res => res.clearCookie(cookieName, options),
  };
}

module.exports = { hashPassword, verifyPassword, newSession, readSession, sessionCookies };
