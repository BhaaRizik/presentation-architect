// pa new — creates an independent presentation workspace.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TEMPLATE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'templates', 'starter');

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d); else if (!fs.existsSync(d)) fs.copyFileSync(s, d);
  }
}

export function scaffold(dir, { title = 'Untitled', lang = 'en' } = {}) {
  if (fs.existsSync(path.join(dir, 'source', 'deck.json'))) throw new Error(`Presentation already exists: ${dir}`);
  copyDir(TEMPLATE, path.join(dir, 'source'));
  for (const d of ['research', 'previews', 'qa']) fs.mkdirSync(path.join(dir, d), { recursive: true });
  const deckPath = path.join(dir, 'source', 'deck.json');
  const deck = JSON.parse(fs.readFileSync(deckPath, 'utf8'));
  deck.title = title; deck.lang = lang;
  if (lang.startsWith('ar')) { deck.dir = 'rtl'; deck.fonts = [{ id: 'ibm-plex-sans-arabic', weights: [400, 600, 700] }]; }
  if (lang.startsWith('he')) { deck.dir = 'rtl'; deck.fonts = [{ id: 'heebo' }]; }
  fs.writeFileSync(deckPath, JSON.stringify(deck, null, 2) + '\n');
  const project = {
    name: path.basename(dir), title, lang, createdAt: new Date().toISOString(),
    stage: 'brief', researchMode: null,
    approvals: { storyline: null, design: null },
    files: { brief: 'brief.md', storyline: 'storyline.md', design: 'design-proposal.md', approvals: 'approvals.md', quality: 'quality-report.md' }
  };
  fs.writeFileSync(path.join(dir, 'project.json'), JSON.stringify(project, null, 2) + '\n');
  fs.writeFileSync(path.join(dir, 'approvals.md'), `# Approval log — ${title}\n\n| Gate | Decision | By | When | Notes |\n|---|---|---|---|---|\n`);
  return dir;
}
