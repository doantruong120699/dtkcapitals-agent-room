#!/usr/bin/env bash
# agent-worktree.sh — Isolated worktree of a product repo for one agent task.
#
# The product repos are git-ignored here, so a worktree of this workspace repo
# contains no product code. This creates the worktree in the product repo instead.
#
#   ./agent-worktree.sh add    <be|fe|mobile> <bead-id> <short-desc>   # prints the path (last line)
#   ./agent-worktree.sh remove <be|fe|mobile> <bead-id>                # refuses if there is uncommitted work
#   ./agent-worktree.sh list
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
usage() { sed -n '7,9p' "${BASH_SOURCE[0]}" | sed 's/^# *//' >&2; exit 1; }
die()   { echo "error: $*" >&2; exit 1; }

cmd="${1:-}"
if [ "$cmd" = list ]; then
  for r in be fe mobile; do
    if [ -d "$ROOT/tdk-capital-$r/.git" ]; then git -C "$ROOT/tdk-capital-$r" worktree list; fi
  done
  exit 0
fi

kind="${2:-}"; id="${3:-}"
case "$kind" in be|fe|mobile) ;; *) usage ;; esac
[[ "$id" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]] || usage
repo="$ROOT/tdk-capital-$kind"
path="$ROOT/.worktrees/$kind-$id"
[ -d "$repo/.git" ] || die "$repo not found — run ./setup-dtkcapitals.sh"

case "$cmd" in
  add)
    desc="${4:-}"
    [[ "$desc" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]] || usage
    [ ! -e "$path" ] || die "$path already exists"
    git -C "$repo" fetch --quiet origin master
    git -C "$repo" worktree add --quiet --no-track -b "agent/dev-$kind/$id-$desc" "$path" origin/master >&2
    # Docker Compose needs .env; copy it only where git ignores it, so it cannot be committed.
    if [ -f "$repo/.env" ] && git -C "$path" check-ignore -q .env; then
      cp -p "$repo/.env" "$path/.env"
    fi
    echo "$path"
    ;;
  remove)
    git -C "$repo" worktree remove "$path"
    ;;
  *) usage ;;
esac
