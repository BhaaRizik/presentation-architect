# The ten design directions (ingredients, not templates)

Each lists: **Type** · **Color** · **Layout** · **Imagery** · **Charts** · **Motion** · **Signature moves** · **Pitfalls**. Font ids refer to `pa fonts`.

## 1. Consulting / Strategy
Type: Inter or IBM Plex Sans; titles 56–64px semibold sentence case, body 28–32px. Optional serif (Source Serif 4) for the title slide.
Color: white/off-white, near-black text, one deep accent (navy #0B2545, teal #0F5257, burgundy #6D1A36) + 2–3 greys; highlight color used only for the focus data.
Layout: strict 12-col grid, action title top-left across 10 columns, tracker/breadcrumb kicker, source line bottom-left, page numbers.
Imagery: minimal; diagrams and charts are the imagery. Charts: horizontal bars, waterfalls, Marimekko, 2×2s, harvey balls; direct labels; grey context + accent focus.
Motion: subtle. Signature: action titles + "so-what" callout box + sticker tags ("Preliminary"). Pitfalls: walls of text, tiny fonts, every slide identical.

## 2. Corporate / Enterprise
Type: IBM Plex Sans / Manrope; clear hierarchy, medium weights. Color: brand-led — primary + secondary + neutrals; light backgrounds; status colors (green/amber/red) reserved for status. Layout: modular cards on a 12-col grid, consistent header band or kicker, footer with confidentiality/date. Imagery: authentic photography of people/products (licensed), icons from one consistent line set. Charts: clean bars/lines, brand palette, gridlines light. Motion: subtle. Signature: consistent section color coding. Pitfalls: logo on every slide, template blandness, clip-art icons.

## 3. Modern Minimalist
Type: DM Sans / Inter at extreme scale contrast (160px headline vs 28px body), light/regular weights, generous tracking on labels. Color: monochrome + one accent, or warm neutrals (#F5F2EC bg, #1A1A1A text). Layout: lots of whitespace, single focal element, asymmetric placement, hairline rules. Imagery: one striking image or none. Charts: minimal — remove axes, label endpoints. Motion: subtle, slow fades. Signature: one-idea slides with oversized type. Pitfalls: too little information for decision decks, low-contrast greys.

## 4. Technology / Engineering
Type: Space Grotesk or Inter for headings, JetBrains Mono for labels, code, metrics. Color: dark graphite (#0E1116) or crisp white; electric accent (cyan #22D3EE, lime #A3E635, signal orange #FF6B35); syntax-like secondary colors. Layout: diagram-first, grid with visible structure (dot grid, coordinate labels), code blocks with real syntax. Imagery: system diagrams, screenshots in device-free frames, abstract data textures. Charts: line/area with precise ticks, latency histograms, flame/timeline. Motion: dynamic — architecture build-ups, connector drawing, morph between zoom levels. Signature: monospace kicker labels ("// 03 — DATA PLANE"), animated diagram build. Pitfalls: neon overload, unreadable code at 16px, matrix clichés.

## 5. Startup / Investor
Type: Manrope / DM Sans bold, big numbers. Color: confident brand color + neutral; often light with a bold accent block; one gradient max if it carries brand. Layout: one message per slide, huge KPIs, product screenshots, simple market-size circles. Imagery: product UI, real customers, founder photos. Charts: traction up-and-to-the-right with honest axes, cohort charts, unit economics bars. Motion: dynamic counters, chart growth. Signature: the "ask" slide; traction slide with one hero metric. Pitfalls: vanity metrics, TAM inflation, fake logos.

## 6. Academic / Educational
Type: Source Serif 4 headings + Inter/IBM Plex Sans body, or all-serif for humanities; body ≥ 28px. Color: paper (#FAF7F0) or white, ink text, 2–3 calm category colors (colorblind-safe). Layout: learning objectives, numbered figures with captions, definition boxes, worked examples, recap; citation footers (APA). Imagery: diagrams, historical images with attribution, annotated figures. Charts: statistically honest (error bars, n=, CI). Motion: subtle progressive disclosure for reasoning steps. Signature: "Key idea" callouts and check-for-understanding slides. Pitfalls: text-heavy lecture notes on slides, missing attributions.

## 7. Marketing / Creative
Type: expressive display (Fraunces, Playfair Display) with a clean sans; play with italics and scale. Color: bold palettes, duotones, color-blocked backgrounds that change by section. Layout: editorial/magazine compositions, overlapping image and type (deliberate, flagged with data-qa-allow-overlap), big pull quotes. Imagery: art-directed photography, textures, campaign assets (licensed). Charts: stylized but accurate; pictograms. Motion: dynamic to cinematic, mask reveals. Signature: a recurring brand shape or color field. Pitfalls: style over message, illegible text on busy images.

## 8. Financial / Analytical
Type: IBM Plex Sans or Inter with tabular figures (`.pa-num`), right-aligned numbers. Color: restrained neutrals + one positive (#1B7F5B) and one negative (#B3261E) color used semantically; navy/graphite accent. Layout: dense but ordered tables, KPI strips, variance tables, footnotes. Charts: waterfalls (bridge), variance bars, small multiples, sparklines; units and periods always stated. Motion: subtle; counters only on hero numbers. Signature: variance callouts (+3.2 pp vs plan). Pitfalls: red/green only encoding (add signs/icons), unlabeled units, truncated axes on bars.

## 9. Keynote-inspired (product-launch style, not imitation)
Type: one clean sans (Inter, Manrope) in heavy weights at huge sizes, tight tracking. Color: black or white canvases, product/photo color carries the slide, gradients only as light. Layout: centered or single-focus, one sentence or one number per slide, product imagery large with shadow-free cutouts. Imagery: hero product/photography; never clutter. Charts: a single bar or line with one annotation. Motion: cinematic — scale/blur transitions, morph between states. Signature: the "one more thing" reveal pacing; numbers at 300px. Do not copy any company's actual slides, product images or trade dress. Pitfalls: style without substance in decision contexts.

## 10. Cinematic / Conference
Type: display serif or condensed sans for titles (Fraunces, Space Grotesk), high contrast. Color: dark, moody, filmic grading; one warm accent; full-bleed images with gradient scrims for legibility. Layout: full-bleed, letterbox bands, lower-third captions, chapter cards ("Chapter 2 — The Turn"). Imagery: cinematic photography (licensed), subtle grain. Charts: large, simple, animated build. Motion: cinematic — zoom/iris transitions, slow Ken-Burns on images (via hooks), mask-word titles. Signature: chapter structure and black "breath" slides. Pitfalls: text over busy photos without scrims, motion sickness (keep moves < 1.2 s), dark slides unreadable on weak projectors (test contrast).

## Blending examples
- Financial × Minimalist → white, one accent, big variance number, small multiples.
- Academic × Technology → paper background, mono labels for code/equations, animated derivations.
- Startup × Cinematic → dark product hero shots, chapter cards, traction counter climax.
- Corporate × Editorial (Marketing) → brand colors, serif pull quotes, magazine image crops.
