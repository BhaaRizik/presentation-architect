#!/usr/bin/env node
// Runs E2E cases through the real agent team: claude -p --agent pa-orchestrator.
//   node tests/e2e/run.mjs [caseId…] [--concurrency 4]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { CASES } from './cases.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PA_HOME = path.resolve(HERE, '..', '..');
const OUT = path.join(PA_HOME, 'output', 'e2e');
fs.mkdirSync(OUT, { recursive: true });
const args = process.argv.slice(2);
const ci = args.indexOf('--concurrency');
const conc = ci >= 0 ? Number(args[ci + 1]) : 4;
const ids = args.filter((a, i) => !a.startsWith('--') && (ci < 0 || i !== ci + 1));
const todo = CASES.filter((c) => !ids.length || ids.includes(c.id));

const harness = (c) => `

--- E2E TEST HARNESS (${c.id}) ---
This is an automated end-to-end test of the Presentation Architect team. No human is available during the run.
- Create the presentation with: node ~/presentation-architect/engine/bin/pa.mjs new "${c.title}"${c.lang ? ` --lang ${c.lang}` : ''} --out ${path.join(OUT, c.id)}
- Follow the complete workflow and delegate to the pa-* specialists exactly as you would for a real user.
- Approval gates: prepare exactly what you would show the user (storyline.md; design-proposal.md with rendered concept samples; motion-plan.md). Then act as the simulated user: approve the storyline as written and choose your recommended design concept. Record each gate in approvals.md as "APPROVED — simulated user (E2E harness)" and update project.json. Never call AskUserQuestion.
- If the workflow would ask the user something else (e.g. an inaccessible URL in mode A, scope expansion), record the question in approvals.md with the answer "DECLINED — simulated user: stay within the agreed scope" and continue.
- Run engine commands as single commands: node ~/presentation-architect/engine/bin/pa.mjs <command> …
- Finish with full delivery: presentation.html, presentation.pdf, quality-report.md (written by pa-qa, evidence-based), previews/contact-sheet.png, then print the final report.`;

function run(c) {
  return new Promise((resolve) => {
    const log = fs.createWriteStream(path.join(HERE, 'logs', `${c.id}.jsonl`), { flags: 'a' });
    const tools = ['Read', 'Write', 'Edit', 'Glob', 'Grep', 'Skill', 'TodoWrite', 'Agent',
      'Bash(node:*)', 'Bash(ls:*)', 'Bash(cat:*)', 'Bash(head:*)', 'Bash(tail:*)', 'Bash(wc:*)', 'Bash(mkdir:*)', 'Bash(cp:*)', 'Bash(mv:*)', 'Bash(find:*)', 'Bash(grep:*)', 'Bash(python3:*)', 'Bash(jq:*)', 'Bash(sed -n:*)'];
    if (c.web) tools.push('WebFetch', 'WebSearch');
    const dir = path.join(OUT, c.id);
    const resume = fs.existsSync(path.join(dir, 'project.json'));
    const prompt = resume
      ? `RESUME: the presentation for this request already exists at ${dir} (an earlier run was interrupted by a usage limit). Read project.json, approvals.md and the existing files, keep everything already approved, and continue the workflow from the recorded stage through delivery. Do not run "pa new" again.\n\nOriginal request:\n${c.prompt}${harness(c)}`
      : c.prompt + harness(c);
    const argv = ['-p', '--agent', 'pa-orchestrator', '--permission-mode', 'acceptEdits', '--add-dir', PA_HOME,
      '--output-format', 'stream-json', '--verbose', '--allowedTools', ...tools, '--', prompt];
    const t0 = Date.now();
    const p = spawn('claude', argv, { cwd: OUT, env: { ...process.env, PA_OUTPUT_DIR: OUT } });
    p.stdout.pipe(log); p.stderr.pipe(log);
    p.on('close', (code) => {
      const r = { id: c.id, code, minutes: +((Date.now() - t0) / 60000).toFixed(1) };
      fs.appendFileSync(path.join(HERE, 'logs', 'runs.jsonl'), JSON.stringify({ ...r, at: new Date().toISOString() }) + '\n');
      console.log(JSON.stringify(r)); resolve(r);
    });
  });
}

const queue = [...todo];
await Promise.all(Array.from({ length: Math.min(conc, queue.length) }, async () => { while (queue.length) await run(queue.shift()); }));
