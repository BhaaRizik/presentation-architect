---
name: pa-presentation-structure
description: Structuring presentations — governing thought, Pyramid Principle (answer first, MECE grouping, vertical/horizontal logic), SCQA (Situation-Complication-Question-Answer), alternative frames per presentation type, dynamic slide-count calculation from duration and complexity, section architecture, appendix strategy, and the slide-by-slide storyline format. Use when building strategy.md or storyline.md or restructuring an existing deck.
---

# Presentation structure

## Governing thought
One sentence the whole deck proves. Test: if the audience remembers one thing, is it this? Is it a claim someone could disagree with? ("We should enter the Saudi SME payments market in Q3 2027 through a bank partnership" — not "Saudi payments overview").

## Pyramid Principle
- **Answer first**: governing thought up front (executive audiences) — evidence after.
- **Vertical logic**: each message answers "why/how?" of the one above it.
- **Horizontal logic**: siblings are MECE (mutually exclusive, collectively exhaustive) and either deductive (premise → premise → conclusion) or inductive (three independent reasons). Prefer inductive groups of 3 (max 5).
- Titles are claims; the slide body proves the title.

## SCQA
- **Situation** — what the audience agrees with today.
- **Complication** — what changed / the tension.
- **Question** — the question that follows (often implicit).
- **Answer** — your governing thought → then the pyramid.
Variants: executive (A-S-C-A: answer first), persuasive (S-C-Q-A), teaching (S-Q-A with examples).

## Frames by type
| Type | Frame |
|---|---|
| Decision / board | Answer → why (3 reasons) → options considered → risks & mitigations → decision & next steps |
| Investor | Problem → why now → solution → market → product/traction → business model → competition → team → financials → ask |
| Technical | Context & goals → constraints → architecture (build-up) → key decisions & trade-offs → risks → roadmap |
| Academic | Learning objectives → prior knowledge hook → concepts (concrete → abstract) → worked example → check for understanding → summary → further reading |
| Keynote | Hook → old world → turning point → new world → proof → call to action |
| Strategy | Where we are → where the market is going → where to play → how to win → what it takes → roadmap |

## Slide count (dynamic — never a fixed default)
1. User gave N → use N exactly; adapt density.
2. Else: `talk minutes ÷ minutes-per-slide` (type table in pa-presentation-brief), then adjust: +15% for data-heavy evidence, −20% for keynote style, + section dividers (1 per section if ≥ 4 sections), + title + closing, appendix not counted.
3. Read-ahead decks (no presenter): denser slides, fewer of them; every slide self-explanatory.
Give the user a range and a pick with the reasoning in one line.

## Section architecture
Title → (optional) executive summary → sections (each opens with a divider or a strong evidence slide) → synthesis → call to action/closing → appendix (sources, methodology, backup data). Agenda slides only for > 20 minutes or teaching contexts.

## storyline.md format
See pa-storytelling agent instructions: per slide `Action title / Message / Support (ids) / Visual / Purpose / Builds / Notes intent`, then the 60-second story (titles only) and the fact list.
