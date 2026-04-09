# Moso Real Estate — Architecture Guide

> Updated 2026-03-26

## Architecture

```
                    ┌──────────────┐
                    │  moso-re-fe  │ :3000 (Next.js 15)
                    └──────┬───────┘
                           │ nginx reverse proxy
                    ┌──────▼───────┐
                    │  moso-re-be  │ :8125 (FastAPI)
                    └──────┬───────┘
                           │
                    ┌──────▼───────┐
                    │  PostgreSQL  │ :5432
                    └──────────────┘
```

## Service Reference

| Service | Repo | Framework | Local Port | Purpose |
|---|---|---|---|---|
| **moso-re-be** | moso-re-be | FastAPI | 8125 | Backend API (auth, deals, admin) |
| **moso-re-fe** | moso-re-fe | Next.js 15 | 3000 | Frontend (real estate brokerage UI) |
| **PostgreSQL** | — | PostgreSQL 16 | 5432 | Relational database |

## How to Start

```bash
# 1. Create Docker network (once)
docker network create --driver bridge --scope local ai_network

# 2. Databases
docker compose -f docker-compose-db.yml up -d

# 3. Run migrations
docker compose build moso-re-be && docker compose up -d moso-re-be
docker compose exec moso-re-be alembic upgrade head

# 4. Start all services
docker compose up moso-re-be moso-re-fe --build
```

## Default Login

- **Email:** admin@moso.com
- **Password:** admin123

## Documentation

| Group | Doc | Scope |
|---|---|---|
| [Infrastructure](./01-infrastructure/README.md) | PostgreSQL database | Database setup |
| [Moso Real Estate](./02-moso-real-estate/README.md) | Backend (FastAPI) + Frontend (Next.js 15) | Full platform docs |
