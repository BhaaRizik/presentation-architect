// Environment check (cross-platform)
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const PA_HOME = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export async function doctor({ quiet = false } = {}) {
  const rows = [];
  const ok = (name, pass, detail) => rows.push({ name, pass, detail });
  const [maj, min] = process.versions.node.split('.').map(Number);
  ok('Node.js >= 20.11', maj > 20 || (maj === 20 && min >= 11), process.version);
  ok('PA_HOME', fs.existsSync(path.join(PA_HOME, 'engine', 'bin', 'pa.mjs')), PA_HOME);
  for (const dep of ['playwright', 'gsap', 'echarts', 'mermaid', 'pdf-lib', 'pdfjs-dist', 'mammoth', 'jszip', 'pngjs', 'pixelmatch', '@modelcontextprotocol/sdk']) {
    ok(`dependency ${dep}`, fs.existsSync(path.join(PA_HOME, 'node_modules', ...dep.split('/'), 'package.json')), '');
  }
  let browser = 'not checked';
  try {
    const { launch, close } = await import('./browser.mjs');
    const b = await launch(); browser = `${b.__paChannel} ${b.version()}`; await close();
    ok('Chromium for rendering/PDF', true, browser);
  } catch (e) { ok('Chromium for rendering/PDF', false, 'run: npm run browsers  (' + String(e.message).split('\n')[0] + ')'); }
  const out = process.env.PA_OUTPUT_DIR || path.join(PA_HOME, 'output');
  try { fs.mkdirSync(out, { recursive: true }); fs.accessSync(out, fs.constants.W_OK); ok('Output directory writable', true, out); }
  catch { ok('Output directory writable', false, out); }
  const claude = path.join(os.homedir(), '.claude');
  const agentLink = path.join(claude, 'agents', 'pa-orchestrator.md');
  ok('Claude Code agents installed', fs.existsSync(agentLink), agentLink);
  ok('Claude Code skills installed', fs.existsSync(path.join(claude, 'skills', 'pa-presentation', 'SKILL.md')), path.join(claude, 'skills'));
  const all = rows.every((r) => r.pass || r.name.startsWith('Claude Code'));
  if (!quiet || !all) for (const r of rows) console.log(`${r.pass ? '✔' : '✖'} ${r.name.padEnd(34)} ${r.detail}`);
  if (!quiet) console.log(all ? '\nEngine ready.' : '\nSome checks failed — see INSTALLATION.md / TROUBLESHOOTING.md');
  return all;
}
