#!/usr/bin/env bash
# setup-agents-mac.sh — Install AI agent prerequisites on macOS (Apple Silicon & Intel)
# https://github.com/steveyegge/beads

set -euo pipefail

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

info()  { echo -e "${GREEN}✓${NC} $1"; }
warn()  { echo -e "${YELLOW}⚠${NC} $1"; }
error() { echo -e "${RED}✗${NC} $1"; }

ARCH="$(uname -m)"

echo "=== AI Agent Team Setup (macOS ${ARCH}) ==="
echo ""

# ------------------------------------------------------------------
# 1. Homebrew
# ------------------------------------------------------------------
if command -v brew &>/dev/null; then
    info "Homebrew installed"
else
    warn "Homebrew not found. Installing..."
    /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
    # Add brew to PATH for Apple Silicon
    if [[ "$ARCH" == "arm64" && -f /opt/homebrew/bin/brew ]]; then
        eval "$(/opt/homebrew/bin/brew shellenv)"
    fi
    info "Homebrew installed"
fi

# ------------------------------------------------------------------
# 2. Node.js
# ------------------------------------------------------------------
if command -v node &>/dev/null; then
    info "Node.js $(node --version)"
else
    warn "Node.js not found. Installing via Homebrew..."
    brew install node
    info "Node.js $(node --version)"
fi

# ------------------------------------------------------------------
# 3. Dolt (version-controlled database, required by Beads)
# ------------------------------------------------------------------
if command -v dolt &>/dev/null; then
    info "Dolt $(dolt version | head -1)"
else
    warn "Dolt not found. Installing via Homebrew..."
    brew install dolt
    info "Dolt installed: $(dolt version | head -1)"
fi

# ------------------------------------------------------------------
# 4. Beads (bd) — task tracking & agent coordination
# ------------------------------------------------------------------
if command -v bd &>/dev/null; then
    info "Beads $(bd --version)"
else
    warn "Beads (bd) not found. Installing via npm..."
    npm install -g @beads/bd
    info "Beads installed: $(bd --version)"
fi

# ------------------------------------------------------------------
# 5. GitHub CLI (gh) — PR creation
# ------------------------------------------------------------------
if command -v gh &>/dev/null; then
    info "GitHub CLI $(gh --version | head -1)"
else
    warn "GitHub CLI (gh) not found. Installing via Homebrew..."
    brew install gh
    info "GitHub CLI installed: $(gh --version | head -1)"
fi

# ------------------------------------------------------------------
# 6. Initialize Beads in this repo
# ------------------------------------------------------------------
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

if [ -d ".beads" ]; then
    # Fresh clone: downloads the task database from the git remote. Never deletes existing issues.
    bd bootstrap --yes || warn "Beads database not ready — check git access to origin, then run: bd bootstrap"
else
    warn "Initializing Beads..."
    bd init
    info "Beads initialized"
fi

# ------------------------------------------------------------------
# 7. Verify
# ------------------------------------------------------------------
echo ""
echo "=== Verification ==="
echo ""
echo "  bd:   $(bd --version)"
echo "  dolt: $(dolt version | head -1)"
echo "  gh:   $(gh --version | head -1)"
echo "  node: $(node --version)"
bd list 2>/dev/null || true
echo ""
info "Setup complete! Agent team is ready."
echo ""
echo "Quick start:"
echo "  bd ready          — show unblocked tasks"
echo "  bd create \"Title\" — create a new task"
echo "  bd list           — list all tasks"
echo "  bd quickstart     — interactive tutorial"
