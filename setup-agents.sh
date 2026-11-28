#!/usr/bin/env bash
# setup-agents.sh — Auto-detect OS and run the correct setup script
# https://github.com/steveyegge/beads

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

case "$(uname)" in
    Darwin)
        echo "Detected macOS — running setup-agents-mac.sh"
        exec "$SCRIPT_DIR/setup-agents-mac.sh"
        ;;
    Linux)
        echo "Detected Linux — running setup-agents-linux.sh"
        exec "$SCRIPT_DIR/setup-agents-linux.sh"
        ;;
    MINGW*|MSYS*|CYGWIN*)
        # Git Bash / MSYS2 / Cygwin on Windows — hand off to the PowerShell script
        echo "Detected Windows — running setup-agents-windows.ps1"
        exec powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$(cygpath -w "$SCRIPT_DIR/setup-agents-windows.ps1")"
        ;;
    *)
        echo "Unsupported OS: $(uname). Use setup-agents-mac.sh, setup-agents-linux.sh or setup-agents-windows.ps1 directly."
        exit 1
        ;;
esac
