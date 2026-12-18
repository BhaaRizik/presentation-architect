// Writes qa/automated-qa.md — the machine evidence that pa-qa uses to write quality-report.md.
import fs from 'node:fs';
import path from 'node:path';

const read = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } };

export function writeAutomatedReport(root) {
  const build = read(path.join(root, 'qa', 'build.json')) || {};
  const qa = read(path.join(root, 'qa', 'qa-report.json'));
  const pdf = read(path.join(root, 'qa', 'pdf-report.json'));
  const L = [];
  L.push(`# Automated QA — ${build.title || path.basename(root)}`, '');
  L.push(`Generated ${new Date().toISOString()} by Presentation Architect engine ${build.engine || ''}.`, '');
  L.push('## Build', '');
  L.push(`| Item | Value |`, `|---|---|`);
  L.push(`| Slides | ${build.slides ?? '?'} |`, `| Language / direction | ${build.lang} / ${build.dir} |`, `| Motion profile | ${build.motion} |`);
  L.push(`| HTML size | ${build.bytes ? (build.bytes / 1048576).toFixed(2) + ' MB (single self-contained file)' : '?'} |`);
  L.push(`| Libraries | ${(build.libraries || []).join(', ') || 'none'} |`, `| Fonts | ${(build.fonts || []).map((f) => f.family).join(', ') || 'system'} |`);
  L.push(`| Build errors / warnings | ${(build.errors || []).length} / ${(build.warnings || []).length} |`, '');
  (build.warnings || []).forEach((w) => L.push(`- ⚠ ${w}`));
  if (qa) {
    L.push('', '## Rendered-slide audit', '');
    L.push(`Critical **${qa.counts.critical}** · Major **${qa.counts.major}** · Minor **${qa.counts.minor}** · Live keyboard navigation: ${qa.liveNavigation.ok ? 'reached last slide ✔' : '✖ stopped early'}`, '');
    L.push(`Contact sheet: \`${qa.contactSheet}\``, '');
    qa.global.forEach((g) => L.push(`- **${g.severity.toUpperCase()}** ${g.type}: ${g.message}`));
    L.push('', '| # | Heading | Words | Builds | Min contrast | Findings |', '|---|---|---|---|---|---|');
    qa.perSlide.forEach((s) => {
      const f = s.findings.map((x) => `${x.severity[0].toUpperCase()}:${x.type}`).join(', ') || '—';
      L.push(`| ${s.index} | ${(s.heading || '').replace(/\|/g, '/').slice(0, 60)} | ${s.words} | ${s.steps} | ${s.minContrast ?? '—'} | ${f} |`);
    });
    const detailed = qa.perSlide.filter((s) => s.findings.length);
    if (detailed.length) {
      L.push('', '### Finding details', '');
      detailed.forEach((s) => {
        L.push(`**Slide ${s.index}** (\`${s.source || s.id}\`, preview \`${s.preview}\`)`);
        s.findings.forEach((x) => L.push(`- ${x.severity} · ${x.type} · ${x.message}${x.element ? ` · \`${x.element}\`` : ''}${x.text ? ` · “${x.text}”` : ''}`));
        L.push('');
      });
    }
  }
  if (pdf) {
    L.push('', '## PDF validation', '');
    L.push(`- File: \`${path.basename(pdf.file)}\` · ${(pdf.bytes / 1048576).toFixed(2)} MB · ${pdf.pages} pages · ${pdf.pageSizePt ? pdf.pageSizePt.width + '×' + pdf.pageSizePt.height + ' pt (16:9)' : ''}`);
    L.push(`- Fonts: ${pdf.fonts.map((f) => `${f.name} [${f.type}]${f.embedded ? '' : ' (NOT embedded)'}`).join(', ') || 'none'}`);
    const diffs = pdf.perPage.filter((p) => p.diffRatio !== undefined && p.diffRatio !== null).map((p) => p.diffRatio);
    if (diffs.length) L.push(`- PDF↔HTML pixel difference: max ${(Math.max(...diffs) * 100).toFixed(2)}%, mean ${(diffs.reduce((a, b) => a + b, 0) / diffs.length * 100).toFixed(2)}%`);
    L.push(`- RTL text extractable: ${pdf.perPage.some((p) => p.hasRtlText) ? 'yes' : 'no/not applicable'}`);
    pdf.findings.forEach((f) => L.push(`- **${f.severity.toUpperCase()}** ${f.type}: ${f.message}`));
    if (!pdf.findings.length) L.push('- No PDF findings.');
  }
  const crit = (qa ? qa.counts.critical : 0) + (pdf ? pdf.findings.filter((f) => f.severity === 'critical').length : 0) + (build.errors || []).length;
  L.push('', '## Gate', '', crit ? `**BLOCKED** — ${crit} critical issue(s) must be fixed before delivery.` : '**PASS** — no critical automated issues. Visual inspection and rubric scoring by pa-qa still required.');
  const out = path.join(root, 'qa', 'automated-qa.md');
  fs.writeFileSync(out, L.join('\n') + '\n');
  return { file: out, critical: crit };
}
