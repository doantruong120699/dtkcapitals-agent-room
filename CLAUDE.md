# dtkcapitals — DTK Capital workspace + AI agent team

## Project Overview

**DTK Capital** (`dtkcapitals.com`) is a Vietnamese-language platform for following the Vietnamese stock market (HOSE / HNX / UPCOM): live price board, market indices, stock analysis and valuation, foreign / proprietary flows, gold and FX prices, financial tools (interest, DCA, rent-vs-buy), news and articles, investment recommendations, portfolios, and an AI chatbot ("Trợ lý dữ liệu").

This root repo (`dtkcapitals-agent-room`) is the **workspace** that ties the product together. It does not hold product code itself. It holds:

- the three product repos, cloned side by side (git-ignored, each with its own history):
  - `tdk-capital-be/` — Django REST API backend
  - `tdk-capital-fe/` — Next.js frontend
  - `tdk-capital-mobile/` — iOS + Android app (Expo SDK 58, Expo Router, TypeScript, NativeWind)
- the **design source** for the UI (`new-design/DTK Capital/`, `design_handoff_tich_san/`)
- the **AI agent team** (`.claude/agents/`, `.claude/commands/opsx/`, `.claude/skills/`)
- **OpenSpec** change proposals (`openspec/changes/`) and **Beads** task tracking (`.beads/`)
- the **Agent Room** web app (`agent-room/`) for watching the agent team work
- setup scripts (`setup-dtkcapitals.sh`, `setup-agents*.sh`, Windows: `setup-agents.cmd` / `setup-agents-windows.ps1`, `agent-room/start.cmd`)

Each product repo has its own detailed `CLAUDE.md` — read it before changing code there:
- `tdk-capital-be/CLAUDE.md` — Django apps, models, endpoints, conventions
- `tdk-capital-fe/CLAUDE.md` — routes, components, API layer, design rules
- `tdk-capital-mobile/CLAUDE.md` — mobile app conventions

## Architecture

```
                 ┌──────────────────────────┐
                 │      tdk-capital-fe      │ :3000  Next.js 16 / React 19 / TS
                 │  Tailwind 4 · ECharts 5  │        TradingView Advanced Charts
                 └────────────┬─────────────┘
                REST /api/* · WS /ws/market/snapshot · UDF /api/datafeed · SSE chat
                 ┌────────────▼─────────────┐
                 │      tdk-capital-be      │ :8000  Django + DRF on Daphne (ASGI)
                 │  Channels · LangChain    │        JWT auth, Swagger
                 └──┬──────────┬─────────┬──┘
                    │          │         │
             ┌──────▼───┐ ┌────▼────┐ ┌──▼───────────────┐
             │PostgreSQL│ │ Redis 7 │ │ Celery worker +  │
             │ 16 :5434 │ │  :6378  │ │ Beat (workers/)  │
             └──────────┘ └─────────┘ └──────────────────┘
        External: SSI market data API, OpenAI (chatbot), AWS S3 (media), SMTP
```

Host ports come from `tdk-capital-be/docker-compose.yml` (Postgres `5434→5432`, Redis `6378→6379`).

### Backend — `tdk-capital-be/`

Django 4.x + DRF, Daphne (ASGI) + Django Channels, PostgreSQL 16, Redis 7, Celery worker + Beat, JWT (`simplejwt`), LangChain + OpenAI, AWS S3, Ruff.

| App | Purpose | URL prefix |
| --- | --- | --- |
| `accounts` | Users, auth (email + Google), profile | `/api/auth/`, `/api/account/` |
| `stocks` | Stock / company master data, overview, valuation | `/api/stocks/` |
| `stock_trading` | Investment recommendations, allocation, portfolio | `/api/stock-trading/` |
| `markets` | Indices, board, gold, FX, flows, market snapshot | `/api/markets/` |
| `datafeed` | TradingView UDF endpoints | `/api/datafeed/` |
| `blogs` | News / articles | `/api/blogs/` |
| `chatbot` | AI chatbot (LangChain agents, tools, streaming) | `/api/chat/` |
| `contacts` | Contact form | `/api/contacts/` |
| `system_settings` | Site configuration | `/api/system-settings/` |
| `workers` | Celery tasks (crawl, sync market data) | — |
| `common` | Base models (UUID, timestamps, soft delete), responses, pagination, permissions | — |

Layering in every app: `models/ → serializers/ → views/ → services/` (+ `filters/`). Business logic lives in `services/`.

### Frontend — `tdk-capital-fe/`

Next.js 16 (App Router, standalone output), React 19, TypeScript 5, Tailwind CSS 4, ECharts 5, TradingView Advanced Charts (self-hosted), axios + TanStack Query (all calls through `src/apis/`), zustand (auth), Be Vietnam Pro font, Vitest, ESLint.

- Each route = `page.tsx` (server, SEO metadata) + `view.tsx` (client).
- Routes include `/` (Tổng quan), `/chi-so`, `/bang-gia`, `/co-phieu`, `/bai-viet`, `/danh-muc`, `/top-co-phieu`, `/sieu-bieu-do`, `/dinh-gia`, `/gia-vang`, `/ty-gia`, `/tinh-lai-suat`, `/bo-loc`, `/cong-cu`, `/tin-tuc`, `/cai-dat`, `/ve-chung-toi`, `/hieu-suat-dau-tu`, `/kien-thuc-dau-tu`.
- Market data contract: `src/lib/fv/types.ts` (`MarketSnapshot`), fed by `DataFeed` (REST poll / WebSocket).
- Env: `NEXT_PUBLIC_API_URL` (backend origin, no `/api`), `NEXT_PUBLIC_LOGIN_GOOGLE_ID`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_REFRESH_TOKEN_LIFETIME_HOURS` — baked in at build time.

### Design source — `new-design/DTK Capital/`

The UI is implemented 1:1 from the HTML designs here (`*.dc.html`, `dtk-capital.css`, `fv-lib.js`, `data-feed.js`). Read `IMPLEMENTATION.md` there first; feature handoffs live in `handoff-*/` and `design_handoff_tich_san/` (Tích sản dual-mode spec).

## Run Locally

```bash
./setup-dtkcapitals.sh      # clone both repos (if missing), pull master, start db+redis, backend+worker, frontend
```

Or by hand:

```bash
docker compose -f tdk-capital-be/docker-compose.yml up -d db redis
docker compose -f tdk-capital-be/docker-compose.yml up -d --build backend worker
docker compose -f tdk-capital-fe/docker-compose.yml up -d --build nextjs
# or FE without Docker:  cd tdk-capital-fe && npm run dev
```

| Service | URL |
| --- | --- |
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000/api/ |
| Django admin | http://localhost:8000/super-admin/ |
| Agent Room | http://localhost:5173 (backend :5177) |

Backend needs `tdk-capital-be/.env` (copy `.env.sample`); frontend needs `tdk-capital-fe/.env` (copy `.env.example`). Never print or commit secret values.

### Quality gates

```bash
# Backend (CI: .github/workflows/ci.yml)
cd tdk-capital-be && ruff check . && ruff format --check .
docker compose -f tdk-capital-be/docker-compose.yml exec backend python manage.py test

# Frontend (CI: .github/workflows/ci.yml)
cd tdk-capital-fe && npm run lint && npm test && npm run build

# Mobile
cd tdk-capital-mobile && npm run typecheck && npm run lint && npm test && npx expo-doctor
```

## Agent Architecture

```
User: "I want feature X"
         ↓
   ┌──────────┐
   │ BA-Lead  │ ── asks questions, then dispatches:
   └────┬─────┘
        ├──────────────────┬──────────────────┐
        ↓                  ↓                  ↓
  ┌──────────┐       ┌──────────┐       ┌───────────┐
  │  BA-BE   │       │  BA-FE   │       │ BA-Mobile │   investigate the three repos in parallel
  └────┬─────┘       └────┬─────┘       └─────┬─────┘
        └────────┬─────────┴──────────────────┘
                 ↓
   BA-Lead writes OpenSpec change (proposal, design, tasks)
                 ↓
   UI/UX Designer refines UI specs (against new-design/)
                 ↓
   DEV Lead ── Beads epics + tasks + deps ──▶ DEV-BE / DEV-FE / DEV-Mobile (code)
                 ↓
   UI/UX Designer reviews UI → TESTER validates → docs updated → DEVOPS opens PRs
                 ↓
            Report to user
```

### Subagents (`.claude/agents/`)

| Agent | Role | Model |
| --- | --- | --- |
| `ba-lead` | Ask questions, dispatch ba-be + ba-fe + ba-mobile, write OpenSpec specs | Opus |
| `ba-be` | Investigate `tdk-capital-be`, report current state | Sonnet |
| `ba-fe` | Investigate `tdk-capital-fe`, report current state | Sonnet |
| `ba-mobile` | Investigate `tdk-capital-mobile`, report current state and gap vs web | Sonnet |
| `ui-ux-designer` | Refine UI/UX specs before DEV, review implemented UI after | Opus |
| `dev-lead` | Sync specs → Beads, label tasks, dispatch to dev-be / dev-fe / dev-mobile | Sonnet |
| `dev-be` | Backend tasks (Django / DRF / Celery) | Sonnet |
| `dev-fe` | Frontend tasks (Next.js / TS) | Sonnet |
| `dev-mobile` | Mobile tasks (Expo / React Native / TS) | Sonnet |
| `tester` | Lint, unit tests, Docker builds, Playwright E2E | Sonnet |
| `devops` | Pull/push Beads state, branches, commits, PRs | Sonnet |

Invoke individually, e.g. `@ba-lead analyze this feature idea`, `@dev-fe work on frontend tasks`, `@tester validate the completed branches`.

### Commands (`.claude/commands/opsx/`)

| Command | Purpose |
| --- | --- |
| `/opsx:feature` | Full pipeline: BA-Lead → UI/UX → DEV Lead → DEV → UI review → TESTER → PR |
| `/opsx:explore` | Think through ideas before planning |
| `/opsx:propose` | Create specs only |
| `/opsx:sync` | Create Beads tasks from `tasks.md` only |
| `/opsx:status` | Combined OpenSpec + Beads progress |
| `/opsx:archive` | Archive a completed change |

- **OpenSpec** = planning artifacts in `openspec/changes/<change>/` (e.g. `upgrade-stock-chatbot`, `add-stock-analysis-tools`, `add-chatbot-image-analysis`).
- **Beads** = long memory + coordination; task descriptions must be self-contained (DEV agents do not read OpenSpec).

## Git Workflow

Four repos, four histories:

| Repo | Base branch | Remote |
| --- | --- | --- |
| root (`dtkcapitals-agent-room`) | `main` | `doantruong120699/dtkcapitals-agent-room` |
| `tdk-capital-be` | `master` | `doantruong120699/tdk-capital-be` |
| `tdk-capital-fe` | `master` | `doantruong120699/tdk-capital-fe` |
| `tdk-capital-mobile` | `master` | `doantruong120699/tdk-capital-mobile` |

- Branch from the base: `feat/<short-desc>` or `fix/<short-desc>`; agent tasks may use `agent/<agent-name>/<bead-id>-<short-desc>`.
- Commit message: `feat: <title> [<bead-id>]` when tied to a Bead.
- Open a PR into the base branch. Work is finished only when the PR is mergeable (CI green, no conflicts).
- Parallel agent tasks: `./agent-worktree.sh add <be|fe|mobile> <bead-id> <short-desc>` creates an isolated worktree of that product repo in `.worktrees/`. A worktree of the root repo has no product code.
- Never push directly to `master` / `main` without the user confirming.
- Run lint / tests before pushing; never use `--no-verify`.

## Coding Conventions

- Backend: follow `tdk-capital-be/CLAUDE.md` — layered apps, soft delete + UUID base models, constants in `common/constant/`, standard `SuccessResponse` / exception format, Ruff.
- Frontend: follow `tdk-capital-fe/CLAUDE.md` — every API call through `src/apis/`, design tokens in `globals.css`, match `new-design/` 1:1, Vietnamese UI copy.
- Mobile: follow `tdk-capital-mobile/CLAUDE.md` — API calls through `src/apis/`, tokens in `src/constants/theme.ts`, behaviour and copy follow the web app.
- Prefer reuse over new code; avoid O(n²)+ loops on market data.

## Beads Issue Tracker

This project uses **bd (beads)** for issue tracking. Run `bd prime` for full workflow context.

```bash
bd bootstrap             # Fresh clone: download the task database (needs git access to origin)
bd ready                 # Unblocked tasks
bd show <id>             # Task details
bd update <id> --claim   # Claim a task
bd close <id> --reason "Done"
bd graph --all           # Dependency graph
```

- Use `bd` for task tracking — not markdown TODO lists.
- Never work on blocked tasks; if blocked: `bd update <id> --status blocked --reason "why"`.
- Use `bd remember` for persistent project knowledge.

## Session Completion

When ending a work session:

1. File Beads issues for remaining work.
2. Run quality gates if code changed.
3. Update issue status (close finished work).
4. Push — `git pull --rebase && bd dolt push && git push`, then `git status` shows up to date.
5. Clean up stashes / stale branches and hand off context for the next session.
