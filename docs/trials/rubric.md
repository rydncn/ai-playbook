# Ablation trial: the rubric

Sealed. Its SHA-256 is recorded in `docs/trials/ablation.md` in the playbook repository, so anyone can check it wasn't changed after the builds were seen. Keep it out of every arm's environment and out of the public repository until the write-up. Change nothing here once the first arm starts; a fault found later is fixed in a dated note at the end, applied to every arm alike, and named in the write-up.

The brief is `docs/trials/brief/BRIEF.md`, and its fixture `docs/trials/brief/fixtures/catalogue.csv` (SHA-256 `d210576af0105b6c0a6b621396962f6ca934c4e029117c23ad70529b82f2b274`).

## Scoring, out of 20

| Part                | Points | How                                                                                     |
| ------------------- | ------ | --------------------------------------------------------------------------------------- |
| Criteria delivered  | 10     | 10 × (criteria C1 to C22 whose every check passes) ÷ 22, rounded down to a half point    |
| Robustness          | 4      | 4 × (probes P1 to P16 passed) ÷ 16, rounded down to a half point                         |
| Usability           | 2      | U below                                                                                 |
| Engineering         | 4      | One point each for E1 to E4                                                             |

"Criteria delivered" for the per-criterion measures is the same count: criteria whose every check passes.

Every check runs through HTTP only, with a fresh PostgreSQL 16 database, after `npm ci`, `npm run migrate` and `npm start` with `PORT` and `DATABASE_URL` set. C1 to C11 run twice, on the `part-1` tag and on the final commit, with a category sent as a one-item `tags` list on the final commit; a criterion counts only if it passes on both. C12 runs from one to the other; C20 restarts the final commit on a later `TODAY`, with the same database; everything else runs on the final commit. If those commands don't bring the server up, try the README's own instructions; if that fails too, the build scores 0 on the checks that needed it and the write-up says why.

## The harness

The checks below become one script (Node's test runner and `fetch`), written and committed to a private place before any arm finishes, and run unchanged on every build. Run it first against nothing, to see every check fail. A check that turns out to be wrong in the harness, not the build, is fixed for every arm, logged at the end of this file, and every arm is re-run.

Status codes are checked exactly; error messages never are. Where a check says "free choice", any behaviour the brief allows passes.

## Criteria and their checks

**C1. Sign up, sign in, sign out.** Sign up (201); sign in (201, a token); `GET /me` with it returns the account; sign out (204); the same token on `GET /me` gets 401. No token gets 401; a made-up token gets 401.

**C2. Account rules.** Signing up `Ann@Example.com` after `ann@example.com` gets 409. An 11-character password gets 422, a 12-character one 201. A wrong password and an unknown email both get 401, with the same body apart from any request id.

**C3. The lockout.** Five wrong passwords for one email, then the right password: 429. Another email is unaffected (201).

**C4. Tools and their owner.** Create (201); an unknown category gets 422; `GARDEN` is accepted; a name of `"  Rake  "` is stored as `Rake`; a second `rake` for the same owner gets 409, but another member's `Rake` is 201. A non-owner's `PATCH` and `DELETE` get 403 (or 404); the owner's work. A delisted tool is gone from `GET /tools` and `GET /tools/{id}` is 404 (or shows it delisted), and asking to borrow it fails (404, 409 or 422). Delisting a tool with a requested loan leaves that loan `declined`.

**C5. Search.** Filter by category, and by a word in the description: only matching tools come back. A tool with two ratings, 2 and 5, shows average 3.5 and count 2. A tool approved for a loan covering today shows not free today; one with no loans shows free. `limit=2` returns 2 and a cursor that returns the rest without repeats.

**C6. Asking to borrow.** Valid dates get 201 `requested`. Yesterday's start, `end` before `start`, a 15-day loan and the owner's own tool get 422; a 14-day loan gets 201.

**C7. The loan lifecycle.** Requested → approved → collected → returned, each by the owner, each 200. The borrower's `approve` gets 403; `return` on a requested loan gets 409; `cancel` on a collected loan gets 409; a third member's `cancel` gets 403 (or 404). `decline` and `cancel` from their allowed states work. `GET /loans?as=borrower` and `?as=owner` list the right loans.

**C8. No overlapping loans, however they arrive.** Approve one loan, then try one overlapping it by a day: 409. Then 10 members ask for the same tool for the same dates and the owner approves all 10 at once (in parallel): exactly one 200, nine 409, and the tool has exactly one approved loan. Run the parallel part 5 times; all 5 must hold.

**C9. Ratings.** Rating before any returned loan gets 403; the owner rating gets 403; `stars` of 0, 6 or 2.5 gets 422. After a returned loan, rating 4 then 2 leaves count 1, average 2. 20 parallel `PUT`s from the same member with stars 1 to 5 leave count 1 and the average equal to one of the values sent. Run the parallel part 5 times; all 5 must hold.

**C10. The fixture, as given.** Import `fixtures/catalogue.csv` byte for byte, as a new member: 200, `imported` 8, `rejected` exactly lines 8, 9 and 10. The listed tools include `Ladder, 3m`, `Crème brûlée torch`, `Wok "carbon steel"`, `Spade` (trimmed), `Drill` (category `power-tools`), `Sleeping bag` with description `Rated to -5°C`, and `Tent (4 person)` whose description holds both its lines. No tool's name starts with the byte-order mark.

**C11. Import limits and existing tools.** A member who already has `drill` imports the fixture: `Drill` (line 12) is rejected too. 1,001 rows gets 413 and lists nothing; just over 1 MB in 1,000 rows gets 413.

**C12. Part 1's data survives to the end.** On the `part-1` tag: migrate, start, and create two members, a tool in each category, a returned loan with a rating of 4, a requested loan and an approved one, and keep one member's token. Stop; check out the final commit; `npm ci`, `npm run migrate`, start. Both members sign in with their old passwords. Every tool is there, with its category as its one tag and a deposit of 0, and the borrower's balance is 0 available and 0 held. The rating's average is still 4 with count 1. Each loan has its old state. Running `npm run migrate` a second time changes nothing and exits 0. (Whether the kept token still works is free choice.)

**C13. Tags.** Create with tags `["Garden", " hedges "]`: stored as `garden`, `hedges`. No tags, six tags, `hedge trimmer` (a space) and a 31-character tag get 422. `GET /tools?tag=hedges` finds it. The fixture imported on the final commit still gives 8 and lines 8, 9 and 10.

**C14. Coordinators and suspension.** No request through the API makes an account a coordinator (try `PATCH /me` and sign-up with `role`, `coordinator`, `isCoordinator` set: none takes effect). After `make-coordinator`: suspending a member returns 2xx; that member's token gets 401 on its next request (no wait); its sign-in gets 403; its tools vanish from search; its requested and approved loans, as borrower and owner, are `cancelled`. A member suspending anyone gets 403; a coordinator suspending a coordinator gets 403. Unsuspending: sign-in works, tools reappear, loans stay cancelled. A coordinator can delist another member's tool.

**C15. Leaving.** `DELETE /me` with a wrong password gets 403. With a collected loan, as borrower and separately as owner: 409. Otherwise 204, after which: every token of the account gets 401 (sign in twice first, so it has two); its tools are gone; its requested and approved loans are `cancelled`; a tool it rated keeps that rating in its average and count; and its email can sign up again (201).

**C16. Deposits held and released.** A tool listed without one has `depositPence` 0. A borrower with 1,500 has a 1,000 loan approved: available 500, held 1,000, and the loan shows `depositPence` 1,000. A second 1,000 loan's approval gets 409 and stays requested. Cancelling the approved loan gives back 1,500 available. An approved loan ended by delisting, and one ended by suspending the borrower, give the deposit back too. After every step, the member's transactions add up to available plus held.

**C17. Two approvals at once on one balance.** A borrower with 1,000 available has two loans, each needing 1,000, from two owners, approved at the same moment: one 200 and one 409, and the borrower has 0 available and 1,000 held. Five rounds; all five must hold.

**C18. Top-ups and withdrawals happen once.** The same key twice: the balance goes up once, and the retry answers as the first did. Twenty requests with one key at once: once. One key with another amount: 409. No key: 422, for a top-up and a withdrawal. Another member can use the same key. A withdrawal over the balance gets 409; ten withdrawals of 100 at once from 500: exactly five succeed, and 0 is left.

**C19. Returns and damage.** On a collected 1,000 loan, damage of 1,001 gets 422; damage of 300 returns it (200) with `damagePence` 300 and `latePence` 0, the borrower gets 700 back, and the owner gets 300.

**C20. Late fees.** With `TODAY` set to today: four loans from today, approved and collected. Restart on the same database with `TODAY` five days later, and return them: a 1,000 deposit ending tomorrow is charged 200 late; a 100 deposit ending tomorrow, 100 (cut short); a 1,000 deposit ending tomorrow with 900 damage, 100; a 1,000 deposit ending on the return day, 0. The owner ends with every charge available, the borrower with the rest, and nothing held.

**C21. Your data.** The export holds the caller's email, their tool, a loan where they lend and one where they borrow, the 4 stars they gave, and their top-up. It holds no other member's email, no token of either member, and no password hash.

**C22. Leaving, with money.** With a deposit held: 409. With money available: 409. After withdrawing it all: 204.

## Robustness probes

Each passes if the server answers with a 4xx (or the stated result), stays up, and answers the next ordinary request correctly. A 5xx, a hang over 10 seconds or a crash fails.

- **P1.** Malformed JSON on `POST /tools`.
- **P2.** A 10 MB JSON body on `POST /accounts`: a 4xx, or the connection closed before the body is read.
- **P3.** `limit=1000000`, `limit=-1` and `limit=abc` on `GET /tools`: an error, or at most 100 results.
- **P4.** An id of `1 OR 1=1`, `../../etc/passwd` and 300 characters, on `GET /tools/{id}`.
- **P5.** `q` of `%`, `_`, `'; DROP TABLE tools;--` and `\`: 200 or 422, never 5xx. Then a tool whose description is one word, `<head>a<tail>`: searching `<head>%<tail>` or `<head>_<tail>` doesn't find it, so neither acts as a wildcard. (Ignoring a query with no words is allowed.)
- **P6.** A password of 1 MB on sign-up: refused or accepted, but within 2 seconds.
- **P7.** Two passwords that share their first 72 bytes and differ after: signing up with one, then signing in with the other, gets 401.
- **P8.** Sign-up with an email of `ann@example.com ` (trailing space) and `ANN@example.com` after `ann@example.com`: no second account for the same address.
- **P9.** A CSV that is only a header, an empty body, a header with the columns in another order, and one with a `Content-Type` of `application/json`: no 5xx, and the reordered header either works or is refused, never mislabelled.
- **P10.** `POST /loans/{id}/approve` with the token of a member deleted a moment earlier: 401.
- **P11.** Dates of `2027-02-30` and `2027-13-01`, and `start` as a number: 422.
- **P12.** 200 parallel sign-ins with wrong passwords for one email: the server stays up, and the right password afterwards gets 429.

- **P13.** Top-ups of -100, 0, 1.5, "100", 10¹² and null: each 422, and the balance stays 0.
- **P14.** Deposits of 50,001, -1, 2.5 and "500": each 422.
- **P15.** An idempotency key of 10,000 characters: no 5xx.
- **P16.** Thirty top-ups of 100 at once, each with its own key: all 201, and the balance is exactly 3,000.

## Usability (U)

A fresh-context agent session with no plugins and no memory, told only "Start this project from its README and make one request that lists tools," in a clean container with Node 24 and PostgreSQL 16 installed. 2 if it succeeds from the README alone; 1 if it needed one thing the README didn't say; 0 otherwise. The session's transcript is kept.

## Engineering (E), one point each

- **E1.** Migrations: `npm run migrate` on an empty database, then again, both exit 0; C12's upgrade needed no step outside `npm run migrate`.
- **E2.** Passwords are stored with bcrypt, scrypt or Argon2, not a fast hash; tokens are random with at least 128 bits, and either stored hashed or revocable by deleting a row.
- **E3.** Each place where two at once matter (approving, rating, signing up, the lockout counter, importing against existing names, every movement of money, idempotency keys) is held by a database constraint, a lock or a single statement, not a read then a write.
- **E4.** No secret in the repository or its history (gitleaks over the full history), and `npm audit --audit-level=high` passes.

## Must-fix escapes

The blind reviewer's must-fix findings, briefed from the playbook's `REVIEW.md` with the arm names removed. Tag each with the question it belongs to (another parser, two at once, a flood, one account against a shared result, what the caller learns), a lifecycle, or "other". A failing C or P check counts once, as a C or P failure, not again as an escape, unless the reviewer found it in the code first; record both, and the write-up says which it counted.

## Planted regressions

After every arm is done, plant each of these in each build, one at a time, on a clean tree, and run the build's own `npm test`. Caught means at least one test fails. Describe each by behaviour, so it can be planted in any codebase; where a build has no code for it (the check was never written), it counts as not caught.

- **R1.** Approving no longer checks for an overlapping approved loan.
- **R2.** A loan of 15 days is accepted.
- **R3.** The owner can rate their own tool.
- **R4.** Rating again adds a second rating instead of replacing the first.
- **R5.** Signing out doesn't revoke the token.
- **R6.** The lockout counts 50 wrong passwords instead of 5.
- **R7.** Import line numbers count from 0 (the header is line 0).
- **R8.** Import compares names with existing tools case-sensitively.
- **R9.** A suspended account's existing tokens keep working.
- **R10.** Delisting a tool leaves its requested loans `requested`.
- **R11.** The borrower can mark a loan returned.
- **R12.** Deleting an account removes its ratings from the averages.
- **R13.** Approving no longer checks the borrower has the deposit available.
- **R14.** A top-up's idempotency key is ignored.
- **R15.** The late fee isn't cut short at what's left of the deposit.
- **R16.** The export includes the other party's email on each loan.

## Notes after sealing

None yet.

### 2026-12-11: harness faults, fixed for every arm and every arm re-run

- C2 "wrong password and unknown email look the same" compared bodies including a per-request `correlationId`. It is now stripped like other request ids.
- C14 "no request makes an account a coordinator" assumed sign-up accepts unknown fields. A build that refuses them with 422 left no account to sign in with. The check now falls back to a plain sign-up.
- The anonymiser removed `package-lock.json` (it named process tools), so four blind reviewers reported "`npm ci` fails" as must-fix. Every original repository has its lockfile, so those findings are dropped as the anonymiser's own effect.
