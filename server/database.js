const { mkdirSync } = require('node:fs');
const { dirname } = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { simulateMatch } = require('./game');

function openDatabase(filename) {
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename);
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS session_expiry ON sessions(expires_at);
    CREATE TABLE IF NOT EXISTS squads (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      lineup TEXT NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS matches (
      id TEXT NOT NULL,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      opponent TEXT NOT NULL,
      formationId TEXT NOT NULL,
      homeGoals INTEGER NOT NULL,
      awayGoals INTEGER NOT NULL,
      points INTEGER NOT NULL,
      playedAt INTEGER NOT NULL,
      PRIMARY KEY (user_id, id)
    ) STRICT;
    CREATE INDEX IF NOT EXISTS match_history ON matches(user_id, playedAt DESC);
  `);

  const addUser = db.prepare('INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)');
  const userByEmail = db.prepare('SELECT * FROM users WHERE email = ?');
  const addSession = db.prepare('INSERT INTO sessions VALUES (?, ?, ?)');
  const deleteSession = db.prepare('DELETE FROM sessions WHERE token_hash = ?');
  const pruneSessions = db.prepare('DELETE FROM sessions WHERE expires_at <= ?');
  const userBySession = db.prepare(`
    SELECT users.id, users.name, users.email FROM users
    JOIN sessions ON users.id = sessions.user_id
    WHERE sessions.token_hash = ? AND sessions.expires_at > ?
  `);
  const readSquad = db.prepare('SELECT lineup FROM squads WHERE user_id = ?');
  const writeSquad = db.prepare(`
    INSERT INTO squads VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET lineup = excluded.lineup
  `);
  const matchById = db.prepare('SELECT * FROM matches WHERE user_id = ? AND id = ?');
  const addMatch = db.prepare('INSERT INTO matches VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  const matchHistory = db.prepare('SELECT * FROM matches WHERE user_id = ? ORDER BY playedAt DESC, rowid DESC LIMIT 20');
  const totals = db.prepare(`
    SELECT COUNT(*) AS played, COALESCE(SUM(points), 0) AS score,
           COUNT(*) FILTER (WHERE points = 3) AS wins,
           COUNT(*) FILTER (WHERE points = 1) AS draws,
           COUNT(*) FILTER (WHERE points = 0) AS losses
    FROM matches WHERE user_id = ?
  `);

  function transaction(action) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = action();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  function getSquad(userId) {
    const row = readSquad.get(userId);
    return row ? JSON.parse(row.lineup) : null;
  }

  return {
    close: () => db.close(),
    findUser: email => userByEmail.get(email),
    createAccount(email, name, passwordHash, session) {
      return transaction(() => {
        if (userByEmail.get(email)) return null;
        const id = Number(addUser.run(email, name, passwordHash).lastInsertRowid);
        pruneSessions.run(Date.now());
        addSession.run(session.hash, id, session.expiresAt);
        return { id, email, name };
      });
    },
    getUser: hash => userBySession.get(hash, Date.now()),
    startSession(userId, session, oldHash) {
      transaction(() => {
        pruneSessions.run(Date.now());
        if (oldHash) deleteSession.run(oldHash);
        addSession.run(session.hash, userId, session.expiresAt);
      });
    },
    endSession: hash => deleteSession.run(hash),
    getSquad,
    saveSquad: (userId, squad) => writeSquad.run(userId, JSON.stringify(squad)),
    getHistory: userId => matchHistory.all(userId).map(({ user_id, ...match }) => match),
    getTotals: userId => totals.get(userId),
    play(userId, id) {
      return transaction(() => {
        const existing = matchById.get(userId, id);
        if (existing) {
          const { user_id, ...match } = existing;
          return { match, created: false };
        }
        const squad = getSquad(userId);
        if (!squad) return null;
        const match = { id, ...simulateMatch(squad), playedAt: Date.now() };
        addMatch.run(id, userId, match.opponent, match.formationId, match.homeGoals,
          match.awayGoals, match.points, match.playedAt);
        return { match, created: true };
      });
    },
  };
}

module.exports = { openDatabase };
