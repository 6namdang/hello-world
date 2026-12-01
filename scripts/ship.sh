#!/usr/bin/env bash
# Commit, push, and deploy production in one step.
# Usage: ./scripts/ship.sh "commit message"

set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"

if [[ $# -lt 1 ]]; then
  echo "Usage: ./scripts/ship.sh \"commit message\"" >&2
  exit 1
fi

if [[ -z "${GIT_AUTHOR_NAME:-}" && -z "$(git config user.name || true)" ]]; then
  echo "Git user.name is not set. Set it, then run this script again." >&2
  exit 1
fi

message="$1"

if command -v python3 >/dev/null && command -v gh >/dev/null; then
  python3 scripts/github_stats.py || echo "GitHub statistics were not refreshed." >&2
fi

git add -A
if git diff --cached --quiet; then
  echo "No changes to commit. Pushing and deploying the current commit."
else
  git commit -m "$message"
fi

git push -u origin HEAD
vercel deploy --prod --yes --project hello-world --scope hoangs-projects-88a747e6
