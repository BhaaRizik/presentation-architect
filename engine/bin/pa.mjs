#!/usr/bin/env node
// Presentation Architect CLI — cross-platform (macOS / Windows / Linux), Node >= 20.11
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const PA_HOME = path.resolve(HERE, '..', '..');

const HELP = `Presentation Architect engine

Usage: pa <command> [args]

Presentation lifecycle
  new <name> [--lang en|ar|he] [--out <dir>]   Scaffold output/<name>/ (source/, research/, previews/, qa/)
  build <dir>                                   Build source/ -> presentation.html (single offline file)
  qa <dir>                                      Render every slide, audit, contact sheet -> qa/qa-report.json
  pdf <dir>                                     Export presentation.pdf (final animation state) and validate it
  all <dir>                                     build -> qa -> pdf -> validate -> qa/automated-qa.md  (exit 1 on critical)
  open <dir> [--presenter]                      Open presentation.html in the default browser
  package <dir>                                 Zip HTML + PDF + source for sharing

Research & sources
  research init <dir> --mode A|B|C|D            Create the research package skeleton (research/)
  research validate <dir>                       Check research package completeness and provenance
  import <file...> --into <dir>                 Extract PDF/DOCX/PPTX/XLSX/CSV/MD/TXT into research/sources/
  fetch <url...> --into <dir>                   Fetch web pages (rendered, readable text) into research/sources/

Environment
  fonts                                         List bundled fonts (ids for deck.json)
  doctor                                        Check Node, Chromium, dependencies, paths
  paths                                         Print PA_HOME and default output directory

Directories: a <dir> is a presentation folder (containing source/deck.json).
Default output root: $PA_OUTPUT_DIR or <PA_HOME>/output`;

export function outputRoot() {
  return path.resolve(process.env.PA_OUTPUT_DIR || path.join(PA_HOME, 'output'));
}
function resolveDir(d) {
  if (!d) throw new Error('Missing presentation directory');
  if (fs.existsSync(d)) return path.resolve(d);
  const alt = path.join(outputRoot(), d);
  if (fs.existsSync(alt)) return alt;
  throw new Error(`Presentation not found: ${d}`);
}
function flag(args, name, def) {
  const i = args.indexOf(name);
  if (i === -1) return def;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
}
function has(args, name) { const i = args.indexOf(name); if (i === -1) return false; args.splice(i, 1); return true; }
const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 64) || 'presentation';

function printBuild(r) {
  if (!r.ok) { console.error('✖ Build failed'); r.errors.forEach((e) => console.error('  - ' + e)); return; }
  console.log(`✔ Built ${path.relative(process.cwd(), r.file) || r.file} — ${r.slides} slides, ${(r.bytes / 1048576).toFixed(2)} MB, motion=${r.motion}, ${r.lang}/${r.dir}`);
  if (r.warnings.length) { console.log(`  ${r.warnings.length} warning(s):`); r.warnings.slice(0, 20).forEach((w) => console.log('  ⚠ ' + w)); }
}
function printQa(q) {
  console.log(`✔ Rendered ${q.slides} slides → previews/ + ${q.contactSheet}`);
  console.log(`  Findings: critical ${q.counts.critical} · major ${q.counts.major} · minor ${q.counts.minor} · navigation ${q.liveNavigation.ok ? 'ok' : 'FAILED'}`);
  q.global.forEach((g) => console.log(`  [${g.severity}] ${g.type}: ${g.message}`));
  q.perSlide.forEach((s) => s.findings.filter((f) => f.severity !== 'minor').forEach((f) => console.log(`  [${f.severity}] slide ${s.index} ${f.type}: ${f.message}${f.text ? ` — “${f.text.slice(0, 50)}”` : ''}`)));
}

async function main() {
  const args = process.argv.slice(2);
  const cmd = args.shift();
  const quiet = has(args, '--quiet');
  switch (cmd) {
    case undefined: case 'help': case '--help': case '-h': console.log(HELP); return 0;
    case 'paths': console.log(JSON.stringify({ PA_HOME, output: outputRoot(), node: process.version, platform: process.platform }, null, 2)); return 0;
    case 'fonts': {
      const { listFonts } = await import('../src/fonts.mjs');
      for (const f of listFonts()) console.log(`${f.id.padEnd(22)} ${f.family.padEnd(28)} ${f.category.padEnd(8)} ${f.scripts.join('+').padEnd(14)} ${f.note}`);
      return 0;
    }
    case 'doctor': {
      const { doctor } = await import('../src/doctor.mjs');
      return (await doctor({ quiet })) ? 0 : 1;
    }
    case 'new': {
      const name = args.shift(); if (!name) throw new Error('Usage: pa new <name>');
      const lang = flag(args, '--lang', 'en');
      const out = flag(args, '--out', null);
      const { scaffold } = await import('../src/scaffold.mjs');
      const dir = scaffold(out ? path.resolve(out) : path.join(outputRoot(), slugify(name)), { title: name, lang });
      console.log(dir); return 0;
    }
    case 'build': {
      const { build } = await import('../src/build.mjs');
      const r = await build(resolveDir(args[0]));
      printBuild(r); await closeBrowser(); return r.ok ? 0 : 1;
    }
    case 'qa': case 'render': {
      const { renderAndAudit } = await import('../src/qa.mjs');
      const { writeAutomatedReport } = await import('../src/report.mjs');
      const dir = resolveDir(args[0]);
      const q = await renderAndAudit(dir); printQa(q); writeAutomatedReport(dir); await closeBrowser();
      return q.counts.critical ? 1 : 0;
    }
    case 'pdf': {
      const { exportPdf, validatePdf } = await import('../src/pdf.mjs');
      const { writeAutomatedReport } = await import('../src/report.mjs');
      const dir = resolveDir(args[0]);
      const e = await exportPdf(dir); console.log(`✔ PDF ${e.file} (${e.pages} pages)`);
      const build = JSON.parse(fs.readFileSync(path.join(dir, 'qa', 'build.json'), 'utf8'));
      const v = await validatePdf(dir, { expectRtl: build.dir === 'rtl' });
      console.log(`  PDF validation: ${v.ok ? 'ok' : 'FAILED'} · fonts embedded: ${v.fonts.every((f) => f.embedded) ? 'all' : 'NO'} · findings ${v.findings.length}`);
      v.findings.forEach((f) => console.log(`  [${f.severity}] ${f.type}: ${f.message}`));
      writeAutomatedReport(dir); await closeBrowser(); return v.ok ? 0 : 1;
    }
    case 'all': {
      const dir = resolveDir(args[0]);
      const { build } = await import('../src/build.mjs');
      const { renderAndAudit } = await import('../src/qa.mjs');
      const { exportPdf, validatePdf } = await import('../src/pdf.mjs');
      const { writeAutomatedReport } = await import('../src/report.mjs');
      const t0 = Date.now();
      const b = await build(dir); printBuild(b);
      if (!b.ok) { await closeBrowser(); return 1; }
      const q = await renderAndAudit(dir); printQa(q);
      const e = await exportPdf(dir); console.log(`✔ PDF ${path.basename(e.file)} (${e.pages} pages)`);
      const v = await validatePdf(dir, { expectRtl: b.dir === 'rtl' });
      console.log(`  PDF validation: ${v.ok ? 'ok' : 'FAILED'} · ${v.fonts.length} fonts (${v.fonts.every((f) => f.embedded) ? 'all embedded' : 'NOT all embedded'})`);
      v.findings.forEach((f) => console.log(`  [${f.severity}] ${f.type}: ${f.message}`));
      const r = writeAutomatedReport(dir);
      console.log(`→ ${path.relative(process.cwd(), r.file) || r.file} · ${r.critical ? `BLOCKED (${r.critical} critical)` : 'PASS'} · ${((Date.now() - t0) / 1000).toFixed(1)}s`);
      await closeBrowser();
      return r.critical ? 1 : 0;
    }
    case 'open': {
      const dir = resolveDir(args[0]);
      const file = path.join(dir, 'presentation.html');
      const { pathToFileURL } = await import('node:url');
      const url = pathToFileURL(file).href;
      const opener = process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
      spawn(opener[0], opener[1], { detached: true, stdio: 'ignore' }).unref();
      console.log(url); return 0;
    }
    case 'package': {
      const { packageDeck } = await import('../src/package.mjs');
      const z = await packageDeck(resolveDir(args[0])); console.log(z); return 0;
    }
    case 'research': {
      const sub = args.shift();
      const { initResearch, validateResearch } = await import('../src/research.mjs');
      if (sub === 'init') {
        const mode = flag(args, '--mode', null);
        const dir = path.resolve(args[0] || '.');
        console.log(initResearch(dir, { mode })); return 0;
      }
      if (sub === 'validate') {
        const r = validateResearch(path.resolve(args[0] || '.'));
        console.log(`${r.ok ? '✔' : '✖'} research package: ${r.stats.sources} sources, ${r.stats.facts} facts (${r.stats.factsWithSource} with provenance)`);
        r.issues.forEach((i) => console.log(`  [${i.severity}] ${i.message}`));
        return r.ok ? 0 : 1;
      }
      throw new Error('Usage: pa research init|validate <dir>');
    }
    case 'import': {
      const into = flag(args, '--into', null); if (!into) throw new Error('--into <presentation-or-research-dir> required');
      const { importDocuments } = await import('../src/import/index.mjs');
      const res = await importDocuments(args, path.resolve(into));
      res.forEach((r) => console.log(`${r.ok ? '✔' : '✖'} ${r.input} → ${r.output || r.error}${r.ok ? ` (${r.chars} chars${r.tables ? `, ${r.tables} tables` : ''})` : ''}`));
      await closeBrowser();
      return res.every((r) => r.ok) ? 0 : 1;
    }
    case 'fetch': {
      const into = flag(args, '--into', null); if (!into) throw new Error('--into <dir> required');
      const { fetchUrls } = await import('../src/import/fetch.mjs');
      const res = await fetchUrls(args, path.resolve(into));
      res.forEach((r) => console.log(`${r.ok ? '✔' : '✖'} ${r.url} → ${r.output || r.error}${r.ok ? ` (${r.chars} chars, published: ${r.published || 'unknown'})` : ''}`));
      await closeBrowser();
      return res.every((r) => r.ok) ? 0 : 1;
    }
    default:
      console.error(`Unknown command "${cmd}".\n`); console.log(HELP); return 2;
  }
}

async function closeBrowser() { try { const { close } = await import('../src/browser.mjs'); await close(); } catch { /* ignore */ } }

main().then((code) => process.exit(code ?? 0)).catch(async (e) => {
  console.error('✖ ' + (e && e.message ? e.message : e));
  if (process.env.PA_DEBUG) console.error(e.stack);
  await closeBrowser();
  process.exit(1);
});
void os;
