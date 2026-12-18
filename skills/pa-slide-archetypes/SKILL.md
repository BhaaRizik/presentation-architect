---
name: pa-slide-archetypes
description: Proven slide compositions with HTML patterns for the Presentation Architect runtime — title slides, executive summaries, KPI dashboards, big-number slides, comparisons and option matrices, timelines and roadmaps, process flows, section dividers, quote slides, image-led story slides, team/agenda/closing and appendix/source slides. Use when composing a specific slide type or when a slide's structure is unclear. Patterns are structures to style per deck, not fixed templates.
---

# Slide archetypes

Each archetype: purpose → structure → HTML skeleton (class names are examples; the designer defines the styles in theme.css) → rules. Set `data-layout` to the archetype name.

## Title
Purpose: set tone and promise. Structure: title (the governing idea, not a topic), subtitle (audience/occasion/date), presenter, optional hero visual or signature motif.
```html
<section class="slide s-title" id="title" data-layout="title">
  <div class="motif" aria-hidden="true"></div>
  <p class="kicker">Board strategy session · December 2026</p>
  <h1 data-anim="mask-words" data-fit>Win the SME payments market in Saudi Arabia</h1>
  <p class="subtitle" data-anim="fade-up">Recommendation and 24-month plan</p>
  <aside class="notes">…</aside>
</section>
```
Rules: one focal element; asymmetric placement; no logo soup.

## Executive summary
Purpose: the whole argument on one slide. Structure: governing thought as title + 3–4 numbered key messages, each a full sentence with one proof number; optional "Decision required" box.
```html
<section class="slide" data-layout="exec-summary">
  <h2 class="title">We recommend entering via a bank partnership in Q3 2027</h2>
  <ol class="messages" data-anim="stagger">
    <li><b>The market is large and growing.</b> B2B payments reach $X by 2030 [F1].</li>
    …
  </ol>
  <div class="decision" data-step="1">Decision today: approve phase-1 budget of …</div>
</section>
```

## Big number
Purpose: make one figure unforgettable. Number 200–320px, one line of meaning, source. Optional counter animation (`data-anim="count"`).

## KPI dashboard
Purpose: status at a glance. 3–6 KPI tiles: label, value (tabular), delta vs target with sign and semantic color + arrow, sparkline optional. Order by importance, not alphabet. Never more than 6.
```html
<div class="kpis pa-grid pa-cols-4" data-anim="stagger">
  <div class="kpi"><span class="label">ARR</span><b class="value pa-num">$48.2M</b><span class="delta up">+18% YoY</span></div>
</div>
```

## Comparison / options
Two-column (before/after, us/them) or option matrix (options × criteria with harvey balls/scores). Highlight the recommended option (accent border + label). Criteria rows ≤ 6. Use `data-focus-at` to walk through criteria.

## Timeline / roadmap
Horizontal axis (vertical for > 8 items); milestones as points with date + short label; phases as bands; "today" marker; future in lighter tone. RTL: time flows right→left (mirror). Animate with `data-anim="draw"` on the axis then staggered milestones.

## Process
3–6 steps with numbered nodes and connectors; each step: verb-led label + one-line outcome. Build step by step (`data-step`). Cycles as a ring only if truly cyclical.

## Section divider
Chapter number + title + optional one-line promise; strong color field or full-bleed image; used for decks > 12 slides. Transition `reveal` or `zoom`.

## Quote / voice of customer
Quote 48–64px in display face, attribution (name, role, source id), optional portrait (licensed). Verbatim only.

## Image-led story
Full-bleed licensed image with a scrim, 1–2 lines of text in the calm area. Caption + credit.

## Chart slide
Action title states the insight; chart occupies ≥ 60% of the area; one highlight; direct labels; source line. Optional side callout with the "so what". See pa-chart-design.

## Diagram / architecture
Title states what the diagram proves; components grouped by layer; legend only if needed; build up in logical order (data flow order). See pa-diagrams.

## Agenda (only for long sessions)
Section list with numbers; later reused as a progress tracker (highlight current section).

## Closing / call to action
Restate the governing thought + the explicit ask (decision, date, owner) + contact/next step. Not "Thank you".

## Appendix & sources
"Sources" slide listing citations (≥ 16px, two columns if needed), methodology notes, backup data tables. Appendix slides get `data-layout="appendix"` and may be denser.
