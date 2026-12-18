---
name: pa-typography-color
description: Typography and color systems for presentation slides — bundled font selection and pairing (Latin, Arabic, Hebrew), type scales for a 1920×1080 canvas, weights, line length and leading, micro-typography; color theory for decks — palette construction, roles and tokens, accent discipline, dark vs light canvases, WCAG contrast targets for projection, colorblind-safe chart palettes, and semantic colors. Use when defining or fixing a deck's type and color.
---

# Typography & color

## Fonts (bundled, embedded, identical on macOS/Windows)
Run `pa fonts`. Pairing recipes:
| Voice | Display | Text | Mono |
|---|---|---|---|
| Rigorous / consulting | inter (600–700) | inter | — |
| Editorial / cultural | fraunces or playfair-display | inter or source-serif-4 | — |
| Technical | space-grotesk | inter | jetbrains-mono |
| Warm modern | manrope | dm-sans | — |
| Enterprise / finance | ibm-plex-sans (600) | ibm-plex-sans | jetbrains-mono |
| Academic | source-serif-4 | inter | jetbrains-mono |
| Arabic business/tech | ibm-plex-sans-arabic (600/700) | ibm-plex-sans-arabic | — |
| Arabic expressive | noto-kufi-arabic (titles) | cairo | — |
| Arabic formal/academic | amiri (titles) | ibm-plex-sans-arabic | — |
| Hebrew corporate/tech | heebo | heebo | — |
| Hebrew friendly | rubik | rubik | — |
| Hebrew editorial | frank-ruhl-libre | heebo | — |
CSS family names: variable fonts end in "Variable" (`'Inter Variable'`); static ones don't (`'IBM Plex Sans Arabic'`). Always end stacks with a generic family.

## Type scale (1920×1080)
| Token | Default | Range | Use |
|---|---|---|---|
| `--pa-fs-hero` | 140px | 120–320 | title slides, big numbers |
| `--pa-fs-h1` | 88px | 72–110 | section titles |
| `--pa-fs-h2` | 60px | 48–68 | slide action titles (2 lines max) |
| `--pa-fs-h3` | 40px | 34–46 | sub-heads, card titles |
| `--pa-fs-body` | 30px | 26–34 | body (presented) |
| `--pa-fs-small` | 24px | 22–26 | labels, dense read-ahead |
| `--pa-fs-caption` | 18px | 16–20 | sources, footnotes (≥ 16px) |
Leading: display 0.95–1.08, titles 1.05–1.15, body 1.3–1.45. Line length 35–70 characters (use `max-width: 30ch–44ch`). Tracking: negative (−0.01 to −0.04em) for big display, positive (+0.06 to +0.14em) for uppercase labels. Arabic: no negative tracking, never letter-spacing (breaks joining); leading +0.1.

Micro-typography: `font-variant-numeric: tabular-nums` for tables/KPIs (`.pa-num`), en dash for ranges (2024–2030), real quotes “ ” / « » / „ ", non-breaking space between number and unit (`12&nbsp;%` per locale), no widows in titles (`text-wrap: balance` on headings, `text-wrap: pretty` on body).

## Color system
Tokens (theme.css): `--pa-bg`, `--pa-surface`, `--pa-text`, `--pa-text-muted`, `--pa-accent`, `--pa-accent-2`, `--pa-line`, `--pa-highlight`, `--pa-chart-1..8`, `--pa-chart-text`, `--pa-chart-grid`, plus semantic `--pa-positive`, `--pa-negative`, `--pa-warning` when needed.
Construction:
1. Choose canvas (light / dark / warm paper / brand color field) from context — projectors wash out mid-tones; prefer strong value contrast.
2. Neutrals: 4–5 steps derived from the canvas hue (not pure grey) for text, muted text, lines, surfaces.
3. One primary accent for focus (≤ 10% of the slide area). Optional secondary accent for a second series or section coding.
4. Chart palette: start with accent for the focus series, then muted neutrals for context; categorical palettes ≤ 6 hues, colorblind-safe (avoid red/green pairs; test with deuteranopia simulation — vary lightness, not only hue).
5. Semantic colors only for meaning (positive/negative/status), always paired with a sign or icon.

## Contrast (measured by QA on rendered pixels)
Body text ≥ 4.5:1; large text (≥ 32px, or ≥ 24px bold) ≥ 3:1; target 7:1 for body on projectors. Text over images: add a scrim (`linear-gradient(rgba(0,0,0,.65), transparent)`) or a solid band. Muted text on tinted surfaces is the most common failure — check `--pa-text-muted` on `--pa-surface`.

Dark canvases: text #EDEDED-ish not pure white (halation), accents slightly desaturated, chart gridlines ≤ 15% opacity.
