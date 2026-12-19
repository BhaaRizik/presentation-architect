# Optional end-to-end scenarios

`cases.mjs` defines 8 scenarios (business strategy, architecture, academic, URLs-only, uploaded-only, hybrid, Arabic RTL, motion and diagrams). `run.mjs` runs them through the real agent team headlessly (`claude -p --agent pa-orchestrator`), and `collect.mjs` summarizes the artifacts.

**These are not run by default.** Each full run uses the Opus agent team for about 20–40 minutes and several dollars of usage. Running several in parallel hits the 5-hour usage limit. Run one only when you want to verify the team after a significant change:

```bash
node tests/e2e/run.mjs t5-uploaded-only --concurrency 1
node tests/e2e/collect.mjs
```

Partial runs from the initial build (stopped at the user's request) are in `output/e2e/` (git-ignored). Observed before stopping:
- The orchestrator delegated correctly through brief, research, strategy, storyline, design concepts and production.
- In T5, `pa-research` flagged and refused the planted prompt injection.
- In T5, `pa-research` also detected that the fixture's monthly and weekly figures don't reconcile with the reported totals.

Fast checks that always run: `npm test` (engine regression including planted-defect detection, plus the MCP server integration test).
