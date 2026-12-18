// pa package — zip deliverables for sharing (HTML, PDF, source, research, QA report, contact sheet).
import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';

function addDir(zip, root, rel) {
  const abs = path.join(root, rel);
  if (!fs.existsSync(abs)) return;
  for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
    const r = path.posix.join(rel.split(path.sep).join('/'), e.name);
    if (e.isDirectory()) addDir(zip, root, r); else zip.file(r, fs.readFileSync(path.join(root, r)));
  }
}

export async function packageDeck(root) {
  const zip = new JSZip();
  for (const f of ['presentation.html', 'presentation.pdf', 'quality-report.md', 'brief.md', 'storyline.md', 'design-proposal.md', 'approvals.md']) {
    const p = path.join(root, f); if (fs.existsSync(p)) zip.file(f, fs.readFileSync(p));
  }
  addDir(zip, root, 'source'); addDir(zip, root, 'research');
  const cs = path.join(root, 'previews', 'contact-sheet.png'); if (fs.existsSync(cs)) zip.file('previews/contact-sheet.png', fs.readFileSync(cs));
  const out = path.join(root, `${path.basename(root)}.zip`);
  fs.writeFileSync(out, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 6 } }));
  return out;
}
