---
name: pa-fact-checking
description: Verifying claims and managing citations for presentations — claim extraction, cross-referencing, unit/currency/date normalization, detecting misquoted or stale statistics, conflict handling, confidence labels, citation formats for slides, notes and appendix, and the final slide-by-slide content check against the research package. Use when validating research findings or checking a deck's numbers and quotes.
---

# Fact checking and citations

## Verify each claim
1. **Locate** the exact supporting passage (verbatim). No passage → `unverified`.
2. **Check context**: same metric definition, geography, period, currency, nominal vs real, survey base? A number torn from its context is a wrong number.
3. **Cross-reference**: primary source or ≥2 independent sources. Watch for circular citations (two articles both quoting the same press release = one source).
4. **Normalize**: units (bn vs tn), currency (state FX rate + date if converted), percentages vs percentage points, fiscal vs calendar years.
5. **Recompute derived numbers** (growth %, CAGR = (end/start)^(1/years) − 1, shares). Document the formula in `notes`.
6. **Label confidence**: verified · single-source · conflicting · unverified.

## Red flags
Round, unsourced "studies show" numbers; statistics older than the claim implies; vendor surveys with tiny samples; "up to" numbers presented as typical; extrapolations presented as measurements; quotes attributed to famous people (verify on a primary source, many are apocryphal).

## Citation formats
- **sources.json id** is the canonical key (`S3`, `W2`, `U1`).
- **On the slide** (source line, ≥ 16px, muted): `Source: IMF, World Economic Outlook (Oct 2026) [S3]` — short publisher + title + date. Multiple: `Sources: IMF WEO 2026 [S3]; World Bank WDI 2025 [S5]`. Derived: `Analysis based on [S3], [S5]`.
- **Speaker notes**: the full claim + quote locator (page, table) so the speaker can defend it.
- **citations.md / appendix slide**: `[S3] International Monetary Fund. World Economic Outlook: <subtitle>. October 2026. https://… (accessed 2026-12-18).` — author/publisher, title, date, URL or file name, accessed date. Academic decks may use APA 7: `Author, A. (Year). Title. Publisher. URL`.
- Uploaded files: `[U2] <file name>, <document title>, <date if known>, p. 14`.

## Deck content check (before delivery)
For every slide: each number/quote → fact id → source id exists → value identical (or rounding stated) → source line present. Record mismatches in the QA repair list as **critical**.
