#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

log()  { echo -e "${GREEN}[setup-dtkcapitals]${NC} $*"; }
warn() { echo -e "${YELLOW}[setup-dtkcapitals]${NC} $*"; }
err()  { echo -e "${RED}[setup-dtkcapitals]${NC} $*" >&2; }

# ---------------------------------------------------------------------------
# 1. Clone repos (skip if already present)
# ---------------------------------------------------------------------------
clone_if_missing() {
  local dir="$1"
  local url="$2"
  if [ -d "$dir/.git" ]; then
    warn "$dir already exists — skipping clone"
  else
    log "Cloning $url → $dir"
    git clone "$url" "$dir"
  fi
}

clone_if_missing tdk-capital-be git@github-doantruong120699:doantruong120699/tdk-capital-be.git
clone_if_missing tdk-capital-fe git@github-doantruong120699:doantruong120699/tdk-capital-fe.git
clone_if_missing tdk-capital-mobile git@github-doantruong120699:doantruong120699/tdk-capital-mobile.git

# ---------------------------------------------------------------------------
# 2. Checkout dev and pull latest code in each repo
# ---------------------------------------------------------------------------
sync_repo() {
  local dir="$1"
  log "[$dir] Checking out master and pulling latest..."
  git -C "$dir" checkout master
  git -C "$dir" pull origin master
}

sync_repo tdk-capital-be
sync_repo tdk-capital-fe
sync_repo tdk-capital-mobile

# ---------------------------------------------------------------------------
# 3. Start databases (skip if already running)
# ---------------------------------------------------------------------------
if docker compose -f tdk-capital-be/docker-compose.yml exec -T db pg_isready -U postgres &>/dev/null 2>&1; then
  warn "Databases already running — skipping"
else
  log "Starting databases (PostgreSQL + Redis)..."
  docker compose -f tdk-capital-be/docker-compose.yml up -d db redis

  log "Waiting for PostgreSQL to be ready..."
  for i in $(seq 1 30); do
    if docker compose -f tdk-capital-be/docker-compose.yml exec -T db pg_isready -U postgres &>/dev/null 2>&1; then
      log "PostgreSQL is ready"
      break
    fi
    if [ "$i" -eq 30 ]; then
      err "PostgreSQL did not become ready in time"
      exit 1
    fi
    sleep 1
  done
fi

# ---------------------------------------------------------------------------
# 4. Build and start backend + worker (sequentially to avoid BuildKit issues)
# ---------------------------------------------------------------------------
log "Building tdk-capital-be..."
docker compose -f tdk-capital-be/docker-compose.yml build backend worker

log "Starting tdk-capital-be (backend + worker)..."
docker compose -f tdk-capital-be/docker-compose.yml up -d backend worker

# ---------------------------------------------------------------------------
# 5. Build and start frontend
# ---------------------------------------------------------------------------
log "Building tdk-capital-fe..."
docker compose -f tdk-capital-fe/docker-compose.yml build nextjs

log "Starting tdk-capital-fe..."
docker compose -f tdk-capital-fe/docker-compose.yml up -d nextjs

# ---------------------------------------------------------------------------
# 6. Summary
# ---------------------------------------------------------------------------
echo ""
log "Services are up:"
echo "  Backend  → http://localhost:8000"
echo "  Frontend → http://localhost:3000"
echo "  API docs → http://localhost:8000/api/"
echo ""
log "Useful commands:"
echo "  docker compose -f tdk-capital-be/docker-compose.yml logs -f backend   # backend logs"
echo "  docker compose -f tdk-capital-be/docker-compose.yml logs -f worker    # celery worker logs"
echo "  docker compose -f tdk-capital-fe/docker-compose.yml logs -f nextjs    # frontend logs"
echo "  docker compose -f tdk-capital-be/docker-compose.yml down              # stop backend"
echo "  docker compose -f tdk-capital-fe/docker-compose.yml down              # stop frontend"
