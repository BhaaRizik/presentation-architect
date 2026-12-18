// PDF export from the final HTML (print mode = every animation in its completed state)
// + validation: page count, 16:9 geometry, embedded fonts, extractable text (incl. RTL scripts),
// and a pixel comparison of every PDF page (rasterized with pdf.js in Chromium) against the HTML render.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { PDFDocument, PDFName, PDFDict } from 'pdf-lib';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import { openDeck, launch } from './browser.mjs';
import { resolvePresentation } from './build.mjs';

const require = createRequire(import.meta.url);
const pad = (n) => String(n).padStart(2, '0');

export async function exportPdf(target, { out } = {}) {
  const { root } = resolvePresentation(target);
  const html = path.join(root, 'presentation.html');
  if (!fs.existsSync(html)) throw new Error('presentation.html not found — run "pa build" first');
  const { page, context, log } = await openDeck(html, 'print');
  const dims = await page.evaluate(() => ({ w: window.PA.meta.width || 1920, h: window.PA.meta.height || 1080, total: window.PA.total, title: document.title }));
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => window.PA.settled());
  const file = out ? path.resolve(out) : path.join(root, 'presentation.pdf');
  await page.pdf({ path: file, width: dims.w + 'px', height: dims.h + 'px', printBackground: true, preferCSSPageSize: true, tagged: true, outline: false });
  await context.close();
  // metadata
  const bytes = fs.readFileSync(file);
  const pdf = await PDFDocument.load(bytes);
  pdf.setTitle(dims.title); pdf.setCreator('Presentation Architect'); pdf.setProducer('Presentation Architect (Chromium/Playwright)');
  fs.writeFileSync(file, await pdf.save());
  return { file, pages: dims.total, errors: log.pageErrors, external: log.external };
}

function fontReport(pdf) {
  // Chromium/Skia embeds static fonts as TrueType/CID (FontFile2/3) and variable fonts as Type3 glyph
  // programs (CharProcs). Both carry the glyphs inside the PDF; "embedded:false" means a viewer-substituted font.
  const ctx = pdf.context;
  const look = (v) => (v && v.constructor && v.constructor.name === 'PDFRef' ? ctx.lookup(v) : v);
  const fonts = new Map();
  for (const [, obj] of ctx.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFDict)) continue;
    const type = obj.get(PDFName.of('Type'));
    if (!type || type.toString() !== '/Font') continue;
    const subtype = String(obj.get(PDFName.of('Subtype')) || '').replace('/', '');
    if (subtype === 'CIDFontType0' || subtype === 'CIDFontType2') continue; // reached through Type0
    let desc = look(obj.get(PDFName.of('FontDescriptor')));
    if (subtype === 'Type0') {
      const kids = look(obj.get(PDFName.of('DescendantFonts')));
      const kid = kids && kids.get ? look(kids.get(0)) : null;
      desc = kid ? look(kid.get(PDFName.of('FontDescriptor'))) : desc;
    }
    let name = String(obj.get(PDFName.of('BaseFont')) || (desc && desc.get(PDFName.of('FontName'))) || '').replace(/^\//, '').replace(/^[A-Z]{6}\+/, '');
    const embedded = subtype === 'Type3' ? !!obj.get(PDFName.of('CharProcs'))
      : !!(desc && ['FontFile', 'FontFile2', 'FontFile3'].some((k) => desc.get(PDFName.of(k))));
    name = name || '(unnamed)';
    const key = name + '|' + subtype;
    const prev = fonts.get(key);
    fonts.set(key, { name, type: subtype, embedded: (prev ? prev.embedded : true) && embedded });
  }
  return [...fonts.values()];
}

export async function validatePdf(target, { expectRtl } = {}) {
  const { root } = resolvePresentation(target);
  const file = path.join(root, 'presentation.pdf');
  const findings = [];
  if (!fs.existsSync(file)) return { ok: false, findings: [{ severity: 'critical', type: 'pdf-missing', message: 'presentation.pdf not found' }] };
  const bytes = fs.readFileSync(file);
  const pdf = await PDFDocument.load(bytes);
  const pages = pdf.getPages();
  let build = {};
  try { build = JSON.parse(fs.readFileSync(path.join(root, 'qa', 'build.json'), 'utf8')); } catch { /* optional */ }
  const expected = build.slides;
  if (expected && pages.length !== expected) findings.push({ severity: 'critical', type: 'pdf-page-count', message: `PDF has ${pages.length} pages, deck has ${expected} slides` });
  const sizes = pages.map((p) => p.getSize());
  sizes.forEach((s, i) => {
    const ratio = s.width / s.height;
    if (Math.abs(ratio - 16 / 9) > 0.01) findings.push({ severity: 'critical', type: 'pdf-aspect', message: `Page ${i + 1} aspect ${ratio.toFixed(3)} ≠ 16:9 (${s.width.toFixed(0)}×${s.height.toFixed(0)}pt)` });
  });
  const fonts = fontReport(pdf);
  fonts.filter((f) => !f.embedded).forEach((f) => findings.push({ severity: 'major', type: 'pdf-font-not-embedded', message: `Font ${f.name} is not embedded` }));

  // Rasterize with pdf.js inside Chromium (pdfjs-dist runs in the browser; no native deps).
  const pdfjsDir = path.dirname(require.resolve('pdfjs-dist/package.json'));
  const browser = await launch();
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
  const page = await ctx.newPage();
  await page.route('http://pa.local/**', (route) => {
    const u = new URL(route.request().url());
    if (u.pathname === '/doc.pdf') return route.fulfill({ body: bytes, contentType: 'application/pdf' });
    if (u.pathname === '/') return route.fulfill({ body: '<!doctype html><html><body></body></html>', contentType: 'text/html' });
    const f = path.join(pdfjsDir, 'build', path.basename(u.pathname));
    if (fs.existsSync(f)) return route.fulfill({ body: fs.readFileSync(f), contentType: 'text/javascript' });
    return route.fulfill({ status: 404, body: '' });
  });
  await page.goto('http://pa.local/');
  const W = build.width || 1920;
  const pageData = await page.evaluate(async (W) => {
    const pdfjs = await import('/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
    const doc = await pdfjs.getDocument({ url: '/doc.pdf', disableFontFace: false, useSystemFonts: false }).promise;
    const out = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const p = await doc.getPage(i);
      const vp0 = p.getViewport({ scale: 1 });
      const vp = p.getViewport({ scale: W / vp0.width });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(vp.width); canvas.height = Math.round(vp.height);
      await p.render({ canvasContext: canvas.getContext('2d'), viewport: vp, canvas }).promise;
      const tc = await p.getTextContent();
      const text = tc.items.map((x) => x.str).join(' ');
      out.push({ png: canvas.toDataURL('image/png'), text: text.slice(0, 4000), chars: text.replace(/\s/g, '').length });
    }
    return out;
  }, W);
  await ctx.close();

  const pdfDir = path.join(root, 'qa', 'pdf-pages');
  fs.mkdirSync(pdfDir, { recursive: true });
  const perPage = [];
  const rtlRe = /[֐-׿؀-ۿיִ-﷿ﹰ-﻿]/;
  for (let i = 0; i < pageData.length; i++) {
    const buf = Buffer.from(pageData[i].png.split(',')[1], 'base64');
    fs.writeFileSync(path.join(pdfDir, `page-${pad(i + 1)}.png`), buf);
    const entry = { page: i + 1, chars: pageData[i].chars, hasRtlText: rtlRe.test(pageData[i].text) };
    const prev = path.join(root, 'previews', `slide-${pad(i + 1)}.png`);
    if (fs.existsSync(prev)) {
      const a = PNG.sync.read(buf), b = PNG.sync.read(fs.readFileSync(prev));
      if (a.width === b.width && a.height === b.height) {
        const diff = new PNG({ width: a.width, height: a.height });
        const n = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.2, includeAA: false });
        entry.diffRatio = +(n / (a.width * a.height)).toFixed(4);
        if (entry.diffRatio > 0.03) {
          fs.writeFileSync(path.join(pdfDir, `diff-${pad(i + 1)}.png`), PNG.sync.write(diff));
          findings.push({ severity: entry.diffRatio > 0.08 ? 'major' : 'minor', type: 'pdf-html-mismatch', message: `PDF page ${i + 1} differs from the HTML render by ${(entry.diffRatio * 100).toFixed(1)}% of pixels (see qa/pdf-pages/diff-${pad(i + 1)}.png)` });
        }
      } else entry.diffRatio = null;
    }
    if (entry.chars === 0) findings.push({ severity: 'minor', type: 'pdf-no-text', message: `PDF page ${i + 1} has no extractable text (image-only slide or text converted to paths)` });
    perPage.push(entry);
  }
  if (expectRtl && !perPage.some((p) => p.hasRtlText)) findings.push({ severity: 'critical', type: 'pdf-rtl-text', message: 'Deck is RTL but no Arabic/Hebrew text is extractable from the PDF' });
  const report = {
    ok: !findings.some((f) => f.severity === 'critical'), file, bytes: bytes.length, pages: pages.length,
    pageSizePt: sizes[0] ? { width: +sizes[0].width.toFixed(1), height: +sizes[0].height.toFixed(1) } : null,
    fonts, perPage, findings
  };
  fs.writeFileSync(path.join(root, 'qa', 'pdf-report.json'), JSON.stringify(report, null, 2));
  return report;
}
