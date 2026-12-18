# Installation, sync and uninstall

The **source of truth** is the Git repository `~/presentation-architect` (private GitHub: `BhaaRizik/presentation-architect`). Claude only sees *links* (or tracked copies) of the `pa-*` agents and skills inside `~/.claude`. Each computer clones the repository and runs the installer, so installing on one computer never makes files appear on another.

## Prerequisites
| | macOS | Windows |
|---|---|---|
| Node.js ≥ 20.11 (LTS 22 recommended) | `brew install node` or nvm | `winget install OpenJS.NodeJS.LTS` |
| Git | Xcode CLT / `brew install git` | `winget install Git.Git` (also provides Git Bash, which Claude Code uses) |
| Claude Code | installed | installed |
| Claude Desktop (optional) | installed | installed |
| Disk | ~270 MB node_modules + ~110 MB Chromium | same |
| GitHub access to the private repo | `gh auth login` | `gh auth login` or Git Credential Manager |

**Clone to `~/presentation-architect`** (on Windows `%USERPROFILE%\presentation-architect`). The skills and agents call the engine at `~/presentation-architect/engine/bin/pa.mjs`. If you clone somewhere else, set the environment variable `PA_HOME` to the clone path. The installer warns you if that's needed.

## Install
```bash
git clone https://github.com/BhaaRizik/presentation-architect.git ~/presentation-architect
cd ~/presentation-architect
./scripts/install.sh            # macOS / Linux
```
```powershell
git clone https://github.com/BhaaRizik/presentation-architect.git "$HOME\presentation-architect"
cd "$HOME\presentation-architect"
powershell -ExecutionPolicy Bypass -File .\scripts\install.ps1
```
What it does:
1. Checks the Node version, then runs `npm ci`, which installs the exact locked dependency versions.
2. Runs `npx playwright install chromium`, the browser used for rendering, QA and PDF.
3. Runs `node scripts/install.mjs install`:
   - Links `agents/pa-*.md` into `~/.claude/agents/` and `skills/pa-*/` into `~/.claude/skills/`.
   - Writes a manifest to `~/.claude/.presentation-architect/manifest.json`.
   - Never overwrites a file it didn't install. Those are skipped with a message; `--force` backs them up to `~/.claude/backups/presentation-architect/<timestamp>/` first and then replaces them.
   - Adds the Claude Desktop MCP server entry (merge-only, with a timestamped backup of `claude_desktop_config.json`). Skip it with `--no-desktop` / `-NoDesktop`.
4. Runs `pa doctor`.

It does **not** modify `settings.json`, `CLAUDE.md`, other agents or skills, plugins, or other MCP servers (`~/.claude/.mcp.json`, `~/.claude.json`).

Options: `--copy` (tracked copies instead of links), `--force`, `--no-desktop`, `--dry-run`. Environment variables: `PA_SKIP_NPM=1`, `PA_SKIP_BROWSER=1`, `PA_OUTPUT_DIR=<dir>` (where presentations go; default `~/presentation-architect/output`), `CLAUDE_CONFIG_DIR` (non-default Claude config dir).

Verify:
```bash
node scripts/install.mjs status     # every item ✔, Desktop MCP entry shown
node engine/bin/pa.mjs doctor
npm run test:mcp                    # MCP server integration test (~5 s)
```
In Claude Code, `/pa-presentation` should appear in the slash-command list, and `claude --agent pa-orchestrator` should start the team.

## Update / synchronize between computers
After changes are pushed from either machine:
```bash
./scripts/sync.sh                   # macOS
```
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\sync.ps1    # Windows
```
Sync refuses to run with uncommitted local changes. Otherwise it runs `git pull --ff-only`, reinstalls dependencies when `package-lock.json` changed, ensures Chromium is present, and re-runs the idempotent install. With symlinks and junctions most updates are live immediately after `git pull`. Tracked copies (Windows without Developer Mode) need the sync script to refresh.

To change the team: edit files in the repository (never in `~/.claude`), commit, push, then sync on the other machine.

## Backups
- Manual snapshot before the first install on this Mac: `~/.claude/backups/presentation-architect/pre-install-*/` (agents and skills tarball plus the Desktop config).
- Installer backups when replacing foreign files: `~/.claude/backups/presentation-architect/<timestamp>/`.
- Desktop config backups: `claude_desktop_config.json.pa-backup-<timestamp>` next to the config file.

## Uninstall (removes only Presentation Architect)
```bash
./scripts/uninstall.sh              # or: node scripts/install.mjs uninstall
```
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\uninstall.ps1
```
Removes the `pa-*` links and copies listed in the manifest, the `presentation-architect` Desktop MCP entry (with a backup), and the manifest. Copies that you modified locally are kept unless you pass `--force`. The repository, `output/` and every non-PA Claude resource are left alone. To remove everything afterwards, delete the repository folder yourself.
