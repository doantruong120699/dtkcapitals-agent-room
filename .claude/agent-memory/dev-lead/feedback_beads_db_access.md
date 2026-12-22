---
name: feedback-beads-db-access
description: bd CLI fails with "no beads database found" in the Claude Code agent sandbox environment, even though the dolt database exists. Use dolt SQL directly to manage issues.
metadata:
  type: feedback
---

**First:** if the error is `database not found: tdk`, the clone has no local database yet: run `bd bootstrap` and use `bd` normally. The SQL workaround below is only for when that does not help.

The `bd` CLI command fails with "no beads database found" whenever run from the agent environment, even after `bd init` succeeds and confirms the database exists at `.beads/embeddeddolt/tdk/`. All `bd list`, `bd create`, `bd ready`, `bd update`, `bd close` commands fail. Only `bd dolt status/start/test` give a different error (embedded mode unsupported).

**Why:** The embedded dolt mode requires spawning an internal dolt process, which appears to be blocked or fails silently in the Claude Code sandbox environment. The `dolt` binary works fine, and `dolt --data-dir ... sql` can fully access the database.

**How to apply:** When bd CLI commands fail:
1. Use `dolt --data-dir /Users/yenha/Documents/me/dtkcapitals/.beads/embeddeddolt/tdk sql` for all issue operations
2. Issue IDs follow the pattern `tdk-<6-char-hex>` (e.g., `tdk-12a1c7`)
3. Required fields: id, title, description, design, acceptance_criteria, notes, status, priority, issue_type, created_by
4. Add labels via: `INSERT INTO labels (issue_id, label) VALUES ('tdk-xyz', 'frontend')`
5. Commit after changes: `CALL DOLT_ADD('-A'); CALL DOLT_COMMIT('-m', 'message')`
6. Add `USE tdk;` at the start of each SQL session (the database is named 'tdk')
