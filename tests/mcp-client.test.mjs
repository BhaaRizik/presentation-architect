// MCP smoke test: spawns the server over stdio like Claude Desktop does and exercises the tools.
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'pa-mcp-'));
const transport = new StdioClientTransport({ command: process.execPath, args: [path.join(root, 'mcp', 'server.mjs')], env: { ...process.env, PA_OUTPUT_DIR: out } });
const client = new Client({ name: 'pa-test', version: '1.0.0' });
await client.connect(transport);
const ok = (c, m) => { if (!c) { console.error('FAIL ' + m); process.exitCode = 1; } else console.log('ok   ' + m); };
const call = async (name, args) => client.callTool({ name, arguments: args });
const txt = (r) => r.content.map((c) => c.text || '').join('');

const tools = (await client.listTools()).tools.map((t) => t.name);
ok(tools.length >= 18, `listTools → ${tools.length} tools`);
ok(txt(await call('pa_guide', { topic: 'workflow' })).includes('Storyline gate'), 'pa_guide workflow');
ok(txt(await call('pa_guide', { topic: 'pa-chart-design' })).includes('Message → chart'), 'pa_guide skill');
const created = JSON.parse(txt(await call('pa_create_presentation', { title: 'MCP Test Deck', lang: 'he' })));
ok(created.name === 'mcp-test-deck', 'create presentation');
const n = created.name;
ok((await call('pa_write_file', { name: n, path: '../escape.md', content: 'x' })).isError, 'path traversal refused');
ok((await call('pa_write_file', { name: n, path: 'source/x.exe', content: 'x' })).isError, 'bad extension refused');
ok(!(await call('pa_write_file', { name: n, path: 'source/slides/02-data.html', content: '<section class="slide" id="d"><h2>נתונים מרכזיים</h2><p class="pa-num" data-anim="count" data-count-to="73">73</p><aside class="notes">הערות</aside></section>' })).isError, 'write slide');
ok(txt(await call('pa_research_init', { name: n, mode: 'D' })).includes('mode D'), 'research init');
const sample = path.join(out, 'sample.csv'); fs.writeFileSync(sample, 'year,value\n2023,10\n2024,14\n');
ok(txt(await call('pa_import_documents', { name: n, paths: [sample] })).includes('"ok": true'), 'import csv');
const qa = await call('pa_run_qa', { name: n });
ok(!qa.isError && txt(qa).includes('PDF validation'), 'pa_run_qa full pipeline');
console.log(txt(qa).split('\n').filter((l) => /Gate|Critical|RTL text/.test(l)).join('\n'));
const img = await call('pa_get_preview', { name: n, which: '1' });
ok(img.content[0].type === 'image' && img.content[0].data.length > 1000, 'pa_get_preview returns image');
const st = JSON.parse(txt(await call('pa_get_status', { name: n })));
ok(st.files.includes('presentation.pdf'), 'status lists PDF');
await client.close();
fs.rmSync(out, { recursive: true, force: true });
