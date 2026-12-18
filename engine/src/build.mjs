// Build: source/ (deck.json + slides + styles + assets + charts + diagrams + scripts)
//     -> presentation.html (single self-contained file, offline, cross-platform)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { buildFontCSS } from './fonts.mjs';
import { launch } from './browser.mjs';

const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ENGINE_VERSION = '1.0.0';

const MIME = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
  '.avif': 'image/avif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf', '.json': 'application/json', '.csv': 'text/csv'
};

const sortNat = (a, b) => a.localeCompare(b, undefined, { numeric: true });
function listDir(dir, ext) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith(ext) && !f.startsWith('_') && !f.startsWith('.')).sort(sortNat);
}
const escScript = (s) => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const escJSON = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
const escHTML = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function resolvePresentation(dirOrSource) {
  const abs = path.resolve(dirOrSource);
  if (fs.existsSync(path.join(abs, 'source', 'deck.json'))) return { root: abs, source: path.join(abs, 'source') };
  if (fs.existsSync(path.join(abs, 'deck.json'))) return { root: path.dirname(abs), source: abs };
  throw new Error(`No deck found at ${abs} (expected source/deck.json)`);
}

export function readDeck(source) {
  const deck = JSON.parse(fs.readFileSync(path.join(source, 'deck.json'), 'utf8'));
  const errors = [];
  if (!deck.title) errors.push('deck.json: "title" is required');
  deck.lang = deck.lang || 'en';
  deck.dir = deck.dir || (['ar', 'he', 'fa', 'ur', 'yi'].includes(deck.lang.split('-')[0]) ? 'rtl' : 'ltr');
  deck.width = deck.width || 1920;
  deck.height = deck.height || 1080;
  deck.motion = deck.motion || 'dynamic';
  if (!['none', 'subtle', 'dynamic', 'cinematic'].includes(deck.motion)) errors.push(`deck.json: motion "${deck.motion}" invalid`);
  deck.slides = deck.slides || listDir(path.join(source, 'slides'), '.html').map((f) => 'slides/' + f);
  deck.styles = deck.styles || listDir(path.join(source, 'styles'), '.css').map((f) => 'styles/' + f);
  deck.scripts = deck.scripts || listDir(path.join(source, 'scripts'), '.js').map((f) => 'scripts/' + f);
  if (!deck.slides.length) errors.push('No slides found (source/slides/*.html)');
  return { deck, errors };
}

function inlineRefs(text, baseDir, source, ctx, { css = false } = {}) {
  const toData = (ref) => {
    const clean = ref.split('#')[0].split('?')[0];
    const abs = path.resolve(baseDir, decodeURIComponent(clean));
    if (!abs.startsWith(path.resolve(source))) { ctx.errors.push(`Asset outside deck source: ${ref}`); return ref; }
    if (!fs.existsSync(abs)) { ctx.errors.push(`Missing asset: ${ref}`); return ref; }
    const ext = path.extname(abs).toLowerCase();
    const mime = MIME[ext];
    if (!mime) { ctx.warnings.push(`Unknown asset type ${ext}: ${ref}`); return ref; }
    const buf = fs.readFileSync(abs);
    ctx.assets.add(path.relative(source, abs));
    ctx.assetBytes += buf.length;
    return `data:${mime};base64,${buf.toString('base64')}`;
  };
  const isLocal = (r) => r && !/^(data:|#|mailto:|tel:|javascript:|about:)/i.test(r) && !/^[a-z]+:\/\//i.test(r);
  const isRemote = (r) => /^https?:\/\//i.test(r) || r.startsWith('//');
  // url(...) in CSS or style attributes
  text = text.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, ref) => {
    if (isRemote(ref)) { ctx.errors.push(`Remote resource in CSS (not allowed offline): ${ref}`); return m; }
    return isLocal(ref) ? `url("${toData(ref)}")` : m;
  });
  if (css) {
    text = text.replace(/@import\s+(?:url\()?['"]?([^'")]+)['"]?\)?[^;]*;/g, (m, ref) => {
      ctx.errors.push(`@import is not supported (inline the CSS instead): ${ref}`); return '';
    });
    return text;
  }
  // src / poster / href on media + svg <image>/<use> (anchors <a href> are left alone)
  text = text.replace(/<(img|source|video|audio|image|use|link|script|iframe|embed|object)\b([^>]*?)>/gi, (tag, name, attrs) => {
    const newAttrs = attrs.replace(/\s(src|poster|href|xlink:href|data)\s*=\s*(["'])(.*?)\2/gi, (m, a, q, ref) => {
      if (isRemote(ref)) { ctx.errors.push(`Remote ${name} ${a}= not allowed offline (download into assets/ after license check): ${ref}`); return m; }
      if (isLocal(ref)) return ` ${a}=${q}${toData(ref)}${q}`;
      return m;
    });
    if (/^(script|iframe|embed|object)$/i.test(name)) ctx.warnings.push(`<${name}> inside a slide — prefer deck scripts/ (found in slide markup)`);
    return `<${name}${newAttrs}>`;
  });
  return text;
}

function normalizeSlide(html, file, idx, ctx) {
  const trimmed = html.replace(/<!--[\s\S]*?-->/g, (c) => (c.startsWith('<!--pa:') ? c : '')).trim();
  const count = (trimmed.match(/<section\b[^>]*class\s*=\s*["'][^"']*\bslide\b/gi) || []).length;
  if (count === 0) return `<section class="slide" id="s${idx + 1}" data-source="${escHTML(file)}">\n${trimmed}\n</section>`;
  if (count > 1) ctx.warnings.push(`${file}: contains ${count} slides — one slide per file is recommended`);
  return trimmed.replace(/<section\b/i, `<section data-source="${escHTML(file)}"`);
}

async function prerenderMermaid(slideHtml, fontCSS, styleCSS, deck, source, ctx) {
  const blocks = (slideHtml.match(/class\s*=\s*["'][^"']*\bpa-mermaid\b/g) || []).length;
  if (!blocks) return slideHtml;
  const diagrams = {};
  const dDir = path.join(source, 'diagrams');
  for (const f of listDir(dDir, '.mmd')) diagrams['diagrams/' + f] = fs.readFileSync(path.join(dDir, f), 'utf8');
  const mermaidJs = fs.readFileSync(require.resolve('mermaid/dist/mermaid.min.js'), 'utf8');
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: deck.width, height: deck.height } });
  try {
    await page.setContent(`<!doctype html><html lang="${deck.lang}" dir="${deck.dir}"><head><style>${fontCSS}</style><style>${styleCSS}</style></head>
      <body><div class="pa-stage" style="position:relative;width:${deck.width}px;height:${deck.height}px">${slideHtml}</div></body></html>`, { waitUntil: 'load' });
    await page.addScriptTag({ content: mermaidJs });
    const result = await page.evaluate(async ({ diagrams, cfg }) => {
      await document.fonts.ready;
      const cs = getComputedStyle(document.querySelector('.pa-stage'));
      const v = (n, d) => (cs.getPropertyValue(n).trim() || d);
      const font = v('--pa-font-body', 'sans-serif');
      const themeVariables = Object.assign({
        fontFamily: font, fontSize: '22px',
        primaryColor: v('--pa-surface', '#f4f4f5'), primaryTextColor: v('--pa-text', '#111'),
        primaryBorderColor: v('--pa-accent', '#2547f4'), lineColor: v('--pa-text-muted', '#555'),
        secondaryColor: v('--pa-bg', '#fff'), tertiaryColor: v('--pa-bg', '#fff'),
        background: 'transparent', mainBkg: v('--pa-surface', '#f4f4f5'), textColor: v('--pa-text', '#111'),
        clusterBkg: 'transparent', clusterBorder: v('--pa-line', '#ccc'), edgeLabelBackground: v('--pa-bg', '#fff')
      }, cfg.themeVariables || {});
      window.mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: cfg.theme || 'base', themeVariables,
        htmlLabels: false, flowchart: { htmlLabels: false, curve: 'basis', padding: 18 }, sequence: { useMaxWidth: true }, fontFamily: font });
      const errs = [];
      const els = [...document.querySelectorAll('.pa-mermaid')];
      let i = 0;
      for (const el of els) {
        const src = el.getAttribute('data-src');
        const code = src ? diagrams[src] : el.textContent;
        if (!code) { errs.push(`Mermaid source not found: ${src || '(inline empty)'}`); continue; }
        try {
          const { svg } = await window.mermaid.render(`pa-mmd-${Date.now().toString(36)}-${i++}`, code.trim());
          el.innerHTML = svg;
          const sv = el.querySelector('svg');
          if (sv) { // scale to the container instead of Mermaid's intrinsic max-width
            sv.style.maxWidth = ''; sv.removeAttribute('width'); sv.removeAttribute('height');
            sv.setAttribute('width', '100%'); sv.setAttribute('height', '100%');
            sv.setAttribute('preserveAspectRatio', el.getAttribute('data-align') === 'start' ? 'xMinYMid meet' : 'xMidYMid meet');
          }
          el.removeAttribute('data-src');
          el.setAttribute('data-rendered', 'mermaid');
        } catch (e) { errs.push(`Mermaid render failed (${src || 'inline'}): ${String(e.message || e).split('\n')[0]}`); }
      }
      return { html: document.querySelector('.pa-stage').innerHTML, errs };
    }, { diagrams, cfg: deck.mermaid || {} });
    ctx.errors.push(...result.errs);
    ctx.libraries.add('mermaid(prerendered)');
    return result.html;
  } finally { await page.close(); }
}

export async function build(target, { out } = {}) {
  const { root, source } = resolvePresentation(target);
  const { deck, errors } = readDeck(source);
  const ctx = { errors: [...errors], warnings: [], assets: new Set(), assetBytes: 0, libraries: new Set() };
  if (ctx.errors.length) return { ok: false, ...summarize(ctx) };

  // Styles
  let styleCSS = '';
  for (const s of deck.styles) {
    const p = path.join(source, s);
    if (!fs.existsSync(p)) { ctx.errors.push(`Missing stylesheet ${s}`); continue; }
    styleCSS += `\n/* ${s} */\n` + inlineRefs(fs.readFileSync(p, 'utf8'), path.dirname(p), source, ctx, { css: true });
  }
  // Fonts
  const scripts = new Set(['latin']);
  if (deck.lang.startsWith('ar') || (deck.scripts_used || []).includes('arabic')) scripts.add('arabic');
  if (deck.lang.startsWith('he') || (deck.scripts_used || []).includes('hebrew')) scripts.add('hebrew');
  for (const s of deck.fontSubsets || []) scripts.add(s);
  let fontCSS = '';
  try {
    const f = buildFontCSS(deck.fonts || [], [...scripts]);
    fontCSS = f.css;
    ctx.fontBytes = f.bytes;
    ctx.fonts = f.used;
    if (!(deck.fonts || []).length) ctx.warnings.push('No fonts declared in deck.json — system fonts will differ between macOS and Windows');
  } catch (e) { ctx.errors.push(e.message); }

  // Slides
  let slideHtml = '';
  deck.slides.forEach((s, i) => {
    const p = path.join(source, s);
    if (!fs.existsSync(p)) { ctx.errors.push(`Missing slide file ${s}`); return; }
    let html = fs.readFileSync(p, 'utf8');
    html = normalizeSlide(html, s, i, ctx);
    if (!/<aside[^>]*class=["'][^"']*notes/i.test(html)) ctx.warnings.push(`${s}: no speaker notes (<aside class="notes">)`);
    slideHtml += '\n' + inlineRefs(html, path.dirname(p), source, ctx);
  });
  if (ctx.errors.length) return { ok: false, ...summarize(ctx) };

  slideHtml = await prerenderMermaid(slideHtml, fontCSS, styleCSS, deck, source, ctx);

  // Charts
  const charts = {};
  let chartJs = '';
  const cDir = path.join(source, 'charts');
  for (const f of listDir(cDir, '.json')) {
    try { charts[path.basename(f, '.json')] = JSON.parse(fs.readFileSync(path.join(cDir, f), 'utf8')); }
    catch (e) { ctx.errors.push(`charts/${f}: invalid JSON — ${e.message}`); }
  }
  for (const f of listDir(cDir, '.js')) chartJs += `\n/* charts/${f} */\n` + fs.readFileSync(path.join(cDir, f), 'utf8');
  const usesCharts = /\bpa-chart\b/.test(slideHtml);
  for (const m of slideHtml.matchAll(/data-chart=["']([^"']+)["']/g)) {
    if (!charts[m[1]] && !new RegExp(`PA\\.chart\\(\\s*['"]${m[1]}['"]`).test(chartJs)) ctx.errors.push(`Chart "${m[1]}" referenced but no charts/${m[1]}.json or PA.chart('${m[1]}', …) found`);
  }

  // Deck scripts
  let deckJs = chartJs;
  for (const s of deck.scripts) {
    const p = path.join(source, s);
    if (!fs.existsSync(p)) { ctx.errors.push(`Missing script ${s}`); continue; }
    deckJs += `\n/* ${s} */\n;(function(){\n${fs.readFileSync(p, 'utf8')}\n})();`;
  }
  if (ctx.errors.length) return { ok: false, ...summarize(ctx) };

  const needsGsap = deck.motion !== 'none' || /gsap\./.test(deckJs);
  const libs = [];
  if (needsGsap) {
    libs.push(fs.readFileSync(require.resolve('gsap/dist/gsap.min.js'), 'utf8'));
    ctx.libraries.add('gsap@' + require('gsap/package.json').version);
    for (const plug of deck.gsapPlugins || []) {
      libs.push(fs.readFileSync(require.resolve(`gsap/dist/${plug}.min.js`), 'utf8'));
      ctx.libraries.add('gsap/' + plug);
    }
  }
  if (usesCharts) {
    libs.push(fs.readFileSync(require.resolve('echarts/dist/echarts.min.js'), 'utf8'));
    ctx.libraries.add('echarts@' + require('echarts/package.json').version);
  }

  const runtimeCSS = fs.readFileSync(path.join(HERE, 'runtime', 'runtime.css'), 'utf8');
  const runtimeJS = fs.readFileSync(path.join(HERE, 'runtime', 'runtime.js'), 'utf8');
  const meta = {
    title: deck.title, lang: deck.lang, width: deck.width, height: deck.height, motion: deck.motion,
    transition: deck.transition, stepAnim: deck.stepAnim, numberLocale: deck.numberLocale,
    autoplay: deck.autoplay, clickToAdvance: deck.clickToAdvance, engine: ENGINE_VERSION
  };
  const html = `<!doctype html>
<html lang="${escHTML(deck.lang)}" dir="${escHTML(deck.dir)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="Presentation Architect ${ENGINE_VERSION}">
${deck.author ? `<meta name="author" content="${escHTML(deck.author)}">` : ''}
<title>${escHTML(deck.title)}</title>
<style id="pa-fonts">${fontCSS}</style>
<style id="pa-runtime">${runtimeCSS}</style>
<style id="pa-theme">:root{--pa-w:${deck.width}px;--pa-h:${deck.height}px}${styleCSS}</style>
<script type="application/json" id="pa-meta">${escJSON(meta)}</script>
</head>
<body>
<div class="pa-viewport"><main class="pa-stage" aria-label="${escHTML(deck.title)}">${slideHtml}
</main></div>
${libs.map((l) => `<script>${escScript(l)}</script>`).join('\n')}
<script>window.PA_CHARTS=${escJSON(charts)};</script>
<script>${escScript(runtimeJS)}</script>
<script>${escScript(deckJs)}</script>
</body>
</html>`;

  const outFile = out ? path.resolve(out) : path.join(root, 'presentation.html');
  fs.writeFileSync(outFile, html);
  const info = {
    ok: true, file: outFile, title: deck.title, slides: deck.slides.length, lang: deck.lang, dir: deck.dir, motion: deck.motion,
    bytes: Buffer.byteLength(html), sha256: crypto.createHash('sha256').update(html).digest('hex').slice(0, 16),
    builtAt: new Date().toISOString(), engine: ENGINE_VERSION, ...summarize(ctx)
  };
  fs.mkdirSync(path.join(root, 'qa'), { recursive: true });
  fs.writeFileSync(path.join(root, 'qa', 'build.json'), JSON.stringify(info, null, 2));
  return info;
}

function summarize(ctx) {
  return {
    errors: ctx.errors, warnings: ctx.warnings, assets: [...ctx.assets], assetBytes: ctx.assetBytes,
    fontBytes: ctx.fontBytes || 0, fonts: ctx.fonts || [], libraries: [...ctx.libraries]
  };
}
