// npm test — engine regression + MCP integration
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
let code = 0;
for (const t of ['engine/engine.test.mjs', 'mcp-client.test.mjs']) {
  console.log(`\n=== ${t}`);
  const r = spawnSync(process.execPath, [path.join(here, t)], { stdio: 'inherit' });
  if (r.status !== 0) code = 1;
}
process.exit(code);
