# Backend implementation status

## Sources of truth

- [Product requirements and frontend handoff](../../Frontend/README.md)
- [HTTP API contract](../openapi.yaml)
- [Account data model](../prisma/schema.prisma) and [ordered migrations](../prisma/migrations/)

## Account foundation

- PostgreSQL owns accounts, unique email identifiers, current roles, and account status. Prisma Client is generated at build time.
- Customer registration, sign-in, and profile reads and edits are available under `/api/auth`. Accounts use salted scrypt password hashes and one-hour bearer tokens. Protected requests resolve the current role and active status from PostgreSQL.
- Customer sign-up and operator site-owner provisioning are separate entry points. The site controls role assignment through the hall-owner approval workflow below.
- The existing health endpoint checks the API process. It also responds before the database connection and authentication secrets are configured.

## Verification

- Applied the initial accounts migration to a fresh local PostgreSQL 18.3 database. Prisma reported no schema drift and a second deploy found no pending migration.
- A clean `npm ci --ignore-scripts`, `npm run build`, and `npm run test:e2e` with the isolated PostgreSQL database passed. Eight tests covered HTTP validation, duplicate registration and concurrency, sessions and account suspension, profile updates, and create-only site-owner provisioning.
- `npm run bootstrap:site-owner` created a disposable test owner and returned the existing owner on repeat.
- The compiled server passed `/api/health` without database or JWT configuration. It also passed registration and authenticated profile retrieval with PostgreSQL and the configured frontend origin.
- Implementation and verification are local on `backend/account-foundation`.

## MVP milestones on `backend/mvp`

1. **Administration** — accepted. The site owner reviews applications and manages accounts. An approval and its account promotion commit atomically. Reapplying the account and application migrations to a fresh PostgreSQL database matched the schema, and the five administration e2e tests passed.
2. **Hall catalog** — accepted. Approved hall owners manage their own halls, services, event times, and whole-day availability. The site owner can manage any hall. The public catalog reads published halls of active hall owners. The hall migration matched PostgreSQL, and all four hall e2e tests passed against a fresh database.
3. **Reservations and reports** — accepted. PostgreSQL enforces one confirmed reservation per hall and date. A successful simulated deposit and its reservation commit together. Checkout replays committed successes by customer and idempotency key. Reservation snapshots preserve accepted prices and balances, and reports use one PostgreSQL snapshot with Latakia calendar boundaries.

All four migrations applied from a fresh PostgreSQL 18.3 database and Prisma reported no schema drift. After generating Prisma Client, `npm --ignore-scripts run build` and `npm --ignore-scripts run test:e2e` passed with the isolated database, covering five suites and 21 tests.

The compiled server also passed a local HTTP flow on a separate freshly migrated database. A site owner approved a hall owner, the owner published a hall and opened a date, and a customer quoted dinner, handled a failed checkout, confirmed a simulated deposit, and replayed the confirmation. The booked calendar, history, report, and browser checkout preflight matched the API contract.

The React `frontend/setup` revision `ea6f780` built successfully. Its real API client passed health, registration, sign-in, and session verification through Vite's proxy against the compiled NestJS server and PostgreSQL. An existing session also saw the hall-owner role after site-owner approval. The public halls endpoint responded through the same proxy.

Implementation and verification are local on `backend/mvp`. The frontend team is connecting hall and checkout screens. Full browser checkout and deployment are pending.

## Persistent local backend

- `compose.yaml` provides PostgreSQL 18 on `127.0.0.1:5433` with a named data volume and a TCP health check. Each checkout uses its own ignored `.env` for database, JWT, and fixture credentials.
- `npm run seed:local` creates three Latakia halls, two hall owners, a customer, and a pending hall-owner application. The operator command limits the database target to the documented local configuration. Repeat runs preserve saved edits, blocked dates, and application decisions.
- Applied four migrations and bootstrapped a site owner. All 21 HTTP end-to-end tests passed in the separate `farah_e2e` database. The backend build and documented seed command passed.
- Verified the production and connection-override guards, simultaneous seed retries, preserved an edited event time and blocked date, and confirmed a sample reservation through the API. Recreated the database container with its named volume and verified the same booking, three halls, and current migrations.
- The backend branch is ready for the frontend merge after Laith finishes. Full browser sign-off and deployment remain separate milestones.
