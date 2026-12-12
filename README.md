<div align="center">

# Warranty Vault

**Know what's still covered.**

![React 19](https://img.shields.io/badge/React-19-20232a?style=flat-square&logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646cff?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-0b1120?style=flat-square&logo=tailwindcss&logoColor=38bdf8)
![Express 5](https://img.shields.io/badge/Express-5-000?style=flat-square&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-13aa52?style=flat-square&logo=mongodb&logoColor=white)
![Node.js 22+](https://img.shields.io/badge/Node.js-22+-5fa04e?style=flat-square&logo=nodedotjs&logoColor=white)

**[Features](#features)** · **[How it works](#how-it-works)** · **[Run locally](#run-locally)** · **[Code0](#built-with-code0)**

**[Live demo](https://warranty-vault-1660.onrender.com)**

</div>

<br>

I buy stuff, put the bill somewhere, and forget about it. Then something breaks a month after the warranty ran out, and I find out I could have got it repaired for free. Warranty Vault is my fix for that: I add a product once, and it shows me what's still covered and what's about to run out.

The live demo is on Render's free tier, so if nobody has opened it for a while, the first load takes about a minute while the server wakes up.

<p align="center">
  <img src="docs/screenshots/app-list.png" alt="The product list: status filter with counts, a search box, and each product with its category, store, a warranty-used bar, time left and a status badge, expiring ones first" width="100%">
</p>

## Features

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/app-list.png" alt="The list in the All view, with the two expiring products at the top and the expired ones at the bottom">
      <h3>Sorted by what needs attention</h3>
      Every product gets a status from its expiry date: <b>Active</b>, <b>Expiring</b> (30 days or less) or <b>Expired</b>. Expiring products come first, then active, then expired. Each row has a bar showing how much of the warranty is used up.
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/app-expiring.png" alt="The Expiring filter selected, showing the two products whose warranty ends within 30 days">
      <h3>Filter and search</h3>
      Filter by status, with a count next to each option. Search by product name, and the counts change to match the search, so they always describe what you are looking at.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/app-add-panel.png" alt="The Add product side panel with a Covered until preview under the purchase date and warranty fields">
      <h3>See the expiry before you save</h3>
      Products are added and edited in a side panel. While you type, it shows a "Covered until" date. Month ends are handled correctly: 31 Jan + 1 month is 28 Feb.
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/app-validation.png" alt="The Add product panel after submitting it empty, with an error message under each required field">
      <h3>Errors you can act on</h3>
      Both the frontend and the backend check every field, and each error shows under its field. If the backend is down, the app says it could not reach the server and gives you a Retry button.
    </td>
  </tr>
</table>

Also: edit or delete a product from the same panel (delete asks you to confirm first), and the layout works on phones.

<details>
<summary>On a phone</summary>
<br>
<img src="docs/screenshots/app-mobile.png" alt="The product list on a 390px-wide phone screen" width="320">
</details>

## How it works

```mermaid
flowchart LR
    A["Browser<br/>React app"] -->|"/api requests"| B["Express on Render<br/>serves the built app + /api"]
    B -->|Mongoose| C[("MongoDB Atlas")]
```

1. **App.** The React + TypeScript app calls relative `/api` URLs. In development, Vite forwards them to the backend. In production, Express serves the built app on the same domain, so no CORS is needed.
2. **API.** Each request goes through one path: route → controller → service → model. Controllers only deal with HTTP (input checks and status codes). Unknown fields and query parameters get a 400. One error handler sends every error in the same shape.
3. **Status is never stored.** `expiryDate` and `status` are Mongoose virtuals, worked out from the purchase date and warranty months every time a product is read. A stored status would go stale the day a warranty runs out; this way it's always right, and editing the purchase date can't leave an old expiry behind.
4. **Dates are timezone-safe.** A date-only input like `2026-12-11` is treated as UTC. The "not in the future" check allows dates up to the start of tomorrow in UTC, so "today" works in every timezone. This was the bug I fixed with Code0 (task 2 below).

| Method | Route | What it does |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| GET | `/api/products` | List products, sorted by expiry. Optional `?search=` (name) and `?status=` |
| POST | `/api/products` | Create a product (201) |
| GET | `/api/products/:id` | Get one product (404 if missing) |
| PUT | `/api/products/:id` | Update a product, validators run again |
| DELETE | `/api/products/:id` | Delete a product (204) |

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, TypeScript 5.9, Vite 7, Tailwind CSS 4 |
| Backend | Node.js, Express 5, Mongoose 9, dotenv |
| Database | MongoDB Atlas |
| Tests and quality | Node test runner + supertest + mongodb-memory-server (25 tests), ESLint on the frontend |
| Hosting | Render (one web service for the app and the API) |

## Run locally

**You need:** Node.js 22.12 or later, and either a MongoDB Atlas cluster or a local MongoDB.

**1. Backend.**

```bash
cd backend
npm install
cp .env.example .env        # then put your connection string in MONGO_URI
npm run dev                 # http://localhost:5000
```

| Variable | What it is |
| --- | --- |
| `MONGO_URI` | Your MongoDB connection string |
| `PORT` | The port for the backend. Defaults to 5000. |
| `NODE_ENV` | Set it to `production` to make Express serve the built frontend. Leave it unset for development. |

**2. Frontend.**

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

Then open http://localhost:5173. The frontend calls `/api`, and Vite forwards that to the backend on port 5000.

- **Atlas:** in Network Access, add your IP (or 0.0.0.0/0). Otherwise the backend hangs for about 30 seconds and then fails to connect.
- **Local MongoDB:** set `MONGO_URI=mongodb://127.0.0.1:27017/warranty-vault`.
- **`querySrv ECONNREFUSED`:** your DNS can't resolve the `mongodb+srv://` address. Use Atlas's standard (non-SRV) `mongodb://` connection string instead, which lists the hosts directly.

**Sample data.** `npm run seed` (in `backend`) adds 10 sample products with a mix of statuses. **It deletes everything in the products collection first.**

**Tests.** `npm test` (in `backend`) runs the 25 API tests. The first run downloads a MongoDB binary (about 880 MB), so it takes a few minutes. After that it's quick. `npm run lint` (in `frontend`) runs ESLint.

**Deploy.** The app runs as one Render web service. In production, Express also serves the built React app, so the frontend and the API share one domain. Build command: `npm run build` (installs both apps and builds the frontend). Start command: `npm start`. Environment variables: `NODE_ENV=production` and `MONGO_URI`. You can try the production build locally the same way: run `npm run build` in the repo root, then `npm start` with `NODE_ENV=production`, and open http://localhost:5000.

## Project structure

```
backend/
  src/
    models/        Product schema, validation, expiryDate/status virtuals
    controllers/   request handlers (HTTP only: input checks, status codes)
    services/      database queries, filtering, sorting, 404s
    routes/        /api/products routes
    middleware/    404 and error handler (always JSON with a message)
    HttpError.js   error class that carries an HTTP status
    app.js         Express app; serves the built frontend in production
    server.js      connects to MongoDB, starts the server
    seed.js        sample data
  tests/           API tests
frontend/
  src/
    components/    list rows, filter, search, add/edit panel, toast
    utils/         date formatting and expiry helpers
    api.ts         fetch calls + ApiError
    types.ts       Product types matching the API
docs/
  screenshots/     app and Code0 screenshots
  code0-log.md     how I used Code0
package.json       build and start scripts for deployment
```

## Built with Code0

I used Code0 in "asks first" mode for 5 tasks, so it showed me a plan before changing any code. I read every plan before approving it, and then checked the result myself: re-running API requests, running the tests, and trying edge cases by hand.

| # | Task | Agent | What happened |
| --- | --- | --- | --- |
| 1 | Product model | Code-Zero | Done. I checked month-end clamping by hand and spotted a timezone edge case for later. |
| 2 | Today's date rejected as "future" | Code-Zero | Reproduced live at 00:21 IST. Code0 found the UTC-midnight cause. My first re-test hit a stale server; after a clean restart, fixed and re-verified. |
| 3 | Backend API tests | Code-Zero + Test Writer | 21 tests with a frozen clock. I asked for a 30-day boundary test and checked the maths by hand. |
| 4 | Frontend types and API client | Code-Zero | It read the backend first and caught that an empty `?status=` returns 400. |
| 5 | Frontend review | Code-Zero + PR Reviewer | Fixed the proxy-500 message. It found 9 issues; I chose 5 to fix and tested each one by hand. |

**What I learned:** Code0 is really good at reading the existing code before writing anything, and at tracing a bug back to its real cause. But I still had to check things myself. It couldn't know an old server was still running during my re-test, and it was my call which review findings were worth fixing. I treat its output as a first draft that I review and test.

<details>
<summary>Screenshots from Code0</summary>
<br>
<img src="docs/screenshots/code0-tests-task.jpg" alt="Code0 working on the backend tests task">
<br><br>
<img src="docs/screenshots/code0-api-client-task.jpg" alt="Code0 working on the frontend types and API client task">
<br><br>
<img src="docs/screenshots/code0-git-history.jpg" alt="Code0's Git Tree view of my commits">
</details>

The full record, with what I asked for, how Code0 helped and what I checked myself, is in [docs/code0-log.md](docs/code0-log.md).

## Testing

The 25 backend tests cover create/read/update/delete, field validation, status filtering, search (including special characters), error responses (bad id, unknown route), rejecting unknown fields, query parameters and array bodies, month-end expiry dates, the timezone fix and the 30-day "expiring" boundary. I tested the UI by hand: adding, editing and deleting products, validation errors, and stopping the backend to check the error message and that the app recovers once it's back.

## Known limitations

- No login yet, so it's a single-user app.
- Search only matches product names.
- No pagination. The backend loads all products before filtering by status, which is fine for a personal list but wouldn't scale to thousands of items.
- The future-date check accepts "tomorrow" for users in UTC+0. That's the trade-off for accepting "today" in every timezone.
- Atlas accepts connections from any IP, because Render's free tier doesn't have a fixed IP. A paid setup would restrict this.

## What I'd add next

- Login, so each person has their own vault
- Email reminders a week before a warranty expires
- Pagination and sorting options on the list API
- Versioned routes (`/api/v1`) and rate limiting before opening the API to other clients
