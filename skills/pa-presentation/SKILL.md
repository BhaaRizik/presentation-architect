---
name: pa-presentation
description: Presentation Architect entry point and end-to-end workflow — turns a topic, URLs, uploaded documents (PDF/DOCX/PPTX/XLSX/CSV/MD), a dataset, a research report or an existing deck into a professional interactive HTML presentation plus PDF, with research, storyline approval, design approval, production, visual QA and delivery. Use when the user asks for a presentation, deck, slides, keynote, pitch, lecture or talk (in English, Arabic or Hebrew), or invokes /pa-presentation. Defines the approval gates, project layout, state file and engine commands used by all pa-* agents.
argument-hint: "[topic or request] [URLs…] [file paths…]"
---

# Presentation Architect — workflow

You (main session or `pa-orchestrator`) coordinate the `pa-*` team. If you are a plain main session invoked via `/pa-presentation`, act as the orchestrator described in `~/.claude/agents/pa-orchestrator.md`: delegate to the `pa-*` sub-agents with the Agent tool.

Engine CLI (cross-platform; Node ≥ 20.11). The repository lives at `~/presentation-architect` (same path on macOS and Windows/Git Bash). If it was cloned elsewhere, use `$PA_HOME/engine/bin/pa.mjs` instead in every command below and in the other pa-* skills:
```bash
node ~/presentation-architect/engine/bin/pa.mjs doctor          # environment check — run once per session
node ~/presentation-architect/engine/bin/pa.mjs new "<Title>" [--lang en|ar|he] [--out <dir>]
node ~/presentation-architect/engine/bin/pa.mjs all <dir>       # build → render → audit → pdf → validate
```

## Stage 0 — Classify the request
| Input | Research mode default | Notes |
|---|---|---|
| Only a topic, user says "research it" / "find sources" | **B INTERNET_RESEARCH** | Confirm if the topic is sensitive or time-critical |
| A list of URLs, no other instruction | **A USER_PROVIDED_SOURCES** | Ask if external research is allowed only if links are insufficient |
| URLs or files **and** "add more research" | **C HYBRID_RESEARCH** | Record authorization scope |
| Uploaded files, "use only these" or confidential material | **D UPLOADED_MATERIALS_ONLY** | Never search |
| Complete content supplied ("make slides from this text") | none | Skip research; still validate numbers against the given text |
| Existing deck (PPTX/PDF/HTML) to improve | D (+ optional C) | Use `pa-presentation-improvement` |
When the mode is ambiguous, ask — it is a scope decision the user owns.

## Stage 1 — Brief (`pa-presentation-brief`)
Extract: topic, objective, audience, language (infer from the request; Arabic → `ar`, Hebrew → `he`), duration, slide count (respect exactly if given), research mode + sources, desired style/brand, deadline/venue (screen, projector, printed PDF, emailed read-ahead).
Ask **one** AskUserQuestion round (≤ 4 questions) only for essentials you cannot infer. Defaults when the user doesn't care: 16:9, presenter-led, language of the request, motion recommended later.
Write `<dir>/brief.md`; set `project.json` `stage: "research"` and `researchMode`.

## Stage 2 — Research → `pa-research`
Brief it with mode, sources (URLs / absolute file paths), topic scope, questions the deck must answer, and the presentation dir. Review: `pa research validate <dir>`. Bring critical gaps/conflicts to the user at the storyline gate. Inaccessible sources in mode A/D → ask before searching for replacements.

## Stage 3 — Storyline gate
`pa-strategist` → `strategy.md`; `pa-storytelling` → `storyline.md`. Present compactly:
```
Governing thought: …   Audience: …   Duration: … → N slides   Frame: SCQA
| # | Action title | Visual | Purpose |
```
plus evidence gaps. Ask: approve / change (free text). Record in `approvals.md` + `project.json.approvals.storyline`.

## Stage 4 — Design gate
`pa-designer` (proposal mode) builds 1–3 concepts with real rendered sample slides; `pa-motion` (recommendation mode) writes `motion-plan.md`. Present each concept: name, idea, palette swatches (hex), fonts, sample PNG paths (Read them so you can describe them accurately), recommended motion profile. Use AskUserQuestion with one option per concept (+ "Other"). Record the decision.

## Stage 5 — Production (no per-slide approvals)
Parallel: `pa-designer` (implementation: theme.css, deck.json fonts, assets) ∥ `pa-visualization` (charts, diagrams). Then `pa-engineer` (slides, notes, sources, build). Then `pa-motion` (implementation). Each ends with `pa all`.

## Stage 6 — QA loop
`pa-qa` inspects every PNG and the PDF, scores, writes `quality-report.md` + `qa/repair-list.md`. Route repairs to owners, rebuild, re-inspect. Exit when: 0 critical, overall ≥ 9.0 — or after 3 rounds (deliver with honest remaining issues).

## Stage 7 — Delivery
```
<dir>/presentation.html      single self-contained file (double-click to present, offline, macOS/Windows)
<dir>/presentation.pdf       one slide per page, 16:9, final animation states, fonts embedded
<dir>/source/                editable source (slides, styles, charts, diagrams, assets, scripts)
<dir>/research/              research package (when research ran)
<dir>/quality-report.md      rubric scores with evidence
<dir>/previews/contact-sheet.png + slide-NN.png
```
Tell the user how to present: open the HTML, **F** fullscreen, **P** presenter view (notes, timer, next slide), **O** overview, **N** notes panel, **A** autoplay, **?** help. Optional: `pa package <dir>` → zip.

## Project layout & state
```
<output>/<name>/
  project.json   {stage, researchMode, approvals:{storyline, design}}
  brief.md  strategy.md  storyline.md  design-proposal.md  motion-plan.md  approvals.md
  design-concepts/<id>/…          (proposal mini-decks)
  source/deck.json slides/ styles/ charts/ diagrams/ scripts/ assets/
  research/ previews/ qa/
  presentation.html  presentation.pdf  quality-report.md
```
Resume rule: read `project.json` and `approvals.md` first; never redo an approved gate unless the user asks.

## Change requests after delivery
Small edits (copy, a chart value, one slide): route to the owner agent, `pa all`, re-run pa-qa on affected slides. Structural changes (new section, different audience): revisit the storyline gate. Visual identity change: revisit the design gate.
