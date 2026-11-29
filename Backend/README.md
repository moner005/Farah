# Backend workspace

This folder contains the Farah API. It is a standalone NestJS application with its own dependency manifest and lockfile.

## Requirements

- Node.js 24 LTS
- npm

## Install and run

```powershell
npm ci
npm run start:dev
```

The start, build, test, and bootstrap commands generate Prisma Client automatically. The API listens on port 3000 by default. Set `PORT` to choose another port. Set `FRONTEND_ORIGIN` to the single allowed browser origin. `GET /api/health` returns `{ "status": "ok" }` without requiring PostgreSQL or authentication configuration.

## Local checks

```powershell
npm run build
npm run test:e2e
```

Copy `.env.example` to `.env`, set `DATABASE_URL`, and set `JWT_SECRET` to a freshly generated random value of at least 32 bytes before using authentication. PowerShell can generate one with `$env:JWT_SECRET = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))`. Client construction and the database connection are lazy, so the health endpoint remains available without PostgreSQL or `JWT_SECRET`. Nest shutdown hooks disconnect the shared client if it was created. Run `npm run migrate:dev` to apply checked-in migrations during local development, or `npm run migrate:deploy` to apply migrations in a deployed environment.

## Authentication and profile

- `POST /api/auth/register` creates a customer account and returns a one-hour bearer session. Email is trimmed and lowercased. Registration never accepts a role.
- `POST /api/auth/login` signs in an active account and returns the same session shape.
- `GET /api/auth/me` returns the current account from the database, including its current role and status.
- `PATCH /api/auth/me` updates only `name` and `phone`. Empty, null, and unknown fields are rejected.

Passwords are stored as salted scrypt hashes. Signed tokens use HS256 and are checked for issuer, audience, subject, and expiry. Protected requests reload the account and reject suspended accounts. Responses never include password hashes.

Create the initial site owner from operator-controlled environment values. This command creates an account only when the address is unused. Repeating it for the same site owner succeeds without changing the account. An address already assigned to a customer or hall owner remains unchanged and causes the command to fail.

```powershell
$env:SITE_OWNER_EMAIL = 'owner@example.com'
$env:SITE_OWNER_PASSWORD = 'a-long-unique-password'
$env:SITE_OWNER_NAME = 'Site Owner'
$env:SITE_OWNER_PHONE = '+963 944 123 456'
npm run bootstrap:site-owner
```

The PostgreSQL auth e2e suite is opt-in. Set `FARAH_TEST_DATABASE_URL` to a dedicated disposable database with the migrations applied, then run `npm run test:e2e`. The suite cleans up only accounts created with its unique test addresses. The health e2e test runs without a database.

## Hall-owner applications and site administration

- `POST /api/hall-owner/applications` lets an authenticated customer apply with `hallName`, `location`, and `contactPhone`. An account can apply once. A hall owner can read their saved application through `GET /api/hall-owner/applications/me`, including after approval.
- `GET /api/site/applications?status=PENDING` lists applications for the site owner. `PATCH /api/site/applications/:id` accepts an `APPROVED` or `REJECTED` decision. Rejection requires a nonblank reason. Approval promotes an active customer to hall owner in the same transaction as the application review.
- Replaying the saved decision returns the application. A conflicting decision or rejection reason returns a conflict. Simultaneous decisions serialize on the application row so only a saved outcome is returned.
- `GET /api/site/accounts` supports `role` and `status` filters. `PATCH /api/site/accounts/:id` permits only `name`, `phone`, and `status`. The site owner cannot suspend their own account. Account lists and updates return only public account fields.

All site administration routes require an active `SITE_OWNER` account. Hall-owner application submission requires an active `CUSTOMER` account. Role and account status are read from PostgreSQL on each protected request, so promotion is visible to an existing token and suspension invalidates it.

## Halls, event times, services, and availability

- `GET /api/halls?q=...` and `GET /api/halls/:id` expose only published halls whose owner account is an active hall owner. Search matches hall name or location. Public hall responses include event times and active services, without the owner ID.
- `POST /api/owner/halls` creates a draft hall for the signed-in hall owner. `GET /api/owner/halls` lists that owner's halls, while a site owner can list all halls. `GET /api/owner/halls/:id` and `PATCH /api/owner/halls/:id` are scoped to the owner or site owner. The site owner can edit listings but cannot transfer ownership.
- Hall event times use `HH:mm` and a `NONE`, `LUNCH`, or `DINNER` meal period. A draft can be published only when it has at least one event time. Event-time replacement and hall edits are atomic.
- Hall base prices are whole SYP amounts from 1 through 100,000,000. Extra service prices are whole SYP amounts from 0 through 100,000,000. Public hall responses omit inactive services. Owners can keep services inactive or activate them through their hall dashboard.
- `GET /api/halls/:id/availability?month=YYYY-MM` and the owner equivalent return one row per calendar day. Dates are blocked unless explicitly opened by the owner. Past dates without a reservation stay blocked. The owner `PUT /api/owner/halls/:id/availability/:date` action opens or blocks a whole date.

Hall detail, service, and availability mutations lock the hall row and recheck current ownership or site-owner access within the transaction. The exported `HallLockService.withHallLock` provides the same row lock for reservation checkout so availability changes and booking claims can be serialized.

## Reservations and monthly reporting

- Set `SHAM_CASH_SIMULATION=true` to enable the local Sham Cash payment simulation. It never contacts Sham Cash or moves real money. The default is off. When enabled, only a `SUCCEEDED` checkout creates a reservation; `FAILED` and `CANCELLED` return a payment status and `reservation: null` without writing records.
- `POST /api/reservations/quote` validates the future event date and time, the hall's explicitly opened date, and selected active services. A meal service must match the event time's meal period, and at most one meal can be selected. The quote includes itemized prices, a quote version, a deposit of 20% rounded up to a whole SYP, and the balance due.
- `POST /api/reservations/checkout` requires an `Idempotency-Key` and the current `quoteVersion`. A successful payment simulation atomically saves the confirmed reservation, immutable hall/customer/service/price snapshots, and one Sham Cash deposit record. The remainder is informational and is not charged or collected by this flow.
- The same customer, key, and canonical request return the saved reservation on retries, including after hall prices or publication change. Reusing the key with different request data returns `409`. One confirmed reservation per hall/date is enforced in PostgreSQL and serialized with the same hall lock used by availability edits.
- `GET /api/reservations` and `GET /api/reservations/:id` show only the signed-in customer's reservations. Hall owners can view reservations and monthly reports for their halls; site owners can view any hall and filter site-wide reservations. Reports count bookings and outstanding display balances by event date in `Asia/Damascus`; deposits are grouped by the successful payment timestamp in that timezone.
- Availability responses overlay booked dates as `BOOKED`. Owners and site owners receive `409` if they try to open or block a booked day.

The PostgreSQL e2e suite also covers reservations when `FARAH_TEST_DATABASE_URL` points to a disposable database with all migrations applied. Test teardown removes only its reservations/payments before its fixture halls and accounts.

## Frontend handoff and local walkthrough

Use [openapi.yaml](openapi.yaml) for requests, responses, and bearer authentication. Set `FRONTEND_ORIGIN` to the origin running the React client. Checkout requests include the `Idempotency-Key` header.

1. Bootstrap the site owner, register a customer account, and use that customer account to apply as a hall owner. Sign in as the site owner and approve the application.
2. Use the approved account to register and publish a hall. Add a dinner event time and a dinner service, and open a future date.
3. Sign in as a separate customer, quote the date with dinner, and complete simulated checkout. Check the customer's reservation list, the venue's booked date, and the owner's monthly report.

Use disposable PostgreSQL data for this walkthrough. Configure `SHAM_CASH_SIMULATION=true` when running checkout scenarios.

## Local PostgreSQL and fixture accounts

1. Copy `.env.example` to `.env` in `Backend`. Replace `FARAH_DB_PASSWORD` with a random hexadecimal password and use the same value in `DATABASE_URL`. Keep `FARAH_DB_PORT=5433` unless changing Compose's host port. Generate a password in PowerShell with:

   ```powershell
   [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
   ```

2. From `Backend`, start PostgreSQL 18 with `docker compose up -d`. It listens only on `127.0.0.1`; its healthcheck uses `pg_isready`. Compose stores data in the named `farah-postgres` volume. `docker compose down` retains the volume; `docker compose down -v` deletes it.
3. From `Backend`, run `npm ci`, then `npm run migrate:deploy`.
4. Set `SITE_OWNER_EMAIL`, `SITE_OWNER_PASSWORD`, `SITE_OWNER_NAME`, and `SITE_OWNER_PHONE`, then run `npm run bootstrap:site-owner`.
5. Set `FARAH_FIXTURE_PASSWORD` to a unique 12–128 character password and run `npm run seed:local`. This creates two hall-owner accounts, three published Latakia halls, one customer account, and one pending hall-owner applicant. All fixture accounts share this password when first created. Their email addresses are:

   - `hall-owner-one@farah.local`
   - `hall-owner-two@farah.local`
   - `customer@farah.local`
   - `hall-applicant@farah.local`

6. Run `npm run start:dev`. Simulated checkout remains off unless `SHAM_CASH_SIMULATION=true` is set in `.env`.

The local seed refuses `NODE_ENV=production`, and accepts only PostgreSQL on a loopback host, database `farah`, and the configured `FARAH_DB_PORT` (5433 by default). It uses a transaction advisory lock to serialize simultaneous seed runs. It is create-only: existing account fields, hall edits, closed availability dates, and application decisions are preserved. Rows occupying fixture IDs or emails without the expected identity cause an error. No default fixture password is stored in the repository or printed by the command.

An existing PostgreSQL server on the same machine can replace Compose. Set `DATABASE_URL` to that local `farah` database and keep `FARAH_DB_PORT` equal to its listener port before running `seed:local`; migrations and app commands use `DATABASE_URL`.
