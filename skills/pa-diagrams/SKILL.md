---
name: pa-diagrams
description: Technical and process diagrams for presentations — architecture diagrams (C4-style levels), data flows, sequence diagrams, process flows, timelines, org/decision trees, concept maps, 2×2 matrices — built with Mermaid (pre-rendered to SVG at build) or hand-crafted inline SVG/HTML, with diagram conventions, layering, labelling, accessibility, and animation-ready structure for step-by-step build-ups. Use when a slide explains structure, flow, sequence or relationships.
---

# Diagrams

## Choose the form
| Content | Diagram |
|---|---|
| System structure | Architecture (boxes by layer/zone, arrows = data/control flow) |
| Interactions over time | Sequence diagram |
| Steps / workflow | Process flow (3–7 steps) |
| Decisions | Decision tree / flowchart |
| Time | Timeline / Gantt-lite roadmap |
| Positioning | 2×2 matrix, spectrum |
| Concepts & relations | Concept map, Venn (≤ 3 sets) |

## Conventions
- **Levels** (C4-inspired): context (system + users + external systems) → containers (apps, DBs, queues) → components. One level per slide; zoom with `morph` between levels.
- Layers/zones as light background bands with labels (Clients · Edge · Services · Data). Flow left→right (LTR) or right→left (RTL), top→bottom for hierarchy.
- Shapes: rounded rectangles = services/components; cylinders = data stores; parallelogram/pill = queues/events; person glyph = actors; dashed border = external/3rd-party. Legend only when shapes carry meaning not obvious from labels.
- Arrows: solid = synchronous call / main flow; dashed = async/event; label arrows with the verb or protocol ("REST", "publishes OrderPlaced"). Avoid crossing lines; ≤ 12 nodes per slide.
- Color: neutral boxes; accent only for the part the slide is about (new component, bottleneck, change).
- Text ≥ 20px in the rendered size; labels are nouns for nodes, verbs for edges.

## Mermaid (fast, consistent, pre-rendered)
`source/diagrams/<id>.mmd` + `<div class="pa-mermaid" data-src="diagrams/<id>.mmd" style="height:640px"></div>`. The build renders it in Chromium with the deck fonts and token-derived theme (`deck.json` `mermaid.themeVariables` to override), `htmlLabels:false` for crisp PDFs, and scales the SVG to the container.
```
flowchart LR
  user([Merchant]) -->|checkout| gw[API Gateway]
  gw --> pay[Payments service]
  pay -->|publishes PaymentCaptured| bus{{Event bus}}
  bus --> ledger[(Ledger DB)]
  classDef focus fill:#B4432B,color:#fff,stroke:#B4432B
  class pay focus
```
Supported: flowchart, sequenceDiagram, classDiagram, stateDiagram-v2, erDiagram, gantt, timeline, mindmap, quadrantChart, C4 (experimental). Keep labels short; Mermaid layouts are automatic — use hand SVG when exact composition matters.

## Hand-built SVG/HTML (precise, best for hero diagrams and animation)
```html
<svg class="arch" viewBox="0 0 1600 640" role="img" aria-label="Payment flow from merchant to ledger">
  <g class="node" data-step="1"><rect x="40" y="260" width="260" height="120" rx="16"/><text x="170" y="330" text-anchor="middle">Merchant</text></g>
  <g class="edge" data-step="2" data-anim="draw"><path d="M300 320 H 520" marker-end="url(#arrow)"/></g>
  …
</svg>
```
- Style with CSS classes using tokens (`fill: var(--pa-surface); stroke: var(--pa-line)`).
- Group each node/edge in `<g>` for step builds; edges after their endpoints.
- `role="img"` + `aria-label` summarizing the diagram.
- RTL: mirror x-coordinates or build with `transform="scale(-1,1)"` on the geometry group only (never on text).

## Animation (with pa-animation-engineering)
Sequential component reveal (`data-step` on groups), connector drawing (`data-anim="draw"`), flow pulses along paths (GSAP hook with `MotionPathPlugin` declared in `deck.json gsapPlugins`), architecture build-up (layer by layer), focus shift (`data-focus-at` dims others). Final state must show the full diagram.
