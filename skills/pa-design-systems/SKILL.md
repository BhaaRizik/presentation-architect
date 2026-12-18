---
name: pa-design-systems
description: Encoding a presentation's visual identity as a design system for the Presentation Architect runtime — the theme.css token contract (colors, fonts, type scale, spacing, chart palette), component and composition classes, RTL-safe logical properties, dark/light variants, section color coding, documentation in DESIGN.md, and consistency checks. Use when implementing an approved design concept or refactoring a deck's styles.
---

# Deck design systems

## The contract (source/styles/theme.css)
```css
:root {
  /* canvas & text */
  --pa-bg: #F6F3EE; --pa-surface: #ECE6DC; --pa-text: #161514; --pa-text-muted: #5E5A54; --pa-line: rgba(22,21,20,.16);
  /* accents */
  --pa-accent: #B4432B; --pa-accent-2: #1F4E5F; --pa-highlight: rgba(180,67,43,.22);
  /* type */
  --pa-font-display: 'Fraunces Variable', Georgia, serif;
  --pa-font-body: 'Inter Variable', system-ui, sans-serif;
  --pa-font-mono: 'JetBrains Mono Variable', ui-monospace, monospace;
  --pa-fs-hero: 168px; --pa-fs-h1: 96px; --pa-fs-h2: 60px; --pa-fs-h3: 40px; --pa-fs-body: 30px; --pa-fs-small: 24px; --pa-fs-caption: 18px;
  /* space */
  --pa-safe-x: 128px; --pa-safe-y: 96px; --pa-gap: 48px;
  /* charts (runtime builds the ECharts + Mermaid theme from these) */
  --pa-chart-1: #B4432B; --pa-chart-2: #1F4E5F; --pa-chart-3: #C9A227; --pa-chart-4: #7A8B6F;
  --pa-chart-5: #8C6E9C; --pa-chart-6: #D08C60; --pa-chart-7: #4F7CAC; --pa-chart-8: #9A948B;
  --pa-chart-text: #5E5A54; --pa-chart-grid: rgba(22,21,20,.10);
  --pa-letterbox: #0E0D0C;
}
```
Fonts used here must be declared in deck.json `fonts` (ids from `pa fonts`) — QA flags fallbacks.

## Base elements (scoped to .slide)
Define `h1/h2/h3/p/ul/li/strong/em/a/blockquote/figure/figcaption/table` styles inside `.slide` so runtime UI is unaffected. Use `text-wrap: balance` on headings.

## Structural anchors (identical on every content slide)
`.kicker` (section/eyebrow label), `.title` (action title), `.source` (source line), `.page-num` (optional), footer/brand mark. Their position never moves within a deck.

## Composition classes
Grids (`.grid-7-5`, `.grid-6-6`, `.grid-3`, `.grid-4`), stacks (`.stack-sm/md/lg`), `.bleed` (full-bleed media), `.panel`, `.callout`, `.kpi`, `.tag`, `.divider`. Prefer CSS grid with named areas for complex slides. Keep ≤ ~25 classes — a system, not a CSS dump.

## Slide-level variants
`.slide.is-dark` (inverts tokens locally by redefining `--pa-bg/--pa-text/...` on the section), `.slide.is-accent` (color field), `.slide.s-section` (dividers). Redefining tokens on a section keeps charts/diagrams consistent automatically.

## RTL-safe CSS
Use logical properties everywhere: `margin-inline-start`, `padding-inline-end`, `inset-inline-start`, `border-inline-start`, `text-align: start/end`. Avoid `left/right` except for symmetric decoration. Directional icons/arrows: `[dir="rtl"] .arrow { transform: scaleX(-1) }`.

## DESIGN.md (source/styles/DESIGN.md)
Concept name, idea, token table, type scale, grid, class list with intended use, imagery rules, do/don't list. The engineer and future editors follow it.

## Consistency checks (before handing over)
- One type scale (grep for font-size values not in the scale).
- Colors only from tokens (grep for hex outside :root).
- Contrast pairs computed for text/bg, muted/bg, muted/surface, text on accent.
- Build a 3-slide specimen (title, chart, content) with `pa all` and inspect PNGs.
