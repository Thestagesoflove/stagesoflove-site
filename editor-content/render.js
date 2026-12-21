// Turns an annotated page template plus saved content into the page a visitor (or the editor preview) receives.
import * as cheerio from 'cheerio';
import { validatePage } from '../site-editor/shared/validate.js';
import { applyPage } from '../site-editor/static/apply-core.js';
import { cheerioApi } from '../site-editor/static/apply-cheerio.js';

const STRIP = /\sdata-ed(?:-[a-z]+)?="[^"]*"/g;

// templateHtml: annotated page. docs: [{ page, type: 'draft'|'publish' }] saved documents to lay on top (page, then site).
export function renderPage({ templateHtml, docs = [], registry, sanitize, mediaBaseUrl, preview = false }) {
  const $ = cheerio.load(templateHtml, { xml: false, decodeEntities: false });
  const api = cheerioApi($);
  for (const doc of docs) {
    if (!doc) continue;
    const { page } = validatePage(doc, registry, { sanitize, mediaBaseUrl }, 'draft');
    applyPage(api, page, registry, { normalizeRich: sanitize.rich });
  }
  let html = $.html();
  if (preview) {
    const $p = cheerio.load(html, { xml: false, decodeEntities: false });
    $p('script').remove();
    $p('head').prepend('<base href="/">');
    $p('head').append('<meta name="robots" content="noindex">');
    $p('body').append('<script type="module" src="/js/editor/preview.js"></script>');
    return $p.html();
  }
  return html.replace(STRIP, '');
}
