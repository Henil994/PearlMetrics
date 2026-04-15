# PearlMetrics Full-Stack App

Production-ready starter with:

- Backend: Express + TypeScript + Auth + Admin APIs
- Frontend: React + TypeScript Admin Panel
- Database: PostgreSQL (with Docker Compose)

## Features Added

- Admin login and token-based auth
- Protected admin pages:
  - Analytics
  - Alerts (with status update)
  - Map (site markers and risk status)
- Dockerized one-command deployment for frontend + backend + db

## Where To Run Commands

Run all commands from:

`D:\Documents\New project`

## Local Development (without Docker)

1. Install dependencies:

```powershell
npm install
```

2. Create env file:

```powershell
copy backend\.env.example backend\.env
```

3. Start both apps:

```powershell
npm run dev
```

4. Open:

- Frontend: `http://localhost:5173`
- Backend health: `http://localhost:8080/api/v1/health`

## Docker One-Command Run (frontend + backend + db)

```powershell
docker compose up --build
```

Open:

- Frontend: `http://localhost:5173`
- Backend health: `http://localhost:8080/api/v1/health`

Stop containers:

```powershell
docker compose down
```

## Login Credentials (default)

Admin account:

- ID: `ADM-1001`
- Email: `admin@pearlmetrics.local`
- Password: `Admin@123`

Client account:

- ID: `CLT-1001`
- Email: `client@pearlmetrics.local`
- Password: `Client@123`

Change these in:

- `backend/.env` for local
- `docker-compose.yml` for Docker

## API Summary

Public routes:

- `GET /api/v1/health`
- `POST /api/v1/auth/login`
- `GET /api/v1/auth/me` (requires token)

Admin routes (requires bearer token):

- `GET /api/v1/admin/analytics/overview`
- `GET /api/v1/admin/alerts`
- `PATCH /api/v1/admin/alerts/:id`
- `GET /api/v1/admin/map/locations`
- `GET /api/v1/admin/system/snapshot`

## Notes

- Alerts are persisted in PostgreSQL when `DATABASE_URL` is configured.
- If database is not configured, app falls back to in-memory alert data.
