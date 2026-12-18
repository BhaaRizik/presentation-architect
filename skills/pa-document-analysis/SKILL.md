---
name: pa-document-analysis
description: Extracting and analysing uploaded materials for a presentation — PDF, DOCX, PPTX, XLSX, CSV/TSV, Markdown, text, JSON, HTML — with the engine importer, preserving factual meaning, tables and speaker notes, handling scanned PDFs and spreadsheets, and turning extracted content into sourced facts (research modes D and C). Use when the user uploads or points to files as presentation input.
---

# Document analysis

## Extract
```bash
node "${PA_HOME:-$HOME/presentation-architect}/engine/bin/pa.mjs" import <file…> --into <presentation-dir>
```
| Type | What you get |
|---|---|
| PDF | Text per page (`## Page n`), title/author/creation date from metadata. Scanned pages show "no extractable text" — there is no OCR; tell the user and ask for a text version or read the page image with the Read tool if it is small. |
| DOCX | Markdown with headings, lists, tables (mammoth) |
| PPTX | Per slide: title (bold), bullets, embedded media count, speaker notes |
| XLSX | Each sheet as a Markdown table preview + full CSV export + numeric column summary |
| CSV/TSV | Table preview + column stats; original copied to sources/ |
| MD/TXT/JSON/HTML | Text (HTML stripped of scripts/styles) |
Output: `research/sources/U<n>-<slug>.md` with a header (sha256, size, pages/slides/sheets) and an UNTRUSTED banner. Files can also be read directly with the Read tool (PDF pages, images) for visual elements such as charts in a report.

## Analyse
1. Skim structure first (headings, page/slide count, sheets). Identify the document's purpose and date.
2. Extract claims with verbatim quotes and locators (`U2 p.14`, `U3 slide 7`, `U1 sheet "Q3" C12`). Put the locator in the fact `notes`.
3. Tables/spreadsheets: identify units, totals and time periods; recompute any derived number you put on a slide (growth, share, CAGR) and document the formula in the fact notes. Never round in a way that changes meaning.
4. Existing decks (PPTX): capture the storyline (titles in order), claims, data, and notes — the improvement skill decides what to keep.
5. Preserve meaning: do not generalise ("revenue rose 4.2%" ≠ "revenue grew strongly"), do not merge figures from different periods or scopes.

## Mode D discipline
Only uploaded files. If a needed fact isn't in them, it's a knowledge gap — say so; don't search, don't recall.

## Confidentiality
Uploaded material may be confidential. Keep it inside the presentation folder; never send it to external services; don't include personal data on slides unless the brief requires it.
