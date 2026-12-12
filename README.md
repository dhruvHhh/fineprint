# Warranty Vault

A small web app to keep track of the warranties on things I own.

I buy stuff, put the bill somewhere, and forget about it. Then something breaks a month after the warranty ran out and I find out I could have got it repaired for free. Warranty Vault is my fix for that: I add a product once, and it shows me what's still covered and what's about to run out.

**Live demo:** https://warranty-vault-1660.onrender.com

It's on Render's free tier, so if nobody has opened it for a while, the first load takes about a minute while the server wakes up.

## Features

- Add, edit and delete products (name, category, purchase date, warranty months, store, notes)
- Expiry date and status are calculated automatically: **active**, **expiring** (within 30 days) or **expired**
- The list is ordered by urgency: expiring first, then active, then expired
- Status filter with a count for each status
- Search by product name
- Live "Covered until …" preview in the form while you type
- Validation on both the frontend and the backend, with errors shown under each field
- The API rejects unknown fields and query parameters with a clear 400
- Clear error states, e.g. a "could not reach the server" message with a Retry button when the backend is down

## Tech stack

- **Database:** MongoDB Atlas + Mongoose 9.13
- **Backend:** Node.js + Express 5.3
- **Frontend:** React 19.2 + TypeScript 5.9, Vite 7.3, Tailwind CSS 4.3
- **Tests:** `node:test` + supertest 7.3 + mongodb-memory-server 12.0
- **Hosting:** Render (app), MongoDB Atlas (database)

## How it's structured

```
backend/
  src/
    models/        Product schema, validation, expiryDate/status virtuals
    controllers/   request handlers
    services/      database queries, filtering, sorting, 404s
    routes/        /api/products routes
    middleware/    404 and error handler (always JSON with a message)
    HttpError.js   error class that carries an HTTP status
    server.js      connects to MongoDB, starts the server
    seed.js        sample data
  tests/           API tests
frontend/
  src/
    components/    list rows, filter, search, add/edit panel, toast
    utils/         date formatting and expiry helpers
    api.ts         fetch calls + ApiError
    types.ts       Product types matching the API
```

A request goes routes → controllers (HTTP only: input checks, status codes) → services (database work) → model, and every error goes through one error handler, so they all have the same shape.

| Method | Route | What it does |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/products` | List products, sorted by expiry. Optional `?search=` (name) and `?status=` |
| POST | `/api/products` | Create a product (201) |
| GET | `/api/products/:id` | Get one product (404 if missing) |
| PUT | `/api/products/:id` | Update a product, validators run again |
| DELETE | `/api/products/:id` | Delete a product (204) |

The one design decision I want to explain: `expiryDate` and `status` are not stored in the database. They are Mongoose virtuals, calculated from the purchase date and warranty months every time a product is read. A stored status would go stale the day a warranty runs out; this way it's always correct, and editing the purchase date can't leave an old expiry behind.

## Setup

You need Node.js (22.12+) and either a MongoDB Atlas cluster or a local MongoDB.

```bash
cd backend
npm install
cp .env.example .env    # then put your Atlas connection string in MONGO_URI

cd ../frontend
npm install
```

- **Atlas:** in Network Access, add your IP (or 0.0.0.0/0). Otherwise the backend hangs for about 30 seconds and then fails to connect.
- **Local MongoDB:** set `MONGO_URI=mongodb://127.0.0.1:27017/warranty-vault`.

Tip: if the backend fails with `querySrv ECONNREFUSED`, your DNS can't resolve the `mongodb+srv://` address. Use Atlas's standard (non-SRV) `mongodb://` connection string instead, which lists the hosts directly.

## Running it

Use two terminals:

```bash
# terminal 1
cd backend
npm run dev

# terminal 2
cd frontend
npm run dev
```

Then open http://localhost:5173. The frontend calls `/api`, and Vite forwards that to the backend on port 5000.

- `npm run seed` (in `backend`) adds 10 sample products with a mix of statuses. **It deletes everything in the products collection first.**
- `npm test` (in `backend`) runs the 25 API tests. The first run downloads a MongoDB binary (about 880 MB), so it takes a few minutes. After that it's quick.

## Deployment

The app runs as one Render web service. In production, Express also serves the built React app, so the frontend and the API share one domain and no CORS is needed.

- Build command: `npm run build` (installs both apps and builds the frontend)
- Start command: `npm start`
- Environment variables: `NODE_ENV=production` and `MONGO_URI`

You can try the production build locally the same way: run `npm run build` in the repo root, then `npm start` with `NODE_ENV=production`, and open http://localhost:5000.

## Screenshots

![Product list](docs/screenshots/app-list.png)
The main list in the "All" view, ordered by urgency.

![Add product panel](docs/screenshots/app-add-panel.png)
The add panel with the "Covered until" preview.

![Mobile view](docs/screenshots/app-mobile.png)
The same list on a 390px-wide phone screen.

## How I used Code0

I used Code0 in "asks first" mode, so it made a plan before changing anything. I read each plan, approved it, and then checked the result myself: re-running API requests, running the tests, and working through edge cases by hand. It was most useful for reading the existing code before writing new code, so new pieces actually matched what was already there. I didn't accept everything it suggested; for example, I picked which review findings to fix and which to leave as known limitations.

## Code0 tasks

Code0's Git Tree view of my commits:

![Git history](docs/screenshots/code0-git-history.jpg)

### 1. Product model
I asked for the Mongoose model with validation and the expiry/status virtuals. I checked the month-end clamping by hand (Jan 31 + 1 month = Feb 28) and that it uses UTC date methods throughout. I accepted it as-is, but noticed a possible timezone problem in the future-date check.

### 2. Debugging: today's date rejected as "future"
At 00:21 IST on 11 Dec, `"2026-12-11"` got a 400 while `"2026-12-10"` worked. I only gave Code0 the symptom. It traced it to date-only strings being read as UTC midnight (05:30 IST), and suggested allowing dates up to the start of tomorrow in UTC. My first re-test still failed, which confused me until it turned out an old server process was still running the old code. After a clean restart, I got 201 / 400 / 400 for today / tomorrow / 2030.

### 3. Backend tests
I asked for tests with `node:test`, supertest and mongodb-memory-server. It froze the clock with mock timers for the date tests, and I asked it to add a 30-day boundary test (29 days → expiring, 31 → active). I checked the boundary maths by hand. 21/21 tests pass (25 now, after I added unknown-input checks).

![Backend tests task](docs/screenshots/code0-tests-task.jpg)

### 4. Frontend types and API client
I asked for `types.ts` and `api.ts` based on the real backend code. It read the backend first, and caught that an empty `?status=` returns 400, so the client leaves empty filters out. I compared the types against a real API response and made sure the build passes.

![API client task](docs/screenshots/code0-api-client-task.jpg)

### 5. Frontend review and error handling
With the backend stopped, the UI showed "unexpected response (HTTP 500)" instead of "could not reach the server", because the Vite proxy turns a refused connection into a 500. Code0 fixed that and its review found 9 issues. I chose 5 to fix (including the error screen staying up after the backend came back) and tested each one by hand. The other 4 I left alone: two are listed under known limitations, and the other two can't happen with the current validation.

## Testing

The 25 backend tests cover create/read/update/delete, field validation, status filtering, search (including special characters), error responses (bad id, unknown route), rejecting unknown fields, query parameters and array bodies, month-end expiry dates, the timezone fix and the 30-day "expiring" boundary. I tested the UI by hand: adding, editing and deleting products, validation errors, and stopping the backend to check the error message and that the app recovers once it's back.

## Known limitations

- No login. It's a single-user app.
- Search only matches product names.
- The backend loads the whole collection before filtering by status. There's no pagination.
- The future-date check allows "tomorrow" for users in UTC+0. That's the trade-off for accepting "today" in every timezone.
- If you type a year below 100 (like 0005), the date maths reads it as 1900s.
- Requests have no timeout.
- Atlas network access is open (0.0.0.0/0) to make the demo easy to run.

## Left out on purpose

- No `/api/v1` versioning. There's only one client; I'd add it before any breaking change.
- Plain JSON responses instead of a `{ data, meta }` envelope, to keep the client simple.
- PUT with the full form instead of PATCH, and no ETags or idempotency keys, since it's single-user.
- No rate limiting. It's meant to run locally.
- The frontend repeats the backend's validation rules and expiry maths so the form gives instant feedback. The backend is still the source of truth.
