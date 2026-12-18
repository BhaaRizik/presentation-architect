---
name: pa-pdf-export
description: Exporting presentations to high-quality PDF from the final HTML with Playwright/Chromium — print mode with every animation completed, one slide per 16:9 page, embedded fonts, vector text and charts — and validating it (page count, geometry, embedded fonts, extractable text including Arabic/Hebrew, pixel comparison of every PDF page against the HTML render). Use when producing or troubleshooting the PDF deliverable.
---

# PDF export

## Export
```bash
node "${PA_HOME:-$HOME/presentation-architect}/engine/bin/pa.mjs" pdf <dir>     # or as part of: pa all <dir>
```
How it works: opens `presentation.html?print` from disk (offline, external requests blocked) → the runtime lays out every slide as a 1920×1080 page, completes all builds, counters, chart and diagram states and `PA.onEnter` timelines (`progress(1)`) → Chromium `page.pdf` with `printBackground`, CSS page size 1920×1080 px (= 1440×810 pt, 16:9), tagged PDF → metadata (title, creator).
Charts are SVG → vector in the PDF. Fonts: static fonts embed as TrueType/CID; variable fonts embed as Type3 glyph programs (Chromium behaviour) — both are embedded and text remains selectable/searchable.

## Validation (automatic) → qa/pdf-report.json
| Check | Severity on failure |
|---|---|
| Page count = slide count | critical |
| Every page 16:9 | critical |
| All fonts embedded | major |
| Pixel diff PDF page vs HTML preview (pdf.js render in Chromium) > 3% | minor; > 8% major (diff image in qa/pdf-pages/diff-NN.png) |
| Page without extractable text | minor (image-only slide?) |
| RTL deck without extractable Arabic/Hebrew text | critical |
PDF pages are rasterized to `qa/pdf-pages/page-NN.png` — QA looks at them.

## Troubleshooting
| Symptom | Cause → fix |
|---|---|
| Content cut at page bottom | Slide overflow → fix layout (QA flags `slide-overflow`) |
| Element invisible in PDF but visible live | Animation sets inline styles without returning a timeline → return the timeline from `PA.onEnter`; or element only shown via hover/JS state |
| Chart empty in PDF | Chart inside never-reached step or invalid option → check `empty-chart` finding |
| Fallback font in PDF | Font not declared in deck.json `fonts` |
| Background missing | Background set on `.pa-stage` instead of `.slide` (each slide must paint its own background) |
| Huge PDF (> 50 MB) | Oversized raster images → resize/compress assets to ≤ 2× display size |
| Mismatch diff on one page | Inspect diff image; usually a hook not returning its timeline or time-dependent content |

## Delivering
`presentation.pdf` sits next to `presentation.html`. For email read-ahead decks consider a version with denser notes (export the same deck; notes are not printed). Handout with notes is not built-in: if requested, create an appendix of notes slides or a separate notes document.
