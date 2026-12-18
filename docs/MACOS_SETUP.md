# macOS setup

Tested on macOS 15 (Darwin 24.6, Apple Silicon) with Node 20.19 (nvm), Claude Code 2.1.352 and Claude Desktop.

```bash
brew install node git gh          # if missing (or use nvm for Node)
gh auth login                     # access to the private repository
git clone https://github.com/BhaaRizik/presentation-architect.git ~/presentation-architect
cd ~/presentation-architect && ./scripts/install.sh
```
Notes:
- Agents and skills are **symlinks** into the repository, so `git pull` updates them immediately.
- Chromium is downloaded to `~/Library/Caches/ms-playwright`. If the download is blocked, set `PA_BROWSER_CHANNEL=chrome` to use the installed Google Chrome.
- **nvm users:** the Claude Desktop MCP entry stores the absolute path of the Node binary that ran the installer (e.g. `~/.nvm/versions/node/v20.19.0/bin/node`), because Desktop doesn't load your shell's PATH. If you remove that Node version, re-run `node scripts/install.mjs desktop install`.
- Open a deck: `node ~/presentation-architect/engine/bin/pa.mjs open <name>` or double-click `presentation.html`. Safari works, but Chrome is recommended for presenting (fullscreen and pop-up presenter view).
- Gatekeeper doesn't affect the engine: nothing is a signed app, everything runs under Node.
