---
name: "OPSX: Feature"
description: "End-to-end feature pipeline: BA-Lead → UI/UX Designer → DEV Lead → DEV Agents → UI/UX Review → TESTER → fix loop until all pass"
category: Workflow
tags: [workflow, orchestrator, multi-agent, pipeline]
---

Run the full feature pipeline with specialized subagents. Loops until TESTER passes everything.

All branches are created from `master` and PRs target `master`.

**Input**: A feature description or request from the user.

**IMPORTANT**: Every agent MUST `git checkout master && git pull origin master` before starting any work.

**Pipeline**

```
User Request
     ↓
  git pull origin master (ALWAYS FIRST)
     ↓
  @ba-lead (ask questions, dispatch @ba-be + @ba-fe + @ba-mobile, write specs)
     ↓
  @ui-ux-designer [Phase A] (refine UI/UX design in specs)
     ↓
  @dev-lead (create Beads tasks + deps, dispatch devs)
     ↓
  @dev-be / @dev-fe / @dev-mobile x N (from master)  ←────┐
     ↓                                                    │
  @ui-ux-designer [Phase B] (review implemented UI)       │
     ↓                                                    │
  UX_PASS? ── no ──→ DEV agents fix UI issues ────────────┘
     │                                                    │
    yes                                                   │
     ↓                                                    │
  @tester (lint + tests + Docker build + E2E)             │
     ↓                                                    │
  ALL_PASS? ── no ──→ @ba-lead (create fix tasks) ────────┘
     │
    yes
     ↓
  Update docs/ + CLAUDE.md + agent definitions
     ↓
  @devops (create PR targeting master)
     ↓
  Report to User
```

**Steps**

### Phase 1: BA Investigation — ALL IN PARALLEL

Launch **all BA agents simultaneously** in a single message (skip `ba-fe` or `ba-mobile` only if the user already ruled that platform out):

1. **@ba-lead** (foreground) — asks user targeted questions (1-3 rounds)
2. **@ba-be** (background) — immediately starts investigating backend codebase
3. **@ba-fe** (background) — immediately starts investigating frontend codebase
4. **@ba-mobile** (background) — immediately starts investigating mobile codebase (`tdk-capital-mobile`)

```
┌───────────┐  ┌──────────┐  ┌──────────┐  ┌───────────┐
│  BA-Lead  │  │  BA-BE   │  │  BA-FE   │  │ BA-Mobile │   ← all start at the same time
│(questions)│  │(backend) │  │(frontend)│  │   (app)   │
└─────┬─────┘  └────┬─────┘  └────┬─────┘  └─────┬─────┘
      │             │             │              │
      │         user answers questions           │
      │             │             │              │
      └─────────────┴───────┬─────┴──────────────┘
                    ↓
        BA-Lead combines all findings
                    ↓
        Writes specs (proposal, design, tasks)
                    ↓
        Confirms with user
```

**How it works:**
- ba-be, ba-fe and ba-mobile don't need to wait for user questions — they investigate the current codebase immediately
- ba-lead asks questions AND reads ba-be/ba-fe/ba-mobile reports when they complete
- ba-lead settles the platform scope (web, mobile or both) before writing specs
- ba-lead writes the final specs combining user answers + investigation reports

Wait for all BA agents to complete. Verify artifacts exist:
```bash
ls openspec/changes/<name>/proposal.md openspec/changes/<name>/design.md openspec/changes/<name>/tasks.md
```

### Phase 1b: UI/UX Designer — Refine Design Specs (foreground)

Delegate to the `ui-ux-designer` subagent in **Phase A** mode.

Pass the change name and spec location. It will:
- Read the BA specs (`proposal.md`, `design.md`, `tasks.md`)
- Analyze existing patterns in `tdk-capital-fe/src/` (web) and `tdk-capital-mobile/src/` (mobile, if in scope)
- Run ui-ux-pro-max design system analysis
- Add detailed `## UI/UX Specifications` section to `design.md`:
  - Component layout specs (spacing, sizing, alignment)
  - All interactive states (default, hover, active, disabled, loading, error, empty)
  - Responsive behavior (375px / 768px / 1024px / 1440px)
  - Accessibility requirements (contrast, focus, aria, keyboard)
  - Animation/transition specs
  - Color tokens and typography hierarchy
- Update `tasks.md` with specific UI acceptance criteria per frontend task

Wait for completion. Verify `design.md` has been updated:
```bash
grep "UI/UX Specifications" openspec/changes/<name>/design.md
```

### Phase 2: DEV Lead — Create Beads & Dispatch (foreground)

Delegate to the `dev-lead` subagent with the change name.

It will:
- Read the specs BA-Lead created
- Create Beads epics + tasks with self-contained descriptions
- Label each task: `backend`, `frontend`, `mobile`, `infra`
- Analyze and create cross-task dependencies (ai-data-models first, then router, etc.)
- Task descriptions include target repo, Docker test steps, cross-service impacts

Wait for completion. Verify:
```bash
bd ready
```

### Phase 3: DEV Agents — Implement (MAXIMUM PARALLELISM)

**Run as many agents in parallel as possible.** Each agent works in its own worktree of the product repo (`./agent-worktree.sh`) to avoid git conflicts.

```
Round 1: bd ready → N tasks ready → launch N agents in parallel (max 5)
         ↓ all complete
Round 2: bd ready → M more tasks unblocked → launch M agents in parallel
         ↓ all complete
...repeat until no more ready tasks
```

**Steps per round:**

1. Check ready tasks:
```bash
bd ready
```

2. Group tasks by type:
   - Backend tasks → `@dev-be`
   - Frontend tasks → `@dev-fe`
   - Mobile tasks → `@dev-mobile`

3. **Launch ALL ready agents simultaneously** in a single message with multiple Agent tool calls. Do NOT pass `isolation: "worktree"`: a worktree of this workspace repo has no product code.

4. Each DEV agent will:
   - Create a worktree and branch from the latest `master`: `./agent-worktree.sh add <be|fe|mobile> <id> <desc>`
   - Implement the task
   - Write unit tests
   - Run unit tests in Docker (mobile: `npm test` on the host)
   - Push the branch
   - Close the Beads task and remove the worktree

5. Wait for ALL agents in the round to complete.

6. Run `bd ready` again — closing tasks may unblock new ones.

7. Repeat until all tasks are closed or blocked.

**Branch naming:**
- Backend tasks: `agent/dev-be/<id>-<short-desc>`
- Frontend tasks: `agent/dev-fe/<id>-<short-desc>`
- Mobile tasks: `agent/dev-mobile/<id>-<short-desc>`

**Parallel safety:**
- Tasks on **different repos** → always parallel
- Tasks on the **same repo/files** → sequential (same round only if different files)
- Backend API tasks complete before frontend/mobile tasks consuming those APIs
- Max **5 parallel agents** per round

### Phase 3b: UI/UX Designer — Review Implemented UI (foreground)

Delegate to the `ui-ux-designer` subagent in **Phase B** mode.

Pass the change name and list of implemented branches. It will:
- Read the specs to understand expected UI behavior
- Read the implemented frontend/mobile code from DEV agents
- Run full UX review checklist:
  - Visual quality (icons, colors, spacing, typography)
  - Interaction (loading states, disabled states, form validation, toasts)
  - Accessibility (contrast, focus, aria, keyboard nav)
  - Layout & responsive (mobile, tablet, desktop)
  - States (empty, loading, error, 404)
  - i18n (EN + VI)
- Produce a review report with Verdict: `UX_PASS` or `UX_NEEDS_FIXES`

**If `UX_PASS`:** Proceed to Phase 4 (TESTER)

**If `UX_NEEDS_FIXES`:**
- Extract critical issues from the report
- Create fix tasks for DEV agents (frontend/mobile fixes only)
- DEV-FE / DEV-Mobile implements fixes
- UI/UX Designer reviews again
- Max 2 UX review rounds — after that, proceed to TESTER with remaining issues noted

### Phase 4: TESTER — Validate (foreground)

Delegate to the `tester` subagent with the change name.

It will:
- Create test branch from `master`, merge all `agent/dev-be/*`, `agent/dev-fe/*` and `agent/dev-mobile/*` branches (in each changed repo)
- Run 3-phase test pipeline:
  - Phase 1: Unit tests in Docker (no external services); mobile checks on the host
  - Phase 2: Docker build & service startup + health checks
  - Phase 3: Playwright E2E tests against running services
- Stop at first failing phase
- **On ALL_PASS:** Delete all merged task branches (local + remote)
- Produce a report with FAIL_LIST and Verdict

### Phase 5: Check Verdict — Loop or Complete

Parse the TESTER's output for the `Verdict` line:

**If `ALL_PASS`:**
- Proceed to Phase 6 (DEVOPS Finalize)

**If `HAS_FAILURES`:**
- Extract the `FAIL_LIST` from TESTER's report
- Go to Phase 5a: Fix Loop

### Phase 5a: Fix Loop

Track the current round number (start at 1, increment each loop).

**5a.1 — BA-Lead creates fix tasks (foreground)**

Delegate to `ba-lead` subagent with the TESTER's failure report:
- Pass the full FAIL_LIST
- BA-Lead will add fix tasks to tasks.md
- BA-Lead does NOT ask user questions in fix mode — creates tasks directly

**5a.2 — DEV Lead syncs new tasks (foreground)**

Delegate to `dev-lead` subagent:
- Read the updated tasks.md
- Create new Beads tasks for the fix section only
- Add dependencies as needed

**5a.3 — DEV Agents implement fixes (parallel)**

Same as Phase 3 — launch ALL ready fix tasks in parallel, each in its own `./agent-worktree.sh` worktree.

**5a.4 — TESTER re-validates (foreground)**

Same as Phase 4 — run full lint + tests + Docker build + validation again.

**5a.5 — Check Verdict again**

- If `ALL_PASS`: proceed to Phase 6 (DEVOPS Finalize)
- If `HAS_FAILURES`: increment round, go back to 5a.1
- If round > 3: stop and report to user — "3 fix rounds attempted, still failing. Manual intervention needed."

### Phase 6: Documentation Update (foreground)

After all tests pass, update project documentation to reflect the new feature:

1. **Update `docs/`** — Identify which feature group(s) the change affects (01-infrastructure through 08-mcp-data-tools). Update the relevant README.md files:
   - Add new endpoints, features, or services
   - Update service tables if ports/repos changed
   - Update architecture diagrams if service topology changed

2. **Update `CLAUDE.md`** — If the change added new services, ports, env vars, or repos:
   - Update the Services Quick Reference table
   - Update the Sibling Repos list
   - Update Docker Compose Files table if compose files changed

3. **Update agent definitions** — If the change added new repos or services:
   - Update service lists in `ba-be.md`, `ba-fe.md`, `ba-mobile.md`, `dev-be.md`, `dev-fe.md`, `dev-mobile.md`, `tester.md`

4. **Commit doc updates** on the feature branch before PR creation.

### Phase 7: DEVOPS — Finalize (foreground)

Delegate to the `devops` subagent in FINALIZE mode.

It will:
- Ask user if they want to create a PR
- Create a feature branch from `master`
- Create PR targeting `master` (`gh pr create --base master`)
- Push Beads state

### Phase 8: Final Report

```
## Feature Complete: <feature-name>

### Pipeline Summary
- BA-Lead: Requirements gathered, ba-be + ba-fe + ba-mobile investigated codebase, specs created
- UI/UX Designer: UI/UX specs refined with accessibility, states, responsive specs
- DEV Lead: N epics, M tasks created (X backend, Y frontend, Z mobile)
- DEV Agents: M tasks implemented (all branched from master)
- UI/UX Review: UI reviewed and approved (after J rounds)
- TESTER: All passed (after K rounds)
- Docs: Updated docs/, CLAUDE.md, agent definitions
- DEVOPS: PR created targeting master

### Lint & Test Results
| Repo | Lint | Tests | Docker Build |
|------|------|-------|-------------|
| <repo> | PASS | PASS (N/N) | PASS |

### PR
- URL: <pr-url>
- Branch: feature/<change-name> → master

### Branches (deleted after merge by tester)
- agent/dev-be/<id>-... → <task title> (deleted ✓)
- agent/dev-fe/<id>-... → <task title> (deleted ✓)
- agent/dev-mobile/<id>-... → <task title> (deleted ✓)

### Next Steps
- Review and merge PR to master
- /opsx:archive <feature-name> when satisfied
```

**Guardrails**
- BA-Lead phase (new feature) MUST be interactive — confirm with user
- BA-Lead MUST dispatch ba-be, ba-fe and ba-mobile (for the platforms in scope) in parallel before writing specs
- BA-Lead phase (fix tasks) does NOT need user confirmation — create directly from TESTER report
- Max 3 fix rounds — after that, escalate to user
- **MAXIMIZE parallelism** — launch ALL independent tasks simultaneously (max 5 per round)
- ALL parallel DEV agents use `./agent-worktree.sh`; do NOT pass `isolation: "worktree"`: a worktree of this workspace repo has no product code
- Tasks on same repo/files = sequential; different repos = parallel
- All branches MUST be created from `master`
- All PRs MUST target `master` (`--base master`)
- All services MUST be tested via Docker (mobile: npm / Expo checks on the host)
- Phases are sequential (BA → DEV Lead → DEV → TESTER), but within DEV phase maximize parallelism
