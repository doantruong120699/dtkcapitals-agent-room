# moso-real-estate — Docker Orchestration for LoanFactory AI Services

## Project Overview

This repo is the **Docker Compose orchestration layer** for LoanFactory's AI microservice platform. It contains compose files, Dockerfiles, configuration to run the full AI service stack locally, and the **Agent Room** web app for monitoring the AI agent team.

### Agent Room (`agent-room/`)

A monorepo web app for visualizing and managing the AI agent team in real time.

- **Backend** (`agent-room/backend/`): FastAPI on port **5177** — bridges Claude CLI processes via stream-json, manages agent sessions, routes chat, proxies Beads commands
- **Frontend** (`agent-room/frontend/`): React 18 + Vite + TypeScript + Tailwind on port **5173** — isometric 3D room with animated agent characters, chat panel, kanban board, cost tracker, diff viewer

```bash
# Start Agent Room
cd agent-room && ./start.sh
# Or separately:
cd agent-room/backend && uvicorn app.main:app --reload --host 0.0.0.0 --port 5177
cd agent-room/frontend && npm run dev
```

## Service Architecture

```
                         ┌────────────┐
                         │  frontend  │ :8000 (React/Vite)
                         └─────┬──────┘
                               │
                         ┌─────▼──────┐
                         │  backend   │ :8090 (Flask) — chatbot UI, admin, Google Maps reviews
                         └─────┬──────┘
                               │
              ┌────────────────┼────────────────┐
              │                │                │
        ┌─────▼──────┐  ┌─────▼──────┐  ┌──────▼─────┐
        │   router   │  │    chat    │  │  mcp-api   │
        │ (ai-batch) │  │ (ai-chat)  │  │ mcp-server │
        │ :8080 Flask│  │:8083 FastAPI│  │:8087/:8088 │
        └─────┬──────┘  └────────────┘  └────────────┘
              │
    ┌─────────┼──────────┬───────────────┐
    │         │          │               │
┌───▼────┐┌──▼───┐┌─────▼──────┐┌───────▼────────┐
│extractor││proc- ││ai-moso-    ││  underwriter   │
│ :8081  ││essor ││routing     ││  :8124 FastAPI  │
│ Flask  ││:8086 ││:8123 ASGI  ││  (LangChain)   │
└───┬────┘│FastAPI│└────────────┘└────────────────┘
    │     └──────┘
    │  Celery workers:
    ├── process-worker
    ├── classification-worker
    └── flower (:5555)
```

## Agent Architecture
```
User: "I want feature X"
         ↓
   ┌──────────┐
   │ BA-Lead  │ ── ask questions, then dispatch:
   │(orchestr)│
   └────┬─────┘
        ├──────────────────┐
        ↓                  ↓
  ┌──────────┐       ┌──────────┐
  │  BA-BE   │       │  BA-FE   │    (investigate in parallel)
  │(backend) │       │(frontend)│
  └────┬─────┘       └────┬─────┘
        └────────┬─────────┘
                 ↓
   ┌──────────────────────┐
   │  BA-Lead writes spec │ ── proposal, design, tasks
   └──────────┬───────────┘
              ↓
   ┌──────────────────────┐
   │  UI/UX Designer         │ ── refine UI/UX specs
   │  (design specs)      │
   └──────────┬───────────┘
              ↓
   ┌──────────┐  create Beads   ┌──────────┐
   │ DEV Lead │ ──────────────▶ │ DEV x N  │
   │ (beads)  │  epics + deps   │ (code)   │
   └──────────┘                 └──────────┘
                                     ↓
                                ┌──────────┐
                                │UI/UX Designer│ ── review UI
                                │(review)   │
                                └──────────┘
                                     ↓
                                ┌──────────┐
                                │ TESTER   │
                                │(validate)│
                                └──────────┘
                                     ↓
                                ┌──────────┐
                                │Update    │
                                │docs/     │
                                └──────────┘
                                     ↓
                                Report to User
```


# Quick Start

```
/opsx:feature
```

One command runs the full pipeline:

1. **BA-Lead** — asks you questions, dispatches BA-BE + BA-FE to investigate codebase, writes specs
2. **UI/UX Designer** — refines UI/UX design in specs (accessibility, states, responsive, animations)
3. **DEV Lead** — converts specs into Beads (epics + tasks + dependencies)
4. **DEV Agents** — implement tasks in parallel (branch from `dev`, PR to `dev`)
5. **UI/UX Designer** — reviews implemented UI against design specs
6. **TESTER** — validates all work (unit tests + Docker build + Playwright E2E)
7. **Docs Update** — updates `docs/`, `CLAUDE.md`, and agent definitions to reflect changes
8. **DEVOPS** — creates PR targeting `dev`, pushes Beads state
7. **Report** — shows results for your review

## Subagents

Defined in `.claude/agents/`:

| Agent         | File              | Role                                                       | Model  |
| ------------- | ----------------- | ---------------------------------------------------------- | ------ |
| `ba-lead`     | `ba-lead.md`      | Orchestrate BA: ask questions, dispatch ba-be + ba-fe, write specs | Opus |
| `ba-be`       | `ba-be.md`        | Investigate backend codebase, report current state to ba-lead | Sonnet |
| `ba-fe`       | `ba-fe.md`        | Investigate frontend codebase, report current state to ba-lead | Sonnet |
| `ui-ux-designer` | `ui-ux-designer.md`  | Refine UI/UX specs before DEV, review implemented UI after DEV | Sonnet |
| `dev-lead`    | `dev-lead.md`     | Sync specs → Beads, label tasks, dispatch to dev-be/dev-fe | Sonnet |
| `dev-be`      | `dev-be.md`       | Backend tasks (Python/FastAPI/Flask) via Docker             | Sonnet |
| `dev-fe`      | `dev-fe.md`       | Frontend tasks (React/Vite/TS) via Docker                   | Sonnet |
| `tester`      | `tester.md`       | Validate: lint, unit tests, Docker builds, Playwright E2E   | Sonnet |
| `devops`      | `devops.md`       | Pull Beads context, create PRs to `dev`, push Beads state   | Sonnet |

You can also invoke agents individually:

- `@ba-lead analyze this feature idea`
- `@dev-lead sync specs and dispatch tasks`
- `@dev-be work on backend tasks`
- `@dev-fe work on frontend tasks`
- `@tester validate the completed branches`

## Commands

| Command         | Purpose                                                        |
| --------------- | -------------------------------------------------------------- |
| `/opsx:feature` | Full pipeline: BA-Lead → UI/UX Designer → DEV Lead → DEV → UX Review → TESTER → PR to `dev` |
| `/opsx:explore` | Think through ideas before planning                            |
| `/opsx:propose` | Create specs only (manual BA)                                  |
| `/opsx:sync`    | Create Beads only (manual DEV Lead)                            |
| `/opsx:status`  | View combined progress                                         |
| `/opsx:archive` | Archive completed change                                       |

## How It Works

- **OpenSpec** = planning artifacts (proposal, design, tasks) created by BA
- **Beads** = long memory + coordination layer, persists across agent sessions
- **Subagents** read/write Beads only — task descriptions are self-contained

## Rules

- **Pre-commit / Lint**: Before pushing code, always check if the repo has pre-commit hooks, linters, or formatters configured (e.g., `.pre-commit-config.yaml`, `pyproject.toml` lint sections, `ruff`, `flake8`, `eslint`). If they exist, run them and ensure all checks pass before committing or pushing. Never use `--no-verify` to bypass hooks.
- Beads is the source of truth for task status
- Task descriptions in Beads must be self-contained (DEV agents don't read OpenSpec)
- One branch per task: `agent/<agent-name>/<bead-id>-<short-desc>` (e.g. `agent/dev-be/123-add-users`, `agent/dev-fe/124-user-page`)
- One commit per task: `feat: <title> [<bead-id>]`
- Never work on blocked tasks — `bd ready` ensures this
- If blocked: `bd update <id> --status blocked --reason "why"`
- Always push before closing a task

## Beads Commands

```bash
bd ready                          # Unblocked tasks
bd show <id>                      # Task details
bd update <id> --claim            # Claim a task
bd close <id> --reason "Done"     # Complete a task
bd graph --all                    # Dependency graph
bd list                           # All tasks
```

## Infrastructure (docker-compose-db.yml)

- **MongoDB** 7.0 — primary data store (:27017)
- **PostgreSQL** 16 — relational database for moso-re (:5432)
- **Qdrant** — vector database (:6333)
- **Redis Sentinel** — caching/task broker (:26379, master :6379)

## Shared Library (ai-data-models)

- **ai-data-models** — shared Python wheel (loanfactoryAI) distributed to all backend service `dist/` directories

## Docker Compose Files

| File                          | Purpose                                                                       | Command                                         |
| ----------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------- |
| `docker-compose-db.yml`       | Databases (MongoDB, Qdrant, Redis)                                            | `docker compose -f docker-compose-db.yml up -d` |
| `docker-compose.yml`          | All application services (full stack)                                         | `docker compose up --build`                     |
| `docker-compose.override.yml` | **Local dev overrides** — personal env vars, selective service enable/disable | Auto-merged with `docker-compose.yml`           |

## Start App Rule:

Run `docker compose -f docker-compose-db.yml up -d` first to start databases
Run `docker compose up --build` to start all services

## Services Quick Reference

| Service         | Repo            | Framework         | Local Port | Internal Port |
| --------------- | --------------- | ----------------- | ---------- | ------------- |
| router          | ai-router       | Flask             | 8080       | 8080          |
| ai-extractor    | ai-extractor    | Flask             | 8081       | 8080          |
| chat            | ai-chat         | FastAPI (uvicorn) | 8083       | 8080          |
| ai-jobs         | ai-jobs         | Flask             | 8084       | 8080          |
| workflow        | ai-workflow     | Flask             | 8085       | 8080          |
| ai-processor    | ai-processor    | FastAPI (uvicorn) | 8086       | 8080          |
| mcp-api         | ai-mcp-sever    | FastAPI (uvicorn) | 8087       | 8080          |
| mcp-server      | ai-mcp-sever    | FastAPI (uvicorn) | 8088       | 8090          |
| backend         | ai-backend      | Flask             | 8090       | 8080          |
| ai-moso-routing | ai-moso-routing | FastAPI (uvicorn) | 8123       | 8080          |
| underwriter     | ai-underwriter  | FastAPI (uvicorn) | 8124       | 8080          |
| frontend        | ai-frontend     | Vite (React)      | 8000       | 8000          |
| flower          | ai-extractor    | Celery Flower     | 5555       | 5555          |
| moso-re-be      | moso-re-be      | FastAPI (uvicorn) | 8125       | 8000          |
| moso-re-fe      | moso-re-fe      | Next.js 15        | 3000       | 80            |

## Setup

```bash
# 1. Create Docker network
docker network create --driver bridge --scope local ai_network

# 2. Clone all service repos (run once)
./clone-project.sh

# 3. Start databases
docker compose -f docker-compose-db.yml up -d

# 4. Start services
docker compose up --build
```

## Sibling Repos (all under ../loan-factory/)

All service repos live alongside `moso-real-estate`:

- `ai-router`, `ai-extractor`, `ai-backend`, `ai-frontend`
- `ai-chat`, `ai-processor`, `ai-underwriter`, `ai-moso-routing`
- `ai-jobs`, `ai-workflow`, `ai-mcp-sever`, `remote-browser`
- `ai-data-models` — shared Python models (built as wheel)
- `ask-moso` — shared file bucket (mounted into containers)
- `moso-re-be` — Moso Real Estate backend (FastAPI + Alembic)
- `moso-re-fe` — Moso Real Estate frontend (Next.js 15 + Mantine + Tailwind)
- `service-account` — GCP service account keys

## Shared Environment Variables

All services inherit `x-common-env` anchor. Key vars:

- `MONGO_URI` / `DB_NAME` — MongoDB connection
- `QDRANT_URL` / `QDRANT_HOST` — Vector DB
- `REDIS_HOST` / `REDIS_PORT` — Redis Sentinel
- `GOOGLE_APPLICATION_CREDENTIALS` — GCP service account
- `ENV` — environment flag (`local` / `dev` / `prod`)
- Service URLs (`ROUTER_URL`, `EXTRACTOR_URL`, `PROCESSOR_URL`, etc.)

## Coding Conventions

- **Python naming**: camelCase for parameters/variables, snake_case for DB keys
- **Functions**: camelCase for public, \_camelCase for private
- **Constants**: UPPER_SNAKE in `settings.py`
- Always use BaseModel for function input/output
- Reuse code via `utils/` folder
- Restrict O(n^2)+ algorithms — prefer vectorized/mask operations

## Environments

- **Local**: `localhost` ports as listed above
- **Dev**: `https://svc-ai.viet18.com/ai/<service>/`
- **Prod**: `https://svc-ai.loanfactory.com/ai/<service>/`

## Git Workflow

- Main branches: `master`, `dev`

### New Features
1. `git checkout dev && git pull origin dev`
2. Create a feature branch from `dev` (e.g., `feat/short-desc`)
3. Implement and commit on the feature branch
4. Push the feature branch and create a Pull Request targeting `dev`
5. Task is considered **finished** only when the PR is mergeable (passes CI, no conflicts)

### Hot Fixes / Resource Changes
1. `git checkout master && git pull origin master`
2. Fix directly on `master`, commit
3. **Do NOT push to `master` automatically** — always ask the user to verify before pushing
4. After the user confirms and push is done, merge the fix into `dev`:
   ```bash
   git checkout dev && git pull origin dev
   git merge master
   git push origin dev
   ```


<!-- BEGIN BEADS INTEGRATION v:1 profile:minimal hash:ca08a54f -->
## Beads Issue Tracker

This project uses **bd (beads)** for issue tracking. Run `bd prime` to see full workflow context and commands.

### Quick Reference

```bash
bd ready              # Find available work
bd show <id>          # View issue details
bd update <id> --claim  # Claim work
bd close <id>         # Complete work
```

### Rules

- Use `bd` for ALL task tracking — do NOT use TodoWrite, TaskCreate, or markdown TODO lists
- Run `bd prime` for detailed command reference and session close protocol
- Use `bd remember` for persistent knowledge — do NOT use MEMORY.md files

## Session Completion

**When ending a work session**, you MUST complete ALL steps below. Work is NOT complete until `git push` succeeds.

**MANDATORY WORKFLOW:**

1. **File issues for remaining work** - Create issues for anything that needs follow-up
2. **Run quality gates** (if code changed) - Tests, linters, builds
3. **Update issue status** - Close finished work, update in-progress items
4. **PUSH TO REMOTE** - This is MANDATORY:
   ```bash
   git pull --rebase
   bd dolt push
   git push
   git status  # MUST show "up to date with origin"
   ```
5. **Clean up** - Clear stashes, prune remote branches
6. **Verify** - All changes committed AND pushed
7. **Hand off** - Provide context for next session

**CRITICAL RULES:**
- Work is NOT complete until `git push` succeeds
- NEVER stop before pushing - that leaves work stranded locally
- NEVER say "ready to push when you are" - YOU must push
- If push fails, resolve and retry until it succeeds
<!-- END BEADS INTEGRATION -->
