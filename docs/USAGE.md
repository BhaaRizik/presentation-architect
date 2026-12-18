# Usage

## Starting
- In any Claude Code session: `/pa-presentation <request>`. The main session takes the orchestrator role and delegates to the `pa-*` sub-agents.
- In a dedicated session: `claude --agent pa-orchestrator`, then describe what you need.
- In Claude Desktop: ask for a presentation with Presentation Architect (see CLAUDE_DESKTOP_SETUP).

## What to provide (any combination)
| You give | Mode chosen | Example |
|---|---|---|
| A topic and "research it" | B INTERNET_RESEARCH | "Board deck on retail media networks for a grocery chain; research the market; 15 slides" |
| URLs, "use only these" | A USER_PROVIDED_SOURCES | "10-min talk on JWST using only these 3 links" |
| Files (PDF, DOCX, PPTX, XLSX, CSV, MD) | D UPLOADED_MATERIALS_ONLY | "Q3 ops review from these files: ~/Docs/q3.pdf ~/Docs/kpis.xlsx" |
| Files or URLs plus permission to search | C HYBRID_RESEARCH | "Use my notes + this IEA page; you may search for EU sales statistics only" |
| Finished content | none | "Turn this text into 8 slides" |
| An existing deck | improvement (D) | "Shorten this 40-slide PPTX to 15 slides and redesign it" |
Mention the audience, duration or slide count, language (en, ar, he) and style preferences if you have them. The team asks only for missing essentials.

## The gates
1. **Brief**: at most one round of questions.
2. **Storyline**: a table of action titles, messages, visuals and purposes. Reply "approve" or describe changes.
3. **Design**: 1–3 concepts, each with rendered sample slides, palette, fonts and a motion profile recommendation. Pick one or adjust.
4. Production and QA run without interruptions, then you get the delivery report with the quality score and evidence.

## Presenting
Open `presentation.html` (double-click; Chrome or Edge recommended).
| Key | Action |
|---|---|
| → Space PgDn Enter / ← PgUp Backspace | next / previous (builds first) |
| F | fullscreen |
| P | presenter window: current slide, next slide, notes, timer, clock. Allow pop-ups. Put it on your laptop screen and the deck on the projector |
| O or Esc | overview grid (click a slide to jump) |
| N | notes panel on the same screen |
| A | autoplay on/off (`?autoplay` in the URL starts it; timing in deck.json or `data-duration`) |
| B / W | black / white screen |
| digits + Enter | go to slide |
| ? | help |
URL options: `#/7` (slide 7), `#/7/2` (build 2), `?motion=subtle|none` (tone down motion live), `?final` (no builds; everything visible).
The PDF (`presentation.pdf`) shows every slide in its completed state, for sharing and read-aheads.

## Changing a delivered deck
Ask in the same or a new session: "In <name>, change slide 6 to …". The orchestrator reads `project.json` and `approvals.md`, routes the change to the owning specialist, rebuilds, and re-runs QA. You can also edit `source/` yourself and run:
```bash
node ~/presentation-architect/engine/bin/pa.mjs all <name>
```

## Engine CLI
```
pa new <title> [--lang en|ar|he] [--out dir]    pa build|qa|pdf|all|open|package <dir>
pa research init <dir> --mode A|B|C|D          pa research validate <dir>
pa import <files…> --into <dir>                pa fetch <urls…> --into <dir>
pa fonts      pa doctor      pa paths
```
`<dir>` is a presentation folder or a name under the output root (`$PA_OUTPUT_DIR`, default `~/presentation-architect/output`).

## Example requests
- "Create a 15-slide investor update for our Series A board meeting from ~/Downloads/financials.xlsx and ~/Downloads/kpi-notes.md. Use only these files. Subtle motion."
- "أنشئ عرضًا باللغة العربية مدته ١٥ دقيقة عن أمن المعلومات لموظفي البنك الجدد، مع بحث على الإنترنت من مصادر موثوقة."
- "Redesign ~/Desktop/sales-kickoff.pptx in a cinematic conference style; keep all content and numbers."
