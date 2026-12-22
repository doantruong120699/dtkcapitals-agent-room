# DTK Capital

Workspace for **DTK Capital** (`dtkcapitals.com`) — a Vietnamese-language platform for following the Vietnamese stock market (HOSE / HNX / UPCOM).

Features: live price board, market indices, stock overview and valuation, foreign / proprietary flows, top movers, screener, TradingView charts, gold and FX prices, financial tools (interest calculator, DCA backtest, rent vs. buy), news and articles, investment recommendations and portfolios, and an AI chatbot.

## Repository layout

```
dtkcapitals/
├── tdk-capital-be/          # Backend — Django + DRF (separate git repo, git-ignored here)
├── tdk-capital-fe/          # Frontend — Next.js 16 (separate git repo, git-ignored here)
├── tdk-capital-mobile/      # Mobile app — Expo / React Native (separate git repo, git-ignored here)
├── new-design/DTK Capital/  # HTML design source the UI is built from (1:1)
├── design_handoff_tich_san/ # Design handoff: Tích sản dual-mode
├── openspec/changes/        # Feature specs (proposal / design / tasks)
├── docs/                    # Notes (chatbot features & assessment, …)
├── agent-room/              # Web UI for watching the AI agent team
├── .claude/                 # Agents, /opsx commands, skills
├── .beads/                  # Beads task tracker data
├── setup-dtkcapitals.sh     # Clone + run the whole stack locally
└── setup-agents*            # Install agent tooling (Node, Dolt, bd, gh) — .sh mac/linux, .cmd/.ps1 Windows
```

## Stack

| Part | Technology |
| --- | --- |
| Backend | Python, Django 4.x, Django REST Framework, Daphne (ASGI), Django Channels, Celery + Beat, PostgreSQL 16, Redis 7, LangChain + OpenAI, AWS S3, JWT |
| Frontend | Next.js 16, React 19, TypeScript 5, Tailwind CSS 4, ECharts 5, TradingView Advanced Charts, TanStack Query, axios, zustand |
| Market data | SSI API, crawled news, Celery workers |
| Tooling | Docker Compose, GitHub Actions, Ruff, ESLint, Vitest, Playwright |

## Getting started

Prerequisites: Docker, Git with SSH access to the GitHub repos, Node.js (for running the FE outside Docker).

```bash
# 1. (optional) install agent tooling
./setup-agents.sh            # macOS / Linux  (Windows: setup-agents.cmd)

# 2. Clone repos, start PostgreSQL + Redis, backend + worker, frontend
./setup-dtkcapitals.sh
```

Before the first run, create the env files:

- `tdk-capital-be/.env` from `tdk-capital-be/.env.sample`
- `tdk-capital-fe/.env` from `tdk-capital-fe/.env.example` (`NEXT_PUBLIC_API_URL=http://localhost:8000`)

| Service | Local address |
| --- | --- |
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000/api/ |
| Django admin | http://localhost:8000/super-admin/ |
| PostgreSQL | localhost:5434 |
| Redis | localhost:6378 |

Useful commands:

```bash
docker compose -f tdk-capital-be/docker-compose.yml logs -f backend
docker compose -f tdk-capital-be/docker-compose.yml logs -f worker
docker compose -f tdk-capital-fe/docker-compose.yml logs -f nextjs
docker compose -f tdk-capital-be/docker-compose.yml down
docker compose -f tdk-capital-fe/docker-compose.yml down
```

## AI agent team

Feature work can run through a pipeline of Claude Code subagents defined in `.claude/agents/`:

BA-Lead → BA-BE / BA-FE / BA-Mobile (investigate) → spec in `openspec/changes/` → UI/UX Designer → DEV Lead (Beads tasks) → DEV-BE / DEV-FE / DEV-Mobile → UI review → Tester → PR.

```
/opsx:feature   # full pipeline
/opsx:propose   # specs only
/opsx:status    # progress
```

Tasks are tracked with [Beads](https://github.com/steveyegge/beads) (`bd ready`, `bd show <id>`, `bd close <id>`).

### Agent Room

```bash
cd agent-room && ./start.sh   # Windows: agent-room\start.cmd — backend http://localhost:5177, frontend http://localhost:5173
```

## More documentation

- `CLAUDE.md` — full workspace guide for agents and developers
- `AGENTS.md` — agent rules and Beads workflow
- `tdk-capital-be/CLAUDE.md` — backend architecture
- `tdk-capital-fe/CLAUDE.md` — frontend architecture
- `tdk-capital-mobile/CLAUDE.md` — mobile app conventions
- `new-design/DTK Capital/IMPLEMENTATION.md` — design implementation guide
