# Overdue: The Great Return API

![CS 313 check](https://github.com/icedteacrml11/overdue-the-great-return-api/actions/workflows/check.yml/badge.svg)

Live API: https://overdue-the-great-return-orlina.onrender.com/api/v1

Interactive API Docs (Swagger UI): https://overdue-the-great-return-orlina.onrender.com/api/v1/docs/

Backend API for **Overdue: The Great Return**, a tournament game for the SorSU Bulan Campus library.
CS 313 Software Engineering 1, A.Y. 2026-2027.

- Developer: Carl Angelo Orlina (icedteacrml11), BSCS 3-2
- Group and game concept: Solo

This is my own build of my group's game concept. Every commit in this repository was made by me, with Git, on my own computer or in my own Codespace.

## Tech stack

| Layer | Tool |
|---|---|
| Runtime | Node.js 22 LTS or newer |
| Web framework | Express 5 |
| Database | PostgreSQL 16 or newer |
| ORM and migrations | Sequelize 6 with sequelize-cli |

## Setup

```
git clone https://github.com/icedteacrml11/overdue-the-great-return-api.git
cd overdue-the-great-return-api
npm install
```

Copy `.env.example` to `.env`, then put your own PostgreSQL password in `DB_PASSWORD`.

```
npm run db:create     (first time only)
npm run db:migrate
npm run db:seed
npm run db:check
npm run dev
```

## Environment variables

| Key | Example | Purpose |
|---|---|---|
| NODE_ENV | development | Which config block to use |
| PORT | 3001 | Port the API listens on (the library assigns the final port at deployment) |
| DB_HOST | 127.0.0.1 | PostgreSQL host |
| DB_PORT | 5432 | PostgreSQL port |
| DB_NAME | overdue_db | Database name: your game slug, with underscores |
| DB_USER | postgres | Database user |
| DB_PASSWORD | (your own) | Database password. Never commit this. |
| HUB_API_KEY | dev-hub-key | Key the Library Game Hub sends to read results. The library gives the real one at deployment. |
| JWT_SECRET | (64 hex chars) | Secret key used to sign and verify HS256 login tokens. |
| JWT_EXPIRES_IN | 1h | Lifetime of issued JWT login tokens. |
| CORS_ORIGINS | http://localhost:5173 | Comma-separated list of browser origins allowed to call the API. |

## Demo accounts

All seeded accounts share the demo password **`Overdue-Demo-2026`** (local and test databases only; seeders never run on Render):

| School ID | Name | Role |
|---|---|---|
| `2099-0001` | Librarian Marisol Gutierrez | `HOST` |
| `2099-0099` | Prof. Elmer Dela Cruz | `HOST` |
| `2099-0002` | Rafael Dizon | `ADMIN` |
| `2099-1001` | Joaquin Ramos | `PLAYER` |
| `2099-1002` | Carmela Aquino | `PLAYER` |
| `2099-1003` | Nico Salazar | `PLAYER` |
| `2099-1004` | Trisha Manalo | `PLAYER` |

The seeded finished game `482913` was played to the end by `Bookmarked`, `DeweyDecimal` and `LateReturner`; every seeded answer is scored with the same rule as the API (`src/services/scoring.js`).

## Endpoints

Base URL: `http://localhost:3001/api/v1`

### Hub Contract v1.3

| Method | Path | Who may call it | Purpose | Success |
|---|---|---|---|---|
| GET | /health | Anyone | Is the API up and can it reach the database? | 200 (503 when the database is down) |
| GET | /game-info | Anyone | Slug, name, group, developer, description, player limits, version | 200 |
| GET | /results | Library Game Hub (`X-Hub-Key`) | Finished games, every player, and the top 3. Optional `?since=` | 200 (401 without the key) |

### Accounts and Auth

| Verb | URL | Who may call it | What it does | Success |
|---|---|---|---|---|
| POST | /auth/register | Anyone | Creates a new `PLAYER` account with a bcrypt-hashed password | 201 |
| POST | /auth/login | Anyone | Verifies school ID and password and returns a signed JWT (`Bearer`) | 200 |
| GET | /auth/me | Any logged-in account | Returns the caller's current account profile | 200 |
| GET | /users | An admin | Lists all user accounts | 200 |
| PATCH | /users/:id/role | An admin | Changes a user's role (`PLAYER`, `HOST`, `ADMIN`) | 200 |

### Module 1: Question Sets and Question Bank

| Verb | URL | Who may call it | What it does | Success |
|---|---|---|---|---|
| GET | /question-sets | A host or admin | Lists question sets with pagination (`?page=&limit=`), sort (`?sort=&order=`), and search (`?q=`) | 200 |
| POST | /question-sets | A host or admin | Creates a new question set owned by the caller | 201 |
| GET | /question-sets/:id | The owner host or admin | Reads one question set (supports `?include=questions` for eager-loaded questions and choices) | 200 |
| PATCH | /question-sets/:id | The owner host or admin | Updates an unused question set's title (`409` if already used in a game) | 200 |
| DELETE | /question-sets/:id | The owner host or admin | Deletes an unused question set | 204 |
| PUT | /question-sets/:id/cover | The owner host or admin | Uploads a PNG or JPEG cover image (`<= 1 MB`) in form field `cover` | 200 |
| GET | /question-sets/:id/questions | The owner host or admin | Lists all questions and choices in a question set ordered by position | 200 |
| POST | /question-sets/:id/questions | The owner host or admin | Creates a question and its 2–4 choices inside a transaction (exactly 1 correct choice) | 201 |
| PATCH | /question-sets/:id/questions/:questionId | The owner host or admin | Updates a question and/or replaces its choices in an unused question set | 200 |
| DELETE | /question-sets/:id/questions/:questionId | The owner host or admin | Deletes a question from an unused question set | 204 |

### Module 2: Sessions, Players, and Gameplay

| Verb | URL | Who may call it | What it does | Success |
|---|---|---|---|---|
| POST | /sessions | A host or admin | Starts a game in `LOBBY` status. The server generates the six-digit `code`. | 201 |
| GET | /sessions/:code | Anyone | Reads one game session by its six-digit code | 200 |
| PATCH | /sessions/:code | The host of that game (or admin) | Changes the session status (`LOBBY` → `RUNNING` → `FINISHED`) or advances `current_position` | 200 |
| POST | /sessions/:code/players | Any account | Joins a game in `LOBBY` (`201`) or rejoins an existing seat (`200`) | 201 / 200 |
| GET | /sessions/:code/players | Anyone | Lists nicknames, scores, and distance progress for a game session | 200 |
| GET | /sessions/:code/question | Anyone | Reads the current question and its choices (never exposes `is_correct`) | 200 |
| POST | /sessions/:code/answers | A seated player | Submits an answer to the current question; awards time-based points and increments distance inside a transaction | 201 |
| GET | /sessions/:code/leaderboard | Anyone | Returns the session leaderboard (`?limit=10`), with ties sharing a rank (`1, 2, 2, 4`) | 200 |

## Scoring formula

Server-side scoring, one pure function: `pointsFor(question, isCorrect, elapsedMs)` in `src/services/scoring.js`. The server measures `elapsedMs` from `question_started_at`; the client never sends a time or a score.
- Base score: `1000` points per question, time limit `limit = time_limit_seconds * 1000` ms.
- Wrong or late (`elapsedMs > limit`) answers receive `0` points and return no book.
- A correct answer in time earns a fixed 60% **book share** plus a **speed bonus** of up to 40% that shrinks to 0 at the limit: `round(1000 * (0.6 + 0.4 * (1 - elapsedMs / limit)))`. Examples: `1000` at 0 s, `800` at half time (10 s of 20 s), `600` exactly at the limit.
- Every scored answer returns one book: `distance_progress + 1` (0 to 10).

Why this formula: answering correctly is always worth more than half the points (returning the book matters most), and speed still separates players with the same number of books.

## What "completed" means in my game

A player has **completed** the game (`completed: true` in `/results`) when they returned all 10 books (`distance_progress = 10`) or answered every question of the game's question set.

A game ends (status `FINISHED`) in one of two ways:
- **A player returns the 10th book.** The answer that does it ends the game at once, and that player is recorded in `winner_player_id`. The update only changes a game that is still `RUNNING`, so if two players finish at the same moment only the first one wins.
- **The host ends it** with `PATCH /sessions/:code { "status": "FINISHED" }`. If the game was `RUNNING`, the top score wins; a lobby that never ran has no winner.

## Tables

- `users` — Player, host, and admin accounts with authentication credentials and role constraints.
- `question_sets` — Collections of campus and library trivia questions curated by hosts.
- `questions` — Trivia questions with order sequence, question type (`MULTIPLE_CHOICE`, `TRUE_FALSE`), and time limit.
- `choices` — Answer options for each question with position numbering and correctness indicator.
- `sessions` — Multiplayer tournament sessions tracked by a unique six-digit join code, lifecycle status, and winner reference.
- `session_players` — Session participants tracking seat assignment, nickname, cumulative score, and distance progress (0–10 books returned).
- `player_answers` — Recorded player answers per question with response time, chosen option, correctness, and points earned.

## How to run the tests

 Automated unit tests (`tests/unit/`, using `jest.mock`) and HTTP integration tests (`tests/api/`, using `supertest`) run against an isolated test database (`<DB_NAME>_test`) that is automatically created, wiped, migrated, and seeded before every run (`tests/setup/global-setup.js`). Your development database is never modified.

```bash
# Run all unit and HTTP integration tests in band
npm test

# Run tests with line, statement, function, and branch coverage
npm run test:coverage
```

The Postman collection (`postman/overdue-week-11.postman_collection.json`, 80 requests) plays a whole game end to end. Start from the seed data, start the API, then run it in Postman (Run collection) or from the command line:

```bash
npm run db:reset
npm run dev
# in a second terminal
npx newman run postman/overdue-week-11.postman_collection.json -e postman/environments/Local.postman_environment.json
```

To run it against Render, import `postman/environments/Render.postman_environment.json` and type the live Hub key into its `hubKey` value in Postman only (never commit it). The live database has no seed data, so create the accounts first (see `docs/user-guide.md`).

## Database scripts

| Command | What it does |
|---|---|
| npm run db:migrate | Runs migrations that have not run yet |
| npm run db:migrate:status | Lists every migration as up or down |
| npm run db:seed | Loads the seed data |
| npm run db:check | Counts the rows in every table |
| npm run db:reset | Empties the database, rebuilds every table and reloads the seed data |
| npm run check | Runs the same automatic check that GitHub runs after every push |

## Deploying to Render

This repository includes a Render Blueprint in `render.yaml` (`overdue-the-great-return-orlina` web service + `overdue-the-great-return-orlina-db` PostgreSQL database, deployed in Singapore).

1. **Create the Blueprint on Render**: Sign in at https://render.com with GitHub, choose **New → Blueprint**, select this repository, and click **Apply**.
2. **Enter the four `sync: false` environment variables**:
   - `HUB_API_KEY` — Secret key checked by `X-Hub-Key` on `GET /api/v1/results`.
   - `CORS_ORIGINS` — Comma-separated browser origins allowed by CORS (for example `http://localhost:5173`).
   - `ADMIN_SCHOOL_ID` — School ID (`YYYY-NNNN`) for the initial production `ADMIN` account created on boot.
   - `ADMIN_PASSWORD` — Password (12+ characters) for that `ADMIN` account (kept out of version control).
3. **Production startup (`npm run start:render`)**: Runs `sequelize-cli db:migrate && node scripts/create-admin.js && node src/server.js`. Seeders (`db:seed:all`) are intentionally **not** run in production so demo accounts with known passwords are never created on the public server.
4. **Verify**: Open `/api/v1/health` (`https://overdue-the-great-return-orlina.onrender.com/api/v1/health`) and verify `"database": "up"`, and explore endpoints at `/api/v1/docs/`.

> **Free-tier limits:** The Render free web service sleeps after 15 minutes of inactivity (taking ~1 minute to wake on the next request), uploaded cover files on the ephemeral disk do not survive restarts, and the free PostgreSQL database expires 30 days after creation. The first one (Nov 14, 2026) expired on Dec 14, 2026; it was recreated from the Blueprint on **Dec 15, 2026** and expires on **Jan 14, 2027**.

## SE1 Portfolio

Complete as-built documentation for CS 313 Software Engineering 1 and SE2 handoff:

- [Technical Specification](docs/technical-spec.md) — System scope, 4-layer architecture, database constraints, security model, quality metrics, Render deployment, and key architectural decisions
- [Data Dictionary](docs/data-dictionary.md) — Generated table and column reference for all 7 PostgreSQL tables
- [API Reference](docs/api-reference.md) — Generated endpoint reference covering all 26 operations from `src/docs/openapi.yaml`
- [User Guide](docs/user-guide.md) — Step-by-step workflows for Players, Hosts, Admins, and the Library Game Hub
- [SE2 Handoff](docs/se2-handoff.md) — Live URL, auth/CORS rules, screen-to-endpoint map, known limits, and prioritized SE2 backlog
- [System Diagrams](docs/diagrams/README.md) — Six exported architecture and UML diagrams (`architecture`, `erd`, `use-case`, `class`, `sequence`, `activity`)
- [Development Journey](docs/development-journey.md) — Milestone-by-milestone engineering log (`M1`–`M7`)
- [Changelog](CHANGELOG.md) — Release notes (`v0.1.0` through `v1.0.1`)

