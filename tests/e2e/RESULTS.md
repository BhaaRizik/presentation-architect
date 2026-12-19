# E2E test results

Generated 2026-12-18T12:41:40.114Z by `tests/e2e/collect.mjs` from the artifacts in `output/e2e/`. Each scenario was run through the real agent team with `claude -p --agent pa-orchestrator` (headless, least-privilege tool allowlist). Approval gates were answered by the harness acting as a simulated user and logged in each `approvals.md`.

PASS means: HTML and PDF exist, 0 critical automated QA findings, and PDF validation passed. The score is the pa-qa rubric score from `quality-report.md`.

| Test | Result | Slides | Lang/dir · motion | Research | Gates approved | QA crit/major/minor | PDF | Score | Run time |
|---|---|---|---|---|---|---|---|---|---|
| t1-business-strategy | not run | | | | | | | |
| t2-tech-architecture | FAIL | ? | / ·  | none | 1 | — | — | — | 12.7 min |
| t3-academic-bayes | not run | | | | | | | |
| t4-urls-only | not run | | | | | | | |
| t5-uploaded-only | FAIL | ? | / ·  | D · 5 src · 38 facts | 0 | — | — | — | 9.7 min |
| t6-hybrid | not run | | | | | | | |
| t7-arabic-rtl | FAIL | ? | / ·  | NONE_USER_SUPPLIED_CONTENT | 1 | — | — | — | 7.8 min |
| t8-motion-diagrams | FAIL | ? | / ·  | none | 1 | — | — | — | 4.8 min |

## Details
### t2-tech-architecture
- Files: ✖ presentation.html · ✖ presentation.pdf · ✖ quality-report.md · ✖ previews/contact-sheet.png · ✔ storyline.md · ✖ design-proposal.md
- Specialists invoked: pa-designer, pa-motion, pa-storytelling, pa-strategist · tool calls: 45
- Build: ? · libraries:  · fonts: 
- PDF: —
- Live navigation: — · contrast min: —
- Approval log entries (APPROVED): 1
- Contact sheet: `output/e2e/t2-tech-architecture/previews/contact-sheet.png`

### t5-uploaded-only
- Files: ✖ presentation.html · ✖ presentation.pdf · ✖ quality-report.md · ✖ previews/contact-sheet.png · ✔ storyline.md · ✖ design-proposal.md
- Specialists invoked: pa-research, pa-storytelling, pa-strategist · tool calls: 52
- Build: ? · libraries:  · fonts: 
- PDF: —
- Live navigation: — · contrast min: —
- Approval log entries (APPROVED): 0
- Contact sheet: `output/e2e/t5-uploaded-only/previews/contact-sheet.png`

### t7-arabic-rtl
- Files: ✖ presentation.html · ✖ presentation.pdf · ✖ quality-report.md · ✖ previews/contact-sheet.png · ✔ storyline.md · ✖ design-proposal.md
- Specialists invoked: pa-designer, pa-motion, pa-storytelling, pa-strategist · tool calls: 40
- Build: ? · libraries:  · fonts: 
- PDF: —
- Live navigation: — · contrast min: —
- Approval log entries (APPROVED): 1
- Contact sheet: `output/e2e/t7-arabic-rtl/previews/contact-sheet.png`

### t8-motion-diagrams
- Files: ✖ presentation.html · ✖ presentation.pdf · ✖ quality-report.md · ✖ previews/contact-sheet.png · ✔ storyline.md · ✖ design-proposal.md
- Specialists invoked: pa-designer, pa-motion, pa-storytelling, pa-strategist · tool calls: 35
- Build: ? · libraries:  · fonts: 
- PDF: —
- Live navigation: — · contrast min: —
- Approval log entries (APPROVED): 1
- Contact sheet: `output/e2e/t8-motion-diagrams/previews/contact-sheet.png`

