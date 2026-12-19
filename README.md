# 🏏 Cricket Auction

An online, real-time-style player auction platform for cricket (IPL-inspired). An auctioneer puts one player on the block at a time, team owners place bids from their browsers, and the system enforces purse, squad-size and minimum-increment rules before assigning the player to the winning team.

Built for the Frigga Cloud Labs Software Developer Intern assessment using the MERN stack.

## Problem it solves

Running a player auction usually means spreadsheets, shouting and manual arithmetic. This app moves it online: bids are validated automatically, purses are updated atomically, and everyone sees the live state of the auction.

## Features

- **Auction room**: start bidding for a player, place bids (minimum next bid or custom), see highest bidder and full bid history, close bidding to sell or mark unsold. The room refreshes every 2 seconds.
- **Bid rules enforced on the server**: bid ≥ base price; each new bid ≥ current + 0.25 Cr; cannot outbid yourself; bid cannot exceed remaining purse; max squad size 25.
- **Concurrency safety**: bids and purse deductions use atomic MongoDB updates, so two simultaneous bids can't both win.
- **Player pool**: a curated sample of 40 IPL players with role, country, capped status and auction base price. Capped players start at 2 Cr; uncapped players start at 0.3 Cr (30 lakh).
- **Player stats**: optional IPL matches, runs, wickets, strike rate, economy and career best are stored and shown when available. Unverified values are left blank.
- **Players page**: add players (validated), filter by status (available / live / sold / unsold), and view capped status, base price and available stats.
- **Teams page**: register teams (100 Cr purse), view squads and remaining purse.
- **Team bidding accounts**: each IPL team signs in with its own configured password; the server binds bids to that team's session so clients cannot bid as another franchise.
- **Public live room**: anyone can watch the current player and bid history; sign-in is needed only to place bids.
- Consistent JSON API, central error handler, input validation, loading and error states in the UI.

## Tech stack

| Layer    | Tech                                  |
| -------- | ------------------------------------- |
| Database | MongoDB + Mongoose                    |
| Backend  | Node.js, Express.js                   |
| Frontend | React 18, React Router, Vite          |
| Testing  | Jest, Supertest, mongodb-memory-server |

## Architecture

```
React (Vite)  ──HTTP/JSON──▶  Express API  ──Mongoose──▶  MongoDB
  pages/                       routes → controllers → models
  api.js (fetch wrapper)       middleware (validation, errors)
  hooks.js (polling)           utils/bidRules.js (pure business rules)
```

```
cricket-auction/
├── backend/
│   ├── server.js              # connects to MongoDB and starts the server
│   ├── src/
│   │   ├── app.js             # Express app (exported for tests)
│   │   ├── models/            # Player, Team schemas
│   │   ├── controllers/       # request handling
│   │   ├── routes/            # URL → controller mapping
│   │   ├── middleware/        # error handler, ObjectId validation
│   │   ├── utils/             # bidRules (pure logic), AppError, asyncHandler
│   │   ├── data/iplPlayerPool.js # curated player pool and source metadata
│   │   └── seed.js            # loads sample players and teams into MongoDB
│   └── tests/                 # unit + API tests
└── frontend/
    └── src/ (pages/, api.js, hooks.js, styles.css)
```

### API

| Method | Endpoint                      | Purpose                              |
| ------ | ----------------------------- | ------------------------------------ |
| GET    | `/api/health`                 | Check that the API is running        |
| GET    | `/api/players?status=&role=`  | List players                         |
| POST   | `/api/players`                | Create player                        |
| GET    | `/api/players/:id`            | Player details                       |
| GET    | `/api/teams`                  | List teams with squads               |
| POST   | `/api/teams`                  | Create team                          |
| GET    | `/api/teams/:id`              | Team details                         |
| POST   | `/api/team-auth/login`        | `{ teamName, password }`; returns a team bearer token |
| GET    | `/api/auction/current`        | Player currently live (or `null`)    |
| POST   | `/api/auction/start/:playerId`| Put a player up for bidding          |
| POST   | `/api/auction/bid`           | Team bearer token and `{ amount }`; team identity is taken from the token |
| POST   | `/api/auction/close`          | Sell to highest bidder or mark unsold|

### Team sign-in

Copy `backend/.env.example` to `backend/.env`, set a random `JWT_SECRET` with at least 32 characters, and replace every `TEAM_PASSWORDS_JSON` placeholder with a different password of at least 12 characters. Keep this file private and never commit it. The JSON keys must match the ten IPL franchise names shown in the example. Each team selects its name and enters its password in the Auction Room; viewing remains public, but bidding requires a valid team session. Team sessions expire after eight hours.

`POST /api/players` accepts `name`, `role`, `country`, `isCapped`, and optional `stats`. The server sets `basePrice` to `2` Cr for capped players or `0.3` Cr for uncapped players; a client-supplied base price is ignored.

### Player data and sources

The seed contains a **curated 40-player sample**, not a complete or official 2025 auction roster. It includes basic player details, capped classification, the requested base-price rule, and data snapshot metadata. The `stats` subdocument supports matches, runs, wickets, strike rate, economy and career best. The currently available stats entry is attributed to the [official IPL stats page](https://www.iplt20.com/stats); missing or unverified stats are not filled with estimates. The [official IPL teams directory](https://www.iplt20.com/teams) is included as league reference, not as a claim that the curated sample reproduces an official roster.

## Setup and run

**Prerequisites:** Node.js 18+, and MongoDB running locally (or a MongoDB Atlas URI).

Copy `backend/.env.example` to `backend/.env`, set team credentials as described above, and change `MONGO_URI` if your MongoDB connection differs from the local default.

```bash
# 1. Backend
cd backend
npm install
npm run seed                # replaces all players and teams in the configured database
npm run dev                 # API on http://localhost:5000

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev                 # app on http://localhost:5173
```

**Warning:** `npm run seed` deletes all existing player and team documents before inserting the curated sample and demo teams. Use it only with a disposable development database.

### Using the app
1. Open http://localhost:5173. Anyone can view the live auction; each team representative signs in with the team's configured password to bid.
2. Pick a player and click **Start bidding**.
3. Open a second browser tab/window as another team and bid against each other.
4. Click **Sold! Close bidding** to finalize. Check the Teams page for updated purses and squads.

## Testing

Run the backend unit and API tests:

```bash
cd backend
npm test
```

- `tests/bidRules.test.js` covers minimum bids and bid validation rules.
- `tests/api.test.js` covers validation errors, duplicate teams, malformed IDs, field whitelisting, the auction workflow, purse deduction and unsold players. It uses an in-memory MongoDB; the first run may download a MongoDB binary.

The automated checks cover bid rules, API workflows, player pricing and stats validation, and curated pool integrity.

### Manual UI checklist

These browser checks are still to be completed:

- [ ] Bid below base price is rejected with a clear message
- [ ] Bid below current + 0.25 Cr is rejected
- [ ] Bid above purse is rejected
- [ ] Same team cannot outbid itself
- [ ] Cannot start a second player while one is live
- [ ] Two browser tabs see each other's bids within about 2 seconds
- [ ] Closing with no bids marks the player unsold
- [ ] Sold player appears in the buyer's squad and purse is reduced
- [ ] API down → UI shows "Cannot reach the server" error
- [ ] Invalid player and duplicate team forms show clear errors
- [ ] Capped status toggles the displayed base price between 2 Cr and 0.3 Cr
- [ ] Available player stats appear on the Players page

## Known limitations

- Auction start and close remain unauthenticated on this branch; only bids require team authentication. Restricting auctioneer controls is outside this team-bidding change.
- Updates use 2-second polling rather than WebSockets. Socket.IO would make it truly real-time.
- No bid countdown timer; the auctioneer closes bidding manually.
- Closing a sale updates the team and player separately, without a MongoDB transaction. A server failure between those writes could leave inconsistent auction data.
- Prices are stored as floating-point crore values with 0.25 Cr increments; a production system would store integer lakhs.
- No pagination on player/team lists.
- The curated player list is a sample and not a complete official auction pool. Stats are partial and may be absent when a source value could not be verified.

## AI development experience (Code0)

### 1. Updating the player data pool

- **What I asked Code0:** "If not the data is available then find any of the cricketers data and fill in the auction pool database with basic available details and a mandatory base price column for in capped players 2 crore and uncapped players 30 lakh."
- **How it helped:** Added a curated player sample, capped-status pricing, optional IPL stats storage, and a UI display for available stats.
- **What I verified myself:** Backend tests cover pricing, stats persistence and dataset integrity; I checked the official IPL stats and teams pages used as references.
- **Outcome:** The README documents the sample scope, source limitations, pricing rule and the seed script's destructive behavior.

Add further entries only for Code0 activities you actually complete and verify.

## Screenshots

Screenshots and a demo video have not been added yet.

## Author

Guruprasad H D
