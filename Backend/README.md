# Backend workspace

This folder contains the Farah API. It is a standalone NestJS application with its own dependency manifest and lockfile.

## Requirements

- Node.js 20 or newer
- npm

## Install and run

```powershell
npm ci
npm run start:dev
```

The API listens on port 3000 by default. Set `PORT` to choose another port. `GET /api/health` returns `{ "status": "ok" }` and checks that the application process responds.

## Local checks

```powershell
npm run build
npm run test:e2e
```

## Planned domain areas

- Authentication and account roles for customers, hall owners, and the site owner.
- Hall listings, owner-scoped hall management, services, and publication state.
- Availability and booking requests, with one confirmed reservation per hall and date.
- Sham Cash payment integration and reservation payment records. A reservation is confirmed after the required 20% deposit succeeds.
- Owner monthly reports and site-wide administration.

Add Prisma and PostgreSQL with the first feature that persists domain data. Keep database schema and migrations here under `prisma/` when introduced. Agree on request, response, and error shapes with the frontend team before changing the shared API contract.
