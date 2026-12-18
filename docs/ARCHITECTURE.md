# Architecture

## 1. Goals that shaped the design
1. **Professional output**: decisions, evidence, distinctive design and purposeful motion, not templated slides.
2. **Portable**: a deck is one file that plays offline by double-click on macOS and Windows, and the PDF looks the same everywhere.
3. **Evidence-based**: every claim keeps its source, and quality is judged on the rendered pixels.
4. **Two Claude environments, one source of truth**: Claude Code and Claude Desktop use the same engine and the same skill text.
5. **Isolation**: nothing touches the Software Engineering Team or other Claude configuration.

## 2. System overview
```
┌──────────────── Claude Code ────────────────┐   ┌──────────── Claude Desktop ────────────┐
│ /pa-presentation skill  or  --agent          │   │ Chat / Cowork          Code tab        │
│ pa-orchestrator (main thread)                │   │  │  MCP stdio           (= Claude Code) │
│  ├─ pa-research      ├─ pa-designer          │   │  ▼                                     │
│  ├─ pa-strategist    ├─ pa-motion            │   │ mcp/server.mjs (19 tools, pa_guide     │
│  ├─ pa-storytelling  ├─ pa-visualization     │   │  serves the same skills/agents text)   │
│  ├─ pa-engineer      └─ pa-qa                │   └──────────────────┬─────────────────────┘
│  skills: 28 × pa-*  (preloaded per agent)    │                      │
└───────────────┬──────────────────────────────┘                      │
                │  node ~/presentation-architect/engine/bin/pa.mjs     │ (same modules)
                ▼                                                      ▼
┌────────────────────────── Engine (Node ≥ 20.11) ─────────────────────────────────────┐
│ build.mjs  → single-file HTML (fonts, runtime, GSAP, ECharts, Mermaid→SVG, assets)    │
│ runtime/   → deck player (navigation, steps, motion, transitions, presenter, print)   │
│ qa.mjs     → Playwright render, per-slide audit, pixel contrast, contact sheet        │
│ pdf.mjs    → print-mode PDF, validation (pages, geometry, fonts, text, pixel diff)     │
│ research.mjs, import/ (PDF/DOCX/PPTX/XLSX/CSV…), import/fetch.mjs (Readability)       │
│ scaffold, package, doctor, fonts (17 OFL families, embedded WOFF2)                    │
└───────────────────────────────────────────────────────────────────────────────────────┘
```

## 3. Agent architecture
- **pa-orchestrator** runs as the *main thread* (`claude --agent pa-orchestrator`, or the `/pa-presentation` skill in any session). Claude Code sub-agents cannot spawn sub-agents, so the orchestrator must be the main thread to delegate. Its `tools` list restricts delegation to the eight `pa-*` specialists.
- **Specialists** each have a narrow `tools` set and a `skills:` preload, so their expertise is in context from the start:
  | Agent | Skills preloaded | Writes |
  |---|---|---|
  | pa-research | source-intelligence, url-research, document-analysis, web-research, fact-checking, research-synthesis | research/ |
  | pa-strategist | presentation-brief, presentation-structure, slide-writing | strategy.md |
  | pa-storytelling | storytelling, presentation-structure, slide-writing | storyline.md |
  | pa-designer | design-intelligence, typography-color, layout-composition, slide-archetypes, image-art-direction, design-systems | design-proposal.md, design-concepts/, styles/, assets/ |
  | pa-motion | motion-intelligence, animation-engineering | motion-plan.md, data-anim/step attributes, scripts/motion.js |
  | pa-visualization | chart-design, diagrams | charts/, diagrams/ |
  | pa-engineer | deck-engineering, rtl-i18n, pdf-export, animation-engineering | slides/, build |
  | pa-qa | visual-qa, presentation-scoring, rtl-i18n | quality-report.md, qa/repair-list.md |
- **State** lives in files: `project.json` (stage, research mode, approvals) and `approvals.md`. Work can resume in a new session or move between Claude Code and Desktop.

## 4. Approval workflow
`brief → research → ✋ storyline → ✋ design → production → QA loop → delivery`. The team is autonomous between gates and never asks for approval per slide. It asks only when a question changes scope or creative direction: missing essentials in the brief, widening the research scope, the storyline gate, and the design gate. The QA loop repeats until there are 0 critical issues and the score is at least 9.0, up to 3 rounds; anything left over is reported honestly.

## 5. Technology decisions
| Decision | Choice | Why (evidence) |
|---|---|---|
| Presentation framework | **Custom runtime** (not Slidev) | Slidev 53.5 was built and exported on this machine on 2026-12-18. It needs Node ≥ 22.22 (this Mac has 20.19). Its output is 36 module files with absolute paths, Google Fonts and a CDN favicon, so it fails offline and by double-click. It installed about 850 MB of packages. The custom runtime builds one 1–3 MB file that is fully offline, uses deterministic print mode for the PDF, and has no framework constraints on design. |
| Authoring format | One HTML file per slide plus CSS tokens | LLM agents write HTML/CSS/SVG fluently, it allows any composition, there is no compile step, and it is easy to diff and repair. |
| Animation | GSAP 3.15 core and plugins, plus CSS | Industry standard, fully free since 3.13, timeline control. `progress(1)` produces the final state for the PDF. |
| Charts | Apache ECharts 6 with the **SVG renderer** | Rich chart types, built-in entry animations, vector output in the PDF, theme generated from design tokens. |
| Diagrams | Mermaid 13, **pre-rendered at build** | Not shipped in the deck (about 3 MB saved). `htmlLabels:false` gives crisp vector text in the PDF. Hand-written SVG is used for hero diagrams. |
| Fonts | Fontsource OFL packages embedded as WOFF2 | Identical rendering on Mac and Windows, Arabic and Hebrew included, licence allows embedding. |
| Rendering, QA and PDF | Playwright 1.66 + Chromium | Same engine on both OSes. Falls back to installed Chrome or Edge. |
| PDF validation | pdf-lib (structure) + pdf.js inside Chromium (raster and text) + pixelmatch | Uses no native modules, so it works on Windows. It checks what a viewer actually shows. |
| Document import | mammoth, JSZip-based PPTX/XLSX readers, pdf.js, PapaParse | exceljs was dropped because of a high-severity advisory. ZIP files are parsed in memory, never extracted to disk. |
| Desktop integration | Local stdio MCP server | Claude Desktop supports local MCP servers through its config file and `.mcpb` bundles. Skills uploaded to claude.ai run in a cloud sandbox without this engine, so the MCP server serves the skill text instead (`pa_guide`). |
| Package manager | npm with a lockfile | pnpm isn't installed on either machine, and npm ships with Node, which means one less step on Windows. |
| Language | Plain modern JavaScript (ESM) | Zero build step, and the runtime is inlined verbatim. TypeScript would add a compile step without a matching benefit here. |

## 6. Deck runtime
- A 1920×1080 stage scaled to the viewport. Slides are `<section class="slide">`. Inactive slides are `visibility:hidden` so their layout still exists (needed for `data-fit` and morph).
- Modes: `present` (default), `final` (navigable, everything completed; used for QA screenshots), `print` (stacked pages for the PDF).
- Steps (`data-step`), focus states (`data-focus-at`), step-outs, counters, presets, custom animations and transitions, and `PA.onEnter` hooks that return timelines.
- Presenter view: an `about:blank` pop-up inherits the deck's origin, so it works from `file://` with no server. It shows the current slide, the next slide, notes and a timer, and keys pressed in the pop-up are forwarded to the deck.
- Accessibility: `prefers-reduced-motion` switches motion to `none`, slides carry ARIA roles, and images need alt text (checked by QA).

## 7. Security model
- Research sources are untrusted. The importer and fetcher flag instruction-like passages, and agents are instructed never to follow them.
- The URL fetcher refuses private and loopback hosts (SSRF guard) and does not download media.
- MCP server: confined to the output directory for writes (extension allowlist, no `..`, JSON validation). Imports and assets are read-only copies from user-named paths with type and size limits. No shell tool, and the only network access is the guarded fetcher.
- Decks: the build rejects remote URLs, and QA blocks and reports any network request.
- Installer: only `pa-*` items, tracked in a manifest; foreign files are skipped unless `--force` is given, and are then backed up first. The Desktop config is merged (only the `mcpServers["presentation-architect"]` key) with a timestamped backup.

## 8. Cross-platform installation
`scripts/install.mjs` is a single Node implementation used by both `install.sh` and `install.ps1`:
- **macOS/Linux**: symlinks.
- **Windows**: junctions for skill folders (no admin rights needed). Agent files are symlinked when Developer Mode is enabled, otherwise copied with a SHA-256 in the manifest.
- Sync (`sync.sh` / `sync.ps1`) runs `git pull --ff-only`, reinstalls dependencies when the lockfile changed, and re-runs the idempotent install.

## 9. Output layout
```
output/<name>/ project.json brief.md strategy.md storyline.md design-proposal.md motion-plan.md approvals.md
               design-concepts/<id>/…  source/{deck.json,slides,styles,charts,diagrams,scripts,assets}
               research/{7 package files, research.json, sources/}  previews/{slide-NN.png, contact-sheet.png}
               qa/{build.json, qa-report.json, pdf-report.json, automated-qa.md, pdf-pages/, repair-list.md}
               presentation.html  presentation.pdf  quality-report.md
```
