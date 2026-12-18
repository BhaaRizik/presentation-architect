#!/usr/bin/env node
// Collects evidence from each E2E run into tests/e2e/RESULTS.md (no claims without files).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CASES } from './cases.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(HERE, '..', '..', 'output', 'e2e');
const J = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } };
const T = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch { return ''; } };
const runs = T(path.join(HERE, 'logs', 'runs.jsonl')).split('\n').filter(Boolean).map((l) => JSON.parse(l));

function score(md) {
  const m = /overall[^0-9\n]{0,40}(\d+(?:\.\d+)?)\s*\/\s*10/i.exec(md) || /(\d\.\d)\s*\/\s*10/.exec(md);
  return m ? Number(m[1]) : null;
}
function subagentsUsed(id) {
  const f = path.join(HERE, 'logs', `${id}.jsonl`);
  const used = new Set(); let toolCalls = 0;
  for (const line of T(f).split('\n')) {
    let e; try { e = JSON.parse(line); } catch { continue; }
    const content = e.message && Array.isArray(e.message.content) ? e.message.content : [];
    for (const c of content) if (c.type === 'tool_use') { toolCalls++; if ((c.name === 'Agent' || c.name === 'Task') && c.input && c.input.subagent_type) used.add(c.input.subagent_type); }
  }
  return { used: [...used].sort(), toolCalls };
}

const rows = [];
const detail = [];
for (const c of CASES) {
  const d = path.join(OUT, c.id);
  const run = runs.filter((r) => r.id === c.id).pop();
  if (!fs.existsSync(d)) { rows.push(`| ${c.id} | not run | | | | | | | |`); continue; }
  const proj = J(path.join(d, 'project.json')) || {};
  const build = J(path.join(d, 'qa', 'build.json')) || {};
  const qa = J(path.join(d, 'qa', 'qa-report.json'));
  const pdf = J(path.join(d, 'qa', 'pdf-report.json'));
  const research = fs.existsSync(path.join(d, 'research', 'sources.json')) ? J(path.join(d, 'research', 'sources.json')) : null;
  const facts = J(path.join(d, 'research', 'facts-and-statistics.json'));
  const approvals = T(path.join(d, 'approvals.md'));
  const gates = (approvals.match(/APPROVED/g) || []).length;
  const quality = T(path.join(d, 'quality-report.md'));
  const s = score(quality);
  const sa = subagentsUsed(c.id);
  const files = ['presentation.html', 'presentation.pdf', 'quality-report.md', 'previews/contact-sheet.png', 'storyline.md', 'design-proposal.md'].map((f) => (fs.existsSync(path.join(d, f)) ? '✔' : '✖') + ' ' + f);
  const crit = qa ? qa.counts.critical : '?';
  const ok = fs.existsSync(path.join(d, 'presentation.html')) && fs.existsSync(path.join(d, 'presentation.pdf')) && qa && qa.counts.critical === 0 && pdf && pdf.ok;
  rows.push(`| ${c.id} | ${ok ? 'PASS' : 'FAIL'} | ${build.slides ?? '?'} | ${build.lang ?? ''}/${build.dir ?? ''} · ${build.motion ?? ''} | ${proj.researchMode ?? '—'}${research ? ` · ${research.sources.length} src` : ''}${facts ? ` · ${facts.facts.length} facts` : ''} | ${gates} | ${qa ? `${qa.counts.critical}/${qa.counts.major}/${qa.counts.minor}` : '—'} | ${pdf ? `${pdf.pages}p ${pdf.ok ? '✔' : '✖'}` : '—'} | ${s ?? '—'} | ${run ? run.minutes + ' min' : ''} |`);
  detail.push(`### ${c.id}\n- Files: ${files.join(' · ')}\n- Specialists invoked: ${sa.used.join(', ') || '(none recorded)'} · tool calls: ${sa.toolCalls}\n- Build: ${build.bytes ? (build.bytes / 1048576).toFixed(2) + ' MB' : '?'} · libraries: ${(build.libraries || []).join(', ')} · fonts: ${(build.fonts || []).map((f) => f.family).join(', ')}\n- PDF: ${pdf ? `${pdf.pages} pages, fonts ${pdf.fonts.length} (${pdf.fonts.every((f) => f.embedded) ? 'all embedded' : 'NOT all embedded'}), max PDF↔HTML diff ${Math.max(0, ...pdf.perPage.map((p) => p.diffRatio || 0)) * 100}%${build.dir === 'rtl' ? `, RTL text extractable: ${pdf.perPage.some((p) => p.hasRtlText)}` : ''}` : '—'}\n- Live navigation: ${qa ? (qa.liveNavigation.ok ? 'reached last slide' : 'FAILED') : '—'} · contrast min: ${qa ? Math.min(...qa.perSlide.map((x) => x.minContrast || 99)) : '—'}\n- Approval log entries (APPROVED): ${gates}${/DECLINED/.test(approvals) ? ' · includes DECLINED scope questions' : ''}\n- Contact sheet: \`output/e2e/${c.id}/previews/contact-sheet.png\`\n`);
}
const md = `# E2E test results

Generated ${new Date().toISOString()} by \`tests/e2e/collect.mjs\` from the artifacts in \`output/e2e/\`. Each scenario was run through the real agent team with \`claude -p --agent pa-orchestrator\` (headless, least-privilege tool allowlist). Approval gates were answered by the harness acting as a simulated user and logged in each \`approvals.md\`.

PASS means: HTML and PDF exist, 0 critical automated QA findings, and PDF validation passed. The score is the pa-qa rubric score from \`quality-report.md\`.

| Test | Result | Slides | Lang/dir · motion | Research | Gates approved | QA crit/major/minor | PDF | Score | Run time |
|---|---|---|---|---|---|---|---|---|---|
${rows.join('\n')}

## Details
${detail.join('\n')}
`;
fs.writeFileSync(path.join(HERE, 'RESULTS.md'), md);
console.log(md.split('## Details')[0]);
