#!/usr/bin/env bash
# Removes ONLY Presentation Architect resources (pa-* agents/skills listed in the install manifest
# and the "presentation-architect" Claude Desktop MCP entry). The repository and output/ are kept.
# Usage: ./scripts/uninstall.sh [--keep-desktop] [--force] [--dry-run]
set -euo pipefail
PA_HOME="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
node "$PA_HOME/scripts/install.mjs" uninstall "$@"
