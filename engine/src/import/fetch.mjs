// URL research fetcher (Mode A / B / C). Renders the page in Chromium, extracts readable article text
// with Mozilla Readability, records publication metadata. Private-network targets are refused.
import fs from 'node:fs';
import path from 'node:path';
import dns from 'node:dns/promises';
import net from 'node:net';
import { createRequire } from 'node:module';
import { launch } from '../browser.mjs';
import { sourcesDir, slug, writeSource } from './common.mjs';

const require = createRequire(import.meta.url);

function privateIp(ip) {
  if (net.isIPv6(ip)) return /^(::1|fc|fd|fe80|::ffff:(127|10|192\.168|169\.254))/i.test(ip);
  const [a, b] = ip.split('.').map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}
async function guard(u) {
  let url;
  try { url = new URL(u); } catch { throw new Error('invalid URL'); }
  if (!/^https?:$/.test(url.protocol)) throw new Error(`scheme ${url.protocol} not allowed`);
  if (process.env.PA_ALLOW_PRIVATE === '1') return url;
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) throw new Error('private host refused');
  const addrs = net.isIP(host) ? [host] : (await dns.lookup(host, { all: true })).map((a) => a.address);
  if (addrs.some(privateIp)) throw new Error('resolves to a private network address — refused');
  return url;
}

export async function fetchUrls(urls, into, { origin = 'user-provided' } = {}) {
  const dir = sourcesDir(into);
  const readability = fs.readFileSync(require.resolve('@mozilla/readability/Readability.js'), 'utf8');
  const browser = await launch();
  const ctx = await browser.newContext({ javaScriptEnabled: true, acceptDownloads: false, userAgent: 'Mozilla/5.0 (PresentationArchitect research fetcher) Chrome/140 Safari/537.36' });
  const results = [];
  let counter = 0;
  try { counter = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')).filter((e) => e.id && e.id.startsWith('W')).length; } catch { /* none */ }
  for (const u of urls) {
    const id = `W${++counter}`;
    const page = await ctx.newPage();
    try {
      await guard(u);
      await page.route('**/*', async (route) => {
        const t = route.request().resourceType();
        if (['image', 'media', 'font'].includes(t)) return route.abort();
        try { await guard(route.request().url()); return route.continue(); } catch { return route.abort(); }
      });
      const resp = await page.goto(u, { waitUntil: 'domcontentloaded', timeout: 35000 });
      const status = resp ? resp.status() : 0;
      if (status >= 400) throw new Error(`HTTP ${status}`);
      const ctype = resp ? (resp.headers()['content-type'] || '') : '';
      if (ctype.includes('application/pdf')) throw new Error('URL is a PDF — download it and use "pa import" (Mode C/D) or WebFetch');
      await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
      await page.addScriptTag({ content: readability });
      const art = await page.evaluate(() => {
        const meta = (sel) => { const m = document.querySelector(sel); return m ? (m.getAttribute('content') || m.getAttribute('datetime') || m.textContent || '').trim() : ''; };
        let published = meta('meta[property="article:published_time"]') || meta('meta[name="date"]') || meta('meta[name="publish-date"]') || meta('meta[itemprop="datePublished"]') || meta('time[datetime]');
        let modified = meta('meta[property="article:modified_time"]');
        for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
          try { const j = JSON.parse(s.textContent); const arr = Array.isArray(j) ? j : (j['@graph'] || [j]); for (const x of arr) { published = published || x.datePublished || ''; modified = modified || x.dateModified || ''; } } catch { /* ignore */ }
        }
        const parsed = new window.Readability(document.cloneNode(true), { charThreshold: 200 }).parse();
        const toMd = (html) => {
          const d = document.createElement('div'); d.innerHTML = html || '';
          const out = [];
          const walk = (n) => {
            for (const c of n.children) {
              const t = c.tagName.toLowerCase();
              const txt = (c.innerText || c.textContent || '').replace(/\s+/g, ' ').trim();
              if (/^h[1-6]$/.test(t)) { if (txt) out.push('#'.repeat(+t[1] + 1) + ' ' + txt); }
              else if (t === 'p' || t === 'blockquote' || t === 'figcaption') { if (txt) out.push((t === 'blockquote' ? '> ' : '') + txt); }
              else if (t === 'li') { if (txt) out.push('- ' + txt); }
              else if (t === 'tr') out.push('| ' + [...c.children].map((x) => (x.textContent || '').trim().replace(/\|/g, '/')).join(' | ') + ' |');
              else if (t === 'pre') out.push('```\n' + c.textContent + '\n```');
              else walk(c);
            }
          };
          walk(d); return out.join('\n\n');
        };
        return {
          title: (parsed && parsed.title) || document.title, byline: parsed && parsed.byline, site: (parsed && parsed.siteName) || meta('meta[property="og:site_name"]'),
          lang: document.documentElement.lang || '', published: published || (parsed && parsed.publishedTime) || '', modified,
          text: parsed ? toMd(parsed.content) : (document.body.innerText || ''), canonical: (document.querySelector('link[rel=canonical]') || {}).href || location.href
        };
      });
      const today = new Date().toISOString().slice(0, 10);
      const meta = { id, origin, url: u, canonical: art.canonical, title: art.title, publisher: art.site || new URL(u).hostname, author: art.byline || '', published: art.published ? String(art.published).slice(0, 10) : 'unknown', modified: art.modified ? String(art.modified).slice(0, 10) : '', accessed: today, lang: art.lang, status: art.text.length > 300 ? 'ok' : 'partial', httpStatus: status };
      const w = writeSource(dir, `${id}-${slug(art.title || new URL(u).hostname)}`, meta, `# ${art.title}\n\n${art.text}`);
      results.push({ ok: true, url: u, id, output: w.file, chars: w.chars, published: meta.published, status: meta.status, suspicious: w.injection.length });
    } catch (e) {
      const meta = { id, origin, url: u, status: 'inaccessible', error: String(e.message).split('\n')[0], accessed: new Date().toISOString().slice(0, 10) };
      writeSource(dir, `${id}-inaccessible-${slug(u)}`, meta, `Source could not be retrieved: ${meta.error}`);
      results.push({ ok: false, url: u, id, error: meta.error });
    } finally { await page.close(); }
  }
  await ctx.close();
  return results;
}
