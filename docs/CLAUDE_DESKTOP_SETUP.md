# Claude Desktop integration

## What Claude Desktop supports (December 2026) and what we use
| Desktop surface | Capability | Presentation Architect integration |
|---|---|---|
| **Code tab** | Runs Claude Code, so it reads `~/.claude/agents` and `~/.claude/skills` | **Full team** (sub-agents, skills, approval gates) with no extra setup once installed |
| **Chat / Cowork** | Local MCP servers (stdio) from `claude_desktop_config.json` or `.mcpb` bundles; file attachments; web search | **`presentation-architect` MCP server**: 19 tools plus a prompt; the engine and skill text are shared with Claude Code |
| Custom skills uploaded to claude.ai | Run in Anthropic's cloud code sandbox | Not used. The engine, Chromium and fonts live on your computer. The MCP tool `pa_guide` serves the same skill text instead, so there are no duplicate skill definitions |

## Setup
The installer does it automatically (merge-only, backed up). To do it manually:
```bash
node ~/presentation-architect/scripts/install.mjs desktop install     # add/refresh
node ~/presentation-architect/scripts/install.mjs desktop status
node ~/presentation-architect/scripts/install.mjs desktop uninstall   # remove only this entry
```
Resulting entry (macOS example; on Windows the paths are `C:\…`):
```json
"mcpServers": {
  "presentation-architect": {
    "command": "/Users/<you>/.nvm/versions/node/v20.19.0/bin/node",
    "args": ["/Users/<you>/presentation-architect/mcp/server.mjs"],
    "env": { "PA_OUTPUT_DIR": "/Users/<you>/presentation-architect/output" }
  }
}
```
Config file: macOS `~/Library/Application Support/Claude/claude_desktop_config.json`; Windows `%APPDATA%\Claude\claude_desktop_config.json` (Microsoft Store build: `%LOCALAPPDATA%\Packages\Claude_*\LocalCache\Roaming\Claude\`). Fully quit and restart Claude Desktop. The tools then appear under the connectors/tools menu as **presentation-architect**. Logs: macOS `~/Library/Logs/Claude/mcp-server-presentation-architect.log`, Windows `%LOCALAPPDATA%\Claude\logs\`.

Other existing MCP servers and settings are never replaced. Only the `presentation-architect` key is added or removed, after a timestamped backup.

## Tools
| Tool | Purpose |
|---|---|
| `pa_guide(topic)` | `"workflow"` (start here), `"list"`, any `pa-*` skill or agent role. This is the same text Claude Code uses |
| `pa_list_presentations`, `pa_create_presentation`, `pa_get_status` | Workspace management |
| `pa_write_file`, `pa_read_file` | Write and read brief, storyline, design files and slide source (confined to the presentation folder, text types only) |
| `pa_add_asset` | Copy a user-provided image or video into `source/assets/` |
| `pa_research_init`, `pa_research_validate` | Research package with mode A/B/C/D |
| `pa_import_documents` | PDF, DOCX, PPTX, XLSX, CSV, MD, TXT from local paths |
| `pa_fetch_urls`, `pa_read_source` | Fetch URLs (rendered, readable text, dates); read extracted sources |
| `pa_build`, `pa_run_qa`, `pa_export_pdf` | Build HTML; full pipeline (render, audit, PDF, validate) |
| `pa_get_preview` | Returns slide PNGs, the contact sheet, or rasterized PDF pages, so Claude can actually look at the output |
| `pa_open`, `pa_package` | Open the deck or PDF; zip the deliverables |
Prompt: **create_presentation** starts the workflow.

## Using it
In a Desktop chat: *"Use Presentation Architect to create a 10-minute deck for … Sources: https://… and ~/Documents/report.pdf."* Claude calls `pa_guide("workflow")` and then follows the same stages. You review the storyline and design concepts in the chat (Claude shows the rendered PNGs) and approve them. Deliverables are written to `~/presentation-architect/output/<name>/`.

**Uploaded attachments:** files dropped into the chat are visible to Claude but are not on disk for the engine. For mode D, either give the local path (e.g. `~/Downloads/report.pdf`) so `pa_import_documents` can read it, or let Claude quote from the attachment directly; in the second case provenance points to the attachment name.

## Differences from Claude Code
| | Claude Code | Claude Desktop chat/Cowork |
|---|---|---|
| Specialist sub-agents | Yes (parallel, isolated contexts) | No. One Claude plays the roles in sequence, guided by `pa_guide(<role>)` |
| Skills | Native, preloaded per agent | Served as tool output on demand |
| Shell | Yes | No. Engine features are exposed as tools only (safer) |
| Web research | WebSearch/WebFetch and `pa fetch` | Desktop web search (if enabled) and `pa_fetch_urls` |
| Approval gates | AskUserQuestion dialogs | Chat messages |
| Long jobs | Background tasks | Each tool call waits; `pa_run_qa` takes about 5–30 s per deck |
| Output | Same folder structure and engine | Same |

## Security
- Writes are confined to `PA_OUTPUT_DIR`, with an extension allowlist and no path traversal.
- Imports and assets are read-only copies of paths you name, with type and size limits.
- There is no shell tool. URL fetching refuses private-network hosts.
- Fetched and imported text is labelled untrusted, and injection attempts are flagged.
