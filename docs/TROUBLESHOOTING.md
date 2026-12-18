# Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `/pa-presentation` not listed | Install didn't run or links are broken | `node ~/presentation-architect/scripts/install.mjs status`; re-run the installer; restart Claude Code |
| `claude --agent pa-orchestrator`: agent not found | Same | Same; check that `~/.claude/agents/pa-orchestrator.md` resolves |
| Installer says "skip … not installed by Presentation Architect" | A file with a `pa-` name already exists and wasn't installed by us | Inspect it; if it can be replaced, re-run with `--force` (it is backed up first) |
| `pa doctor`: Chromium ✖ | Browser not downloaded | `cd ~/presentation-architect && npx playwright install chromium`, or set `PA_BROWSER_CHANNEL=chrome` (macOS) or `msedge` (Windows) |
| `npm ci` EBADENGINE warning for pdfjs-dist | pdf.js declares Node 22 for its Node build | Harmless: we run pdf.js inside Chromium. Upgrading to Node 22 LTS removes the warning |
| Build error "Remote … not allowed offline" | An `http(s)://` image, font or CSS import in a slide or style | Download the licensed asset into `source/assets/` and reference it relatively |
| Build error "Unknown font id" | `deck.json` fonts list contains an id not in the catalog | `pa fonts` for the valid ids |
| QA `font-fallback` | CSS family name doesn't match the declared font | Variable fonts are named `'… Variable'`, e.g. `'Inter Variable'`; declare the id in deck.json |
| QA `text-overflow` / `clipped` | Too much content for the box | Cut copy or change the layout; `data-fit` only for headings |
| QA `contrast` on a photo slide | Text over a busy image | Add a scrim or panel; QA samples the real pixels |
| QA `navigation` critical | JS error or a step that never completes | See `qa/qa-report.json` → global; test with `presentation.html?noui` in a browser console |
| Element missing in the PDF but visible live | A hook animates but doesn't `return` its timeline | Return the GSAP timeline from `PA.onEnter` |
| Presenter view doesn't open | Pop-up blocked | Allow pop-ups for the file, or use N (notes panel) |
| Arabic letters disconnected | Letter-spacing or a word-split animation on Arabic text | Remove `letter-spacing`; don't use the `words` preset on RTL text (the runtime disables it automatically) |
| Claude Desktop doesn't show the tools | Desktop not restarted, or wrong Node path | Quit Desktop completely; `node scripts/install.mjs desktop status`; check `~/Library/Logs/Claude/mcp-server-presentation-architect.log` (Windows: `%LOCALAPPDATA%\Claude\logs`) |
| Desktop MCP stopped working after a Node upgrade (nvm) | The config points to the removed Node binary | `node scripts/install.mjs desktop install` with the new Node |
| Windows: agents not updated after `git pull` | Tracked copies (no symlink permission) | Run `.\scripts\sync.ps1`, or enable Developer Mode and reinstall |
| `pa fetch` "private host refused" | SSRF guard | Intended. For intranet pages, save them as PDF/HTML and use `pa import`. For trusted local testing only, set `PA_ALLOW_PRIVATE=1` |
| Scanned PDF imports as "no extractable text" | No OCR in the engine | Ask for a text-based PDF, or let Claude read the page images directly |
| Very large HTML/PDF | Oversized raster images | Resize assets to at most 2× display size (3840 px for full-bleed) |
