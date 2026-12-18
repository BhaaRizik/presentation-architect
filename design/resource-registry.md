# Resource registry

Every third-party resource used by Presentation Architect, with its vetting result. Maintained per the `pa-resource-vetting` skill. New entries require a vetting table and the user's approval before adoption.

Vetting date for all entries below: 2026-12-18 (initial build). `npm audit --omit=dev`: **0 vulnerabilities** after removing exceljs.

## Adopted (runtime / engine)
| Resource | Version | License | Purpose | Notes from vetting |
|---|---|---|---|---|
| Playwright (+ Chromium 161 headless shell) | 1.66.1 | Apache-2.0 | Rendering, screenshots, PDF export, fetching pages | Microsoft-maintained, monthly releases; 1 dependency; cross-platform browser download (`npx playwright install chromium`); falls back to installed Chrome/Edge |
| GSAP | 3.15.1 | GSAP Standard "no charge" license | Animation engine (timelines, transitions, plugins) | Free for commercial use since 3.13 (Webflow). Not OSI open source: forbids use in tools that compete with Webflow's visual animation builders — our use (presentations) is permitted. 0 dependencies |
| Apache ECharts | 6.1.0 | Apache-2.0 | Charts (SVG renderer → vector PDF) | Apache Foundation project, active; 2 deps (tslib, zrender) |
| Mermaid | 13.0.0 | MIT | Diagrams, pre-rendered to SVG at build (not shipped in decks) | Active; 37 deps (build-time only, never in output HTML); `securityLevel: strict` |
| pdf.js (pdfjs-dist) | 6.5.438 | Apache-2.0 | PDF text extraction + PDF page rasterization for QA (runs inside Chromium) | Mozilla; declares Node ≥ 22 for its Node build — we only load the browser build in Chromium, so Node 20 is fine (npm prints an EBADENGINE warning) |
| pdf-lib | 1.17.1 | MIT | PDF metadata + font/geometry validation | Stable, low churn (last release 2021 but feature-complete; read-only use) |
| mammoth | 1.13.1 | BSD-2-Clause | DOCX → HTML → Markdown extraction | Active |
| JSZip | 3.10.2 | MIT (dual GPL) | PPTX/XLSX parsing (in memory, no extraction to disk → no Zip-Slip surface), packaging | Used under MIT |
| PapaParse | 5.7.2 | MIT | CSV parsing/export | 0 deps |
| @mozilla/readability | 0.6.0 | Apache-2.0 | Readable article extraction for URL research | Runs inside the page in Chromium |
| pixelmatch + pngjs | 8.0.0 / 7.0.0 | ISC / MIT | PDF↔HTML pixel comparison, contrast sampling | Tiny, 0–1 deps |
| @modelcontextprotocol/sdk + zod | 1.32.3 / 4.6.7 | MIT | Claude Desktop MCP server (stdio) | Official SDK |

## Fonts (all SIL Open Font License 1.1, via Fontsource npm packages, embedded as WOFF2)
Inter, Manrope, DM Sans, Space Grotesk, IBM Plex Sans, Fraunces, Playfair Display, Source Serif 4, JetBrains Mono, IBM Plex Sans Arabic, Cairo, Noto Kufi Arabic, Amiri, Heebo, Rubik, Noto Sans Hebrew, Frank Ruhl Libre. OFL permits embedding in documents (HTML/PDF) and redistribution; fonts may not be sold on their own.

## Evaluated and rejected
| Resource | Result | Reason |
|---|---|---|
| Slidev 53.5.1 | Not primary | Tested 2026-12-18: requires Node ≥ 22.22; build output is 36 ES-module files with absolute `/assets/` paths plus Google-Fonts/CDN references → does not play from a double-click/offline; ~850 MB dependency install; PDF export needs a matching Playwright browser. Our runtime meets the portability goal; Slidev remains an option for developer-centric decks later |
| exceljs 4.4.0 | Removed | Pulls `unzipper` (high-severity Zip-Slip advisory) and vulnerable `archiver`/`uuid`; replaced by a small JSZip-based XLSX reader |
| Reveal.js | Not adopted | Viable, but its plugin/CDN conventions and theming model add little over the custom runtime; PDF via its print CSS is less deterministic than our print mode |
| PptxGenJS (PowerPoint export) | Deferred | Optional per requirements; would require a parallel layout model — not built to avoid compromising the HTML/PDF architecture |
| Remote fonts/CDNs | Prohibited | Offline + cross-platform guarantee; build fails on remote URLs |

## Inspiration sources (principles only — never copied)
Financial Times / Reuters / New York Times graphics desks (chart craft), The Pudding (narrative data), Information is Beautiful Awards and Malofiej (information design), type foundry specimen sites (pairing), conference keynote recordings (pacing, cinematic transitions), Duarte "Resonate" (sparkline story structure), Barbara Minto "The Pyramid Principle" (structure).

## Candidate queue (not installed)
| Resource | Why consider | Required before adoption |
|---|---|---|
| Lucide icons (ISC) | Consistent open icon set for inline SVG | Vet, vendor a subset into the engine, add a `pa icon` helper |
| An OCR engine (e.g. Tesseract.js, Apache-2.0) | Scanned PDFs in mode D | Size/accuracy evaluation for Arabic & Hebrew |
| PptxGenJS (MIT) | Optional PPTX export | Design a static-export mapping that doesn't constrain HTML design |
