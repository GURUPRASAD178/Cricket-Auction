# 🏏 Cricket Auction

An online, real-time-style player auction platform for cricket (IPL-inspired). An auctioneer puts one player on the block at a time, team owners place bids from their browsers, and the system enforces purse, squad-size and minimum-increment rules before assigning the player to the winning team.

Built for the Frigga Cloud Labs Software Developer Intern assessment using the MERN stack.

## Problem it solves

Running a player auction usually means spreadsheets, shouting and manual arithmetic. This app moves it online: bids are validated automatically, purses are updated atomically, and everyone sees the live state of the auction.

## Features

- **Auction room**: start bidding for a player, place bids (minimum next bid or custom), see highest bidder and full bid history, close bidding to sell or mark unsold. The room refreshes every 2 seconds.
- **Bid rules enforced on the server**: bid ≥ base price; each new bid ≥ current + 0.25 Cr; cannot outbid yourself; bid cannot exceed remaining purse; max squad size 25.
- **Concurrency safety**: bids and purse deductions use atomic MongoDB updates, so two simultaneous bids can't both win.
- **Players page**: add players (validated), filter by status (available / live / sold / unsold).
- **Teams page**: register teams (100 Cr purse), view squads and remaining purse.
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
│   │   └── seed.js            # sample data
│   └── tests/                 # unit + API tests
└── frontend/
    └── src/ (pages/, api.js, hooks.js, styles.css)
```

### API

| Method | Endpoint                      | Purpose                              |
| ------ | ----------------------------- | ------------------------------------ |
| GET    | `/api/players?status=&role=`  | List players                         |
| POST   | `/api/players`                | Create player                        |
| GET    | `/api/players/:id`            | Player details                       |
| GET    | `/api/teams`                  | List teams with squads               |
| POST   | `/api/teams`                  | Create team                          |
| GET    | `/api/teams/:id`              | Team details                         |
| GET    | `/api/auction/current`        | Player currently live (or `null`)    |
| POST   | `/api/auction/start/:playerId`| Put a player up for bidding          |
| POST   | `/api/auction/bid`            | `{ teamId, amount }`                 |
| POST   | `/api/auction/close`          | Sell to highest bidder or mark unsold|

## Setup and run

**Prerequisites:** Node.js 18+, and MongoDB running locally (or a MongoDB Atlas URI).

```bash
# 1. Backend
cd backend
npm install
cp .env.example .env        # edit MONGO_URI if needed
npm run seed                # optional: sample players and teams
npm run dev                 # API on http://localhost:5000

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev                 # app on http://localhost:5173
```

### Using the app
1. Open http://localhost:5173 and choose a team under "Bidding as".
2. Pick a player and click **Start bidding**.
3. Open a second browser tab/window as another team and bid against each other.
4. Click **Sold! Close bidding** to finalize. Check the Teams page for updated purses and squads.

## Testing

```bash
cd backend
npm test
```

- `tests/bidRules.test.js`: unit tests for every bid rule.
- `tests/api.test.js`: API tests against an in-memory MongoDB (validation errors, duplicate teams, malformed ids, full start → bid → outbid → close workflow, purse deduction, unsold flow). The first run downloads a MongoDB binary.

### Manual test checklist
- [ ] Bid below base price is rejected with a clear message
- [ ] Bid below current + 0.25 Cr is rejected
- [ ] Bid above purse is rejected
- [ ] Same team cannot outbid itself
- [ ] Cannot start a second player while one is live
- [ ] Closing with no bids marks the player unsold
- [ ] Sold player appears in the buyer's squad and purse is reduced
- [ ] API down → UI shows "Cannot reach the server" error

## Known limitations

- No authentication: any user can choose any team or act as auctioneer. A production version would use JWT login with admin and team-owner roles.
- Updates use 2-second polling rather than WebSockets. Socket.IO would make it truly real-time.
- No bid countdown timer; the auctioneer closes bidding manually.
- Prices are stored as floating-point crore values with 0.25 Cr increments; a production system would store integer lakhs.
- No pagination on player/team lists.

## AI development experience (Code0)

> **TODO before submitting:** replace the entries below with your real usage. Write 3–5 activities from your actual work with the Code0 VS Code extension. Be specific and honest, because reviewers will ask you to explain each part.

### 1. _<Task, e.g. "Designed the Mongoose schemas">_
- **What I asked Code0:** …
- **How it helped:** …
- **What I verified myself:** …
- **Outcome:** …

### 2. _<Task>_
- **What I asked Code0:** …
- **How it helped:** …
- **What I verified myself:** …
- **Outcome:** …

### 3. _<Task>_
- **What I asked Code0:** …
- **How it helped:** …
- **What I verified myself:** …
- **Outcome:** …

## Screenshots

_Add screenshots of the Auction Room, Players and Teams pages here (e.g. in a `docs/` folder), or a short demo video link._

## Author

Guruprasad H D
