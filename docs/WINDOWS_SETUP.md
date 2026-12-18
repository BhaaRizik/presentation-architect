# Windows setup (for the Windows partner machine)

Requirements: Windows 10 22H2 or Windows 11, PowerShell 5.1+ (PowerShell 7 recommended), Node.js ≥ 20.11, Git for Windows (Claude Code on Windows uses Git Bash for its shell), Claude Code, and optionally Claude Desktop.

## 1. Tools
```powershell
winget install OpenJS.NodeJS.LTS
winget install Git.Git
winget install GitHub.cli        # optional, for 'gh auth login'
```
Open a new terminal so PATH updates take effect. Check with `node --version` and `git --version`.

## 2. Clone and install
```powershell
gh auth login                                  # or sign in when Git prompts (Git Credential Manager)
git clone https://github.com/BhaaRizik/presentation-architect.git "$HOME\presentation-architect"
cd "$HOME\presentation-architect"
powershell -ExecutionPolicy Bypass -File .\scripts\install.ps1
```
`-ExecutionPolicy Bypass` applies only to this one invocation; it does not change system policy.

### Links vs copies on Windows
| Item | With Developer Mode (Settings › System › For developers) | Without |
|---|---|---|
| Skill folders | directory junctions (no admin needed) | junctions |
| Agent files | symlinks | **tracked copies** (SHA-256 in the manifest) |
Copies need `.\scripts\sync.ps1` after each `git pull` to refresh. The installer prints a note when copies were used. Force copies everywhere with `-Copy`.

## 3. Claude Desktop
The installer finds `%APPDATA%\Claude\claude_desktop_config.json`, or the Microsoft Store variant `%LOCALAPPDATA%\Packages\Claude_*\LocalCache\Roaming\Claude\`. It backs the file up and adds only the `presentation-architect` MCP server, then asks you to fully quit Claude Desktop (including the tray icon) and restart it. See [CLAUDE_DESKTOP_SETUP](CLAUDE_DESKTOP_SETUP.md).

## 4. Paths and shells
- Engine commands in the skills use `node ~/presentation-architect/engine/bin/pa.mjs`, which works in Git Bash (the shell Claude Code uses on Windows). In PowerShell type `node $HOME\presentation-architect\engine\bin\pa.mjs`.
- No paths are hard-coded: the engine uses Node's `path`, `os.homedir()` and `pathToFileURL`. Presentation folders support Unicode names (Arabic and Hebrew included).
- Fonts are embedded in every deck, so Windows renders exactly like macOS. No font installation is needed.

## 5. Browser for rendering
Playwright downloads Chromium to `%LOCALAPPDATA%\ms-playwright`. If corporate policy blocks the download, set `PA_BROWSER_CHANNEL=msedge` to use the built-in Microsoft Edge (Chromium-based):
```powershell
[Environment]::SetEnvironmentVariable('PA_BROWSER_CHANNEL', 'msedge', 'User')
```

## 6. Validate
```powershell
node scripts\install.mjs status
node engine\bin\pa.mjs doctor
npm run test:mcp
node engine\bin\pa.mjs new "Windows smoke test"
node engine\bin\pa.mjs all windows-smoke-test     # PASS expected; opens nothing
node engine\bin\pa.mjs open windows-smoke-test
```

## Validation status (be aware)
The Windows workflow was prepared and statically checked on macOS:
- The installer core (`install.mjs`) is the same Node code that was tested on macOS, including its Windows branches: junctions, copy fallback and Desktop config path detection.
- `install.ps1`, `sync.ps1` and `uninstall.ps1` are thin wrappers around it.
- There was no Windows machine during the build. Run the validation steps above on the partner's PC the first time, and report anything that fails (see TROUBLESHOOTING).
