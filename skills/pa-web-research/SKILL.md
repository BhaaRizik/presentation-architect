---
name: pa-web-research
description: Independent internet research for presentations (research mode B, and authorized external search in mode C) — query strategy, source authority ranking, recency rules, cross-referencing statistics, recording publication dates, and avoiding SEO spam and AI-generated content farms. Use when the user authorizes searching the web for a presentation topic.
---

# Web research

## Plan before searching
Write 5–12 research questions the deck must answer (from the brief/strategy). For each: what evidence would settle it (a number, a definition, a case, an expert view) and the most likely authoritative publisher.

## Query strategy
- Start broad for the landscape, then narrow per question. Use the language of the audience too (Arabic/Hebrew sources for regional topics).
- Target primary sources with operators: `site:gov`, `site:europa.eu`, `site:imf.org`, `site:worldbank.org`, `site:oecd.org`, `site:sec.gov` (10-K), `filetype:pdf "annual report" <company> 2025`, `site:arxiv.org`, `site:nature.com`, regulator and statistics-office domains.
- Run independent searches in parallel. Use `extended` search mode only for niche, very recent, or hard-to-find facts.
- Fetch the best 2–4 results per question with `pa fetch … --into <dir>` (rendered text + dates) or WebFetch for PDFs.

## Authority ladder (prefer higher)
1. Primary data: statistics offices, central banks, regulators, company filings, standards bodies, peer-reviewed papers, official documentation.
2. Established research orgs/analysts with methodology (IMF, OECD, Pew, Gartner/IDC summaries, McKinsey Global Institute).
3. Reputable press citing primary sources (Reuters, FT, Bloomberg, AP, domain trade press).
4. Vendor content, blogs, Medium/LinkedIn posts — only for illustrative examples, labelled, never for key statistics.
Reject: content farms, uncited "statistics" pages, AI-generated listicles, pages without a date for time-sensitive claims.

## Recency
Record `published` for every source. Time-sensitive claims (markets, tech adoption, prices, regulations) should be ≤ 24 months old; older figures are labelled with their year on the slide ("2022 data"). Note when a newer edition likely exists.

## Cross-reference
Every statistic that appears on a slide needs either one primary source or two independent secondary sources. When numbers differ, keep both in the fact record, explain the difference (scope, definition, year, currency), and pick one consistently with a footnote.

## Output
Add sources with `origin: "external"` to sources.json; facts with quotes to facts-and-statistics.json; search queries and dead ends in knowledge-gaps.md ("searched X, Y — no primary source found for Z").
