# Deck runtime API reference (engine 1.0)

## Declarative attributes
| Attribute | On | Effect |
|---|---|---|
| `data-anim="<preset>"` | any element | Entrance animation when the slide enters (or when its step is reached) |
| `data-delay="0.4"` | with data-anim | Start offset (s) within the slide's enter timeline (default: order × stagger) |
| `data-dur="0.8"` / `data-ease="power2.out"` | with data-anim | Override profile duration / GSAP ease |
| `data-step="n"` | any element | Hidden until build n (n ≥ 1); animates with its data-anim or deck `stepAnim` |
| `data-step-out="n"` | any element | Hidden from build n on (replace content progressively) |
| `data-focus-at="2,3"` | any element | Gets class `pa-focus` while the current build is in the list (style `.pa-focus` in CSS for highlighting) |
| `data-steps="n"` | section | Declare extra builds handled by `PA.onStep` hooks |
| `data-transition="<type>"` | section | Transition into this slide |
| `data-transition-dur="0.8"` | section | Transition duration |
| `data-morph="key"` | element | Morph (FLIP) between equal keys on consecutive slides when `data-transition="morph"` |
| `data-duration="12"` / `data-step-duration="3"` | section | Autoplay timing |
| `data-fit` / `data-fit-min="0.7"` | text box | Shrink-to-fit |
| `data-no-advance` / `.pa-interactive` | element | Clicks don't advance |
| `data-qa-allow-overlap` / `data-qa-allow-overflow` / `data-qa-small` | element | Suppress a QA rule deliberately (decorative overlap, scroll box, legal footnote) |

## Animation presets
`fade`, `fade-up`, `fade-down`, `fade-left`, `fade-right` (mirrored in RTL), `scale`, `zoom-in`, `pop`, `blur`, `reveal` (wipe in reading direction), `reveal-up`, `grow-x` (bars, from reading start), `grow-y` (columns, from baseline), `highlight` (marker sweep; also class `.pa-hl` for static), `words` (word stagger; LTR only — RTL falls back to line rise), `mask-words` (words rise from a mask), `count` (number counter: `data-count-to`, `data-count-from`, `data-decimals`, `data-prefix`, `data-suffix`, `data-locale`), `draw` (SVG stroke drawing of the element or its shapes), `stagger` (children animate with `data-stagger-anim`, `data-stagger`, `data-stagger-selector`).

## Transitions
`none`, `fade`, `slide`, `slide-up`, `push`, `zoom`, `scale`, `reveal`, `iris`, `morph`, or a custom name registered with `PA.registerTransition`. Direction-aware (backwards navigation reverses) and RTL-mirrored.

## Motion profiles
| | duration | distance | ease | stagger | default transition |
|---|---|---|---|---|---|
| none | 0 | 0 | — | 0 | none |
| subtle | 0.55 s | 18 px | power2.out | 0.06 | fade 0.45 s |
| dynamic | 0.75 s | 42 px | power3.out | 0.09 | slide 0.65 s |
| cinematic | 1.1 s | 90 px | expo.out | 0.13 | zoom 1.0 s (+blur) |
`prefers-reduced-motion` → none automatically (override with `?motion=`).

## JavaScript API (`window.PA`)
```js
PA.onEnter('slide-id' | '*', (ctx) => { /* return a gsap timeline */ })
// ctx: { slide, index, gsap, final, rtl, profile, P: {dur, dist, ease, stagger, …} }
// Return a timeline: the runtime jumps it to progress(1) in final/print mode → PDF shows the end state.
PA.onLeave(id, ctx => {})
PA.onStep(id, ({ step, slide, gsap, final }) => {})   // custom builds (declare data-steps="n")
PA.registerAnimation('my-anim', (el, P, { gsap, rtl }) => gsap.from(el, {...}))
PA.registerTransition('my-trans', (fromSlide, toSlide, { gsap, dir, rtl, P, W, H }) => timeline)
PA.chart('id', option | (ctx) => option)
PA.go(i, { step, instant }) · PA.next() · PA.prev() · PA.finalize() · PA.settled() → Promise
PA.index · PA.step · PA.total · PA.mode ('present'|'final'|'print') · PA.motion · PA.rtl · PA.meta
PA.on((eventName, detail) => {})   // 'pa:change' {index, step, total}, 'pa:ready'
```
Hook example — architecture build-up:
```js
PA.onEnter('architecture', ({ slide, gsap, P }) => {
  const tl = gsap.timeline({ defaults: { duration: P.dur, ease: P.ease } });
  tl.from(slide.querySelectorAll('.node'), { opacity: 0, y: 20, stagger: P.stagger })
    .from(slide.querySelectorAll('.edge path'), { strokeDashoffset: 400, strokeDasharray: 400, stagger: 0.1 }, '-=0.2');
  return tl;      // required so print/final mode completes it
});
```

## Modes
`?final` — navigable, every slide in its final state (QA screenshots) · `?print` — stacked pages for PDF · `?noui` — hide progress/counter · `?motion=…` · `?slide=N` · `#/N/S` deep link · `?autoplay`.

## Keyboard
→ / Space / PgDn / Enter next · ← / PgUp / Backspace previous · Home / End · F fullscreen · O / Esc overview · P presenter window · N notes panel · A autoplay · B / . black screen · W white screen · digits + Enter go to slide · ? help. Touch: swipe (RTL-mirrored). Click: next (Shift-click previous).
