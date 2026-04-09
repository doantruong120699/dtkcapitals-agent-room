# 02 — Moso Real Estate

A real estate brokerage management platform — the central operating system for managing transactions, documents, deadlines, contacts, and commissions.

---

## Architecture

```
                    ┌──────────────┐
                    │  moso-re-fe  │ :3000 (Next.js 15)
                    └──────┬───────┘
                           │ nginx → /api/v1/*
                    ┌──────▼───────┐
                    │  moso-re-be  │ :8125 (FastAPI)
                    └──────┬───────┘
                           │
                    ┌──────▼───────┐
                    │  PostgreSQL  │ :5432
                    └──────────────┘
```

---

## Platform Modules

| # | Module | Status | Description |
|---|--------|--------|-------------|
| 0 | **Auth & RBAC** | **Implemented** | 5 roles (SUPER_ADMIN/ADMIN/BROKER/TC/AGENT), JWT auth, data scoping, PermissionGate |
| 1 | **Transaction & Pipeline Management** | Implemented (with drag-drop) | Transaction pipeline board with drag-drop stage transitions, stage enforcement, checklists, contingencies, audit trail |
| 2 | Document Management & Compliance | Planned | Centralized docs, state-specific requirements |
| 3 | Commission Splits & Math | **Implemented** | Commission model CRUD (percentage, cap, flat fee), MLS lookup UI in transaction creation |
| 4 | Vendor Integrations (MLS, Escrow) | **Implemented** | MLS property lookup integrated into transaction creation form |
| 5 | Contact & CRM | **Implemented** | Shared contact database linked to transactions |
| 6 | Agent Onboarding | Planned | Structured onboarding with license/insurance collection |
| 7 | **Multi-State Configuration** | **Implemented** | State-specific checklist templates (CA/TX/FL/NY/AZ), due date tracking per item |
| 8 | **Reporting & Dashboards** | **Implemented** | Broker dashboard (pipeline stats, agent performance), agent dashboard (own transaction stats) |

## Authentication & RBAC

### Roles

| Role | Description | Data Scope |
|------|-------------|------------|
| `SUPER_ADMIN` | System super administrator | All data, bypasses all role checks |
| `ADMIN` | Brokerage administrator | All data, full config access |
| `BROKER` | Office manager | All data within office(s), read-only config |
| `TC` | Transaction Coordinator | Assigned transactions only, all contacts |
| `AGENT` | Licensed real estate agent | Own transactions and contacts only |

### Permission Matrix

| Endpoint Group | AGENT | TC | BROKER | ADMIN | SUPER_ADMIN |
|---------------|-------|-----|--------|-------|-------------|
| Own transactions | R/W | — | — | — | — |
| Assigned transactions | — | R/W | — | — | — |
| All transactions | — | — | R/W | R/W | R/W |
| Own contacts | R/W | — | — | — | — |
| All contacts | — | R/W | R/W | R/W | R/W |
| Document verify/reject | — | — | R/W | R/W | R/W |
| Onboarding management | — | — | R/W | R/W | R/W |
| Admin settings | — | — | Read | R/W | R/W |
| MLS/Escrow lookup | R | R | R | R | R |

### Auth Flow

1. `POST /api/v1/auth/login` → JWT access token (1 day) + refresh token (30 days)
2. JWT payload includes: `sub` (user_id), `email`, `role`, `token_type`
3. All business endpoints require `Authorization: Bearer <token>`
4. 401 → token expired/invalid, 403 → role not authorized
5. Frontend: 401 interceptor clears tokens + redirects to `/login`

### Seed Users

| Email | Password | Role |
|-------|----------|------|
| admin@moso.com | admin123 | SUPER_ADMIN |
| broker@moso.com | admin123 | BROKER |
| agent@moso.com | admin123 | AGENT |
| tc@moso.com | admin123 | TC |

---

## Transaction Flow (6 stages)

```
New → Under Contract → Contingency → Pending Close → Closed
                                                      ↘ Cancelled (from any stage)
```

Each stage has:
- Auto-generated checklist items (from state-specific templates, with optional due date offsets)
- Prerequisite validation before advancing
- Full audit trail logging
- Due dates on checklist items (calculated from transaction close date + `due_date_offset_days`)
- Multi-state template support: templates scoped by `state_code` (CA, TX, FL, NY, AZ) or global (`null`)

## Configurable Business Decisions

| Setting | Default | Configurable |
|---------|---------|-------------|
| Commission model | 70/30 percentage split | Yes — supports cap, flat fee |
| Missing doc behavior | Warn | Yes — can be set to block |
| Contact visibility | Private per agent | Yes — can be shared |
| Launch states | California | Yes — multi-state ready |
| E-signature | Not in v1 | Placeholder |
| Multi-brokerage | Single | Data model supports multi |
| Agent self-registration | Admin-only | Yes |

---

## Backend: moso-re-be

**Repo:** `moso-re-be/`
**Framework:** FastAPI (Python >=3.11)
**Database:** PostgreSQL (SQLAlchemy + Alembic)
**Auth:** JWT (access token 1 day, refresh token 30 days)
**Port:** 8125 (external) → 8000 (internal)

### Tech Stack

| Category | Library |
|----------|---------|
| Framework | FastAPI >=0.115 |
| ORM | SQLAlchemy + Alembic >=1.14 |
| Auth | python-jose (JWT) + bcrypt |
| Validation | Pydantic + Pydantic-settings |
| Database | PostgreSQL (psycopg2-binary) |
| HTTP Client | httpx |

### API Endpoints

**Auth:**

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `GET` | `/` | None | Health check |
| `POST` | `/api/v1/auth/login` | None | Login → returns token + user info (sets last_login) |
| `POST` | `/api/v1/auth/token/refresh` | None | Refresh access token |
| `GET` | `/api/v1/auth/me` | JWT | Get current user profile (id, email, name, role, status) |

**Transactions:**

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `GET` | `/api/v1/transactions/board` | Pipeline board (transactions grouped by stage) |
| `GET` | `/api/v1/transactions/stats` | Pipeline statistics |
| `GET` | `/api/v1/transactions` | List transactions (paginated, filterable) |
| `POST` | `/api/v1/transactions` | Create new transaction |
| `GET` | `/api/v1/transactions/{id}` | Transaction detail (with parties, checklist, contingencies, audit) |
| `PATCH` | `/api/v1/transactions/{id}` | Update transaction |
| `POST` | `/api/v1/transactions/{id}/advance` | Advance transaction stage |
| `PATCH` | `/api/v1/transactions/{id}/stage` | Set transaction stage directly (supports backward transitions) |
| `POST` | `/api/v1/transactions/{id}/cancel` | Cancel transaction |
| `GET/POST/DELETE` | `/api/v1/transactions/{id}/parties/*` | Manage transaction parties |
| `GET/POST/DELETE` | `/api/v1/transactions/{id}/checklist/*` | Manage checklist items |
| `POST` | `/api/v1/transactions/{id}/checklist/{cid}/toggle` | Toggle checklist completion |
| `GET/POST/PATCH/DELETE` | `/api/v1/transactions/{id}/contingencies/*` | Manage contingencies |
| `GET` | `/api/v1/transactions/{id}/audit` | Audit trail (paginated) |

**Dashboard:**

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `GET` | `/api/v1/dashboard/broker` | JWT (BROKER/ADMIN/SUPER_ADMIN) | Broker dashboard: pipeline stats, agent performance, transaction counts by stage |
| `GET` | `/api/v1/dashboard/agent` | JWT | Agent dashboard: own transaction stats, checklist due dates |

**Admin:**

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `GET/POST/PATCH/DELETE` | `/api/v1/admin/checklist-templates/*` | Manage checklist templates (supports `state_code`, `due_date_offset_days`) |
| `GET/POST/PATCH/DELETE` | `/api/v1/admin/commission-models/*` | Manage commission models (percentage split, cap, flat fee) |
| `GET/PATCH` | `/api/v1/admin/brokerage-settings/*` | Manage brokerage settings |

**MLS:**

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `GET` | `/api/v1/mls/lookup` | JWT | Look up MLS property by address or MLS number — pre-fills transaction creation form |

**Contacts:**

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `GET` | `/api/v1/contacts` | JWT | List contacts (paginated, filterable by type/search) |
| `POST` | `/api/v1/contacts` | JWT | Create new contact |
| `GET` | `/api/v1/contacts/stats` | JWT | Contact stats by type |
| `GET` | `/api/v1/contacts/{id}` | JWT | Contact detail (with phones, emails) |
| `PATCH` | `/api/v1/contacts/{id}` | JWT | Update contact |
| `DELETE` | `/api/v1/contacts/{id}` | JWT | Soft-delete contact (is_archived=true) |
| `POST/DELETE` | `/api/v1/contacts/{id}/phones` | JWT | Add/remove contact phone |
| `POST/DELETE` | `/api/v1/contacts/{id}/emails` | JWT | Add/remove contact email |

Contact types (uppercase enum): `CLIENT`, `VENDOR`, `LENDER`, `ESCROW_OFFICER`, `TITLE_OFFICER`, `CO_OP_AGENT`, `OTHER`

**Notifications:**

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `GET` | `/api/v1/notifications` | JWT | List notifications for current user (paginated) |
| `GET` | `/api/v1/notifications/unread-count` | JWT | Count of unread notifications |
| `POST` | `/api/v1/notifications/{id}/read` | JWT | Mark notification as read |
| `POST` | `/api/v1/notifications/read-all` | JWT | Mark all notifications as read |
| `GET` | `/api/v1/notifications/preferences` | JWT | Get user notification preferences |
| `PATCH` | `/api/v1/notifications/preferences` | JWT | Update user notification preferences |

Notification event types: `transaction_created`, `stage_changed`, `document_uploaded`, `task_due`, `task_overdue`, `transaction_cancelled`, `contingency_approaching`

### Project Structure (DDD)

```
moso-re-be/
├── main.py                     # FastAPI entry point
├── pyproject.toml               # Dependencies
├── alembic.ini                  # Migration config
└── src/
    ├── core/                    # Config, database, security, exceptions, logger
    │   ├── config.py            # Pydantic BaseSettings
    │   ├── database.py          # SQLAlchemy engine + session + Base.to_dict()
    │   ├── security.py          # JWT + bcrypt + UserToken (with email, role)
    │   ├── permissions.py       # require_role(), require_admin() dependencies
    │   ├── exceptions.py        # Error handlers → HTTP status mapping
    │   └── schemas.py           # ApiBaseResponse, PageableResponse
    ├── domains/
    │   ├── auth/                # Authentication + RBAC domain
    │   │   ├── models.py        # User model (with UserRole, UserStatus enums)
    │   │   ├── schemas.py       # LoginRequest, Tokens, UserResponse
    │   │   ├── repository.py    # AuthRepository
    │   │   ├── domain_service.py # Auth business logic
    │   │   ├── service.py       # Auth orchestration
    │   │   ├── deps.py          # DI wiring
    │   │   └── router.py        # Auth routes
    │   ├── transactions/        # Transaction pipeline domain
    │   │   ├── models.py        # 8 SQLAlchemy models + 7 enums
    │   │   ├── schemas.py       # 13 request + 14 response schemas
    │   │   ├── repository.py    # 8 repository classes
    │   │   ├── domain_service.py # Stage transitions, business days, commission calc
    │   │   ├── service.py       # Transaction orchestration (CRUD, parties, checklist, etc.)
    │   │   ├── deps.py          # DI wiring
    │   │   └── router.py        # Transaction + Admin routes
    │   ├── contacts/            # Contact & CRM domain
    │   │   ├── models.py        # Contact, ContactPhone, ContactEmail models + ContactType enum
    │   │   ├── schemas.py       # ContactCreate/Update/Response, phone/email schemas
    │   │   ├── repository.py    # ContactRepository (CRUD + soft-delete + stats)
    │   │   ├── service.py       # Contact orchestration
    │   │   ├── deps.py          # DI wiring
    │   │   └── router.py        # Contact routes (/api/v1/contacts)
    │   └── notifications/       # Notification System domain
    │       ├── models.py        # Notification, NotificationPreference models + event enums
    │       ├── schemas.py       # NotificationResponse, PreferencesUpdate schemas
    │       ├── repository.py    # NotificationRepository (CRUD + preferences)
    │       ├── email_service.py # Email delivery via SMTP (Jinja2 HTML templates)
    │       ├── service.py       # Notification orchestration + event triggers
    │       ├── deps.py          # DI wiring
    │       ├── router.py        # Notification routes (/api/v1/notifications)
    │       └── templates/       # HTML email templates (base + per-event-type)
    └── migrations/
        └── versions/
            ├── 001_tx_pipeline_tables.py  # User + all transaction tables + seed data
            ├── 006_contact_database.py    # contact, contact_phone, contact_email tables
            ├── 007_notification_system.py # notification + notification_preference tables
            ├── 008_multi_state_due_dates.py  # state_code on templates, due_date on checklist items, broker dashboard endpoint
            └── 010_rename_deals_to_transactions.py  # rename deals → transactions (DB tables, API routes)
```

### Configuration

| Variable | Default | Purpose |
|----------|---------|---------|
| `POSTGRES_HOST` | localhost | Database host |
| `POSTGRES_PORT` | 5432 | Database port |
| `POSTGRES_DB` | moso_re | Database name |
| `POSTGRES_USER` | postgres | Database user |
| `POSTGRES_PASSWORD` | postgres | Database password |
| `JWT_SECRET_KEY` | (required) | JWT signing key |
| `JWT_ALGORITHM` | HS256 | JWT algorithm |
| `SMTP_HOST` | localhost | SMTP server host for email notifications |
| `SMTP_PORT` | 587 | SMTP server port |
| `SMTP_USER` | (optional) | SMTP auth username |
| `SMTP_PASSWORD` | (optional) | SMTP auth password |`
| `SMTP_FROM_EMAIL` | noreply@moso.com | From address for notification emails |

---

## Frontend: moso-re-fe

**Repo:** `moso-re-fe/`
**Framework:** Next.js 15 (App Router, standalone output)
**UI:** Mantine UI v8 + Tailwind CSS
**Port:** 3000 (external) → 80 (internal via nginx)

### Tech Stack

| Category | Library |
|----------|---------|
| Framework | Next.js 15.5 (App Router) |
| Language | TypeScript ~5.9 |
| UI | Mantine UI ^8.3 + Tailwind CSS ^3.4 |
| Data Fetching | TanStack Query ^5.90 + Axios |
| State | Zustand ^5.0 (persisted) |
| Forms | React Hook Form ^7.71 + Zod + Mantine Form |
| i18n | next-intl 4.8 (English, Vietnamese) |
| Icons | Tabler Icons ^3.36 |

### Pages & Routes

**Public Routes:**

| Route | Purpose |
|-------|---------|
| `/login` | User authentication |

**Private Routes (auth required):**

| Route | Purpose | Role Restriction |
|-------|---------|-----------------|
| `/dashboard` | Transaction pipeline stats overview | All |
| `/transactions` | Pipeline board (kanban view by stage) | All |
| `/transactions/[id]` | Transaction detail (overview, parties, checklist, contingencies, audit) | All (data scoped) |
| `/transactions/settings` | Admin: checklist templates, commission models, brokerage settings | ADMIN, SUPER_ADMIN |
| `/commissions` | Commission tracking | All |
| `/contacts` | Contact database | All (data scoped) |
| `/onboarding` | Agent onboarding management | ADMIN, BROKER, SUPER_ADMIN |
| `/settings/notifications` | Notification preferences (email opt-in/out per event type) | All |

### Project Structure

```
src/
├── app/[locale]/
│   ├── (public)/              # Login
│   └── (private)/             # Protected routes with PrivateShell
│       ├── dashboard/         # Pipeline stats dashboard
│       ├── transactions/      # Pipeline board, transaction detail, settings
│       └── contacts/          # Contact list + detail pages
│           ├── page.tsx       # Contact list (search, filter, pagination)
│           └── [id]/          # Contact detail (info, phones, emails, linked transactions)
├── apis/                      # API clients + TanStack Query hooks
│   ├── apiClient.ts           # Axios with JWT interceptor
│   ├── auth.api.ts            # Auth hooks
│   └── react-query/           # useApiQuery, useApiMutation
├── shared/
│   ├── components/            # DataTable, PrivateShell, PermissionGate
│   ├── fields/                # Form field components (React Hook Form + Mantine)
│   ├── types/                 # TypeScript definitions (moso-re.ts, transactions.ts, auth.ts, contacts.ts)
│   ├── services/              # transactionService.ts, contactService.ts (API clients)
│   ├── hooks/                 # useTransaction.ts, useContact.ts (TanStack Query hooks)
│   ├── constants/             # Routes
│   └── utils/                 # Helpers
├── store/                     # Zustand (useAuthStore, useSidebarStore)
├── configs/theme/             # Mantine + Tailwind theme config
├── messages/                  # i18n translations (en, vi)
└── middleware.ts              # Locale routing
```

### Key Patterns

- **Authentication:** JWT Bearer tokens, RBAC with 5 roles (SUPER_ADMIN, ADMIN, BROKER, TC, AGENT)
- **Role Guards:** `PermissionGate` component for role-based content gating, sidebar filtering, role badge in header
- **401 Handling:** Axios interceptor clears tokens + redirects to login (with SSR guard)
- **API Response:** All endpoints return `ApiBaseResponse { payload, http_code, response_date }`
- **Forms:** Zod schema → `useForm` / Mantine `useForm` → Field components
- **Data Fetching:** `useApiQuery` / `useApiMutation` wrappers with automatic query invalidation
- **Internationalization:** `/en/page` and `/vi/page` locale routing

### Configuration

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_API_URL` | Backend API URL (default: http://localhost:8080) |

---

## Services Required

| Service | Port | Framework | Purpose |
|---------|------|-----------|---------|
| **moso-re-be** | 8125 | FastAPI | Backend API (auth, transactions, admin) |
| **moso-re-fe** | 3000 | Next.js 15 | Frontend (real estate brokerage UI) |
| **PostgreSQL** | 5432 | — | Relational database |

### Start

```bash
# Databases
docker compose -f docker-compose-db.yml up -d

# Run migrations
docker compose exec moso-re-be alembic upgrade head

# Services
docker compose up moso-re-be moso-re-fe --build
```

### Default Login

- **Email:** admin@moso.com
- **Password:** admin123
