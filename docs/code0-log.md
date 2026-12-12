# Code0 log

This is the full record of the 5 tasks I did with Code0 while building Fineprint. For each task: what I asked for, how Code0 helped, what I checked myself, and how it ended.

I used Code0 in "asks first" mode, so it showed me a plan before changing any code. I read each plan, approved it, and then checked the result myself.

## Task 1: Product model

**What I asked for:** a Mongoose `Product` model with field validation, plus an expiry date and status worked out from the purchase date and warranty length.

**How Code0 helped:** it wrote `backend/src/models/Product.js` with validators for every field and two virtuals, `expiryDate` and `status`.

**What I checked myself:**
- Month-end dates: 31 Jan + 1 month gives 28 Feb, not 3 Mar.
- It uses UTC date methods everywhere, so the result doesn't depend on the server's timezone.
- The validation rules and messages for each field.

**Result:** I accepted it as it was. I did notice that the "purchase date can't be in the future" check might have a timezone problem, and I made a note to come back to it. That turned into task 2.

## Task 2: Today's date rejected as "future"

**What I asked for:** I only gave Code0 the symptom. At 00:21 IST on 11 Dec, sending `"2026-12-11"` as the purchase date got a 400, while `"2026-12-10"` worked.

**How Code0 helped:**
- It found the cause: a date-only string like `"2026-12-11"` is read as midnight UTC, which is 05:30 IST. Just after midnight in India, that is still "in the future" compared with the current time.
- It suggested allowing dates up to the start of tomorrow in UTC. No timezone is more than one day ahead of UTC (the furthest is UTC+14), so "today" is accepted everywhere.

**What I checked myself:**
- The logic by hand: today is accepted, tomorrow is rejected, and a UTC+14 user's "today" is accepted.
- My first re-test still failed, which confused me. It turned out an old server process was still running the old code. After I stopped it and started the server again, I made sure the right process was answering.
- Real API requests after the fix: 201 / 400 / 400 for `2026-12-11` / `2026-12-12` / `2030-01-01`.

**Result:** a small fix in one function. Known limitation: the check is a little loose. Depending on your timezone and time of day, it can accept a date one or two days ahead. That's the trade-off for always accepting "today".

## Task 3: Backend API tests

**What I asked for:** tests with `node:test`, supertest and mongodb-memory-server, covering create/read/update/delete, validation, filtering and search, error responses, month-end expiry dates and the timezone fix from task 2.

**How Code0 helped:**
- It checked every route against what I asked for before writing tests, and worked out the expected dates by hand.
- It picked test data that can't change status during a run (a 120-month warranty is always "active").
- It froze the clock with `node:test` mock timers for the date tests, so they give the same result on any day.
- At my request it added a test for the 30-day "expiring" boundary: 29 days left is "expiring", 31 is "active".

**What I checked myself:**
- The boundary maths by hand (10 Dec to 10 Jan is 31 days).
- That each test checks both the status code and the response body.
- That the frozen clock doesn't leak into later tests: the test that runs after the mocked ones still passes.
- I approved the plan only after reading it.

**Result:** 21/21 tests passing. The first run took about 9 minutes because mongodb-memory-server downloads a MongoDB binary (about 880 MB) once. While writing these, I also noted two limitations for the README: search only covers names, and the backend loads every product before filtering (no pagination).

![Code0 writing the backend tests](screenshots/code0-tests-task.jpg)

## Task 4: Frontend types and API client

**What I asked for:** `frontend/src/types.ts` and `frontend/src/api.ts`, based on the real backend model and controller, with an `ApiError` class that carries the status code, the message and any field errors.

**How Code0 helped:**
- It read the backend first, so the types match real responses (for example `id`, and the `expiryDate` and `status` virtuals that come from `toJSON`).
- It caught that an empty `?status=` returns a 400. So `listProducts` leaves out empty filters; otherwise clearing the filter would have caused an error.
- It wrote `ApiError` in a way that works with the strict TypeScript settings in the Vite template, which don't allow the usual shortcut for class fields.
- It handles a 204 (no body), a non-JSON response and a network failure all as the same error type.

**What I checked myself:**
- I read the plan before approving it.
- I compared the `Product` type against a real response from creating a product.
- The build passes (`tsc -b` and `vite build`), and I made sure both new files were really type-checked.

**Result:** two new files, no `any` types and no new dependencies. One thing to remember for the edit form: it sends the full product, so a cleared optional field has to be sent as `""`.

![Code0 planning the API client](screenshots/code0-api-client-task.jpg)

## Task 5: Frontend review and error handling

**What I asked for:** a review of the frontend for bugs, plus a fix for one problem I already knew about. With the backend stopped, the UI said "unexpected response (HTTP 500)" instead of "could not reach the server", because the Vite dev proxy turns a refused connection into a 500 with no JSON body.

**How Code0 helped:**
- It fixed the proxy case: only a 5xx without a JSON body counts as "server unreachable". A real 500 from Express has a JSON message, so it still shows that message.
- The review, checked by Code0's PR Reviewer agent as well, found 9 issues and ranked them by how serious they were.
- It caught a real bug: once the backend came back, the error screen stayed up, because the error was never cleared after a successful load.

**What I checked myself:**
- I chose 5 of the 9 to fix: the error not clearing, a failed counts request blanking the whole list, `listProducts` not checking that it got an array, the form's error banner staying after the user edited a field, and the counts ignoring the search.
- I left the other 4 because they were unlikely to happen: missing guards for bad dates when rendering, years 1 to 99 being read as 1900s, no request timeout, and a divide-by-zero guard on the progress bar.
- I read the diff for the proxy fix, and the build passes.
- I tested by hand: the "could not reach the server" message, the app recovering without pressing Retry, counts that follow the search, and the error banner clearing.

**Result:** 5 small fixes; the other 4 went into the README as known limitations.

## Git history

Code0's Git Tree view of my commits:

![Git history in Code0](screenshots/code0-git-history.jpg)
