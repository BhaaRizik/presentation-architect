// Bundled font catalog. All fonts are SIL OFL 1.1 (via Fontsource npm packages) and are
// embedded as base64 WOFF2 so decks render identically offline on macOS and Windows.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

// id -> { pkg, family (CSS name to use), variable, css (variable css file), category, scripts, note }
export const FONT_CATALOG = {
  'inter':               { pkg: '@fontsource-variable/inter', family: 'Inter Variable', variable: true, css: 'wght.css', category: 'sans', scripts: ['latin'], note: 'Neutral UI grotesk; corporate, consulting, tech' },
  'manrope':             { pkg: '@fontsource-variable/manrope', family: 'Manrope Variable', variable: true, css: 'wght.css', category: 'sans', scripts: ['latin'], note: 'Geometric-humanist; startups, product' },
  'dm-sans':             { pkg: '@fontsource-variable/dm-sans', family: 'DM Sans Variable', variable: true, css: 'wght.css', category: 'sans', scripts: ['latin'], note: 'Low-contrast geometric; minimalist, marketing' },
  'space-grotesk':       { pkg: '@fontsource-variable/space-grotesk', family: 'Space Grotesk Variable', variable: true, css: 'wght.css', category: 'sans', scripts: ['latin'], note: 'Technical character; engineering, AI, conferences' },
  'ibm-plex-sans':       { pkg: '@fontsource/ibm-plex-sans', family: 'IBM Plex Sans', variable: false, weights: [100, 200, 300, 400, 500, 600, 700], category: 'sans', scripts: ['latin'], note: 'Engineered, enterprise, financial tables' },
  'fraunces':            { pkg: '@fontsource-variable/fraunces', family: 'Fraunces Variable', variable: true, css: 'wght.css', category: 'serif', scripts: ['latin'], note: 'Expressive display serif; editorial, creative, cinematic titles' },
  'playfair-display':    { pkg: '@fontsource-variable/playfair-display', family: 'Playfair Display Variable', variable: true, css: 'wght.css', category: 'serif', scripts: ['latin'], note: 'High-contrast didone; luxury, keynote titles' },
  'source-serif-4':      { pkg: '@fontsource-variable/source-serif-4', family: 'Source Serif 4 Variable', variable: true, css: 'wght.css', category: 'serif', scripts: ['latin'], note: 'Readable text serif; academic, reports' },
  'jetbrains-mono':      { pkg: '@fontsource-variable/jetbrains-mono', family: 'JetBrains Mono Variable', variable: true, css: 'wght.css', category: 'mono', scripts: ['latin'], note: 'Code, technical labels, data captions' },
  'ibm-plex-sans-arabic':{ pkg: '@fontsource/ibm-plex-sans-arabic', family: 'IBM Plex Sans Arabic', variable: false, weights: [100, 200, 300, 400, 500, 600, 700], category: 'sans', scripts: ['arabic', 'latin'], note: 'Arabic + Latin companion to Plex; business, tech' },
  'cairo':               { pkg: '@fontsource-variable/cairo', family: 'Cairo Variable', variable: true, css: 'wght.css', category: 'sans', scripts: ['arabic', 'latin'], note: 'Contemporary Arabic sans with Latin; marketing, startups' },
  'noto-kufi-arabic':    { pkg: '@fontsource-variable/noto-kufi-arabic', family: 'Noto Kufi Arabic Variable', variable: true, css: 'wght.css', category: 'display', scripts: ['arabic'], note: 'Geometric Kufi; Arabic headlines' },
  'amiri':               { pkg: '@fontsource/amiri', family: 'Amiri', variable: false, weights: [400, 700], category: 'serif', scripts: ['arabic', 'latin'], note: 'Classical Naskh; academic, cultural, formal Arabic' },
  'heebo':               { pkg: '@fontsource-variable/heebo', family: 'Heebo Variable', variable: true, css: 'wght.css', category: 'sans', scripts: ['hebrew', 'latin'], note: 'Hebrew + Latin sans; corporate, tech' },
  'rubik':               { pkg: '@fontsource-variable/rubik', family: 'Rubik Variable', variable: true, css: 'wght.css', category: 'sans', scripts: ['hebrew', 'latin'], note: 'Rounded Hebrew/Latin; friendly, education, marketing' },
  'noto-sans-hebrew':    { pkg: '@fontsource-variable/noto-sans-hebrew', family: 'Noto Sans Hebrew Variable', variable: true, css: 'wght.css', category: 'sans', scripts: ['hebrew'], note: 'Neutral Hebrew; pair with Inter for Latin' },
  'frank-ruhl-libre':    { pkg: '@fontsource/frank-ruhl-libre', family: 'Frank Ruhl Libre', variable: false, weights: [300, 400, 500, 700, 900], category: 'serif', scripts: ['hebrew', 'latin'], note: 'Classic Hebrew serif; academic, editorial' }
};

const SUBSETS_BY_SCRIPT = { latin: ['latin', 'latin-ext'], arabic: ['arabic'], hebrew: ['hebrew'] };

function pkgDir(pkg) {
  return path.dirname(require.resolve(pkg + '/package.json'));
}

function parseFaces(cssText) {
  const out = [];
  const re = /\/\*\s*([^*]+?)\s*\*\/\s*@font-face\s*{([^}]*)}/g;
  let m;
  while ((m = re.exec(cssText))) out.push({ name: m[1].trim(), body: m[2] });
  return out;
}

/** Build @font-face CSS with embedded WOFF2 for the requested fonts.
 * fonts: [{ id, weights?: [400,700], italic?: false }]
 * scripts: e.g. ['latin','arabic'] — subsets to include (latin always included). */
export function buildFontCSS(fonts, scripts = ['latin']) {
  const subsetWanted = new Set(['latin', 'latin-ext']);
  for (const s of scripts) for (const sub of SUBSETS_BY_SCRIPT[s] || []) subsetWanted.add(sub);
  const css = [];
  const used = [];
  let bytes = 0;
  for (const f of fonts || []) {
    const entry = FONT_CATALOG[f.id];
    if (!entry) throw new Error(`Unknown font id "${f.id}". Run "pa fonts" to list bundled fonts.`);
    const dir = pkgDir(entry.pkg);
    const cssFiles = [];
    if (entry.variable) {
      cssFiles.push(entry.css);
      if (f.italic && fs.existsSync(path.join(dir, entry.css.replace('.css', '-italic.css')))) cssFiles.push(entry.css.replace('.css', '-italic.css'));
    } else {
      const ws = (f.weights && f.weights.length ? f.weights : [400, 700]).filter((w) => entry.weights.includes(w));
      if (!ws.length) throw new Error(`Font ${f.id} has no weights among ${JSON.stringify(f.weights)}; available ${entry.weights}`);
      for (const w of ws) { cssFiles.push(`${w}.css`); if (f.italic) cssFiles.push(`${w}-italic.css`); }
    }
    for (const file of cssFiles) {
      const p = path.join(dir, file);
      if (!fs.existsSync(p)) continue;
      for (const face of parseFaces(fs.readFileSync(p, 'utf8'))) {
        const subset = Object.keys(SUBSETS_BY_SCRIPT).flatMap((k) => SUBSETS_BY_SCRIPT[k]).sort((a, b) => b.length - a.length)
          .find((s) => face.name.includes(`-${s}-`));
        if (!subset || !subsetWanted.has(subset)) continue;
        const urlM = /url\(\.\/files\/([^)]+\.woff2)\)/.exec(face.body);
        if (!urlM) continue;
        const buf = fs.readFileSync(path.join(dir, 'files', urlM[1]));
        bytes += buf.length;
        const body = face.body
          .replace(/src:[^;]+;/, `src: url(data:font/woff2;base64,${buf.toString('base64')}) format('woff2');`)
          .replace(/font-display:\s*\w+;/, 'font-display: block;');
        css.push(`@font-face {${body}}`);
      }
    }
    used.push({ id: f.id, family: entry.family });
  }
  return { css: css.join('\n'), used, bytes };
}

export function listFonts() {
  return Object.entries(FONT_CATALOG).map(([id, e]) => ({ id, family: e.family, category: e.category, scripts: e.scripts, variable: e.variable, note: e.note }));
}
