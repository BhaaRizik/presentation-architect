---
name: pa-slide-writing
description: Writing slide copy that executives and audiences absorb in seconds — action titles (headline writing), word budgets, bullets to structures, numbers and units formatting, plain-language rewriting, executive communication tone, speaker notes, and language-specific rules for Arabic and Hebrew copy. Use when writing or editing any text that appears on slides or in notes.
---

# Slide writing

## Action titles (headlines)
- A full sentence stating the takeaway: subject + verb + so-what. ≤ 14 words (≤ 2 lines at title size).
  - ✗ "Market overview" → ✓ "The SME segment will drive two-thirds of growth through 2030"
  - ✗ "Q3 results" → ✓ "Q3 revenue beat plan by 8% while margin held at 31%"
- Read only the titles in order → they must tell the whole story (the "ghost deck" test).
- Specific beats vague: numbers, names, timeframes. No clickbait, no question titles except deliberate rhetorical turns.
- Section dividers and title slide are the exceptions (short labels allowed).

## Word budgets (1920×1080, presented live)
| Slide kind | Max words on slide (excl. source line) |
|---|---|
| Keynote / cinematic | 15 |
| Standard presented | 40 |
| Evidence / data | 50 (title + labels + 1–3 short callouts) |
| Read-ahead / board pre-read | 90 |
More than that → split the slide, move detail to notes, or convert to a visual.

## From bullets to structure
Replace lists with the structure they hide: sequence → process/timeline; comparison → table/2-column; parts of a whole → grid of cards with numbers; cause → effect → flow diagram; priority → ranked bar. If bullets remain: ≤ 5, parallel grammar, ≤ 12 words each, no sub-bullets on presented decks.

## Numbers
- Round to what the audience needs (2 significant digits usually): $4.2B not $4,213,887,000.
- Always unit + period + scope: "€3.1B revenue (FY2025, EU only)".
- % vs percentage points: "margin rose 3 pp (from 28% to 31%)".
- Consistent formatting deck-wide (decimal separator, currency position, thousands separator by `numberLocale`).
- Big number slides: the number, one line of meaning, the source.

## Tone
Executive: direct, active voice, no hedging adverbs, no jargon the audience doesn't use. Academic: precise terms, defined on first use. Marketing: concrete benefits, sensory but honest. Never: "leverage synergies", "cutting-edge", "revolutionary", "in today's fast-paced world".

## Speaker notes
3–6 sentences: the point in one line, the talk track, the evidence detail (source + caveat), the transition to the next slide. Notes may be longer for read-ahead decks; they never contain new claims without sources.

## Arabic and Hebrew copy
- Write natively; avoid calque from English sentence order. Arabic: Modern Standard Arabic for formal decks unless the brief says dialect; consistent numerals (Western 0–9 or Arabic-Indic ٠–٩ per `numberLocale`, never mixed). Hebrew: avoid niqqud except where needed for clarity.
- Titles shorter than the English equivalent (Arabic runs ~20–25% longer).
- Latin brand names/acronyms inside RTL text: wrap in `<span class="pa-ltr">` so punctuation stays on the right side.
