---
name: pa-presentation-scoring
description: Evidence-based presentation quality scoring and content validation — the 9-dimension rubric (content accuracy, narrative quality, audience relevance, visual design, typography, data visualization, consistency, readability, technical integrity) with anchored score levels, weights, critical-issue caps, design-consistency checks, claim-by-claim content validation against the research package, and the quality-report.md template. Use for final QA and whenever a deck's quality must be judged.
---

# Presentation scoring

## Rubric (0–10 each; anchors)
| Dimension | Weight | 10 | 7 | 4 |
|---|---|---|---|---|
| **Content accuracy** | 15% | every number/quote traced to a source id, values identical, caveats stated | minor rounding/attribution gaps | unsourced or wrong numbers |
| **Narrative quality** | 15% | titles alone tell a persuasive story; strong open & close; clear turning point | logical but flat; some topic titles | list of facts, no argument |
| **Audience relevance** | 10% | depth, tone, objections handled for this audience; clear ask | mostly fits; generic in places | wrong level/tone |
| **Visual design** | 15% | distinctive, purposeful identity; strong hierarchy; varied compositions | clean but template-like | cluttered or generic-AI look |
| **Typography** | 10% | consistent scale, excellent micro-typography, no awkward breaks | minor inconsistencies | mixed sizes, widows, tiny text |
| **Data visualization** | 10% | right chart per message, highlighted takeaway, honest axes, labelled | correct but undifferentiated | wrong chart types, clutter, misleading |
| **Consistency** | 10% | anchors, grid, palette, type identical across slides | 1–2 deviations | visibly inconsistent |
| **Readability** | 10% | legible from the back of the room; contrast ≥ AA everywhere; ≤ word budgets | a few dense slides | walls of text, low contrast |
| **Technical integrity** | 5% | 0 critical/major automated findings, PDF valid, offline, nav works, notes on every slide | minor findings only | broken assets, errors |
N/A dimensions (e.g. no data in a keynote) are excluded and weights renormalized.

**Overall** = weighted mean, one decimal. **Caps**: any open critical issue → overall ≤ 6.0; any fabricated or contradicted fact → content accuracy ≤ 3 and overall ≤ 5.0; research-mode violation → overall ≤ 5.0.
**Target ≥ 9.0.** 9 = a senior designer and a partner-level consultant would present it unchanged.

## Evidence rules
Each score: one line of evidence citing slide numbers, PNG paths, metrics (word counts, contrast minimums, finding counts) or fact ids. Deductions name the slide. No evidence → no score.

## Content validation procedure
1. List every number, date, name, quote and claim on each slide (read slide HTML and PNG).
2. Map to `facts-and-statistics.json` ids (or user-provided text). Check value, unit, period, scope; quotes verbatim.
3. Check source lines exist where external facts appear and that citations.md/appendix contains them.
4. Check the research mode: no external facts in A/D decks.
5. Check illustrative/hypothetical content is labelled.
Mismatches → critical repair items.

## Design-consistency checks
Anchors in identical positions (compare PNGs); font sizes per level identical (grep theme/slides CSS); colors only from tokens; same image treatment; same chart styling; no three consecutive identical layouts.

## quality-report.md template
```
# Quality report — <title>
Date · engine version · slides · language/dir · motion profile · research mode
## Verdict
Overall **9.2 / 10** — deliverable. (or: not deliverable — reasons)
## Scores
| Dimension | Score | Evidence |
## Automated QA
critical / major / minor counts, contrast minimum, PDF validation (pages, fonts, max diff), live navigation result
## Slide review
| # | Title | Verdict | Notes |
## Issues fixed during QA
| Round | Slide | Issue | Fix | Verified |
## Remaining issues & limitations
## Files
```
