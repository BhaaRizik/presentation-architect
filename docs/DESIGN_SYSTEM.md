# Design system

Presentation Architect has **no fixed template**. What is fixed is a *contract*: the runtime, the token names, the font catalog and the motion system. Each presentation gets its own identity on top of it (see `pa-design-intelligence`).

## Canvas
1920×1080 CSS px (16:9), scaled to any screen. Safe area `--pa-safe-x` / `--pa-safe-y`; 12-column grid with gap `--pa-gap`; 8 px spacing rhythm.

## Tokens (`source/styles/theme.css`)
| Group | Tokens |
|---|---|
| Color | `--pa-bg` `--pa-surface` `--pa-text` `--pa-text-muted` `--pa-accent` `--pa-accent-2` `--pa-line` `--pa-highlight` `--pa-letterbox` (+ semantic `--pa-positive/negative/warning` when needed) |
| Type | `--pa-font-display` `--pa-font-body` `--pa-font-mono`; scale `--pa-fs-hero` 140 · `--pa-fs-h1` 88 · `--pa-fs-h2` 60–64 · `--pa-fs-h3` 40–44 · `--pa-fs-body` 30–32 · `--pa-fs-small` 24 · `--pa-fs-caption` 18–20 (px) |
| Space | `--pa-safe-x` `--pa-safe-y` `--pa-gap` |
| Charts | `--pa-chart-1 … --pa-chart-8` `--pa-chart-text` `--pa-chart-grid`. The runtime builds the ECharts theme from these, and the build derives the Mermaid theme |
Redefining tokens on a `<section>` (e.g. `.slide.is-dark`) restyles that slide's charts and diagrams too.

## Fonts (embedded, SIL OFL 1.1)
`pa fonts` lists the catalog: Inter, Manrope, DM Sans, Space Grotesk, IBM Plex Sans, Fraunces, Playfair Display, Source Serif 4, JetBrains Mono · Arabic: IBM Plex Sans Arabic, Cairo, Noto Kufi Arabic, Amiri · Hebrew: Heebo, Rubik, Noto Sans Hebrew, Frank Ruhl Libre. Only the declared families, weights and script subsets are embedded.

## Design directions (ingredients that can be combined)
Consulting/Strategy · Corporate/Enterprise · Modern Minimalist · Technology/Engineering · Startup/Investor · Academic/Educational · Marketing/Creative · Financial/Analytical · Keynote-inspired · Cinematic/Conference. Details: `skills/pa-design-intelligence/references/directions.md`. A concept is one primary direction, a secondary influence, and a signature drawn from the subject.

## Slide archetypes
Title · executive summary · big number · KPI dashboard · comparison/options · timeline/roadmap · process · section divider · quote · image-led story · chart · diagram/architecture · agenda · closing/CTA · appendix/sources (`pa-slide-archetypes`).

## Motion
| Profile | For | Default transition | Element motion |
|---|---|---|---|
| subtle | business, finance, executive, academic | fade 0.45 s | fade/rise 18 px, 0.55 s |
| dynamic | technology, product, general | slide 0.65 s | rise 42 px, stagger, counters, chart growth |
| cinematic | keynotes, conferences, launches | zoom + blur 1.0 s | mask reveals, scale, sequenced diagrams |
Transitions: fade, slide, slide-up, push, zoom, scale, reveal, iris, morph (FLIP between `data-morph` keys), plus custom ones. Element presets: fade (4 directions), scale, zoom-in, pop, blur, reveal, reveal-up, grow-x/y, highlight, words, mask-words, count, draw, stagger. Hooks: `PA.onEnter(id, ctx => gsapTimeline)`. The completed state is guaranteed for the PDF, for `?final`, and for reduced motion.

## Quality floor (checked by QA on rendered pixels)
- Text at least 20 px (16 px for sources and captions).
- Contrast at least 4.5:1 for body text and 3:1 for large text.
- No clipping, overflow or overlap.
- Fonts actually loaded.
- No more than 3 consecutive slides with the same layout.
- Presented slides stay within 40–50 words.
