---
name: pa-url-research
description: Reading and analysing user-provided URLs for a presentation (research modes A and C) — fetching rendered pages with readable-text extraction and publication metadata, handling paywalls, PDFs and dead links, comparing sources, and staying strictly inside the provided links. Use when the user supplies links as source material.
---

# URL research

## Fetch
```bash
PA="${PA_HOME:-$HOME/presentation-architect}"
node "$PA/engine/bin/pa.mjs" fetch "<url1>" "<url2>" --into <presentation-dir>
```
- Renders the page in Chromium (JS sites work), extracts the article with Mozilla Readability, records title, publisher, author, published/modified dates (meta tags + JSON-LD), canonical URL, HTTP status → `research/sources/W<n>-<slug>.md` + `index.json`.
- Failures are recorded as `status: inaccessible` with the reason (HTTP 4xx/5xx, timeout, private host refused).
- Fallbacks: **PDF URLs** → WebFetch the URL (it saves binary content) or ask the user to download it, then `pa import`. **Paywall/login** → note `paywalled`; use only the visible abstract; never try to bypass. **Content < 300 chars** (`partial`) → try WebFetch once; otherwise record as partial.

## Read and analyse
For each source write a short source card in your working notes (not on slides):
- What kind of source (primary data, analysis, opinion, vendor marketing), who published it, when, for whom.
- Key claims with the exact sentence (verbatim quote → `facts-and-statistics.json` `quote`).
- Numbers with unit, period, geography, methodology if stated.
- Limitations: sample, date, conflicts of interest.

## Compare sources
Build a claim × source matrix for the 5–10 claims the deck depends on: agree / disagree / silent. Disagreements go to `conflicts` and knowledge-gaps.md with the likely reason (different year, scope, definition, currency).

## Mode discipline
- Mode A: only the given URLs. Following a link found *inside* a page is **not** allowed unless the user said so — list it as "suggested additional source" in knowledge-gaps.md instead.
- Mode C: user URLs are primary; external sources go in with `origin: external` and must be within the authorization scope.
- Never "remember" a statistic from training data to fill a gap.
