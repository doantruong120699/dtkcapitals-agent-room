#!/usr/bin/env bash
# setup-agents-linux.sh — Install AI agent prerequisites on Linux (amd64 & arm64)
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

echo "=== AI Agent Team Setup (Linux ${ARCH}) ==="
echo ""

# Detect package manager
if command -v apt-get &>/dev/null; then
    PKG_MGR="apt"
elif command -v dnf &>/dev/null; then
    PKG_MGR="dnf"
elif command -v yum &>/dev/null; then
    PKG_MGR="yum"
else
    PKG_MGR="unknown"
fi

# ------------------------------------------------------------------
# 1. Node.js
# ------------------------------------------------------------------
if command -v node &>/dev/null; then
    info "Node.js $(node --version)"
else
    warn "Node.js not found. Installing..."
    if [[ "$PKG_MGR" == "apt" ]]; then
        curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
        sudo apt-get install -y nodejs
    elif [[ "$PKG_MGR" == "dnf" || "$PKG_MGR" == "yum" ]]; then
        curl -fsSL https://rpm.nodesource.com/setup_lts.x | sudo bash -
        sudo $PKG_MGR install -y nodejs
    else
        error "Cannot auto-install Node.js. Install manually from https://nodejs.org/"
        exit 1
    fi
    info "Node.js $(node --version)"
fi

# ------------------------------------------------------------------
# 2. Dolt (version-controlled database, required by Beads)
# ------------------------------------------------------------------
if command -v dolt &>/dev/null; then
    info "Dolt $(dolt version | head -1)"
else
    warn "Dolt not found. Installing..."
    sudo bash -c 'curl -L https://github.com/dolthub/dolt/releases/latest/download/install.sh | bash'
    info "Dolt installed: $(dolt version | head -1)"
fi

# ------------------------------------------------------------------
# 3. Beads (bd) — task tracking & agent coordination
# ------------------------------------------------------------------
if command -v bd &>/dev/null; then
    info "Beads $(bd --version)"
else
    warn "Beads (bd) not found. Installing via npm..."
    sudo npm install -g @beads/bd
    info "Beads installed: $(bd --version)"
fi

# ------------------------------------------------------------------
# 4. GitHub CLI (gh) — PR creation
# ------------------------------------------------------------------
if command -v gh &>/dev/null; then
    info "GitHub CLI $(gh --version | head -1)"
else
    warn "GitHub CLI (gh) not found. Installing..."
    if [[ "$PKG_MGR" == "apt" ]]; then
        sudo mkdir -p -m 755 /etc/apt/keyrings
        curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg | sudo tee /etc/apt/keyrings/githubcli-archive-keyring.gpg > /dev/null
        sudo chmod go+r /etc/apt/keyrings/githubcli-archive-keyring.gpg
        echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" | sudo tee /etc/apt/sources.list.d/github-cli.list > /dev/null
        sudo apt-get update
        sudo apt-get install -y gh
    elif [[ "$PKG_MGR" == "dnf" || "$PKG_MGR" == "yum" ]]; then
        sudo $PKG_MGR install -y 'dnf-command(config-manager)' 2>/dev/null || true
        sudo $PKG_MGR config-manager --add-repo https://cli.github.com/packages/rpm/gh-cli.repo
        sudo $PKG_MGR install -y gh
    else
        error "Cannot auto-install gh. Install from https://cli.github.com/"
    fi
    if command -v gh &>/dev/null; then
        info "GitHub CLI installed: $(gh --version | head -1)"
    fi
fi

# ------------------------------------------------------------------
# 5. Initialize Beads in this repo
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
# 6. Verify
# ------------------------------------------------------------------
echo ""
echo "=== Verification ==="
echo ""
echo "  bd:   $(bd --version)"
echo "  dolt: $(dolt version | head -1)"
echo "  gh:   $(gh --version 2>/dev/null | head -1 || echo 'not installed')"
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
