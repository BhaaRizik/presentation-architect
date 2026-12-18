// Shared Chromium launcher (Playwright). Falls back to an installed Chrome/Edge channel
// when Playwright's bundled browser is missing, so Windows/macOS both work out of the box.
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';

let shared = null;

export async function launch() {
  if (shared) return shared;
  const attempts = [];
  const channel = process.env.PA_BROWSER_CHANNEL; // e.g. "chrome" or "msedge"
  const order = channel ? [{ channel }] : [{}, { channel: 'chrome' }, { channel: 'msedge' }];
  for (const opt of order) {
    try {
      shared = await chromium.launch({ ...opt, args: ['--font-render-hinting=none', '--disable-lcd-text', '--allow-file-access-from-files'] });
      shared.__paChannel = opt.channel || 'playwright-chromium';
      return shared;
    } catch (e) {
      attempts.push(`${opt.channel || 'bundled chromium'}: ${String(e.message).split('\n')[0]}`);
    }
  }
  throw new Error('No Chromium available. Run "npm run browsers" (npx playwright install chromium).\n' + attempts.join('\n'));
}

export async function close() {
  if (shared) { await shared.close(); shared = null; }
}

export function fileUrl(p, query = '') {
  return pathToFileURL(p).href + (query ? (query.startsWith('?') ? query : '?' + query) : '');
}

/** Open a deck page and wait until the runtime reports ready. Collects console errors + network violations. */
export async function openDeck(htmlPath, query, { width = 1920, height = 1080, scale = 1 } = {}) {
  const browser = await launch();
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, reducedMotion: 'no-preference' });
  const page = await context.newPage();
  const log = { console: [], pageErrors: [], external: [], failed: [] };
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') log.console.push({ type: m.type(), text: m.text() }); });
  page.on('pageerror', (e) => log.pageErrors.push(String(e.message || e)));
  page.on('requestfailed', (r) => log.failed.push({ url: r.url().slice(0, 200), error: r.failure() && r.failure().errorText }));
  await page.route('**/*', (route) => {
    const u = route.request().url();
    if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:') || u === 'about:blank') return route.continue();
    log.external.push(u.slice(0, 200));
    return route.abort(); // decks must be fully offline
  });
  await page.goto(fileUrl(htmlPath, query), { waitUntil: 'load' });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-pa-ready') === '1', null, { timeout: 60000 });
  return { page, context, log };
}
