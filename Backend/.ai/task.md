# Backend implementation status

## Sources of truth

- [Product requirements and frontend handoff](../../Frontend/README.md)
- [HTTP API contract](../openapi.yaml)
- [Account data model](../prisma/schema.prisma) and [ordered migrations](../prisma/migrations/)

## Account foundation

- PostgreSQL owns accounts, unique email identifiers, current roles, and account status. Prisma Client is generated at build time.
- Customer registration, sign-in, and profile reads and edits are available under `/api/auth`. Accounts use salted scrypt password hashes and one-hour bearer tokens. Protected requests resolve the current role and active status from PostgreSQL.
- Customer sign-up and operator site-owner provisioning are separate entry points. The site controls role assignment. Hall-owner application and approval belong to a later milestone.
- The existing health endpoint checks the API process. It also responds before the database connection and authentication secrets are configured.

## Verification

- Applied the initial accounts migration to a fresh local PostgreSQL 18.3 database. Prisma reported no schema drift and a second deploy found no pending migration.
- A clean `npm ci --ignore-scripts`, `npm run build`, and `npm run test:e2e` with the isolated PostgreSQL database passed. Eight tests covered HTTP validation, duplicate registration and concurrency, sessions and account suspension, profile updates, and create-only site-owner provisioning.
- `npm run bootstrap:site-owner` created a disposable test owner and returned the existing owner on repeat.
- The compiled server passed `/api/health` without database or JWT configuration. It also passed registration and authenticated profile retrieval with PostgreSQL and the configured frontend origin.
- Implementation and verification are local on `backend/account-foundation`.

## Next backend milestone

Implement hall-owner applications and site-owner review, then add public listings and owner-scoped hall, availability, and service management. Reservations and Sham Cash simulation depend on those boundaries.
