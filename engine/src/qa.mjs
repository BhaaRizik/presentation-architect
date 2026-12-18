// Render + automated visual QA.
// Opens presentation.html (file://, offline, final state), screenshots every slide, audits layout,
// overflow, overlap, fonts, images, charts, contrast (pixel-sampled), RTL, density; builds a contact sheet.
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import { openDeck, launch } from './browser.mjs';
import { resolvePresentation } from './build.mjs';

const pad = (n) => String(n).padStart(2, '0');

// Runs inside the page. Returns raw measurements + DOM-level findings for one slide.
function auditSlide(idx) {
  const s = window.PA.slides[idx];
  const deckRtl = document.documentElement.dir === 'rtl';
  const sr = s.getBoundingClientRect();
  const findings = [];
  const describe = (el) => {
    if (!el) return '';
    const parts = [];
    let n = el;
    for (let i = 0; n && n !== s && i < 3; i++, n = n.parentElement) {
      let d = n.tagName.toLowerCase();
      if (n.id) d += '#' + n.id; else if (n.classList.length) d += '.' + [...n.classList].filter((c) => !c.startsWith('pa-')).slice(0, 2).join('.');
      parts.unshift(d);
    }
    return parts.join(' > ');
  };
  const add = (severity, type, message, el) => findings.push({ severity, type, message, element: describe(el), text: el ? (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 90) : '' });
  const visible = (el) => {
    for (let n = el; n && n !== s; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false;
    }
    return true;
  };
  const allowOverlap = (el) => !!el.closest('[data-qa-allow-overlap],[aria-hidden="true"]');
  const loaded = new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/["']/g, '')));
  const generic = /^(serif|sans-serif|monospace|system-ui|cursive|fantasy|ui-[a-z-]+|-apple-system|emoji|math)$/i;

  // Text leaves
  const texts = [];
  const all = s.querySelectorAll('*');
  for (const el of all) {
    if (el.closest('aside.notes,.notes,script,style,.pa-mermaid,.pa-chart')) continue;
    const own = [...el.childNodes].some((c) => c.nodeType === 3 && c.nodeValue.trim());
    if (!own) continue;
    if (el.closest('svg') && !['text', 'tspan'].includes(el.tagName.toLowerCase())) continue;
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const cs = getComputedStyle(el);
    texts.push({ el, r, cs });
  }
  const sample = [];
  texts.forEach(({ el, r, cs }, i) => {
    const fs = parseFloat(cs.fontSize);
    const small = el.closest('.source,.sources,.footnote,.caption,.pa-caption,[data-qa-small],small,figcaption,cite');
    // clipping against slide bounds
    if (r.right > sr.right + 1 || r.left < sr.left - 1 || r.bottom > sr.bottom + 1 || r.top < sr.top - 1) add('critical', 'clipped', `Text extends beyond slide bounds (${Math.round(r.left - sr.left)},${Math.round(r.top - sr.top)} ${Math.round(r.width)}×${Math.round(r.height)})`, el);
    if (fs < 16) add('major', 'tiny-text', `Font size ${fs}px is unreadable when projected (min 16px on a 1920px canvas)`, el);
    else if (fs < 20 && !small) add('minor', 'small-text', `Font size ${fs}px is small for body content (≥ 24px recommended)`, el);
    const fam = cs.fontFamily.split(',')[0].trim().replace(/["']/g, '');
    if (!generic.test(fam) && !loaded.has(fam)) add('major', 'font-fallback', `Font "${fam}" is not loaded — text renders in a fallback font`, el);
    if (deckRtl && /[֐-׿؀-ۿ]/.test(el.textContent)) {
      if (cs.direction !== 'rtl') add('major', 'rtl-direction', 'RTL text inside an LTR-direction element', el);
      else if (cs.textAlign === 'left') add('major', 'rtl-alignment', 'RTL text is left-aligned (use text-align: start)', el);
    }
    sample.push({ i, x: r.left - sr.left, y: r.top - sr.top, w: r.width, h: r.height, color: cs.color, fontSize: fs, bold: parseInt(cs.fontWeight, 10) >= 700, desc: describe(el), text: el.textContent.trim().slice(0, 60) });
  });
  // overflow of constrained containers
  const checked = new Set();
  texts.forEach(({ el }) => {
    for (let n = el; n && n !== s; n = n.parentElement) {
      if (checked.has(n)) break;
      checked.add(n);
      const cs = getComputedStyle(n);
      const clipsY = cs.overflowY !== 'visible' || cs.webkitLineClamp !== 'none';
      const clipsX = cs.overflowX !== 'visible';
      if ((clipsY && n.scrollHeight > n.clientHeight + 2) || (clipsX && n.scrollWidth > n.clientWidth + 2)) {
        if (!n.hasAttribute('data-qa-allow-overflow')) add('critical', 'text-overflow', `Content overflows its container (${n.scrollWidth}×${n.scrollHeight} in ${n.clientWidth}×${n.clientHeight})`, n);
      }
    }
  });
  // slide-level overflow (anything beyond the slide box)
  if (s.scrollHeight > s.clientHeight + 2 || s.scrollWidth > s.clientWidth + 2) add('critical', 'slide-overflow', `Slide content exceeds the 16:9 canvas (${s.scrollWidth}×${s.scrollHeight})`, s);
  // overlaps between text leaves
  for (let a = 0; a < texts.length; a++) {
    for (let b = a + 1; b < texts.length; b++) {
      const A = texts[a], B = texts[b];
      if (A.el.contains(B.el) || B.el.contains(A.el) || allowOverlap(A.el) || allowOverlap(B.el)) continue;
      const ix = Math.max(0, Math.min(A.r.right, B.r.right) - Math.max(A.r.left, B.r.left));
      const iy = Math.max(0, Math.min(A.r.bottom, B.r.bottom) - Math.max(A.r.top, B.r.top));
      const area = ix * iy, minArea = Math.min(A.r.width * A.r.height, B.r.width * B.r.height);
      if (minArea > 0 && area / minArea > 0.12) add('major', 'overlap', `Text overlaps "${B.el.textContent.trim().slice(0, 40)}" (${Math.round(area / minArea * 100)}% of the smaller box)`, A.el);
    }
  }
  // images
  s.querySelectorAll('img').forEach((img) => {
    if (!visible(img)) return;
    if (!img.complete || !img.naturalWidth) add('critical', 'missing-image', `Image failed to load`, img);
    else {
      const r = img.getBoundingClientRect();
      if (img.naturalWidth < r.width * 0.75 && !/svg/.test(img.src.slice(0, 30))) add('minor', 'low-res-image', `Image upscaled ${Math.round(r.width / img.naturalWidth * 100)}% (${img.naturalWidth}px shown at ${Math.round(r.width)}px)`, img);
      if (!img.hasAttribute('alt')) add('minor', 'missing-alt', 'Image has no alt text', img);
    }
  });
  s.querySelectorAll('.pa-chart').forEach((c) => {
    const svg = c.querySelector('svg');
    if (!svg || svg.querySelectorAll('path,rect,circle,text').length < 3) add('critical', 'empty-chart', `Chart "${c.getAttribute('data-chart')}" did not render`, c);
    const r = c.getBoundingClientRect();
    if (r.height < 120) add('major', 'chart-size', `Chart is only ${Math.round(r.height)}px tall`, c);
  });
  s.querySelectorAll('.pa-mermaid').forEach((m) => { if (!m.querySelector('svg')) add('critical', 'diagram-missing', 'Mermaid diagram not rendered', m); });
  // density + structure
  const words = texts.reduce((n, t) => n + [...t.el.childNodes].filter((c) => c.nodeType === 3).map((c) => c.nodeValue.trim().split(/\s+/).filter(Boolean).length).reduce((x, y) => x + y, 0), 0);
  if (words > 140) add('major', 'text-density', `${words} words on one slide — split it or move detail to notes/appendix`, null);
  else if (words > 90) add('minor', 'text-density', `${words} words — consider condensing`, null);
  const bullets = s.querySelectorAll('li').length;
  if (bullets > 6) add('minor', 'bullets', `${bullets} bullet items — prefer ≤ 5 or a visual structure`, null);
  const hasNotes = !!s.querySelector('aside.notes,.notes');
  if (!hasNotes) add('minor', 'no-notes', 'No speaker notes', null);
  if (!s.querySelector('h1,h2,h3,[data-title]')) add('minor', 'no-heading', 'No heading element — slide title is not machine-identifiable', null);
  const layout = s.getAttribute('data-layout') || [
    s.querySelectorAll('h1,h2').length, s.querySelectorAll('img').length, s.querySelectorAll('.pa-chart').length,
    s.querySelectorAll('.pa-mermaid,svg').length > 0 ? 1 : 0, s.querySelectorAll('li').length > 0 ? 'list' : 'nolist'
  ].join('-');
  const heading = (s.querySelector('h1,h2,h3,[data-title]') || {}).textContent || '';
  return { findings, sample, words, bullets, layout, heading: heading.trim().replace(/\s+/g, ' ').slice(0, 120), hasNotes, steps: window.PA.maxStep(idx), id: s.id, source: s.getAttribute('data-source') };
}

// ---------- contrast via pixel sampling ----------
function parseColor(c) {
  const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null;
  const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
  return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
}
const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
export const contrast = (a, b) => { const L1 = lum(a), L2 = lum(b); return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05); };

function sampleBackground(png, x, y, w, h) {
  // Median of pixels on a ring just outside the text box (falls back inside edges).
  const pts = [];
  const push = (px, py) => {
    px = Math.round(px); py = Math.round(py);
    if (px < 0 || py < 0 || px >= png.width || py >= png.height) return;
    const i = (py * png.width + px) * 4;
    pts.push({ r: png.data[i], g: png.data[i + 1], b: png.data[i + 2] });
  };
  const m = 3;
  for (let k = 0; k <= 12; k++) {
    const fx = x + (w * k) / 12, fy = y + (h * k) / 12;
    push(fx, y - m); push(fx, y + h + m); push(x - m, fy); push(x + w + m, fy);
  }
  if (!pts.length) return null;
  const byL = pts.map((p) => ({ p, l: lum(p) })).sort((a, b) => a.l - b.l);
  return byL[Math.floor(byL.length / 2)].p;
}

function contrastFindings(pngBuf, sample) {
  const png = PNG.sync.read(pngBuf);
  const out = [];
  let worst = Infinity;
  for (const t of sample) {
    const fg = parseColor(t.color); if (!fg) continue;
    const bg = sampleBackground(png, t.x, t.y, t.w, t.h); if (!bg) continue;
    const fgMix = fg.a < 1 ? { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a) } : fg;
    const ratio = contrast(fgMix, bg);
    worst = Math.min(worst, ratio);
    const large = t.fontSize >= 32 || (t.fontSize >= 24 && t.bold);
    const need = large ? 3 : 4.5;
    if (ratio < need) {
      const severity = ratio < (large ? 2.2 : 3) ? 'major' : 'minor';
      out.push({ severity, type: 'contrast', message: `Contrast ${ratio.toFixed(2)}:1 (needs ${need}:1 for ${large ? 'large' : 'body'} text; sampled background rgb(${bg.r},${bg.g},${bg.b}))`, element: t.desc, text: t.text });
    }
  }
  return { findings: out, worst: worst === Infinity ? null : +worst.toFixed(2) };
}

export async function renderAndAudit(target, { previews = true, scale = 1 } = {}) {
  const { root } = resolvePresentation(target);
  const html = path.join(root, 'presentation.html');
  if (!fs.existsSync(html)) throw new Error('presentation.html not found — run "pa build" first');
  const prevDir = path.join(root, 'previews');
  fs.mkdirSync(prevDir, { recursive: true });
  for (const f of fs.readdirSync(prevDir)) if (/^slide-\d+\.png$/.test(f)) fs.unlinkSync(path.join(prevDir, f));
  const { page, context, log } = await openDeck(html, 'final&noui', { scale });
  const total = await page.evaluate(() => window.PA.total);
  const slides = [];
  for (let i = 0; i < total; i++) {
    await page.evaluate((i) => window.PA.go(i, { instant: true }), i);
    await page.evaluate(() => window.PA.settled());
    const audit = await page.evaluate(auditSlide, i);
    const buf = await page.screenshot({ type: 'png' });
    const file = path.join(prevDir, `slide-${pad(i + 1)}.png`);
    if (previews) fs.writeFileSync(file, buf);
    const c = contrastFindings(scale === 1 ? buf : await page.screenshot({ type: 'png', scale: 'css' }), audit.sample);
    delete audit.sample;
    audit.findings.push(...c.findings);
    audit.minContrast = c.worst;
    audit.index = i + 1;
    audit.preview = path.relative(root, file);
    slides.push(audit);
  }
  // Live-mode smoke test: animations + navigation must not throw.
  const live = await page.context().newPage();
  const liveErrors = [];
  live.on('pageerror', (e) => liveErrors.push(String(e.message || e)));
  await live.route('**/*', (r) => (/^(file|data|blob|about):/.test(r.request().url()) ? r.continue() : r.abort()));
  await live.goto(page.url().split('?')[0] + '?noui');
  await live.waitForFunction(() => document.documentElement.getAttribute('data-pa-ready') === '1', null, { timeout: 60000 });
  for (let k = 0; k < Math.min(total * 3, 120); k++) { await live.keyboard.press('ArrowRight'); await live.waitForTimeout(40); }
  const liveState = await live.evaluate(() => ({ index: window.PA.index, step: window.PA.step }));
  await live.close();
  await context.close();

  // repetitive layouts
  for (let i = 2; i < slides.length; i++) {
    if (slides[i].layout === slides[i - 1].layout && slides[i].layout === slides[i - 2].layout && !/^title/.test(slides[i].layout)) {
      slides[i].findings.push({ severity: 'minor', type: 'repetitive-layout', message: `Same layout signature as the two previous slides (${slides[i].layout}) — vary composition`, element: '', text: '' });
    }
  }
  const sheet = await contactSheet(root, slides);
  const counts = { critical: 0, major: 0, minor: 0 };
  slides.forEach((s) => s.findings.forEach((f) => counts[f.severity]++));
  const global = [];
  log.pageErrors.forEach((e) => global.push({ severity: 'critical', type: 'js-error', message: e }));
  liveErrors.forEach((e) => global.push({ severity: 'critical', type: 'js-error-live', message: e }));
  log.external.forEach((u) => global.push({ severity: 'critical', type: 'external-request', message: `Deck tried to load a remote resource (offline violation): ${u}` }));
  log.console.filter((c) => c.type === 'error').forEach((c) => global.push({ severity: 'major', type: 'console-error', message: c.text.slice(0, 200) }));
  global.forEach((f) => counts[f.severity]++);
  const report = {
    generatedAt: new Date().toISOString(), presentation: root, slides: total, counts, global,
    liveNavigation: { reached: liveState, expectedLast: total - 1, ok: liveState.index === total - 1 },
    contactSheet: path.relative(root, sheet), perSlide: slides
  };
  if (!report.liveNavigation.ok) { report.global.push({ severity: 'critical', type: 'navigation', message: `Keyboard navigation stopped at slide ${liveState.index + 1} of ${total}` }); counts.critical++; }
  fs.mkdirSync(path.join(root, 'qa'), { recursive: true });
  fs.writeFileSync(path.join(root, 'qa', 'qa-report.json'), JSON.stringify(report, null, 2));
  return report;
}

export async function contactSheet(root, slides) {
  const prevDir = path.join(root, 'previews');
  const files = fs.readdirSync(prevDir).filter((f) => /^slide-\d+\.png$/.test(f)).sort();
  const cols = files.length <= 6 ? 3 : 4;
  const tw = 560, th = 315, gap = 28, padd = 48, labelH = 36;
  const rows = Math.ceil(files.length / cols);
  const width = padd * 2 + cols * tw + (cols - 1) * gap;
  const height = padd * 2 + 70 + rows * (th + labelH) + (rows - 1) * gap;
  const title = (() => { try { return JSON.parse(fs.readFileSync(path.join(root, 'qa', 'build.json'), 'utf8')).title; } catch { return path.basename(root); } })();
  const cells = files.map((f, i) => {
    const data = fs.readFileSync(path.join(prevDir, f)).toString('base64');
    const s = slides && slides[i];
    const flags = s ? s.findings.filter((x) => x.severity !== 'minor').length : 0;
    const head = s && s.heading ? s.heading.replace(/[<>&]/g, '') : '';
    return `<figure><img src="data:image/png;base64,${data}"><figcaption><b>${i + 1}</b><span>${head}</span>${flags ? `<em>${flags} issue${flags > 1 ? 's' : ''}</em>` : ''}</figcaption></figure>`;
  }).join('');
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(`<!doctype html><html><head><style>
    body{margin:0;background:#16161a;color:#ddd;font:15px/1.3 -apple-system,"Segoe UI",system-ui,sans-serif}
    .wrap{padding:${padd}px}h1{margin:0 0 30px;font-size:24px;font-weight:600;color:#fff}h1 small{color:#888;font-weight:400;margin-left:12px}
    .grid{display:grid;grid-template-columns:repeat(${cols},${tw}px);gap:${gap}px}
    figure{margin:0}img{width:${tw}px;height:${th}px;display:block;border-radius:4px;box-shadow:0 0 0 1px #333}
    figcaption{height:${labelH}px;display:flex;gap:10px;align-items:center;white-space:nowrap;overflow:hidden}
    figcaption b{color:#fff}figcaption span{overflow:hidden;text-overflow:ellipsis;color:#aaa}figcaption em{margin-left:auto;color:#ff8a65;font-style:normal}
    </style></head><body><div class="wrap"><h1>${title.replace(/[<>&]/g, '')}<small>${files.length} slides · contact sheet</small></h1><div class="grid">${cells}</div></div></body></html>`);
  const out = path.join(prevDir, 'contact-sheet.png');
  await page.screenshot({ path: out, fullPage: true });
  await page.close();
  return out;
}
