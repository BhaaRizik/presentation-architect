---
name: pa-deck-engineering
description: How to implement slides in the Presentation Architect deck runtime — deck.json, one-HTML-file-per-slide authoring, design-system classes, charts/diagrams/assets placement, speaker notes, JavaScript interactions, building the single-file offline presentation.html, and the build/QA commands. Use when writing or repairing slide source, adding interactions, or exporting HTML. Replaces Slidev for this team (Slidev evaluated: needs a server + Node 22 + CDN fonts; not portable offline).
---

# Deck engineering

## Why this runtime
Evaluated Slidev 53.5 (Dec 2026): build output is 36 ES-module files with absolute `/assets/` paths, Google-Fonts/CDN references and Node ≥ 22.22 — it does not open from a double-click and needs network. Presentation Architect uses its own runtime: the build inlines fonts, images, GSAP, ECharts, pre-rendered Mermaid SVG and the runtime into **one HTML file** that plays offline on macOS and Windows and prints to PDF deterministically. You keep full freedom: any HTML, CSS, SVG and JavaScript.

## Source layout
```
source/
  deck.json             # metadata + fonts + motion
  slides/NN-slug.html   # one <section class="slide"> per file, natural sort order
  styles/*.css          # theme.css (designer), slides.css (slide-specific), sorted by name
  charts/<id>.json|.js  # ECharts options
  diagrams/<id>.mmd     # Mermaid sources (pre-rendered to SVG at build)
  scripts/*.js          # deck scripts (motion hooks, interactions) — run after the runtime
  assets/               # images, logos, video (local only) + CREDITS.md
```

### deck.json
```json
{
  "title": "Market entry: Saudi B2B payments",
  "lang": "en", "dir": "ltr",
  "author": "…",
  "motion": "dynamic",                // none | subtle | dynamic | cinematic
  "transition": "push",               // optional deck default (else profile default)
  "stepAnim": "fade-up",              // default animation for data-step elements
  "fonts": [{ "id": "fraunces" }, { "id": "inter" }, { "id": "ibm-plex-sans", "weights": [400, 600] }],
  "fontSubsets": ["arabic"],          // add scripts used in a mostly-LTR deck (latin always included)
  "numberLocale": "en-US",
  "mermaid": { "themeVariables": { "primaryColor": "#F4EFE6" } },
  "gsapPlugins": [],                  // e.g. ["Flip", "MotionPathPlugin", "SplitText"] (bundled, free license)
  "autoplay": { "enabled": false, "interval": 8, "stepInterval": 2.5, "loop": false },
  "clickToAdvance": true,
  "slides": ["slides/01-title.html", "…"]   // optional explicit order; default = sorted files
}
```
`pa fonts` lists bundled font ids (all OFL, embedded as WOFF2).

### A slide
```html
<section class="slide s-evidence" id="growth" data-layout="chart-left" data-transition="push">
  <header class="kicker">02 · Market</header>
  <h2 class="title" data-fit>B2B payments will triple by 2030, led by SMEs</h2>
  <div class="grid-7-5">
    <div class="pa-chart" data-chart="b2b-growth" style="height:620px"></div>
    <ul class="points" data-anim="stagger">
      <li><b class="pa-num" data-anim="count" data-count-to="3.1" data-decimals="1" data-suffix="×">3.1×</b> volume 2024→2030</li>
      <li data-step="1">SMEs: 64% of new volume</li>
    </ul>
  </div>
  <p class="source">Source: SAMA Annual Report 2025 [S2]; analysis [F4]</p>
  <aside class="notes">Start with the 3× number. The SME share is the reason we lead with SME onboarding.</aside>
</section>
```
Rules:
- Canvas is **1920×1080** CSS px; the runtime scales it. Use px or the tokens (`--pa-fs-*`, `--pa-safe-x/y`, `--pa-gap`).
- The slide box has padding `var(--pa-safe-y) var(--pa-safe-x)` — full-bleed elements use `.pa-bleed` / absolute positioning with negative insets.
- Each slide has exactly one heading (`h1`/`h2`/`[data-title]`) — QA and the outline use it.
- Notes in `<aside class="notes">` (HTML allowed). Every slide gets notes.
- `data-fit` on headings shrinks them to fit their box (down to 60%) — a safety net, not a layout strategy.
- `data-layout="<archetype>"` names the composition (QA flags 3 identical layouts in a row).
- Use `class="pa-num"` for tabular numerals; `class="pa-ltr"` to isolate Latin/numbers inside RTL text.

### Charts & diagrams
- `<div class="pa-chart" data-chart="id" style="height:600px">` → `charts/id.json` (ECharts option) or `charts/id.js` with `PA.chart('id', ({rtl, cssVar, final}) => ({...}))`. Rendered with the SVG renderer and the deck theme `pa` built from `--pa-chart-1..8`, `--pa-chart-text`, `--pa-chart-grid`, `--pa-font-body`.
- `<div class="pa-mermaid" data-src="diagrams/id.mmd" style="height:640px">` → pre-rendered SVG at build (theme from tokens, `htmlLabels:false` for crisp PDF). Inline `<pre class="pa-mermaid">graph LR; A-->B</pre>` also works.
- Custom diagrams: inline `<svg viewBox>` — animate with `data-anim="draw"` / `data-step`.

### Assets
Reference as `assets/…` (from slides) or `../assets/…` (from styles). Everything is inlined as data URIs. **Remote URLs fail the build** (offline guarantee). Record origin + license in `assets/CREDITS.md`. Prefer SVG; raster images ≥ the displayed pixel size (QA flags upscaling).

### Scripts & interactions
`scripts/*.js` run after the runtime (wrapped in an IIFE). API: see `references/runtime-api.md`. Interactive elements must use `class="pa-interactive"` or be `a/button/input` so clicks don't advance the slide. Interactions must have a sensible static final state for the PDF.

## Commands
```bash
node ~/presentation-architect/engine/bin/pa.mjs build <dir>   # → presentation.html (+ qa/build.json)
node ~/presentation-architect/engine/bin/pa.mjs qa <dir>      # → previews/slide-NN.png, contact-sheet.png, qa/qa-report.json
node ~/presentation-architect/engine/bin/pa.mjs pdf <dir>     # → presentation.pdf + qa/pdf-report.json
node ~/presentation-architect/engine/bin/pa.mjs all <dir>     # all of the above + qa/automated-qa.md; exit 1 on critical
node ~/presentation-architect/engine/bin/pa.mjs open <dir>    # open in default browser
```
URL modes for manual checks: `presentation.html?final` (everything in end state), `?print`, `?motion=none|subtle|dynamic|cinematic`, `?slide=7`, `#/7/2` (slide 7, build 2), `?autoplay`.

## Engineering checklist before handing to QA
1. `pa all` exits 0 (no critical). 2. Read the contact sheet + every slide PNG you touched. 3. No build warnings about missing notes or fonts. 4. Numbers match research ids. 5. Interactions degrade to a correct static state.
