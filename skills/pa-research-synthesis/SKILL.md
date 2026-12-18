---
name: pa-research-synthesis
description: Turning raw sources and verified facts into a decision-ready research package for presentations — research summary, ranked key findings with "so what", knowledge gaps and conflicts, and visualization recommendations tied to specific data. Use after source gathering and fact checking, before the storyline is written.
---

# Research synthesis

## research-summary.md (≤ 1 page)
```
# Research summary — <topic>
Mode: B — INTERNET_RESEARCH · 14 sources (9 high, 4 medium, 1 low reliability) · prepared 2026-12-18
## Question
## Answer in brief (3–5 sentences, with source ids)
## Confidence (what is solid, what is contested, what is missing)
## Scope statement (what was and was not searched/read)
```

## key-findings.md
Ranked by importance to the deck's objective, not by source order:
```
1. **SME merchants drive 64% of new B2B payment volume (2024–25).** [F4: S2, S6] — verified
   So what: lead the go-to-market with SME onboarding.
   Visual: 100% stacked bar, SME vs enterprise share of new volume.
```
Group into themes (market, customer, competition, risks…) when > 10 findings. Each finding: claim, ids, confidence, implication, possible visual.

## knowledge-gaps.md
Sections: **Missing evidence** (what the deck would need and couldn't be found/allowed), **Conflicts** (claim, sources, values, likely reason, recommended treatment), **Inaccessible sources**, **Stale data**, **Assumptions** the storyline would have to make. Mark which gaps affect a key message — the orchestrator raises those at the storyline gate.

## visualization-recommendations.md
For each finding that deserves a visual: message, chart type and why (see pa-chart-design), exact data (fact ids or CSV + columns), highlight, caveats. Also flag qualitative findings that need diagrams (process, architecture, timeline, comparison matrix).

## Quality bar
- A strategist should be able to write the storyline from key-findings.md alone.
- No finding without ids; no orphan facts (every fact used or explicitly parked).
- Reusable: the package must make sense without the deck (dates, scope, mode stated).
