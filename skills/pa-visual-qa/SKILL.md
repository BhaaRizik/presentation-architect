---
name: pa-visual-qa
description: Visual quality assurance for rendered presentations — the automated Playwright pipeline (build, render every slide, screenshots, contact sheet, audits for clipping, overflow, overlap, tiny text, font fallback, missing images, empty charts, pixel-sampled WCAG contrast, RTL direction, text density, repetitive layouts, JS errors, offline violations, live navigation), how to inspect slide PNGs like a senior designer, layout validation, and the automated repair loop. Use whenever a deck is built or changed.
---

# Visual QA

## 1. Run the pipeline
```bash
PA="${PA_HOME:-$HOME/presentation-architect}"
node "$PA/engine/bin/pa.mjs" all <dir>
```
Produces `previews/slide-NN.png` (1920×1080, final state), `previews/contact-sheet.png`, `qa/qa-report.json` (per-slide findings), `qa/pdf-report.json`, `qa/pdf-pages/`, `qa/automated-qa.md` (summary + gate). Exit code 1 = critical issues.

## 2. Automated checks (what the engine measures)
| Type | Severity | Meaning |
|---|---|---|
| clipped / slide-overflow / text-overflow | critical | content outside the slide or its container |
| missing-image / empty-chart / diagram-missing | critical | asset failed |
| js-error / js-error-live / external-request / navigation | critical | runtime broken, offline violated, keyboard nav stuck |
| overlap | major | text boxes overlap > 12% (allow deliberately with data-qa-allow-overlap) |
| tiny-text (< 16px) / font-fallback / rtl-direction / rtl-alignment / text-density > 140 words | major | readability/typography |
| contrast | major < 3:1 (body) / minor below WCAG AA | measured on rendered pixels around each text box |
| small-text (16–19px) / low-res-image / bullets > 6 / text-density > 90 / no-notes / no-heading / repetitive-layout / missing-alt | minor | polish |
Automated checks catch mechanics, not taste. You must look.

## 3. Inspect like a designer (Read every PNG)
Contact sheet first (rhythm, variety, consistency, section flow), then each slide at full size. Checklist per slide:
- **Hierarchy**: the takeaway is the first thing you see; title ≤ 2 lines; one focal point.
- **Alignment & spacing**: shared edges, consistent margins, no near-misses (elements 3–10px off a line), balanced whitespace, no cramped bottoms.
- **Typography**: no widows/orphans in titles, no awkward breaks ("of / the"), consistent sizes for same-level text, numbers tabular, units with numbers.
- **Data**: chart readable at a glance, highlight on the right element, labels unclipped, axis honest, source line present.
- **Imagery**: sharp, consistent treatment, text over images legible.
- **Consistency**: anchors (kicker, title, source, page number) in the same place; palette & type from the system.
- **RTL**: mirrored composition, joined Arabic letters, punctuation placement, numbers and Latin runs correct.
- **Narrative**: titles alone tell the story; no slide without a purpose.
Then compare the PDF pages that have diff findings.

## 4. Layout validation rules
Grid adherence, safe area respected, ≥ 35% whitespace on presented slides, ≤ 3 visual groups, no element closer than 24px to another group, text ≥ 20px (16px for sources), max 2 type families + mono.

## 5. Repair loop (automated-slide-repair)
For each finding write a repair item: slide · problem · evidence (finding type, PNG path, metric) · fix · owner.
| Finding | Preferred fix (in order) |
|---|---|
| overflow/clipped | cut copy → restructure layout → smaller scale step (never below type scale) |
| overlap | fix grid/positions → separate groups → allow only if decorative |
| contrast | use stronger token (text vs muted) → add scrim/panel → adjust token globally (designer) |
| font-fallback | declare font id in deck.json / fix family name |
| text-density | split slide → move detail to notes/appendix → convert list to structure |
| repetitive-layout | change archetype for the middle slide |
| empty-chart | fix option/data id; check data-step reachability |
Re-run `pa all` after each round; verify each fix in the new PNG. Max 3 rounds, then escalate remaining items honestly.
