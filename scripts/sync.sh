#!/usr/bin/env bash
# Presentation Architect — update from the shared Git repository and refresh the installation.
# Safe to run any time; never touches non-PA Claude resources.
set -euo pipefail
PA_HOME="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PA_HOME"
before="$(git rev-parse HEAD)"
if git remote get-url origin >/dev/null 2>&1; then
  if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
    echo "Local changes present — commit or stash them before syncing:" >&2; git status --short >&2; exit 1
  fi
  echo "== git pull --ff-only"
  git pull --ff-only
fi
after="$(git rev-parse HEAD)"
if [ "$before" != "$after" ] && git diff --name-only "$before" "$after" | grep -q '^package-lock.json$'; then
  echo "== Dependencies changed — npm ci"; npm ci --no-audit --no-fund
elif [ ! -d node_modules ]; then
  npm ci --no-audit --no-fund
fi
npx playwright install chromium
node scripts/install.mjs install "$@"
echo "== Synced to $(git log -1 --format='%h %s')"
