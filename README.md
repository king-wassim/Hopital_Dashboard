# Hospital Platform Monorepo

Monorepo full-stack for hospital operations with tenant-scoped access control and ML risk prediction.

This project is designed to be portfolio-ready with clear architecture, quality gates, and CI.

## Tech Stack

- Frontend: React 19 + Vite + TypeScript
- Backend: NestJS + TypeScript + TypeORM
- Database: PostgreSQL
- ML Inference: Python runtime integrated from API
- Monorepo: npm workspaces

## Monorepo Structure

- `apps/web`: React client application
- `apps/api`: NestJS backend service
- `packages/shared`: shared contracts/types
- `docs`: architecture and engineering docs

## Quick Start (Local)

1. Install dependencies:

```powershell
npm install
```

2. Copy environment file:

```powershell
Copy-Item .env.example .env.local
```

3. Start PostgreSQL and create database `hospital`.
4. Start web + API:

```powershell
npm run dev
```

## Quality Commands

```powershell
npm run lint
npm run typecheck
npm run build
npm run check
npm run format:check
```

## Useful Scripts

- `npm run dev:web`
- `npm run dev:api`
- `npm run build:web`
- `npm run build:api`
- `npm run clean`

## Multi-Tenant Auth (Phase 1)

The backend uses logical multi-tenancy with `hospitalId` carried in JWT.

- Seed hospitals: `HOSP_A`, `HOSP_B`, `HOSP_C`
- Test accounts:
  - `admin.a@hospital.local` / `Passw0rdA!` / `HOSP_A`
  - `admin.b@hospital.local` / `Passw0rdB!` / `HOSP_B`
  - `admin.c@hospital.local` / `Passw0rdC!` / `HOSP_C`

After login, `patients` routes are filtered by JWT `hospitalId`.

## Environment Variables

API (`apps/api`):

- `PORT=3001`
- `DB_HOST=localhost`
- `DB_PORT=5432`
- `DB_USER=postgres`
- `DB_PASSWORD=0000`
- `DB_NAME=hospital`
- `JWT_SECRET=change-this-in-real-env`
- `JWT_EXPIRES_IN_SECONDS=43200`
- `PYTHON_PATH=c:/Users/your-user/Documents/PPP/.venv/Scripts/python.exe` (Windows)

Web (`apps/web`):

- `VITE_API_URL=http://localhost:3001`

## ML Prediction Integration

Exposed endpoints:

- `POST /predictions/risk`
- `GET /predictions/model-info`

Install Python dependencies in the same environment referenced by `PYTHON_PATH`:

```powershell
c:/Users/your-user/Documents/PPP/.venv/Scripts/python.exe -m pip install -r apps/api/src/predictions/ml-artifacts/requirements.txt
```

## Data Consistency Notes

PostgreSQL rows are unordered without `ORDER BY`.

```sql
SELECT "hospitalId", "idPatient", nom, prenom, age
FROM patients
ORDER BY "hospitalId" ASC, "idPatient" ASC;
```

## Patient ID Rule

- Patient ID must be unique within a hospital.
- Example: if `D2JA` exists in `HOSP_A`, creating `D2JA` again in `HOSP_A` is rejected.
- Returned message: `ID D2JA existe deja dans cet hopital (try again).`
- Same ID can exist in a different hospital (for example `HOSP_B`).

## Engineering Docs

- Architecture: `docs/ARCHITECTURE.md`
- Contribution guide: `CONTRIBUTING.md`
- Prediction integration details: `PREDICTION_INTEGRATION.md`
- Python shell setup: `PYTHON_SHELL_SETUP.md`
