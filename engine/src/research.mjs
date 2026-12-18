// Research package: skeleton + validator. Every factual claim must keep provenance (source ids).
import fs from 'node:fs';
import path from 'node:path';

export const MODES = {
  A: { key: 'USER_PROVIDED_SOURCES', origins: ['user-provided'], external: false, label: 'User-provided URLs only' },
  B: { key: 'INTERNET_RESEARCH', origins: ['external', 'user-provided'], external: true, label: 'Independent internet research' },
  C: { key: 'HYBRID_RESEARCH', origins: ['user-provided', 'uploaded', 'external'], external: 'authorized', label: 'User sources primary + authorized external research' },
  D: { key: 'UPLOADED_MATERIALS_ONLY', origins: ['uploaded'], external: false, label: 'Uploaded files only' }
};
export const RESEARCH_FILES = ['research-summary.md', 'key-findings.md', 'facts-and-statistics.json', 'sources.json', 'citations.md', 'knowledge-gaps.md', 'visualization-recommendations.md'];

function researchDir(dir) {
  return path.basename(dir) === 'research' ? dir : path.join(dir, 'research');
}
function normMode(m) {
  if (!m) return null;
  const up = String(m).toUpperCase();
  if (MODES[up]) return up;
  const hit = Object.entries(MODES).find(([, v]) => v.key === up);
  return hit ? hit[0] : null;
}

export function initResearch(dir, { mode, topic = '' } = {}) {
  const m = normMode(mode);
  if (!m) throw new Error('--mode must be A|B|C|D (USER_PROVIDED_SOURCES | INTERNET_RESEARCH | HYBRID_RESEARCH | UPLOADED_MATERIALS_ONLY)');
  const r = researchDir(dir);
  fs.mkdirSync(path.join(r, 'sources'), { recursive: true });
  const today = new Date().toISOString().slice(0, 10);
  const w = (f, c) => { const p = path.join(r, f); if (!fs.existsSync(p)) fs.writeFileSync(p, c); };
  w('research.json', JSON.stringify({ mode: m, modeName: MODES[m].key, topic, createdAt: new Date().toISOString(), externalSearchAuthorized: MODES[m].external === true, authorizations: [] }, null, 2) + '\n');
  w('sources.json', JSON.stringify({ mode: m, sources: [] }, null, 2) + '\n');
  w('facts-and-statistics.json', JSON.stringify({ facts: [] }, null, 2) + '\n');
  w('research-summary.md', `# Research summary\n\nMode: ${m} — ${MODES[m].key} (${MODES[m].label})\nPrepared: ${today}\n\n`);
  w('key-findings.md', '# Key findings\n\n');
  w('citations.md', '# Citations\n\n');
  w('knowledge-gaps.md', '# Knowledge gaps and conflicts\n\n');
  w('visualization-recommendations.md', '# Visualization recommendations\n\n');
  return r;
}

export function validateResearch(dir) {
  const r = researchDir(dir);
  const issues = [];
  const add = (severity, message) => issues.push({ severity, message });
  const stats = { sources: 0, facts: 0, factsWithSource: 0 };
  if (!fs.existsSync(r)) return { ok: false, issues: [{ severity: 'critical', message: `No research directory at ${r}` }], stats };
  let meta = {};
  try { meta = JSON.parse(fs.readFileSync(path.join(r, 'research.json'), 'utf8')); } catch { add('major', 'research.json missing or invalid (mode unknown)'); }
  const mode = normMode(meta.mode);
  for (const f of RESEARCH_FILES) {
    const p = path.join(r, f);
    if (!fs.existsSync(p)) { add('critical', `Missing ${f}`); continue; }
    const body = fs.readFileSync(p, 'utf8');
    if (f.endsWith('.md') && body.replace(/^#.*$/gm, '').replace(/^(Mode|Prepared):.*$/gm, '').trim().length < 40) add('major', `${f} is essentially empty`);
  }
  let sources = [], facts = [];
  try { sources = JSON.parse(fs.readFileSync(path.join(r, 'sources.json'), 'utf8')).sources || []; } catch (e) { add('critical', `sources.json invalid: ${e.message}`); }
  try { facts = JSON.parse(fs.readFileSync(path.join(r, 'facts-and-statistics.json'), 'utf8')).facts || []; } catch (e) { add('critical', `facts-and-statistics.json invalid: ${e.message}`); }
  stats.sources = sources.length; stats.facts = facts.length;
  const ids = new Set();
  for (const s of sources) {
    if (!s.id) { add('major', `Source without id: ${s.title || s.url}`); continue; }
    if (ids.has(s.id)) add('major', `Duplicate source id ${s.id}`);
    ids.add(s.id);
    if (!s.url && !s.file) add('major', `${s.id}: needs url or file`);
    if (!s.title) add('minor', `${s.id}: missing title`);
    if (!s.origin) add('major', `${s.id}: missing origin (user-provided | uploaded | external)`);
    if (!s.accessed) add('minor', `${s.id}: missing accessed date`);
    if (s.url && !s.published) add('minor', `${s.id}: publication date not recorded (use "unknown" if not stated)`);
    if (mode && s.origin && !MODES[mode].origins.includes(s.origin)) {
      if (!(mode === 'A' || mode === 'D') || !meta.authorizations?.some((a) => a.scope === 'external')) add('critical', `${s.id}: origin "${s.origin}" violates mode ${mode} (${MODES[mode].key})`);
    }
    if (s.status === 'inaccessible' && !issues.some((i) => i.message.includes(s.id))) add('minor', `${s.id}: inaccessible — must be listed in knowledge-gaps.md`);
  }
  const citations = fs.existsSync(path.join(r, 'citations.md')) ? fs.readFileSync(path.join(r, 'citations.md'), 'utf8') : '';
  for (const id of ids) if (!citations.includes(id)) add('minor', `${id} not referenced in citations.md`);
  for (const f of facts) {
    if (!f.claim) add('major', `Fact ${f.id || '?'} has no claim text`);
    const src = Array.isArray(f.sources) ? f.sources : [];
    if (!src.length) add('critical', `Fact ${f.id || f.claim?.slice(0, 40)} has no source (provenance required)`);
    const unknown = src.filter((x) => !ids.has(x));
    if (unknown.length) add('critical', `Fact ${f.id} cites unknown source(s): ${unknown.join(', ')}`);
    if (src.length && !unknown.length) stats.factsWithSource++;
    if (!['verified', 'single-source', 'conflicting', 'unverified'].includes(f.confidence)) add('minor', `Fact ${f.id}: confidence should be verified|single-source|conflicting|unverified`);
    if (f.confidence === 'verified' && src.length < 2 && mode === 'B') add('minor', `Fact ${f.id}: "verified" with one source — cross-reference or mark single-source`);
  }
  return { ok: !issues.some((i) => i.severity === 'critical'), mode, issues, stats };
}
