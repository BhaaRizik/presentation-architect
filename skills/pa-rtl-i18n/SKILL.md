---
name: pa-rtl-i18n
description: Right-to-left and multilingual presentations — Arabic and Hebrew decks (dir/lang, bundled Arabic/Hebrew fonts, mirrored layouts with logical CSS properties, bidi isolation for Latin/numbers inside RTL text, punctuation, numerals and number formatting, charts and timelines in RTL, animation direction), mixed-language content, English LTR decks with RTL quotes, and RTL PDF validation. Use for any deck in Arabic, Hebrew or mixed scripts.
---

# RTL & internationalization

## Deck setup
```json
{ "lang": "ar", "dir": "rtl", "fonts": [{ "id": "ibm-plex-sans-arabic", "weights": [400, 600, 700] }], "numberLocale": "ar-SA-u-nu-latn" }
```
- `lang` drives hyphenation/shaping; `dir` defaults to `rtl` for ar/he/fa/ur. Arabic/Hebrew font subsets are embedded automatically for ar/he decks; LTR decks quoting RTL text add `"fontSubsets": ["arabic"]` or `["hebrew"]` and a suitable font.
- Fonts: Arabic → ibm-plex-sans-arabic, cairo, noto-kufi-arabic (display), amiri (formal serif). Hebrew → heebo, rubik, noto-sans-hebrew, frank-ruhl-libre. These include Latin glyphs (except noto-kufi-arabic / noto-sans-hebrew: pair with inter). Put the RTL font first in the stack: `'IBM Plex Sans Arabic', 'Inter Variable', sans-serif`.
- Numerals: decide once per deck — Western digits (`ar-SA-u-nu-latn`, common in business/tech) or Arabic-Indic (`ar-SA`, traditional/formal). Hebrew uses Western digits. Counters use `numberLocale`.

## Layout mirroring
- The runtime sets `<html dir="rtl">`: flex/grid order, text alignment `start`, and the progress bar mirror automatically.
- In CSS use **logical properties** only: `margin-inline-start/end`, `padding-inline`, `inset-inline-start`, `border-inline-start`, `text-align: start`. Never `text-align: left` for text (QA flags `rtl-alignment`).
- Asymmetric compositions mirror: what sits at the start (left) in LTR sits at the start (right) in RTL — the reading entry point is top-right. Grids and flex rows flip automatically; absolutely positioned elements must use `inset-inline-start`.
- Directional icons (arrows, chevrons, progress) flip: `[dir="rtl"] .icon-dir { transform: scaleX(-1); }`. Don't flip logos, clocks, media play icons, charts' numeric content.
- Timelines and process flows run right→left. Charts: category/time axes `inverse: rtl`, value axis `position: rtl ? 'right' : 'left'` (use function chart options). Tables: first column on the right (automatic with `dir`).
- Motion: runtime mirrors `fade-left/right`, `reveal`, `grow-x`, slide/push transitions and swipe direction. Word-split text effects are disabled for RTL (joining safety) — use `fade-up`/`mask` on whole lines.

## Bidi (mixed scripts)
- Wrap Latin brand names, code, URLs, emails and numbers with units inside RTL sentences: `<span class="pa-ltr">AWS Lambda</span>`, `<bdi>` for user-generated strings. This keeps punctuation and parentheses on the correct side.
- Parentheses and quotes: use the script's conventions (Arabic « » or “ ”; Hebrew ״ for acronyms, ׳ geresh). Arabic comma ، and question mark ؟ — not Latin , ?.
- Percent: Arabic `٪` with Arabic-Indic digits, `%` with Western digits; Hebrew `%` after the number.
- Don't letter-space Arabic; don't use `text-transform: uppercase` styling cues (no case) — use weight/color instead.
- Line height +0.1–0.15 for Arabic diacritics; avoid fonts without full Arabic coverage (tofu = QA font-fallback/visual issue).

## Mixed-language decks
LTR deck with an Arabic quote: `<blockquote lang="ar" dir="rtl" class="pa-rtl">…</blockquote>` + font subset. RTL deck with English code: `<pre dir="ltr" class="pa-ltr">`.

## Validation (RTL decks)
1. `pa all` — QA checks direction/alignment of RTL text, font fallback, and the PDF report checks that Arabic/Hebrew text is **extractable** (proves real text with correct ToUnicode, not broken glyphs).
2. Visually inspect every PNG: letters joined (Arabic), correct word order in mixed sentences, punctuation at the visual end (left), numbers not reversed, mirrored layout, charts read right→left.
3. Inspect `qa/pdf-pages/page-NN.png` for the same in the PDF.
