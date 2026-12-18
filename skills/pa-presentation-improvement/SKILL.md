---
name: pa-presentation-improvement
description: Improving existing presentations — importing an existing PPTX, PDF or HTML deck, diagnosing it (story, evidence, design, density), and redesigning, rewriting, condensing (e.g. 40 → 15 slides, 30 → 10 minutes) or expanding (adding depth, appendix, speaker notes) while preserving factual meaning and the owner's intent. Use when the user provides a deck to fix, refresh, shorten, lengthen, translate or restyle.
---

# Presentation improvement

## 1. Import & diagnose
- `pa import <deck.pptx|deck.pdf> --into <new-presentation-dir>` → slide-by-slide text, notes, media counts (PPTX) or page text (PDF). Read the original visually too (PDF pages via Read; PPTX → ask for a PDF export if visuals matter, or use the anthropic pptx skill to render thumbnails if available).
- Treat the deck as research mode **D** (uploaded material): its facts are the source; anything new needs the user's research authorization (mode C).
- Diagnosis table (write `diagnosis.md`): per slide — current title, actual message, evidence, density (words), visual type, problems (topic title, wall of text, wrong chart, no source…), keep/merge/cut/rewrite.
- Deck-level: governing thought present? narrative arc? audience fit? consistency? length vs time?

## 2. Choose the operation
| Request | Approach |
|---|---|
| **Redesign** (same content, new look) | Keep storyline (titles may sharpen), go to the design gate with 1–3 concepts, rebuild every slide in the runtime |
| **Content improvement** | Rewrite titles as action titles, convert bullets to structures, fix charts, add sources and notes; keep the design unless asked |
| **Condensing** | Identify the governing thought; keep slides that carry key messages; merge evidence into stronger single visuals; move detail to appendix; target slide count from the time budget; check nothing essential (decision, risks, ask) was cut |
| **Expansion** | Add depth where audience needs it (methodology, case, risks, backup data), speaker notes, appendix; new facts only from provided material or authorized research |
| **Translation / localization** | Rewrite natively (pa-slide-writing), switch to RTL setup (pa-rtl-i18n), re-check layouts — translated text length changes |

## 3. Preserve meaning
Keep numbers, names and commitments exactly; if a number looks wrong, flag it rather than "fixing" it; keep the owner's recommendations unless the user asks for a challenge (then put counter-arguments in notes or a separate memo).

## 4. Before/after
Deliver `improvement-summary.md`: what changed and why (slide mapping old → new), what was cut/moved, open questions. Optional: contact sheets side by side (old PDF pages vs new previews).

Then follow the normal workflow from the storyline gate (approve the new structure), design gate (if visual change), production, QA.
