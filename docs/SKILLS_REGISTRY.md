# Skills registry

28 skills, generated from `skills/pa-*/SKILL.md`. Installed as links in `~/.claude/skills/`. The requested list of about 60 skill topics was consolidated where topics overlapped; the **Covers** column maps the requested names to the skill that now holds them. No skill is a placeholder: each one has its responsibility, inputs, outputs, procedures and examples.

## Workflow

| Skill | Covers (requested names) | Used by | Lines | Summary |
|---|---|---|---|---|
| `pa-presentation` | (entry point / workflow) | pa-orchestrator | 78 | Presentation Architect entry point and end-to-end workflow |

## Strategy

| Skill | Covers (requested names) | Used by | Lines | Summary |
|---|---|---|---|---|
| `pa-presentation-brief` | presentation-brief, audience-analysis | pa-orchestrator, pa-strategist | 48 | Capturing a presentation brief and analysing the audience |
| `pa-presentation-structure` | presentation-structure, presentation-storyline, pyramid-principle, scqa-framework | pa-storytelling, pa-strategist | 44 | Structuring presentations |
| `pa-slide-writing` | slide-writing, headline-writing, executive-communication | pa-storytelling, pa-strategist | 44 | Writing slide copy that executives and audiences absorb in seconds |

## Storytelling

| Skill | Covers (requested names) | Used by | Lines | Summary |
|---|---|---|---|---|
| `pa-storytelling` | storytelling, cinematic-storytelling (narrative) | pa-storytelling | 47 | Narrative craft for presentations |

## Research

| Skill | Covers (requested names) | Used by | Lines | Summary |
|---|---|---|---|---|
| `pa-source-intelligence` | source-intelligence | pa-research | 65 | The research contract for Presentation Architect |
| `pa-url-research` | url-research | pa-research | 29 | Reading and analysing user-provided URLs for a presentation (research modes A and C) |
| `pa-document-analysis` | document-analysis | pa-research | 33 | Extracting and analysing uploaded materials for a presentation |
| `pa-web-research` | web-research | pa-research | 31 | Independent internet research for presentations (research mode B, and authorized external search in mode C) |
| `pa-fact-checking` | fact-checking, citation-management | pa-research | 27 | Verifying claims and managing citations for presentations |
| `pa-research-synthesis` | research-synthesis | pa-research | 36 | Turning raw sources and verified facts into a decision-ready research package for presentations |

## Design

| Skill | Covers (requested names) | Used by | Lines | Summary |
|---|---|---|---|---|
| `pa-design-intelligence` | design-intelligence (+ 10 directions, inspiration) | pa-designer | 84 | Presentation-specific visual design analysis and concept creation |
| `pa-typography-color` | typography-design, color-theory | pa-designer | 52 | Typography and color systems for presentation slides |
| `pa-layout-composition` | layout-design, visual-hierarchy | pa-designer | 37 | Slide layout and visual hierarchy for a 1920×1080 canvas |
| `pa-image-art-direction` | image-art-direction, svg-illustrations | pa-designer | 40 | Image and illustration direction for presentations |
| `pa-design-systems` | design-systems | pa-designer | 53 | Encoding a presentation's visual identity as a design system for the Presentation Architect runtime |

## Slide composition

| Skill | Covers (requested names) | Used by | Lines | Summary |
|---|---|---|---|---|
| `pa-slide-archetypes` | title-slide-design, executive-summary-design, kpi-dashboard-design, comparison-slides, timeline-design, process-diagrams (layout) | pa-designer | 78 | Proven slide compositions with HTML patterns for the Presentation Architect runtime |

## Visualization

| Skill | Covers (requested names) | Used by | Lines | Summary |
|---|---|---|---|---|
| `pa-chart-design` | chart-selection, chart-design, data-storytelling, financial-visualization, statistical-visualization | pa-visualization | 78 | Chart selection, design and data storytelling for presentations with Apache ECharts (SVG renderer) |
| `pa-diagrams` | technical-diagrams, process-diagrams | pa-visualization | 54 | Technical and process diagrams for presentations |

## Motion

| Skill | Covers (requested names) | Used by | Lines | Summary |
|---|---|---|---|---|
| `pa-motion-intelligence` | motion-intelligence, cinematic-storytelling (motion) | pa-motion | 41 | Animation strategy for presentations |
| `pa-animation-engineering` | slide-transitions, element-animations, animated-charts, diagram-animations | pa-engineer, pa-motion | 64 | Implementing presentation motion in the Presentation Architect runtime |

## Engineering

| Skill | Covers (requested names) | Used by | Lines | Summary |
|---|---|---|---|---|
| `pa-deck-engineering` | slidev-engineering → replaced by runtime, html-css-design, javascript-interactions, html-export | pa-engineer | 155 | How to implement slides in the Presentation Architect deck runtime |
| `pa-rtl-i18n` | rtl-presentation | pa-engineer, pa-qa | 37 | Right-to-left and multilingual presentations |
| `pa-pdf-export` | pdf-export | pa-engineer | 38 | Exporting presentations to high-quality PDF from the final HTML with Playwright/Chromium |

## QA

| Skill | Covers (requested names) | Used by | Lines | Summary |
|---|---|---|---|---|
| `pa-visual-qa` | visual-slide-audit, layout-validation, automated-slide-repair | pa-qa | 52 | Visual quality assurance for rendered presentations |
| `pa-presentation-scoring` | presentation-scoring, design-consistency, content-validation | pa-qa | 55 | Evidence-based presentation quality scoring and content validation |

## Improvement

| Skill | Covers (requested names) | Used by | Lines | Summary |
|---|---|---|---|---|
| `pa-presentation-improvement` | presentation-redesign, content-improvement, presentation-condensing, presentation-expansion | orchestrator / on demand | 29 | Improving existing presentations |
| `pa-resource-vetting` | design inspiration & continuous improvement (§14) | orchestrator / on demand | 27 | Discovering and vetting third-party resources for the presentation team |

## Engine tools the skills rely on

`node ~/presentation-architect/engine/bin/pa.mjs` — new, build, qa, pdf, all, open, package, research init/validate, import, fetch, fonts, doctor. Claude Desktop: same functions as MCP tools (`pa_*`).

## External skills and tools integrated

No third-party Claude skills were installed. External libraries and fonts are listed with licences and vetting in [design/resource-registry.md](../design/resource-registry.md). The Anthropic `pptx`, `docx`, `pdf` and `xlsx` skills that already exist in your environment remain available and independent. `pa-presentation-improvement` may use the `pptx` skill to render thumbnails of an existing deck when it is available.
