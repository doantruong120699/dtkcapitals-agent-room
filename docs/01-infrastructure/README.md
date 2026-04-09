# 01 — Infrastructure

## Databases

### PostgreSQL 16

- **Port:** 5432
- **Auth:** postgres:postgres
- **Database:** moso_re
- **Volume:** postgresdata (persistent)
- **Used by:** moso-re-be (Moso Real Estate backend)
- **Purpose:** Relational database for Moso Real Estate — users, deals, parties, checklists, contingencies, commission models, brokerage settings, audit logs.

### Tables

| Table | Purpose |
|-------|---------|
| `user` | System users (agents, TCs, brokers, admins) |
| `deal` | Real estate transactions with stage tracking |
| `deal_party` | Parties involved in a deal (buyer, seller, agents, etc.) |
| `deal_checklist` | Checklist items per deal (auto-generated from templates) |
| `deal_contingency` | Contingency deadlines (inspection, appraisal, loan, etc.) |
| `deal_audit_log` | Full audit trail of all deal actions |
| `commission_model` | Commission split configurations |
| `brokerage_setting` | Configurable platform settings (JSONB key-value) |
| `checklist_template` | Reusable checklist templates by deal type and stage |

### Start databases

```bash
docker compose -f docker-compose-db.yml up -d
```

### Run migrations

```bash
docker compose exec moso-re-be alembic upgrade head
```
