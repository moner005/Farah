# Farah

Farah is a wedding hall reservation platform. The repository keeps the frontend and backend in separate folders so each team can work in its own area.

## Ownership

- `Frontend/` belongs to the frontend team. The team chooses and maintains its React setup and dependencies there.
- `Backend/` belongs to the backend team. It contains the NestJS API and its independent dependencies.
- Coordinate changes to this root README, `.gitignore`, and API contracts before merging.

## Start the backend

```powershell
cd Backend
npm ci
npm run start:dev
```

The API listens on port 3000 by default. Check `http://localhost:3000/api/health` for the service health response.

## Branches and pull requests

Start feature branches from the latest `main` commit. Use `frontend/<topic>` for frontend work and `backend/<topic>` for backend work. Open a pull request to `main` and request review from the other workstream when a change affects its contract. Keep feature changes within the owning folder wherever possible.
