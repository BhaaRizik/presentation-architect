---
name: pa-motion-intelligence
description: Animation strategy for presentations — the three motion profiles (SUBTLE for business/financial/executive, DYNAMIC for technology/product/general professional, CINEMATIC for conferences/keynotes/launches), choosing a profile from context, motion principles (purpose, hierarchy, continuity, timing, easing), when not to animate, accessibility, and the motion-plan.md format. Use when recommending or reviewing animation for a deck.
---

# Motion intelligence

## Principle: motion = information
Animate only to (1) direct attention to what matters now, (2) reveal a sequence or causality in order, (3) show change between states (before → after, zoom levels), (4) pace the story. If an animation doesn't do one of these, remove it.

## Profiles
| | SUBTLE | DYNAMIC | CINEMATIC |
|---|---|---|---|
| For | boards, finance, executive reviews, read-ahead decks, academic | technology, product, sales, general professional | keynotes, conferences, launches, brand stories |
| Transitions | fade (0.45 s) | slide/push (0.65 s), morph between related states | zoom/reveal/iris with blur (1.0 s), chapter cards |
| Elements | fade/rise 18px, minimal builds | staggered builds, counters on hero numbers, chart growth, diagram build-ups | mask-word headlines, scale reveals, sequenced diagrams, Ken-Burns imagery, timed beats |
| Builds per slide | 0–2 | ≤ 4 | ≤ 5 (fewer, bigger moments) |
| Risk | feels static if overdone in restraint — still use builds for complex slides | busy if every slide moves | motion sickness, slowing the speaker |
Recommend by: audience seniority & culture (conservative → subtle), venue (big stage → cinematic), content (data-dense → subtle/dynamic; story-driven → cinematic), presenter comfort (more builds = more clicks to rehearse), and whether the deck will be read as PDF (motion adds nothing there).

## Timing & easing
- Entrances 0.4–0.8 s (cinematic ≤ 1.2 s); exits faster than entrances; stagger 60–130 ms.
- Ease-out for entrances (power2/3.out, expo.out), ease-in-out for moves/transitions, never linear (except progress bars), no bounce/elastic on data.
- Group: animate a list as one staggered group, not 6 separate clicks.
- Continuity: elements that persist between slides should morph (`data-morph`), not disappear and reappear.

## When not to animate
Tables of numbers, legal/compliance text, slides read as handouts, anything the speaker must reference immediately, back-to-back slides with many builds (fatigue).

## Accessibility
Respect `prefers-reduced-motion` (runtime does). No flashing > 3/s. Avoid large-area parallax/zoom loops. Keep text static once revealed (no continuous motion behind text).

## motion-plan.md
```
Profile: dynamic (why) — alternative: subtle (why not)
Default transition: push · Exceptions: 05→06 morph (architecture zoom), section dividers reveal
| # | Builds (clicks) | Entrance | Special |
| 03 | 3 — options one by one | fade-up stagger | counter on 3.1× |
| 07 | 4 — layer build-up | draw connectors | — |
Total clicks: 23 over 18 slides (fits 20 min)
```
