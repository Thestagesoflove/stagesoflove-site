// Serves every editable page: the built page plus whatever Nathan has published.
// The public page must never fail because of the editor, so any problem falls back to the built-in page.
import fs from 'node:fs';
import { renderPage } from './render.js';

const TEMPLATES = new URL('../_templates/pages/', import.meta.url);
const SAFE = /^[a-z0-9-]+$/;
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

export async function pageRoute(req, res) {
  const q = new URL(req.url, 'http://x').searchParams;
  const id = q.get('p') || q.get('page') || 'home';
  const preview = q.get('preview') === '1';
  if (!SAFE.test(id) || !fs.existsSync(new URL(`${id}.html`, TEMPLATES))) {
    res.statusCode = 404;
    return res.end('Not found');
  }
  const templateHtml = fs.readFileSync(new URL(`${id}.html`, TEMPLATES), 'utf8');

  let html;
  if (preview) {
    // The preview frame shows the page as built; the editor lays the unsaved draft on top in the browser.
    const { registry } = await import('./registry.js').then((m) => ({ registry: m.blockSchemas }));
    html = renderPage({ templateHtml, registry, sanitize: { text: (s) => s, rich: (s) => s }, mediaBaseUrl: '', preview: true });
    res.setHeader('Cache-Control', 'no-store');
  } else {
    try {
      const { setup } = await import('./server.js');
      const s = setup();
      const [page, site] = await withTimeout(
        Promise.all([s.adapter.getPublished(s.config.siteId, id), s.adapter.getPublished(s.config.siteId, 'site')]),
        2500
      );
      html = renderPage({
        templateHtml,
        docs: [page?.data, site?.data],
        registry: s.schema.registry,
        sanitize: s.sanitize,
        mediaBaseUrl: s.adapter.mediaBaseUrl(s.config.siteId),
      });
    } catch (err) {
      console.error('page fallback to built-in content:', err?.message || err);
      const { blockSchemas } = await import('./registry.js');
      html = renderPage({ templateHtml, registry: blockSchemas, sanitize: { text: (s) => s, rich: (s) => s } });
    }
    res.setHeader('Cache-Control', 'public, s-maxage=10, stale-while-revalidate=20');
  }
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(html);
}
