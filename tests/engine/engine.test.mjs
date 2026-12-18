// Engine regression tests: a clean deck must PASS; planted defects must be DETECTED.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const imp = (m) => import(pathToFileURL(path.join(ROOT, 'engine', 'src', m)).href);
const { scaffold } = await imp('scaffold.mjs');
const { build } = await imp('build.mjs');
const { renderAndAudit } = await imp('qa.mjs');
const { exportPdf, validatePdf } = await imp('pdf.mjs');
const { close } = await imp('browser.mjs');
const { validateResearch, initResearch } = await imp('research.mjs');

let failed = 0;
const ok = (c, m) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); if (!c) failed++; };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pa-engine-'));
const w = (d, f, s) => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), s); };

// ---------- 1. clean deck with every feature ----------
const clean = scaffold(path.join(tmp, 'clean'), { title: 'Engine regression', lang: 'en' });
w(clean, 'source/slides/02-chart.html', `<section class="slide" id="chart"><h2 data-anim="fade-up">Growth <span data-anim="count" data-count-to="44" data-suffix="%">44%</span></h2>
<div class="pa-chart" data-chart="c1" style="height:600px"></div><p data-step="1" style="font-size:24px">Build one</p><aside class="notes">n</aside></section>`);
w(clean, 'source/charts/c1.json', JSON.stringify({ grid: { containLabel: true, left: 20, right: 20, top: 20, bottom: 20 }, xAxis: { type: 'category', data: ['a', 'b', 'c'] }, yAxis: { type: 'value' }, series: [{ type: 'bar', data: [3, 5, 8] }] }));
w(clean, 'source/slides/03-diagram.html', `<section class="slide" id="diagram" data-transition="morph"><h2 data-morph="t">Flow</h2><div class="pa-mermaid" data-src="diagrams/f.mmd" style="height:600px"></div><aside class="notes">n</aside></section>`);
w(clean, 'source/diagrams/f.mmd', 'flowchart LR\n  A[Client] --> B[Server]\n');
w(clean, 'source/scripts/motion.js', `PA.onEnter('diagram', ({ slide, gsap }) => gsap.timeline().from(slide.querySelector('h2'), { opacity: 0, duration: 0.5 }));`);
let b = await build(clean);
ok(b.ok && b.slides === 3, `clean build (${b.errors.join('; ')})`);
ok(b.libraries.some((l) => l.startsWith('gsap')) && b.libraries.some((l) => l.startsWith('echarts')) && b.libraries.includes('mermaid(prerendered)'), 'libraries bundled: gsap, echarts, mermaid prerendered');
const html = fs.readFileSync(path.join(clean, 'presentation.html'), 'utf8');
ok(!/(src|href)=["']https?:/.test(html), 'no remote src/href in output');
let q = await renderAndAudit(clean);
ok(q.counts.critical === 0, `clean deck: 0 critical (${JSON.stringify(q.counts)})`);
ok(q.liveNavigation.ok, 'live keyboard navigation reaches last slide');
ok(fs.existsSync(path.join(clean, 'previews', 'contact-sheet.png')), 'contact sheet exists');
await exportPdf(clean);
let v = await validatePdf(clean);
ok(v.ok && v.pages === 3, 'PDF valid, 3 pages');
ok(v.fonts.length > 0 && v.fonts.every((f) => f.embedded), 'PDF fonts embedded');
ok(v.perPage.every((p) => (p.diffRatio ?? 0) < 0.03), `PDF matches HTML render (${v.perPage.map((p) => p.diffRatio).join(',')})`);
ok(fs.readFileSync(path.join(clean, 'previews', 'slide-02.png')).length > 10000, 'chart slide rendered');
// negative: swap a preview so PDF page 1 no longer matches → the comparison must flag it
fs.copyFileSync(path.join(clean, 'previews', 'slide-02.png'), path.join(clean, 'previews', 'slide-01.png'));
v = await validatePdf(clean);
ok(v.findings.some((f) => f.type === 'pdf-html-mismatch' && /page 1 /.test(f.message)), `detects PDF↔HTML mismatch (page 1 diff ${v.perPage[0].diffRatio})`);

// ---------- 2. planted defects ----------
const bad = scaffold(path.join(tmp, 'bad'), { title: 'Defects', lang: 'en' });
w(bad, 'source/slides/02-overflow.html', `<section class="slide" id="overflow"><h2>Overflow</h2><div style="height:120px;overflow:hidden;font-size:30px">${'Lorem ipsum dolor sit amet. '.repeat(40)}</div><aside class="notes">n</aside></section>`);
w(bad, 'source/slides/03-contrast.html', `<section class="slide" id="contrast" style="background:#fff"><h2 style="color:#ddd">Low contrast title</h2><p style="color:#eee">Pale body text that nobody can read</p><aside class="notes">n</aside></section>`);
w(bad, 'source/slides/04-tiny.html', `<section class="slide" id="tiny"><h2>Tiny</h2><p style="font-size:12px">tiny text</p><p style="font-family:'Nonexistent Font',sans-serif">fallback font</p></section>`);
w(bad, 'source/slides/05-chart.html', `<section class="slide" id="ec"><h2>Chart</h2><div class="pa-chart" data-chart="broken" style="height:500px"></div><aside class="notes">n</aside></section>`);
w(bad, 'source/charts/broken.json', '{"series":[]}');
w(bad, 'source/slides/06-clip.html', `<section class="slide" id="clip"><h2 style="position:absolute;left:1800px;top:500px;white-space:nowrap">Clipped heading runs off</h2><aside class="notes">n</aside></section>`);
b = await build(bad);
ok(b.ok, 'defect deck builds');
q = await renderAndAudit(bad);
const types = (i) => q.perSlide[i].findings.map((f) => f.type);
ok(types(1).includes('text-overflow'), 'detects text-overflow');
ok(types(2).includes('contrast'), 'detects low contrast (pixel-sampled)');
ok(types(3).includes('tiny-text'), 'detects tiny text');
ok(types(3).includes('font-fallback'), 'detects font fallback');
ok(types(3).includes('no-notes'), 'detects missing notes');
ok(types(4).includes('empty-chart'), 'detects empty chart');
ok(types(5).includes('clipped'), 'detects clipped text');

// ---------- 3. build guards ----------
const remote = scaffold(path.join(tmp, 'remote'), { title: 'Remote', lang: 'en' });
w(remote, 'source/slides/02-r.html', `<section class="slide"><h2>R</h2><img src="https://example.com/x.png" alt=""></section>`);
b = await build(remote);
ok(!b.ok && b.errors.some((e) => /Remote img/.test(e)), 'build rejects remote assets');
w(remote, 'source/slides/02-r.html', `<section class="slide"><h2>R</h2><img src="assets/missing.png" alt=""></section>`);
b = await build(remote);
ok(!b.ok && b.errors.some((e) => /Missing asset/.test(e)), 'build reports missing local assets');

// ---------- 4. RTL ----------
const rtl = scaffold(path.join(tmp, 'rtl'), { title: 'اختبار العرض', lang: 'ar' });
w(rtl, 'source/slides/02-ar.html', `<section class="slide" id="ar"><h2>النمو السنوي <span class="pa-ltr">AWS</span></h2><p data-anim="count" data-count-to="73" data-suffix="%">73%</p><aside class="notes">ملاحظات</aside></section>`);
b = await build(rtl);
ok(b.ok && b.dir === 'rtl', 'Arabic deck builds with dir=rtl');
q = await renderAndAudit(rtl);
ok(q.counts.critical === 0 && !q.perSlide.some((s) => s.findings.some((f) => /rtl|font-fallback/.test(f.type))), 'RTL deck: no direction/alignment/font findings');
await exportPdf(rtl); v = await validatePdf(rtl, { expectRtl: true });
ok(v.ok && v.perPage.some((p) => p.hasRtlText), 'Arabic text extractable from PDF');

// ---------- 5. research validator ----------
initResearch(rtl, { mode: 'A' });
w(rtl, 'research/sources.json', JSON.stringify({ mode: 'A', sources: [{ id: 'W1', url: 'https://x', title: 't', origin: 'external', accessed: '2026-12-18', published: 'unknown' }] }));
w(rtl, 'research/facts-and-statistics.json', JSON.stringify({ facts: [{ id: 'F1', claim: 'c', sources: ['W9'], confidence: 'verified' }, { id: 'F2', claim: 'd', sources: [], confidence: 'verified' }] }));
const r = validateResearch(rtl);
ok(!r.ok && r.issues.some((i) => /violates mode A/.test(i.message)), 'research validator: mode violation detected');
ok(r.issues.some((i) => /unknown source/.test(i.message)) && r.issues.some((i) => /no source/.test(i.message)), 'research validator: missing provenance detected');

await close();
fs.rmSync(tmp, { recursive: true, force: true });
console.log(failed ? `\n${failed} FAILED` : '\nAll engine tests passed');
process.exit(failed ? 1 : 0);
