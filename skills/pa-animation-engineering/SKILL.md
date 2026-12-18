---
name: pa-animation-engineering
description: Implementing presentation motion in the Presentation Architect runtime — slide transitions (fade, slide, push, zoom, scale, reveal, iris, morph, custom), element animations (text reveal, staggered appearance, highlighting, progressive disclosure, number counters), animated charts (ECharts entry animation, sequential bars, line drawing), diagram animations (sequential reveals, connector drawing, process flows, architecture build-ups), cinematic GSAP timelines via PA.onEnter, and guaranteeing completed states in the PDF. Use when adding or debugging animation in slide source.
---

# Animation engineering

Full attribute/API reference: `~/.claude/skills/pa-deck-engineering/references/runtime-api.md`.

## Set the profile
`deck.json` → `"motion": "subtle" | "dynamic" | "cinematic"` (or `"none"`). Optional deck default `"transition"` and `"stepAnim"`.

## Transitions
`<section class="slide" data-transition="zoom" data-transition-dur="0.9">`. Types: fade, slide, slide-up, push, zoom, scale, reveal, iris, morph, none — or custom:
```js
PA.registerTransition('curtain', (from, to, { gsap, dir, P }) =>
  gsap.timeline().fromTo(to, { clipPath: 'inset(0 50% 0 50%)' }, { clipPath: 'inset(0 0% 0 0%)', duration: P.tdur, ease: 'power3.inOut' }));
```
**Morph**: give persistent elements the same `data-morph="key"` on consecutive slides and set `data-transition="morph"` on the second slide — the element flies/scales from its old box to its new one (FLIP), the rest cross-fades.

## Element animations
```html
<h2 data-anim="mask-words">Three forces reshape the market</h2>        <!-- text reveal -->
<ul data-anim="stagger" data-stagger-anim="fade-left"> … </ul>           <!-- staggered appearance -->
<span data-anim="highlight">two-thirds of growth</span>                  <!-- marker highlight -->
<b data-anim="count" data-count-to="48.2" data-decimals="1" data-prefix="$" data-suffix="M">$48.2M</b>
<li data-step="1">…</li><li data-step="2">…</li>                          <!-- progressive disclosure -->
<tr data-focus-at="2">…</tr>   /* CSS: .pa-focus { background: var(--pa-highlight) } */
```
Put the **final value in the markup** (e.g. `$48.2M`) so no-JS, PDF and screen readers see it.

## Animated charts
- Chart on the slide → animates on slide entry; chart inside `data-step` → animates when that build is reached.
- Growing bars and drawing lines are ECharts defaults; sequential bars: `animationDelay: (idx) => idx * 90` (function options in `charts/<id>.js`).
- Duration follows the profile (`P.dur × 1.7`); override with `animationDuration`.
- Highlight after growth: step-gated annotation (`<div class="callout" data-step="1">`) or a hook that calls `echarts.getInstanceByDom(el).dispatchAction({type:'highlight', dataIndex: 4})`.

## Diagram animations
- Sequential reveal: `data-step` on SVG `<g>` groups in flow order.
- Connector drawing: `data-anim="draw"` on edge groups/paths (stroke-dash animation; final state = solid line; dashed edges: put `data-keep-dash` to skip).
- Process flow: steps `data-step` + connectors `data-anim="draw"` inside each step group.
- Architecture build-up: layers as steps; `data-focus-at` to dim everything except the current layer.
- Mermaid SVGs: target generated nodes in a hook (`slide.querySelectorAll('.node')`, `.edgePaths path`) — they are real SVG after the build.

## Cinematic sequences (GSAP timelines)
```js
// source/scripts/motion.js
PA.onEnter('reveal', ({ slide, gsap, P }) => {
  const tl = gsap.timeline({ defaults: { ease: P.ease } });
  tl.from(slide.querySelector('.bg'), { scale: 1.15, duration: 3.2, ease: 'power1.out' })   // Ken Burns
    .from(slide.querySelector('.chapter'), { yPercent: 100, opacity: 0, duration: P.dur }, 0.3)
    .from(slide.querySelector('.big-number'), { scale: 0.7, opacity: 0, filter: 'blur(16px)', duration: P.dur * 1.2 }, 0.6);
  return tl;   // ← return it: final/print mode jumps to the end state
});
```
Rules: always `return` the timeline; animate `from` the hidden state to the natural CSS state (end state = no inline styles); use `P` values so profile changes propagate; no infinite loops behind text; keep total sequence ≤ 4 s before the speaker can talk.

## GSAP plugins
GSAP 3.15 core is bundled; extra plugins (all free under the GSAP standard license) via `deck.json` `"gsapPlugins": ["MotionPathPlugin", "SplitText", "Flip", "DrawSVGPlugin", "MorphSVGPlugin"]` — only add what you use (size).

## Verify
1. `pa all` — previews show final states; QA live-navigation must reach the last slide (catches broken step logic and JS errors).
2. Manual: `pa open <dir>`, step through with → and ← (backwards must land on completed slides).
3. `?motion=none` must still present a complete, correct deck.
