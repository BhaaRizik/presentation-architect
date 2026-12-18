// Document extraction for research (Mode D / C): PDF, DOCX, PPTX, XLSX, CSV, Markdown, text.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import JSZip from 'jszip';
import Papa from 'papaparse';
import { sourcesDir, slug, sha, writeSource, mdTable, htmlToMarkdown } from './common.mjs';
import { launch } from '../browser.mjs';

const require = createRequire(import.meta.url);
const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, '&');
const MAX_BYTES = 200 * 1024 * 1024;

async function pdfText(buf) {
  const pdfjsDir = path.dirname(require.resolve('pdfjs-dist/package.json'));
  const browser = await launch();
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.route('http://pa.local/**', (route) => {
    const u = new URL(route.request().url());
    if (u.pathname === '/doc.pdf') return route.fulfill({ body: buf, contentType: 'application/pdf' });
    if (u.pathname === '/') return route.fulfill({ body: '<!doctype html><html></html>', contentType: 'text/html' });
    const f = path.join(pdfjsDir, 'build', path.basename(u.pathname));
    return fs.existsSync(f) ? route.fulfill({ body: fs.readFileSync(f), contentType: 'text/javascript' }) : route.fulfill({ status: 404, body: '' });
  });
  await page.goto('http://pa.local/');
  const res = await page.evaluate(async () => {
    const pdfjs = await import('/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
    const doc = await pdfjs.getDocument({ url: '/doc.pdf' }).promise;
    const meta = await doc.getMetadata().catch(() => ({}));
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const tc = await (await doc.getPage(i)).getTextContent();
      let line = '', lines = [], lastY = null;
      for (const it of tc.items) {
        const y = it.transform ? Math.round(it.transform[5]) : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 2) { lines.push(line.trim()); line = ''; }
        line += it.str + (it.hasEOL ? '\n' : ''); lastY = y;
      }
      lines.push(line.trim());
      pages.push(lines.filter(Boolean).join('\n'));
    }
    return { pages, info: meta.info || {} };
  });
  await ctx.close();
  return res;
}

async function pptxText(buf) {
  const zip = await JSZip.loadAsync(buf);
  const num = (n) => parseInt(n.match(/(\d+)\.xml$/)[1], 10);
  const slides = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => num(a) - num(b));
  const out = [];
  for (const s of slides) {
    const xml = await zip.file(s).async('string');
    const paras = [...xml.matchAll(/<a:p>([\s\S]*?)<\/a:p>/g)].map((p) => [...p[1].matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)].map((t) => decode(t[1])).join('')).filter((t) => t.trim());
    const notesName = `ppt/notesSlides/notesSlide${num(s)}.xml`;
    let notes = '';
    if (zip.file(notesName)) {
      const nx = await zip.file(notesName).async('string');
      notes = [...nx.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)].map((t) => decode(t[1])).join(' ').replace(/^\d+\s*$/, '').trim();
    }
    const media = [...xml.matchAll(/r:embed="([^"]+)"/g)].length;
    out.push({ n: num(s), paras, notes, images: media });
  }
  return out;
}

async function xlsxSheets(buf) {
  const zip = await JSZip.loadAsync(buf);
  const ss = zip.file('xl/sharedStrings.xml') ? await zip.file('xl/sharedStrings.xml').async('string') : '';
  const shared = [...ss.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => [...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => decode(t[1])).join(''));
  const wb = await zip.file('xl/workbook.xml').async('string');
  const rels = await zip.file('xl/_rels/workbook.xml.rels').async('string');
  const attr = (tag, name) => { const m = new RegExp(`\\s${name}="([^"]*)"`).exec(tag); return m ? m[1] : null; };
  const relMap = Object.fromEntries([...rels.matchAll(/<Relationship\b[^>]*>/g)].map((m) => [attr(m[0], 'Id'), attr(m[0], 'Target')]));
  const sheets = [];
  for (const m of wb.matchAll(/<sheet\b[^>]*>/g)) {
    const sheetName = attr(m[0], 'name'), rid = attr(m[0], 'r:id');
    let target = relMap[rid]; if (!target || !sheetName) continue;
    target = target.startsWith('/') ? target.slice(1) : 'xl/' + target.replace(/^\.\//, '');
    const f = zip.file(target); if (!f) continue;
    const xml = await f.async('string');
    const rows = [];
    for (const r of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
      const row = [];
      for (const c of r[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const attrs = c[1], inner = c[2] || '';
        const ref = /r="([A-Z]+)\d+"/.exec(attrs);
        const col = ref ? ref[1].split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1 : row.length;
        const t = /t="([^"]+)"/.exec(attrs);
        const v = /<v>([\s\S]*?)<\/v>/.exec(inner);
        let val = '';
        if (t && t[1] === 's' && v) val = shared[+v[1]] ?? '';
        else if (t && t[1] === 'inlineStr') val = [...inner.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((x) => decode(x[1])).join('');
        else if (v) { val = decode(v[1]); if (/^-?\d+\.\d{9,}$/.test(val)) val = String(Number(Number(val).toPrecision(12))); }
        row[col] = val;
      }
      rows.push(Array.from(row, (x) => x ?? ''));
    }
    sheets.push({ name: decode(sheetName), rows });
  }
  return sheets;
}

function columnStats(rows) {
  if (rows.length < 2) return '';
  const head = rows[0];
  const lines = ['| Column | Numeric values | Min | Max | Mean |', '| --- | --- | --- | --- | --- |'];
  head.forEach((h, i) => {
    const nums = rows.slice(1).map((r) => String(r[i] ?? '').replace(/[,%$€£₪\s]/g, '')).filter((x) => /^-?\d+(\.\d+)?$/.test(x)).map(Number);
    if (nums.length >= Math.max(2, (rows.length - 1) * 0.6)) {
      const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
      lines.push(`| ${String(h).replace(/\|/g, '/')} | ${nums.length} | ${Math.min(...nums)} | ${Math.max(...nums)} | ${+mean.toFixed(3)} |`);
    }
  });
  return lines.length > 2 ? '\n### Numeric column summary (computed, not source-stated)\n\n' + lines.join('\n') + '\n' : '';
}

export async function importDocuments(files, into) {
  const dir = sourcesDir(into);
  const results = [];
  let counter = 0;
  try { counter = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')).filter((e) => e.id && e.id.startsWith('U')).length; } catch { /* none */ }
  for (const input of files) {
    try {
      const abs = path.resolve(input);
      const st = fs.statSync(abs);
      if (!st.isFile()) throw new Error('not a file');
      if (st.size > MAX_BYTES) throw new Error('file larger than 200 MB');
      const buf = fs.readFileSync(abs);
      const ext = path.extname(abs).toLowerCase();
      const id = `U${++counter}`;
      const meta = { id, origin: 'uploaded', file: path.basename(abs), type: ext.slice(1), sha256: sha(buf), bytes: st.size };
      let body = '', extra = {};
      if (ext === '.pdf') {
        const r = await pdfText(buf);
        meta.pages = r.pages.length; if (r.info.Title) meta.title = r.info.Title; if (r.info.Author) meta.author = r.info.Author;
        if (r.info.CreationDate) meta.created = String(r.info.CreationDate).slice(2, 10);
        body = r.pages.map((p, i) => `## Page ${i + 1}\n\n${p || '_(no extractable text — scanned image? OCR not available)_'}`).join('\n\n');
      } else if (ext === '.docx') {
        const mammoth = (await import('mammoth')).default;
        const r = await mammoth.convertToHtml({ buffer: buf });
        body = htmlToMarkdown(r.value);
        if (r.messages.length) meta.extractionWarnings = r.messages.length;
      } else if (ext === '.pptx') {
        const s = await pptxText(buf);
        meta.slides = s.length;
        body = s.map((x) => `## Slide ${x.n}\n\n${x.paras.map((p, i) => (i === 0 ? `**${p}**` : `- ${p}`)).join('\n')}${x.images ? `\n\n_(${x.images} embedded image/media reference(s))_` : ''}${x.notes ? `\n\n> Speaker notes: ${x.notes}` : ''}`).join('\n\n');
      } else if (ext === '.xlsx' || ext === '.xlsm') {
        const sheets = await xlsxSheets(buf);
        meta.sheets = sheets.map((s) => s.name);
        body = sheets.map((s) => {
          const csvName = `${slug(path.basename(abs, ext))}--${slug(s.name)}.csv`;
          fs.writeFileSync(path.join(dir, csvName), Papa.unparse(s.rows));
          return `## Sheet: ${s.name} (${s.rows.length} rows; full data: ${csvName})\n\n${mdTable(s.rows)}\n${columnStats(s.rows)}`;
        }).join('\n\n');
        extra.tables = sheets.length;
      } else if (ext === '.csv' || ext === '.tsv') {
        const parsed = Papa.parse(buf.toString('utf8'), { skipEmptyLines: true, delimiter: ext === '.tsv' ? '\t' : '' });
        const rows = parsed.data;
        fs.copyFileSync(abs, path.join(dir, `${slug(path.basename(abs, ext))}${ext}`));
        body = `## Table (${rows.length} rows × ${rows[0] ? rows[0].length : 0} columns)\n\n${mdTable(rows)}\n${columnStats(rows)}`;
        extra.tables = 1;
      } else if (['.md', '.markdown', '.txt', '.text', '.json', '.html', '.htm'].includes(ext)) {
        body = buf.toString('utf8');
        if (ext.startsWith('.htm')) body = body.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n\n');
      } else throw new Error(`unsupported type ${ext} (supported: pdf, docx, pptx, xlsx, csv, tsv, md, txt, json, html)`);
      const w = writeSource(dir, `${id}-${slug(path.basename(abs, ext))}`, meta, body);
      results.push({ ok: true, input, id, output: w.file, chars: w.chars, suspicious: w.injection.length, ...extra });
    } catch (e) {
      results.push({ ok: false, input, error: e.message });
    }
  }
  return results;
}
