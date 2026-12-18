#!/usr/bin/env node
// Presentation Architect — cross-platform installer core (macOS, Windows, Linux).
// Installs ONLY pa-* agents and pa-* skills into the Claude Code config dir, as links to this
// repository (source of truth) or as tracked copies when links are not possible (Windows without
// Developer Mode). Never touches non-PA files, settings.json, or other MCP servers.
//
//   node scripts/install.mjs install   [--copy] [--force] [--no-desktop] [--dry-run]
//   node scripts/install.mjs uninstall [--force] [--keep-desktop] [--dry-run]
//   node scripts/install.mjs status
//   node scripts/install.mjs desktop install|uninstall|status
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const PA_HOME = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLAUDE_DIR = path.resolve(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'));
const STATE_DIR = path.join(CLAUDE_DIR, '.presentation-architect');
const MANIFEST = path.join(STATE_DIR, 'manifest.json');
const STAMP = new Date().toISOString().replace(/[:.]/g, '-');
const BACKUP_DIR = path.join(CLAUDE_DIR, 'backups', 'presentation-architect', STAMP);
const MCP_NAME = 'presentation-architect';

const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const DRY = flag('--dry-run');
const log = (...a) => console.log(...a);
const act = (desc, fn) => { log((DRY ? '[dry-run] ' : '') + desc); if (!DRY) fn(); };

const isWin = process.platform === 'win32';
const realp = (p) => { try { return fs.realpathSync(p); } catch { return null; } };
const exists = (p) => { try { fs.lstatSync(p); return true; } catch { return false; } };
const sha = (p) => {
  const h = crypto.createHash('sha256');
  const walk = (q) => { const st = fs.statSync(q); if (st.isDirectory()) fs.readdirSync(q).sort().forEach((f) => { h.update(f); walk(path.join(q, f)); }); else h.update(fs.readFileSync(q)); };
  walk(p); return h.digest('hex');
};

function readManifest() { try { return JSON.parse(fs.readFileSync(MANIFEST, 'utf8')); } catch { return null; } }
function writeManifest(m) { if (DRY) return; fs.mkdirSync(STATE_DIR, { recursive: true }); fs.writeFileSync(MANIFEST, JSON.stringify(m, null, 2) + '\n'); }

function desiredItems() {
  const items = [];
  for (const f of fs.readdirSync(path.join(PA_HOME, 'agents')).filter((f) => /^pa-[\w-]+\.md$/.test(f)).sort()) {
    items.push({ kind: 'agent', name: f.replace(/\.md$/, ''), source: path.join(PA_HOME, 'agents', f), target: path.join(CLAUDE_DIR, 'agents', f) });
  }
  for (const d of fs.readdirSync(path.join(PA_HOME, 'skills')).filter((d) => /^pa-[\w-]+$/.test(d)).sort()) {
    if (!fs.existsSync(path.join(PA_HOME, 'skills', d, 'SKILL.md'))) continue;
    items.push({ kind: 'skill', name: d, source: path.join(PA_HOME, 'skills', d), target: path.join(CLAUDE_DIR, 'skills', d) });
  }
  return items;
}

// Is the existing target something we installed (safe to replace/remove)?
function ownedBy(target, prev) {
  if (!exists(target)) return { owned: true, why: 'absent' };
  const rp = realp(target);
  if (rp && rp.startsWith(realp(PA_HOME) + path.sep)) return { owned: true, why: 'link into repo' };
  const rec = prev && prev.items.find((i) => i.target === target);
  if (rec && rec.mode === 'copy') {
    const now = sha(target);
    return now === rec.sha ? { owned: true, why: 'unmodified tracked copy' } : { owned: false, why: 'tracked copy was modified locally' };
  }
  return { owned: false, why: 'not installed by Presentation Architect' };
}

function backup(target) {
  const rel = path.relative(CLAUDE_DIR, target);
  const dest = path.join(BACKUP_DIR, rel);
  act(`  backup ${rel} → ${path.relative(CLAUDE_DIR, dest)}`, () => { fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.cpSync(target, dest, { recursive: true, dereference: false, verbatimSymlinks: true }); });
}
function remove(target) { fs.rmSync(target, { recursive: true, force: true }); }

function place(item, wantCopy) {
  fs.mkdirSync(path.dirname(item.target), { recursive: true });
  if (!wantCopy) {
    try {
      fs.symlinkSync(item.source, item.target, item.kind === 'skill' ? (isWin ? 'junction' : 'dir') : 'file');
      return { mode: isWin && item.kind === 'skill' ? 'junction' : 'symlink' };
    } catch (e) {
      if (!isWin && e.code !== 'EPERM') throw e;
      // Windows without Developer Mode: file symlinks need privileges → tracked copy
    }
  }
  fs.cpSync(item.source, item.target, { recursive: true });
  return { mode: 'copy', sha: sha(item.target) };
}

function install() {
  const [maj, min] = process.versions.node.split('.').map(Number);
  if (maj < 20 || (maj === 20 && min < 11)) { console.error(`Node ${process.version} is too old — need ≥ 20.11`); process.exit(1); }
  const prev = readManifest();
  const wantCopy = flag('--copy');
  const force = flag('--force');
  log(`Presentation Architect → ${CLAUDE_DIR}\n  source of truth: ${PA_HOME}\n  mode: ${wantCopy ? 'copy' : 'link (fallback: copy)'}`);
  const expected = path.join(os.homedir(), 'presentation-architect');
  if (realp(expected) !== realp(PA_HOME)) {
    log(`  ⚠ The skills call the engine at ${expected}. This clone is elsewhere: set PA_HOME=${PA_HOME} in your environment`);
    log(`    (or move/clone the repository to ${expected}).`);
  }
  const items = desiredItems();
  const result = [];
  let skipped = 0, backedUp = false;
  for (const it of items) {
    const own = ownedBy(it.target, prev);
    if (!own.owned) {
      if (!force) { log(`  ✖ skip ${it.kind} ${it.name}: ${own.why} (re-run with --force to back it up and replace)`); skipped++; continue; }
      backup(it.target); backedUp = true;
    } else if (own.why === 'unmodified tracked copy' || own.why === 'link into repo') {
      // replace our own previous install (refresh)
    }
    act(`  ${exists(it.target) ? 'update' : 'add   '} ${it.kind.padEnd(5)} ${it.name}`, () => {
      if (exists(it.target)) remove(it.target);
      const r = place(it, wantCopy);
      result.push({ ...it, ...r });
    });
    if (DRY) result.push({ ...it, mode: 'dry-run' });
  }
  // remove stale items from a previous install that no longer exist in the repo
  if (prev) {
    for (const old of prev.items) {
      if (items.find((i) => i.target === old.target)) continue;
      const own = ownedBy(old.target, prev);
      if (exists(old.target) && own.owned) act(`  remove stale ${old.kind} ${old.name}`, () => remove(old.target));
    }
  }
  const manifest = { product: 'presentation-architect', paHome: PA_HOME, claudeDir: CLAUDE_DIR, installedAt: new Date().toISOString(), platform: process.platform, items: result, desktop: prev && prev.desktop };
  writeManifest(manifest);
  log(`\n${result.length} items installed${skipped ? `, ${skipped} skipped (not ours)` : ''}${backedUp ? `; backups in ${BACKUP_DIR}` : ''}.`);
  if (result.some((r) => r.mode === 'copy')) log('Note: some items are tracked COPIES (requested with --copy, or no symlink permission). After pulling updates, run the sync script to refresh them.');
  if (!flag('--no-desktop')) desktop('install', manifest);
  return skipped ? 2 : 0;
}

function uninstall() {
  const m = readManifest();
  if (!m) { log('No Presentation Architect installation manifest found — nothing to remove.'); return 0; }
  const force = flag('--force');
  let kept = 0;
  for (const it of m.items) {
    if (!exists(it.target)) continue;
    const own = ownedBy(it.target, m);
    if (!own.owned && !force) { log(`  ✖ keep ${it.name}: ${own.why} (use --force to back up and remove)`); kept++; continue; }
    if (!own.owned) backup(it.target);
    act(`  remove ${it.kind} ${it.name}`, () => remove(it.target));
  }
  if (!flag('--keep-desktop')) desktop('uninstall', m);
  act(`  remove manifest ${path.relative(CLAUDE_DIR, MANIFEST)}`, () => fs.rmSync(STATE_DIR, { recursive: true, force: true }));
  log(`Uninstalled Presentation Architect from ${CLAUDE_DIR}${kept ? ` (${kept} modified items kept)` : ''}. The repository, its output/ folder and other Claude resources were not touched.`);
  return 0;
}

// ---------------- Claude Desktop (MCP server entry; merge-only, with backup) ----------------
function desktopConfigPath() {
  if (process.env.PA_DESKTOP_CONFIG) return path.resolve(process.env.PA_DESKTOP_CONFIG);
  const home = os.homedir();
  const cands = process.platform === 'darwin' ? [path.join(home, 'Library', 'Application Support', 'Claude', 'claude_desktop_config.json')]
    : isWin ? [
      path.join(process.env.APPDATA || path.join(home, 'AppData', 'Roaming'), 'Claude', 'claude_desktop_config.json'),
      // Microsoft Store (MSIX) builds virtualize %APPDATA%
      ...(() => { const pk = path.join(process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local'), 'Packages'); try { return fs.readdirSync(pk).filter((d) => /^(AnthropicPBC\.)?Claude/i.test(d)).map((d) => path.join(pk, d, 'LocalCache', 'Roaming', 'Claude', 'claude_desktop_config.json')); } catch { return []; } })()
    ] : [path.join(process.env.XDG_CONFIG_HOME || path.join(home, '.config'), 'Claude', 'claude_desktop_config.json')];
  return cands.find((c) => fs.existsSync(c)) || cands.find((c) => fs.existsSync(path.dirname(c))) || null;
}

function desktop(action, manifest) {
  const file = desktopConfigPath();
  if (!file) { log('\nClaude Desktop not detected — skipped MCP setup (see docs/CLAUDE_DESKTOP_SETUP.md).'); return 0; }
  let cfg = {};
  if (fs.existsSync(file)) {
    try { cfg = JSON.parse(fs.readFileSync(file, 'utf8')); }
    catch (e) { console.error(`\n✖ ${file} is not valid JSON (${e.message}). Not modifying it.`); return 1; }
  }
  const entry = {
    command: process.execPath,
    args: [path.join(PA_HOME, 'mcp', 'server.mjs')],
    env: { PA_OUTPUT_DIR: process.env.PA_OUTPUT_DIR || path.join(PA_HOME, 'output') }
  };
  const current = cfg.mcpServers && cfg.mcpServers[MCP_NAME];
  if (action === 'status') { log(current ? `Claude Desktop MCP "${MCP_NAME}": ${JSON.stringify(current)}\n  config: ${file}` : `Claude Desktop MCP "${MCP_NAME}" not configured (${file})`); return 0; }
  if (action === 'install' && current && JSON.stringify(current) === JSON.stringify(entry)) { log(`\nClaude Desktop MCP "${MCP_NAME}" already configured.`); return 0; }
  if (action === 'uninstall' && !current) return 0;
  if (current && action === 'install' && !(String(current.args || '').includes('presentation-architect')) && !flag('--force')) {
    console.error(`\n✖ An unrelated MCP server named "${MCP_NAME}" exists in ${file}; not replacing (use --force).`); return 1;
  }
  const bak = `${file}.pa-backup-${STAMP}`;
  act(`\nClaude Desktop: backup ${file} → ${path.basename(bak)}`, () => { if (fs.existsSync(file)) fs.copyFileSync(file, bak); });
  if (action === 'install') { cfg.mcpServers = cfg.mcpServers || {}; cfg.mcpServers[MCP_NAME] = entry; }
  else { delete cfg.mcpServers[MCP_NAME]; if (!Object.keys(cfg.mcpServers).length) delete cfg.mcpServers; }
  act(`Claude Desktop: ${action === 'install' ? 'add' : 'remove'} mcpServers["${MCP_NAME}"] (other settings untouched)`, () => {
    const tmp = file + '.pa-tmp';
    fs.writeFileSync(tmp, JSON.stringify(cfg, null, 2) + '\n');
    fs.renameSync(tmp, file);
  });
  if (manifest && !DRY && action === 'install') { manifest.desktop = { config: file, backup: bak, entry }; writeManifest(manifest); }
  log('Restart Claude Desktop (quit fully) to load the change.');
  return 0;
}

function status() {
  const m = readManifest();
  if (!m) { log('Not installed.'); return 1; }
  log(`Installed ${m.installedAt} from ${m.paHome} (${m.items.length} items)`);
  let bad = 0;
  for (const it of m.items) {
    const ok = exists(it.target) && ownedBy(it.target, m).owned;
    if (!ok) bad++;
    log(`  ${ok ? '✔' : '✖'} ${it.kind.padEnd(5)} ${it.name.padEnd(30)} ${it.mode}`);
  }
  desktop('status');
  return bad ? 1 : 0;
}

const cmd = args.find((a) => !a.startsWith('--')) || 'status';
let code = 0;
if (cmd === 'install') code = install();
else if (cmd === 'uninstall') code = uninstall();
else if (cmd === 'status') code = status();
else if (cmd === 'desktop') code = desktop(args.filter((a) => !a.startsWith('--'))[1] || 'status', readManifest());
else { console.error('usage: install.mjs install|uninstall|status|desktop [install|uninstall|status] [--copy] [--force] [--no-desktop] [--dry-run]'); code = 2; }
process.exit(code);
