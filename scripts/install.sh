#!/usr/bin/env bash
# Presentation Architect — installer for macOS / Linux.
# Usage: ./scripts/install.sh [--copy] [--force] [--no-desktop] [--dry-run]
#   env PA_SKIP_NPM=1 (skip npm ci) · PA_SKIP_BROWSER=1 (skip Chromium download)
set -euo pipefail
PA_HOME="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PA_HOME"
echo "== Presentation Architect installer ($PA_HOME)"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js >= 20.11 is required. Install from https://nodejs.org or: brew install node" >&2; exit 1
fi
node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>20||(a===20&&b>=11)?0:1)' \
  || { echo "Node.js >= 20.11 required (found $(node --version))" >&2; exit 1; }
if [ "${PA_SKIP_NPM:-0}" != "1" ]; then
  echo "== Installing engine dependencies (npm ci)"
  npm ci --no-audit --no-fund
fi
if [ "${PA_SKIP_BROWSER:-0}" != "1" ]; then
  echo "== Ensuring Playwright Chromium (rendering, QA, PDF)"
  npx playwright install chromium
fi
echo "== Linking pa-* agents and skills into Claude Code"
set +e
node scripts/install.mjs install "$@"; rc=$?
set -e
echo "== Doctor"
node engine/bin/pa.mjs doctor || true
exit $rc
