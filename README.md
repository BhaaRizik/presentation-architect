# Presentation Architect

An autonomous AI presentation team for **Claude Code** and **Claude Desktop**. It turns a topic, a list of URLs, uploaded documents, a dataset, a research report or an existing deck into a professional **interactive HTML presentation** and a **high-quality PDF**, with real research, a reviewed storyline, a presentation-specific visual identity, purposeful motion and visual QA of every rendered slide.

It is fully independent from the Software Engineering Team (architect, po, backend, frontend, qa, security, devops): every agent and skill is prefixed `pa-`, lives in this repository and is linked into `~/.claude` by a manifest-tracked installer.

```
You: /pa-presentation  "Board deck on launching a retail-media network, research the market, 15 slides"
 └─ pa-orchestrator ── brief ─▶ pa-research (mode B) ─▶ pa-strategist + pa-storytelling ─▶ ✋ storyline approval
                    ─▶ pa-designer (3 rendered concepts) + pa-motion ─▶ ✋ design approval
                    ─▶ pa-designer ∥ pa-visualization ─▶ pa-engineer ─▶ pa-motion
                    ─▶ pa-qa (renders + inspects every slide, scores ≥ 9/10, repair loop) ─▶ delivery
Output: presentation.html (one offline file) · presentation.pdf · source/ · research/ · quality-report.md · contact sheet
```

## Highlights
- **9 agents** (`pa-orchestrator` + 8 specialists) and **28 skills** covering strategy, research, storytelling, design, slide composition, visualization, motion, engineering, RTL, PDF and QA.
- **Four research modes**, enforced as a contract: A user URLs only · B internet research · C hybrid · D uploaded files only. Each produces a reusable research package with a source behind every claim. Source content is treated as untrusted, and prompt-injection attempts are flagged.
- **Own deck runtime instead of Slidev.** Slidev was tested and rejected for this use (details in [ARCHITECTURE](docs/ARCHITECTURE.md)). The runtime builds one self-contained HTML file with fonts, GSAP, ECharts and pre-rendered Mermaid inlined. It plays offline by double-click on macOS and Windows and has keyboard navigation, a presenter view with notes and timer, an overview grid, autoplay and deep links.
- **Motion system**: 3 profiles (subtle / dynamic / cinematic), 10 transition types including morph (FLIP), element presets (text reveal, stagger, highlight, counters, SVG drawing), animated charts, diagram build-ups and GSAP timeline hooks. Every animation also has a completed state, so the PDF and reduced-motion playback show finished slides.
- **Visual QA pipeline** (Playwright/Chromium): renders every slide and builds a contact sheet. Automated checks cover clipping, overflow, overlap, tiny text, font fallback, missing assets, empty charts, contrast (WCAG, sampled from rendered pixels), RTL direction, text density, repetitive layouts, JS errors, offline violations and live keyboard navigation. Scoring uses a 9-dimension, evidence-based rubric.
- **PDF export and validation**: one 16:9 slide per page, vector charts, embedded fonts, extractable Arabic/Hebrew text, and a pixel comparison of every PDF page against the HTML render.
- **Languages**: English, Arabic and Hebrew. Bundled OFL fonts, mirrored layouts and bidi handling, RTL charts and timelines, RTL PDF validation.
- **Claude Desktop**: a local MCP server with 19 tools exposes the same engine and serves the same skill text, so both environments share one source of truth.

## Quick start
```bash
# macOS / Linux
git clone https://github.com/BhaaRizik/presentation-architect.git ~/presentation-architect
cd ~/presentation-architect && ./scripts/install.sh
```
```powershell
# Windows (PowerShell)
git clone https://github.com/BhaaRizik/presentation-architect.git $HOME\presentation-architect
cd $HOME\presentation-architect; powershell -ExecutionPolicy Bypass -File .\scripts\install.ps1
```
Then, in Claude Code from any directory:
```
/pa-presentation Create a 10-minute talk on <topic> for <audience>. Sources: <urls or file paths>
```
or start a dedicated session: `claude --agent pa-orchestrator`.

The engine also works on its own: `node ~/presentation-architect/engine/bin/pa.mjs help`.

## Documentation
| | |
|---|---|
| [INSTALLATION](docs/INSTALLATION.md) | Install, update/sync, backup, uninstall (both OSes) |
| [MACOS_SETUP](docs/MACOS_SETUP.md) · [WINDOWS_SETUP](docs/WINDOWS_SETUP.md) | Platform specifics |
| [CLAUDE_DESKTOP_SETUP](docs/CLAUDE_DESKTOP_SETUP.md) | MCP integration, capabilities and limitations vs Claude Code |
| [USAGE](docs/USAGE.md) | Requests, approval gates, presenting, editing, CLI |
| [ARCHITECTURE](docs/ARCHITECTURE.md) | System design and technology decisions |
| [AGENTS_REGISTRY](docs/AGENTS_REGISTRY.md) · [SKILLS_REGISTRY](docs/SKILLS_REGISTRY.md) | Team members and skill library |
| [RESEARCH_MODES](docs/RESEARCH_MODES.md) | The four research modes and the research package |
| [DESIGN_SYSTEM](docs/DESIGN_SYSTEM.md) | Runtime, tokens, fonts, motion, design directions |
| [TROUBLESHOOTING](docs/TROUBLESHOOTING.md) | Common problems and fixes |
| [design/resource-registry.md](design/resource-registry.md) | Third-party resources, licenses, vetting |
| [tests/e2e/RESULTS.md](tests/e2e/RESULTS.md) | End-to-end test results |

## Repository layout
```
agents/            pa-*.md sub-agent definitions (linked into ~/.claude/agents)
skills/pa-*/       SKILL.md (+ references/) (linked into ~/.claude/skills)
engine/            deck runtime, build, QA, PDF, research tooling, CLI (engine/bin/pa.mjs)
mcp/server.mjs     Claude Desktop MCP server
scripts/           install / sync / uninstall (.sh, .ps1) + install.mjs (shared core)
design/            resource registry
docs/              documentation
tests/             MCP integration test, E2E scenarios, fixtures, results
examples/          delivered sample presentations from the E2E tests
output/            your presentations (git-ignored)
```

## Requirements
Node.js ≥ 20.11, Git, and about 400 MB of disk (dependencies plus Chromium). Microsoft PowerPoint and Keynote are not needed.
