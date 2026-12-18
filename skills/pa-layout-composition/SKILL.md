---
name: pa-layout-composition
description: Slide layout and visual hierarchy for a 1920×1080 canvas — grids (12-column, modular, golden/asymmetric), safe areas and margins, alignment, whitespace, focal points, reading order (LTR and RTL), scale contrast, grouping and proximity, density control, and composition variety across a deck. Use when composing slides, defining a layout system, or fixing cramped, cluttered or monotonous slides.
---

# Layout & visual hierarchy

## Canvas and grid
- Canvas 1920×1080; safe area via `--pa-safe-x` (96–160px) and `--pa-safe-y` (72–120px). Nothing important outside it except deliberate full-bleed imagery.
- 12-column grid: content width 1920 − 2·safe-x; gutter = `--pa-gap` (32–56px). Common splits: 12 (full), 7|5, 8|4, 6|6, 5|7, 4|4|4, 3|3|3|3.
- Baseline rhythm: spacing in multiples of 8px (8, 16, 24, 32, 48, 64, 96, 128).
- In CSS use grid: `display:grid; grid-template-columns: 7fr 5fr; gap: var(--pa-gap)`. Keep a small set of composition classes in theme.css (`.grid-7-5`, `.grid-3`, `.stack`, `.bleed-left` …).

## Hierarchy (what is seen first, second, third)
1. **One focal point** per slide — the takeaway (title, hero number, highlighted bar).
2. Scale contrast ≥ 1.6× between levels (60px title vs 30px body); weight and color as secondary cues.
3. Reading order follows the script: LTR Z-pattern from top-left; RTL mirror from top-right. Mirror asymmetric layouts for RTL (`grid-template-columns` order flips automatically with `direction: rtl`; use logical properties: `margin-inline-start`, `padding-inline`, `inset-inline-start`, `text-align: start`).
4. Proximity groups related items; whitespace separates groups (space between groups ≥ 2× space within).
5. Alignment: everything snaps to grid lines; one left (start) edge per slide is ideal; avoid centered body text except on single-statement slides.

## Density control
- Presented decks: ≤ 40 words, ≤ 3 visual groups, ≥ 35% whitespace.
- Read-ahead decks: up to 90 words, 4–6 groups, still a clear focal point.
- If it doesn't fit: split, simplify, move detail to notes or appendix. Shrinking type below the scale is not a fix.

## Variety across the deck
Plan compositions across the storyline: no three consecutive slides with the same layout (QA flags it). Alternate: full-bleed image ↔ grid; dark ↔ light section breaks; big number ↔ chart ↔ diagram. Repeat only structural anchors (title position, kicker, source line, page number) for consistency.

## Common fixes
| Problem | Fix |
|---|---|
| Cramped | Remove 30% of text; increase safe area; fewer groups |
| Floating elements | Snap to the grid; align baselines; anchor to a shared edge |
| Everything same size | Promote one element (2× scale), demote the rest (muted color) |
| Dead zone | Rebalance with asymmetric split or enlarge the visual |
| Busy background | Scrim or solid panel behind text |
| Title wraps to 3 lines | Shorten the action title; don't reduce below `--pa-fs-h2` range |
