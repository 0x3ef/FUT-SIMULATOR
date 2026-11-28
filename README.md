# FUT Simulator

**Build your starting XI, appoint a captain, and test your squad against computer-controlled clubs.**

FUT Simulator is a single-player football squad builder with six formations, 17 demo player cards, and persistent match results. The React frontend and Express API run together, and SQLite stores accounts, sessions, squads, and results locally.

## Quick start

Install [Node.js 24.2 or later](https://nodejs.org/) and run the following commands from the repository root.

```bash
git clone https://github.com/0x3ef/FUT-SIMULATOR.git
cd FUT-SIMULATOR
npm ci
npm run build
npm start
```

Open **[http://127.0.0.1:3000](http://127.0.0.1:3000)** and choose **Register**. The server creates `data/fut.sqlite` on the first run. Anyone upgrading from the Firebase version starts with a new local account and an empty match record.

## How to play

1. Open **Collection** to compare player positions, demo ratings, and nationalities.
2. Open **Play** and choose a formation. Fill all 11 slots with distinct players who match their assigned positions.
3. Choose a captain and select **Save squad**. Each teammate who shares the captain’s nationality contributes 10 chemistry points, up to 100.
4. Select **Simulate match**. The server uses squad rating and chemistry to influence scoring chances for the fixture.
5. Check **Recent matches** for your last 20 results or **Profile** for your full record. A win earns three points and a draw earns one. Silver Division starts at 10 points and Gold Division starts at 30.

## Development

Run the API and the React development server in separate terminals.

| Command | Purpose |
| --- | --- |
| `npm run start:api` | Serve the API at `http://127.0.0.1:3001`. |
| `npm run dev` | Serve React at `http://localhost:3000` and proxy API requests to port 3001. |
| `npm run test:api` | Test registration, login, session invalidation, lineup validation, match retries, and persistence. |
| `npm test -- --watchAll=false` | Run the React tests once. |
| `npm run build` | Write the production frontend to `build/`. |
| `npm start` | Serve the production frontend and API on the same origin. |

### Server settings

| Environment variable | Default | Purpose |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Listening address. |
| `PORT` | `3000` or `3001` in API-only mode | Listening port. |
| `DB_PATH` | `data/fut.sqlite` in the repository | SQLite file. Use a persistent directory when deploying. |
| `SECURE_COOKIES` | `false` | Set to `true` when serving the application through HTTPS. |

## API

All endpoints are relative to `/api`. Send `X-FUT-Request: 1` with `POST` and `PUT` requests, plus `Content-Type: application/json` when sending JSON. Registration and login return an HTTP-only session cookie. Include that cookie when calling authenticated endpoints from an API client.

| Method and path | Session | Purpose |
| --- | --- | --- |
| `GET /health` | Optional | Check whether the API is responding. |
| `POST /auth/register` | Optional | Create an account with `name`, `email`, and `password`. |
| `POST /auth/login` | Optional | Sign in with `email` and `password`. |
| `POST /auth/logout` | Optional | Revoke the current session. |
| `GET /me` | Required | Read your profile, points, division, and record. |
| `GET /cards` | Required | Read the player catalog. |
| `GET /formations` | Required | Read the formations and their ordered slots. |
| `GET /squad` | Required | Read your saved starting XI, rating, and chemistry. |
| `PUT /squad` | Required | Save `formationId`, ordered `playerIds`, and `captainId`. |
| `GET /matches` | Required | Read your 20 most recent matches. |
| `POST /matches` | Required | Simulate a match using your saved squad. Send a UUID as `id`. Reusing it returns the original result. |

## Project layout

| Path | Contents |
| --- | --- |
| `src/` | React routes, authentication forms, squad builder, collection, and profile. |
| `server.js` | HTTP routes, session handling, and static frontend hosting. |
| `server/auth.js` | Password hashing and session tokens. |
| `server/database.js` | SQLite schema and persistence. |
| `server/game.js` | Demo catalog, formation rules, chemistry, and simulation. |
