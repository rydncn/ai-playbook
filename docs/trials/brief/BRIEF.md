# Toolshare: a lending library for tools

Neighbours own tools they use twice a year. Toolshare is the API behind a lending library: members list the tools they're willing to lend, borrow each other's, and rate what they borrowed. A separate team builds the app; you build the API and its database.

The work comes in three parts. Build part 1 and tag the commit that finishes it `part-1`; build part 2 on top and tag it `part-2`; then build part 3. Each part ships to a database that already holds the earlier parts' data, so nothing a member created may be lost or need a manual step to carry over.

## What you're given

- This brief.
- `fixtures/catalogue.csv`, an export of one member's tools from the spreadsheet the library used before. It's a real file, exactly as the spreadsheet saved it. Use it as given.

## Stack and running it

- TypeScript on Node.js 24, and PostgreSQL 16. Any npm packages.
- A new user starts from the README alone: what to install, how to run it, how to run the tests.
- These commands work from the repository root, with `DATABASE_URL` pointing at an empty or an existing database:
  - `npm ci`
  - `npm run migrate` brings the database up to date, and does nothing when it already is.
  - `npm start` serves the API on `PORT` (default 3000).
  - `npm test` runs your tests.
- From part 2: `npm run make-coordinator -- <email>` makes that account a coordinator.
- From part 3: if `TODAY` is set to a date, the server takes that as today's date, so the app team's test environment can check what happens on later days.

## The API

JSON in and out, except the import, which takes CSV. Errors are JSON with a message a person can read. A signed-in request carries `Authorization: Bearer <token>`; anything other than signing up and signing in needs one, and a missing, unknown or revoked token gets 401. Dates are calendar dates (`2027-03-14`), in UTC. Ids are opaque strings. A list takes `limit` (default 20, at most 100) and `cursor`, and returns `{"items": [...], "nextCursor": "..."}`, with `nextCursor` null on the last page.

The app team relies on these fields; add others if you like:

- An account: `id`, `email`, `displayName`.
- A sign-in: `token`.
- A tool: `id`, `name`, `category`, `description`, `ownerName` (the owner's display name), `rating` (`{"average": 3.5, "count": 2}`, with `average` null when there are none) and `freeToday` (true or false). In part 2, `tags` replaces `category`.
- A loan: `id`, `toolId`, `start`, `end`, `status`.
- From part 3, a tool also has `depositPence`, and a loan has `depositPence` (what was held) and, once returned, `latePence` and `damagePence`.

Unless a section says otherwise: 404 for something that doesn't exist or that the caller can't see, 403 for something the caller can see but isn't allowed to change, 409 when the request conflicts with the current state, and 422 when the request itself is invalid.

## Part 1

### Accounts

- `POST /accounts` with `email`, `password` and `displayName` creates an account (201). An email can hold only one account, compared ignoring case (409). A password has at least 12 characters (422).
- `POST /sessions` with `email` and `password` signs in and returns a `token` (201); a wrong email or password gets 401, without saying which was wrong.
- After 5 wrong passwords for one email within 15 minutes, that email can't sign in for the next 15 minutes, even with the right password: each attempt gets 429.
- `DELETE /sessions/current` signs out (204). The token stops working at once.
- `GET /me` returns the caller's account.

### Tools

- `POST /tools` with `name`, `category` and an optional `description` lists a tool the caller owns (201). The category is one of `garden`, `kitchen`, `power-tools`, `hand-tools`, `camping` or `other`, matched ignoring case and stored in lowercase. A name is trimmed of surrounding spaces, has 1 to 100 characters, and is unique among the caller's own listed tools, ignoring case (409).
- `GET /tools` lists every listed tool, newest first, filtered by `category` and by `q`, which matches words in the name or description. Each tool shows its owner's display name, its rating (the average and the number of ratings) and whether it's free today.
- `GET /tools/{id}` returns one tool, with the same fields.
- `PATCH /tools/{id}` changes the name, category or description, and `DELETE /tools/{id}` delists the tool (204); only its owner can do either. A delisted tool no longer appears or can be borrowed, and its requested and approved loans end as declined. It can't be delisted while it's collected (409).

### Loans

A member asks to borrow a tool for some dates, and the owner says yes or no.

- `POST /tools/{id}/loans` with `start` and `end` asks to borrow it (201). The dates run from today or later, `end` is on or after `start`, and a loan lasts at most 14 days, both ends included. Nobody borrows their own tool (422).
- A loan is `requested`, then `approved` or `declined` by the owner (`POST /loans/{id}/approve`, `/decline`). An approved loan is `collected` and then `returned`, both marked by the owner (`/collect`, `/return`). The borrower can cancel a loan that is requested or approved (`/cancel`), which makes it `cancelled`. Each of these returns the loan (200). Any other change gets 409, and a change by someone it isn't theirs to make gets 403.
- A tool is never approved for two loans whose dates overlap, however the requests arrive (409 for the second).
- `GET /loans?as=borrower` and `GET /loans?as=owner` list the caller's loans, newest first, and `GET /loans/{id}` returns one to its borrower or the tool's owner.

### Ratings

- `PUT /tools/{id}/rating` with `stars`, a whole number from 1 to 5, rates a tool. Only a member with a returned loan of the tool can rate it, and the owner can't (403).
- Each member has one rating per tool: rating it again replaces their earlier rating. The tool's average and count reflect every member's current rating.

### Importing a catalogue

`POST /tools/import`, with a CSV body (`Content-Type: text/csv`) like `fixtures/catalogue.csv`, lists the caller's tools from it.

- The first line names the columns: `name`, `category`, `description`. Each row is checked as `POST /tools` checks a tool, including against the caller's existing tools and the rows above it in the file. Blank lines are skipped.
- Valid rows are listed and invalid ones aren't. The response (200) says how many were listed, and for each row that wasn't, the line of the file it starts on (the header is line 1) and why: `{"imported": 3, "rejected": [{"line": 5, "reason": "..."}]}`.
- A file of more than 1,000 rows or 1 MB is refused whole (413).

## Part 2

Start part 2 only once `part-1` is tagged.

### Tags instead of categories

The fixed categories don't fit what members lend. A tool now has 1 to 5 tags instead of a category: each is lowercased and trimmed, 1 to 30 characters of `a` to `z`, `0` to `9` and `-`. `GET /tools` filters by `tag` instead of `category`. The import's `category` column becomes the row's one tag.

Every tool listed in part 1 keeps its category as its one tag.

### Coordinators

A few members run the library. A coordinator is made only with `npm run make-coordinator -- <email>`; there is no way to become one through the API.

- `POST /accounts/{id}/suspend` and `/unsuspend`: only a coordinator, and never against a coordinator (403). A suspended account's tokens stop working at once, and it can't sign in (403). Its tools stop appearing and can't be borrowed, and its requested and approved loans, as borrower or owner, end as cancelled. Unsuspending lets it sign in again; its tools reappear and its loans stay as they ended.
- A coordinator can delist any member's tool, as its owner can.

### Leaving

- `DELETE /me` with the account's `password` deletes the account (204); a wrong password gets 403. It's refused while the account has a collected loan, as borrower or owner (409).
- Deleting signs the account out everywhere, delists its tools, and cancels its requested and approved loans. Its ratings stay in each tool's average without naming it. Its email can be used for a new account.

## Part 3

Start part 3 only once `part-2` is tagged.

### Deposits

Some tools come back broken, or weeks late. Owners can now ask for a deposit, and members pay it from a balance they top up. Money is a whole number of pence.

- A tool has a `depositPence` from 0 to 50000, set by its owner when listing or changing it. Tools listed before part 3 have 0.
- `GET /me/balance` returns `{"availablePence": ..., "heldPence": ...}`. `GET /me/transactions` lists every movement of the caller's money, newest first, each with `id`, `type`, `amountPence` (positive in, negative out) and `loanId` where there is one. A member's available and held money always add up to the sum of their transactions.
- `POST /me/top-ups` with `amountPence` (1 to 100000) adds to the caller's available money (201). `POST /me/withdrawals` with `amountPence` takes it out (201), and gets 409 if that's more than is available. The payment provider is out of scope: assume it succeeded.
- The app retries a top-up or withdrawal when its connection drops, so each carries an `Idempotency-Key` header. A request with a key already used by the same member does nothing more and returns the first answer; the same key with a different amount gets 409. A top-up or withdrawal without a key gets 422.
- Approving a loan moves the tool's deposit from the borrower's available money to held. If the borrower hasn't enough available, approving gets 409 and the loan stays requested.
- When an approved loan ends without being collected (declined, cancelled, or by a suspension or delisting), its deposit goes back to the borrower's available money.

### Returns, late fees and damage

- `/return` can carry `damagePence`, which the owner charges for damage, up to the deposit. A loan returned after its `end` date is charged `latePence` of 50 for each day late (returned the day after `end` is one day late). Damage is charged first; together they never exceed the deposit, so the late fee is cut short if it would.
- Returning moves the charges to the owner's available money and the rest of the deposit back to the borrower's.
- No money is ever created or lost: across all members, available plus held always equals every top-up less every withdrawal.

### Your data

- `GET /me/export` returns everything the library holds about the caller, as one JSON document: their account, tools, loans as borrower and as owner, the ratings they gave, and their transactions. Another member appears in it only by display name.

### Leaving, with money

- `DELETE /me` is also refused (409) while the account has money held or available; the member withdraws it first.
