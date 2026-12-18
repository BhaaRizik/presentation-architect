---
name: pa-image-art-direction
description: Image and illustration direction for presentations — when to use photography, illustration, SVG graphics, icons, screenshots or no imagery; sourcing with license verification and credits; treatments (crops, duotone, scrims, grain, masks) in CSS/SVG; custom SVG illustration and icon systems; logo usage; and the offline asset pipeline. Use when choosing, creating, or placing visuals other than charts.
---

# Image art direction

## Decide the role of imagery
| Need | Use |
|---|---|
| Emotion, context, human stakes | Photography (licensed, authentic, not staged-generic) |
| Concepts, systems, abstractions | SVG illustration / diagrams built for the deck |
| Product proof | Real screenshots (cropped to the relevant UI, annotated) |
| Data | Charts — never decorative imagery |
| Nothing visual adds meaning | Typography and whitespace — no filler image |

## Sourcing & licensing (mandatory)
- Allowed: assets provided by the user (they own the rights), the user's brand kit, public-domain/CC0 works, CC BY with attribution, permissive libraries vetted via `pa-resource-vetting` (e.g. Unsplash/Pexels licence terms, Wikimedia Commons per-file licence, open icon sets such as Lucide (ISC), Tabler (MIT), Phosphor (MIT)).
- Not allowed: images scraped from search results, logos of companies without a factual reason (and never implying endorsement), watermarked images, AI-generated images presented as real photos/people.
- Record every external asset in `source/assets/CREDITS.md`: file, source URL, author, licence, date, modifications. CC BY credits also appear in the slide caption or the sources slide.
- Download into `source/assets/` (the build rejects remote URLs). Check the downloaded file is an image (not HTML) and its pixel size ≥ displayed size (×2 for crisp full-bleed: 3840px wide).

## Treatments (CSS/SVG, keep consistent per deck)
- Crops: crop to the story (faces, action), use `object-fit: cover; object-position: …`.
- Duotone / tint: `filter: grayscale(1) contrast(1.1)` + a blend overlay (`mix-blend-mode: multiply` with an accent layer) or an SVG `feColorMatrix`.
- Scrims for text legibility: gradient from the text side ≥ 60% opacity; check contrast in QA.
- Grain for cinematic decks: tiny SVG noise pattern at 4–8% opacity.
- Masks: `clip-path` shapes that echo the deck's motif.
- Consistency: same treatment for all photos in a deck.

## SVG illustration & icons
- Build simple custom SVG illustrations from the deck's geometry (lines, circles, the motif) with token colors (`currentColor`, `var(--pa-accent)`).
- Icons: one family, one stroke width, used to aid scanning — never as decoration on every bullet. Inline SVG so color inherits.
- Animatable: give groups ids/classes; strokes for `data-anim="draw"`.

## Logos
Only the user's/client's own logo or factual references (e.g. a competitor landscape), at modest size, from the user's supplied files or the organisation's official press kit; note in CREDITS.md. No logos implying partnership or endorsement.

## Alt text
Every `<img>` gets alt text that states what the image shows and why it matters; decorative images `alt="" aria-hidden="true"`.
