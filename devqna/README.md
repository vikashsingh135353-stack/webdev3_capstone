# DevQnA

A question and answer site for beginner programmers, with voting, accepted answers and reputation.

- **Backend:** Express, Mongoose, dotenv, bcrypt, jsonwebtoken
- **Frontend:** React, React Router, Fetch API, Context API, three.js (built with Vite)
- **Fonts:** self-hosted through `@fontsource-variable`, so no external requests

## Run it

You need **Node.js 20.19+ or 22.12+** and **MongoDB**. Pick one for the database:

| Option | What to do |
| --- | --- |
| Local MongoDB | Install and start MongoDB Community Server. No config change needed. |
| Docker | `docker compose up -d` |
| MongoDB Atlas | Put your connection string in `MONGO_URI` in `server/.env` |

Then, in this folder:

```bash
npm install
npm run setup:env   # creates server/.env with random JWT secrets
npm run seed        # sample users, questions, answers and votes
npm run dev         # API on :5050, website on http://localhost:5173
```

### Sample accounts (password `Password123!`)

| Email | Role |
| --- | --- |
| user@devqna.test | user |
| mod@devqna.test | moderator |
| admin@devqna.test | admin |

Sample dates are relative to the moment you seed. To refresh them (this **deletes all data**):
`npm run seed -- --reset`

## Other commands

```bash
npm test                                  # API tests (needs MongoDB; uses the devqna_test database)
npm run build && npm start                # one server for API and website on http://localhost:5050
npm run set-role -- you@example.com admin # make your own account an admin
```

## Features

| Feature | How it works |
| --- | --- |
| Login | bcrypt password hashes. A 15 minute access token kept in memory, and a 7 day refresh token in an httpOnly, SameSite=Strict cookie |
| Refresh tokens | Each works once. Reusing an old one ends all of that user's sessions. Logout removes the session |
| Roles | `requireAuth` then `requireRole(...)` on `/api/mod` (moderator, admin) and `/api/admin` (admin) |
| One vote per user | Unique index on `{ answer, user }` in the `Vote` collection |
| Reputation | +5 per upvote, +10 for an accepted answer, none for accepting your own. Removals and deletions reverse the points |
| Search | Every word in the title (any order), optionally filtered by tag |
| Unanswered for 3 days | Open questions with no answers, longest wait first |
| Tag statistics | Aggregation pipelines: answer rate, solved, votes, views, time to first answer, related tags, top helpers |
| 3D views | Tag map (home), tag towers (stats), waiting lanterns (unanswered). Plain buttons appear if WebGL is unavailable |

## API

| Method and path | Access |
| --- | --- |
| `POST /api/auth/register`, `/login`, `/refresh`, `/logout` | public |
| `GET /api/auth/me` | logged in |
| `GET /api/questions?q=&tag=&filter=&sort=&page=` | public |
| `GET /api/questions/stale` | public |
| `GET /api/questions/:id` | public |
| `POST /api/questions` | logged in |
| `POST /api/questions/:id/answers` | logged in |
| `PUT /api/questions/:id/accepted` `{ answerId }` or `{ answerId: null }` | question owner |
| `POST` / `DELETE /api/answers/:id/vote` | logged in, not your own answer |
| `GET /api/stats/tags`, `/api/stats/tags/:tag/helpers` | public |
| `GET /api/users/leaderboard`, `/api/users/:id` | public |
| `GET /api/mod/overview` | moderator, admin |
| `PATCH` / `DELETE /api/mod/questions/:id`, `DELETE /api/mod/answers/:id` | moderator, admin |
| `GET /api/admin/users`, `PATCH /api/admin/users/:id/role` | admin |

## Folders

```
server/src/   models, middleware, routes, services, seed
server/test/  API tests
client/src/   pages, components, context, api, three (3D views), styles
```

## Before putting it online

- Set `COOKIE_SECURE=true` and serve over HTTPS.
- Do not seed the demo accounts. Build with `VITE_HIDE_DEMO=true` to hide the sample login buttons.
- The login rate limit is kept in memory. Behind a reverse proxy, configure Express `trust proxy`; with several servers, use a shared store.

## Not included

Editing posts, comments, downvotes, password reset and email verification.
