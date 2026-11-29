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

Copy `.env.example` to `.env`, set `DATABASE_URL`, and set `JWT_SECRET` to a freshly generated random value of at least 32 bytes before using authentication. PowerShell can generate one with `$env:JWT_SECRET = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))`. Client construction and the database connection are lazy, so the health endpoint remains available without PostgreSQL or `JWT_SECRET`. Nest shutdown hooks disconnect the shared client if it was created. Run `npm run migrate:dev` to apply the checked-in account migration during local development, or `npm run migrate:deploy` to apply migrations in a deployed environment.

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

## Planned domain areas

- Authentication and account roles for customers, hall owners, and the site owner.
- Hall listings, owner-scoped hall management, services, and publication state.
- Availability and booking requests, with one confirmed reservation per hall and date.
- Sham Cash payment integration and reservation payment records. A reservation is confirmed after the required 20% deposit succeeds.
- Owner monthly reports and site-wide administration.

The account foundation uses Prisma 7 with the PostgreSQL driver adapter. Agree on request, response, and error shapes with the frontend team before changing the shared API contract.
