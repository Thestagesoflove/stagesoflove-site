// With the built-in content laid on a page, the page must come out byte-for-byte the same as the original.
import fs from 'node:fs';
import { renderPage } from '../editor-content/render.js';
import { blockSchemas } from '../editor-content/registry.js';
import { pageDefaults } from '../editor-content/pageDefaults.js';
import { editablePages } from '../editor-content/pages.js';
import { sanitize } from '../site-editor/server/sanitize.js';

const FILE = { home: 'index.html' };
let bad = 0;
for (const p of editablePages.filter((x) => x.id !== 'site')) {
  const file = FILE[p.id] || `${p.id}.html`;
  const orig = ['_templates/originals', 'public'].map((d) => `${d}/${file}`).find((f) => fs.existsSync(f));
  const original = fs.readFileSync(orig, 'utf8');
  const tpl = fs.readFileSync(`_templates/pages/${p.id}.html`, 'utf8');
  const out = renderPage({ templateHtml: tpl, docs: [pageDefaults[p.id], pageDefaults.site], registry: blockSchemas, sanitize, mediaBaseUrl: '' });
  const norm = (s) => s.replace(/\r\n/g, '\n');
  const same = norm(out) === norm(original);
  if (!same) bad++;
  console.log(same ? 'identical' : 'DIFFERENT', p.id, out.length, original.length);
}
process.exit(bad ? 1 : 0);
