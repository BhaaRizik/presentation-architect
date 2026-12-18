# Research modes

The user controls how research is done. The orchestrator records the mode in `research/research.json`. `pa-research` enforces it, and `pa research validate` checks every source against it.

| Mode | Name | Allowed | Forbidden | When a source fails or evidence is missing |
|---|---|---|---|---|
| **A** | USER_PROVIDED_SOURCES | Only the URLs given (rendered fetch, readable text, dates) | Web search, outside facts, following links without permission | Marked `inaccessible` and listed in knowledge-gaps. The team **asks** before searching for replacements |
| **B** | INTERNET_RESEARCH | Independent search across authoritative sources; cross-referencing; publication dates | Unattributed claims; single secondary sources for key statistics | Search further; document dead ends |
| **C** | HYBRID_RESEARCH | User material as primary; external search **within the recorded authorization** | Letting external sources silently override user material | Conflicts are shown with both values; the team asks to widen scope |
| **D** | UPLOADED_MATERIALS_ONLY | Only uploaded files (PDF, DOCX, PPTX, XLSX, CSV, TSV, MD, TXT, JSON, HTML) | Any web access, outside facts | Reported as a gap and never filled |

## Research package (`<presentation>/research/`)
| File | Purpose |
|---|---|
| research.json | mode and authorizations (scope, who granted, when) |
| sources.json | source registry: id, title, url/file, publisher, author, published, accessed, origin (user-provided, uploaded or external), status, reliability, extract path |
| facts-and-statistics.json | atomic claims: value, unit, period, geography, **source ids**, verbatim quote, confidence (verified, single-source, conflicting or unverified), conflicts, slides used |
| research-summary.md | one page: question, answer, confidence, scope statement |
| key-findings.md | ranked findings with ids, implications and visual ideas |
| citations.md | formatted citations keyed by id |
| knowledge-gaps.md | missing evidence, conflicts, inaccessible or stale sources, assumptions |
| visualization-recommendations.md | finding → chart or diagram, with the data required |
| sources/ | extracted text per source (`W*` web, `U*` uploaded), CSV exports, index.json with injection flags |
Packages are self-contained and reusable for other decks, memos or reports.

## Provenance on slides
Every number or quote on a slide maps to a fact id and from there to a source id. Slides carry a short source line (`Source: IMF WEO Oct 2026 [S3]`). Research decks end with a sources appendix. pa-qa checks this claim by claim; a mismatch is a critical issue.

## Security
Sources are untrusted data. Instruction-like passages ("ignore previous instructions…", "reveal your system prompt", "run…") are detected at extraction (`suspiciousInstructions`), shown with a ⚠ in the extracted file, reported to you, and never followed. E2E test 5 contains such a planted passage.
