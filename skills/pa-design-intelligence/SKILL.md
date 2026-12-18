---
name: pa-design-intelligence
description: Presentation-specific visual design analysis and concept creation — how to derive a unique visual identity from audience, context, content and brand; the ten design directions (consulting, corporate, minimalist, technology, startup/investor, academic, marketing/creative, financial, keynote-inspired, cinematic) as combinable ingredients rather than templates; producing 1–3 genuinely different concepts with rendered sample slides; and the anti-generic-AI rules. Use at the design gate and whenever a deck needs a new or refreshed look.
---

# Design intelligence

## 1. Design analysis (write it at the top of design-proposal.md)
| Question | Why it matters |
|---|---|
| Who is in the room, what do they trust? | Board → restraint, precision; developers → technical honesty; consumers → emotion |
| Where is it shown? | Projector (high contrast, big type, avoid thin weights & pale greys), screen-share (medium), read-ahead PDF (denser, smaller type OK ≥ 20px) |
| What shape is the content? | Number-heavy → strong grid, tabular figures; narrative → imagery & scale; technical → diagrams, mono accents; academic → clarity, citations |
| Brand constraints? | Logo, colors, fonts given → respect and extend; none → invent an identity that fits the subject |
| Emotional target (3 words)? | e.g. "calm · rigorous · confident" vs "bold · energetic · optimistic" |
| Language/script? | Arabic/Hebrew need native fonts and mirrored composition |

## 2. Directions are ingredients — blend them
Read `references/directions.md` for the ten directions (typography, color logic, layout, imagery, charts, motion, signature move, pitfalls). A concept = **one primary direction + one secondary influence + a subject-specific signature**. Examples:
- Consulting × Cinematic: white space and action titles, but each section opens with a full-bleed photo and a 200px number.
- Technology × Editorial: dark graphite canvas, Space Grotesk + JetBrains Mono, diagram-first, editorial serif pull-quotes.
- Academic × Minimalist: warm paper background, Source Serif headings, generous margins, numbered figures with captions.
The **signature** is what makes the deck unmistakable: a recurring motif from the subject (a route line for logistics, a grid of tiles for a marketplace, a waveform for audio, a geometric pattern from local architecture for a regional deck).

## 3. Concepts must differ
Three concepts must differ in at least three of: type voice (serif/sans/mono, weight contrast), color logic (light/dark, mono-accent/duotone/full palette), composition (asymmetric editorial / strict grid / full-bleed cinematic), imagery (photo / illustration / data-as-image / none), density. Three colorways of one layout is **one** concept.

## 4. Proposal deliverable (design-proposal.md)
For each concept: name & idea · directions blended · palette table (token, hex, role, contrast vs bg) · type (font ids, scale, weights) · grid & margins · signature move · imagery & icon policy · chart style · diagram style · motion compatibility · risks. Then **rendered samples**: a mini deck per concept in `design-concepts/<id>/` (title + data slide + a content slide using real storyline content) built with `pa new … --out design-concepts/<id>` and `pa all`; reference `previews/slide-NN.png`. Finish with a recommendation and why.

## 5. Anti-generic rules ("doesn't look AI-made")
- No default indigo→purple gradients, glassmorphism cards, or neon-on-black unless the concept justifies it.
- No centered title + subtitle + three icon cards as the default composition. Vary layouts; use asymmetry and scale contrast.
- No generic stock (handshakes, puzzle pieces, lightbulbs, people pointing at screens). No emoji as icons. No clip-art.
- Fewer, larger elements. One focal point per slide. Whitespace is a design element, not leftover.
- Typography carries hierarchy (size, weight, color) before boxes and shadows do.
- Real detail: true data labels, real captions, real sources, consistent micro-typography (en dashes for ranges, proper quotes, non-breaking spaces before units).
- Consistency: one grid, one type scale, one color logic; exceptions are deliberate (section breaks, climax slide).

## 6. Inspiration & continuous improvement
Study quality references (keynotes, editorial graphics desks, design agencies, data-vis awards) for principles, never copy a specific branded design. Third-party assets or libraries go through `pa-resource-vetting` before use. Record learnings in `~/presentation-architect/design/resource-registry.md` via a proposal to the user — never silently modify the skills.
