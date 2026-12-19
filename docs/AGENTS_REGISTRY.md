# Agents registry

Generated from `agents/*.md` (source of truth). All agents use `model: inherit`. Installed as links in `~/.claude/agents/`.

| Agent | Role | Tools | Preloaded skills |
|---|---|---|---|
| **pa-designer** | Presentation Architect visual designer | Read, Write, Edit, Bash, Glob, Grep, WebFetch, Skill | pa-design-intelligence, pa-typography-color, pa-layout-composition, pa-slide-archetypes, pa-image-art-direction, pa-design-systems, pa-resource-vetting |
| **pa-engineer** | Presentation Architect presentation engineer | Read, Write, Edit, Bash, Glob, Grep, Skill | pa-deck-engineering, pa-rtl-i18n, pa-pdf-export, pa-animation-engineering |
| **pa-motion** | Presentation Architect motion designer | Read, Write, Edit, Bash, Glob, Grep, Skill | pa-motion-intelligence, pa-animation-engineering |
| **pa-orchestrator** | Presentation Architect — lead and orchestrator of the presentation team | Agent(pa-research, pa-strategist, pa-storytelling, pa-designer, pa-motion, pa-visualization, pa-engineer, pa-qa), Skill, Read, Write, Edit, Bash, Glob, Grep, WebFetch, WebSearch, TodoWrite, AskUserQuestion | pa-presentation, pa-presentation-brief |
| **pa-qa** | Presentation Architect quality-assurance specialist | Read, Write, Edit, Bash, Glob, Grep, Skill | pa-visual-qa, pa-presentation-scoring, pa-rtl-i18n |
| **pa-research** | Presentation Architect source-intelligence agent | Read, Write, Edit, Bash, Glob, Grep, WebFetch, WebSearch, Skill | pa-source-intelligence, pa-url-research, pa-document-analysis, pa-web-research, pa-fact-checking, pa-research-synthesis |
| **pa-storytelling** | Presentation Architect storytelling specialist | Read, Write, Edit, Glob, Grep, Skill | pa-storytelling, pa-presentation-structure, pa-slide-writing |
| **pa-strategist** | Presentation Architect strategist | Read, Write, Edit, Glob, Grep, Skill | pa-presentation-brief, pa-presentation-structure, pa-slide-writing, pa-presentation-improvement |
| **pa-visualization** | Presentation Architect data-visualization and diagram specialist | Read, Write, Edit, Bash, Glob, Grep, Skill | pa-chart-design, pa-diagrams |

## Collaboration

```
pa-orchestrator (main thread; the only agent that delegates)
  brief ─▶ pa-research ─▶ pa-strategist ─▶ pa-storytelling ─▶ [storyline gate]
        ─▶ pa-designer (proposal) ∥ pa-motion (plan) ─▶ [design gate]
        ─▶ pa-designer (theme) ∥ pa-visualization ─▶ pa-engineer ─▶ pa-motion (implement)
        ─▶ pa-qa ⇄ owners (repair loop) ─▶ delivery
```

Isolation: no `pa-*` agent can delegate to the engineering team (`architect`, `po`, `backend`, `frontend`, `qa`, `security`, `devops`), and the orchestrator's `Agent(...)` allowlist contains only `pa-*` agents.
