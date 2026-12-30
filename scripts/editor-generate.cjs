/* Reads the built pages (public/*.html) and prepares them for the editor.
 *
 *   node scripts/editor-generate.js
 *
 * For each page it
 *   1. finds every editable piece in every section (headings, paragraphs, button labels, links, photos),
 *   2. writes an annotated copy of the page to _templates/pages/<id>.html (small data-ed attributes mark the pieces),
 *   3. writes the editor's section list and default content to editor-content/ in the editor's own format.
 *
 * Nothing about the look of a page changes: with the default content applied, the annotated page is the same page.
 * Run it after build-site.js. The built pages are then moved out of public/ so the page renderer serves them.
 */
const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');
const { decodeHTML } = require('entities');

const ROOT = path.resolve(__dirname, '..');
const PUB = path.join(ROOT, 'public');
const TPL = path.join(ROOT, '_templates', 'pages');
const OUT = path.join(ROOT, 'editor-content');

const PAGES = [
  { file: 'index.html', id: 'home', label: 'Home', url: '/' },
  { file: 'couples.html', id: 'couples', label: 'Couples Coaching', url: '/couples' },
  { file: 'new-couples.html', id: 'new-couples', label: 'New Couples', url: '/new-couples' },
  { file: 'individuals.html', id: 'individuals', label: 'Coaching for Individuals', url: '/individuals' },
  { file: 'about.html', id: 'about', label: 'About Thomas', url: '/about' },
  { file: 'testimonials.html', id: 'testimonials', label: 'Testimonials', url: '/testimonials' },
  { file: 'books.html', id: 'books', label: 'Books', url: '/books' },
  { file: 'webinars.html', id: 'webinars', label: 'Webinars', url: '/webinars' },
  { file: 'emotional-resolution.html', id: 'emotional-resolution', label: 'Emotional Resolution', url: '/emotional-resolution' },
  { file: 'seven-stages.html', id: 'seven-stages', label: 'Seven Stages', url: '/seven-stages' },
  { file: 'datenight.html', id: 'datenight', label: 'Date Night', url: '/datenight' },
  { file: 'contact.html', id: 'contact', label: 'Contact', url: '/contact' },
];

/* friendly names for sections, by page and position. Anything not listed gets a name from its heading. */
const SECTION_NAMES = { books: { 'b-list': 'Our books' } };

const SKIP = new Set(['script', 'style', 'noscript', 'svg', 'template', 'dialog', 'form', 'input', 'select', 'textarea', 'iframe', 'video', 'audio', 'canvas', 'button-skip']);
const RICH = new Set(['br', 'strong', 'em', 'b', 'i', 'a']);
const WARNINGS = [];

/* --- the site's photo variables (e.g. --t2 = /images/t2.jpg) from the stylesheet --- */
const css = '';
const IMG_VARS = {};
for (const m of css.matchAll(/--([a-z0-9-]+):\s*url\(([^)]*)\)/gi)) IMG_VARS[m[1]] = m[2].replace(/^['"]|['"]$/g, '');

/* photos placed by a stylesheet rule, e.g. .session-img{background:var(--t4) ...}: [selector, variable] pairs */
const SKIP_VARS = new Set(['mark', 'mark-t', 'wm', 'wm-light']);
const CSS_PHOTOS = [];
for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  const d = m[2];
  const v = /background(?:-image)?\s*:[^;]*?var\(--([a-z0-9-]+)\)/i.exec(d);
  if (!v || !IMG_VARS[v[1]] || SKIP_VARS.has(v[1])) continue;
  for (const sel of m[1].split(',')) {
    const clean = sel.replace(/::?(before|after)/g, '').trim();
    if (clean && !/@/.test(clean)) CSS_PHOTOS.push([clean, v[1]]);
  }
}

const enc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const trimWs = (s) => s.replace(/\s+/g, ' ').trim();
const slugify = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30);
const snippet = (s) => (s.length > 34 ? s.slice(0, 32).replace(/\s+\S*$/, '') + '…' : s);

/* Text that belongs to an element itself (not to its children), decoded. */
const directTextOf = (el) => decodeHTML(el.children.filter((c) => c.type === 'text').map((c) => c.data).join(''));

/* ------------------------------------------------------------------ the walker */
function makeScope(prefix) {
  return { prefix, n: 0, fields: {}, defaults: {}, counts: {}, reuse: new Map() };
}

function labelFor($, el, kind, text, scope, value) {
  const name = el.name, cls = ($(el).attr('class') || '');
  const parentName = el.parent && el.parent.name;
  let base;
  if (kind === 'img') { scope.counts.Photo = (scope.counts.Photo || 0) + 1; const a = trimWs(value && value.alt || ''); return a ? 'Photo: ' + snippet(a) : 'Photo ' + scope.counts.Photo; }
  if (kind === 'bg') { scope.counts.Photo = (scope.counts.Photo || 0) + 1; const aria = trimWs($(el).attr('aria-label') || ''); return aria ? 'Photo: ' + snippet(aria) : 'Photo ' + scope.counts.Photo; }
  if (name === 'h1') base = 'Main heading';
  else if (name === 'h2') base = 'Section heading';
  else if (name === 'h3') base = 'Sub-heading';
  else if (/^h[4-6]$/.test(name)) base = 'Small heading';
  else if (name === 'img') base = 'Photo';
  else if (name === 'summary') base = 'Question';
  else if (name === 'blockquote') base = 'Quote';
  else if (name === 'li') base = 'List item';
  else if (name === 'figcaption') base = 'Caption';
  else if (name === 'a' || name === 'button') base = /btn|arrow|pill/.test(cls) || name === 'button' ? 'Button' : 'Link';
  else if (name === 'p') base = $(el).closest('details').length ? 'Answer' : 'Paragraph';
  else if (name === 'span' || name === 'div' || name === 'small' || name === 'strong' || name === 'em') {
    base = /eyebrow|kicker|tag|label/.test(cls) || (text.length < 36 && text === text.toUpperCase() && /[A-Z]/.test(text)) ? 'Small label' : /h[1-6]/.test(parentName || '') ? 'Heading line' : 'Text';
  } else base = 'Text';
  scope.counts[base] = (scope.counts[base] || 0) + 1;
  return base + ': “' + snippet(text) + '”';
}

function register($, el, scope, kind, value, extra) {
  /* the same piece shown twice (menu and mobile menu) shares one field */
  const sig = kind + '|' + (kind === 'link' ? value.label + '|' + value.href : (kind === 'bg' || kind === 'img') ? value.src : typeof value === 'string' ? value : '');
  let key = scope.reuse.get(sig);
  if (!key) {
    /* a field's id comes from what it is (its kind and original content), not its position, so adding or moving other pieces never changes it and Nathan's saved edits keep matching */
    const hash = require('crypto').createHash('sha1').update(sig).digest('hex');
    let hl = 6;
    while (scope.fields["f" + hash.slice(0, hl)] && hl < 20) hl++;
    key = "f" + hash.slice(0, hl);
    scope.n++;
    scope.reuse.set(sig, key);
    const text = kind === 'link' ? value.label : (kind === 'bg' || kind === 'img') ? '' : (kind === 'rich' ? trimWs(cheerio.load('<div>' + value + '</div>', { decodeEntities: true })('div').text()) : value);
    const label = labelFor($, el, kind, text, scope, value);
    const len = (kind === 'bg' || kind === 'img') ? 0 : (kind === 'link' ? value.label : text).length;
    if (kind === 'text') scope.fields[key] = { type: 'text', label, max: Math.max(Math.min(400, Math.max(60, Math.ceil(len * 1.7))), Math.ceil(len * 1.25)), multiline: el.name === 'p' || len > 90, ...extra };
    else if (kind === 'rich') scope.fields[key] = { type: 'richtext', label, max: Math.max(Math.min(1500, Math.max(300, Math.ceil(len * 1.7))), Math.ceil(len * 1.25)) };
    else if (kind === 'link') scope.fields[key] = { type: 'link', label, labelMax: Math.min(120, Math.max(40, Math.ceil(len * 1.8))) };
    else if (kind === 'bg') scope.fields[key] = { type: 'image', label, decorative: true };
    else if (kind === 'img') scope.fields[key] = { type: 'image', label, decorative: !value.alt };
    scope.defaults[key] = value;
  }
  $(el).attr('data-ed', key).attr('data-ed-k', kind);
  if (extra && extra.direct) $(el).attr('data-ed-d', '1');
  if (extra && extra.prop) $(el).attr('data-ed-p', extra.prop);
  return key;
}

/* relative links are written out from the site root, which is the form the editor accepts */
const rooted = (href) => (!href || /^([a-z][a-z0-9+.-]*:|\/|#)/i.test(href) ? href : '/' + href.replace(/^\.\//, ''));

/* ------------------------------------------------------------------ lists Thomas can add to and remove from */
const LISTS = [
  ['ul.videos', 'videos', 'Videos'],
  ['ul.shorts', 'shorts', 'Videos'],
  ['ul.wb-grid', 'webinars', 'Webinars'],
  ['ul.shelf5', 'books', 'Books'],
  ['ul.shelf', 'shelf', 'Books'],
  ['ol.reads', 'reads', 'Recommended books'],
];

function readList($, el, kind) {
  const text = (li, sel) => trimWs(decodeHTML($(li).find(sel).last().text() || ''));
  const picture = (li) => ({ src: rooted($(li).find('img').attr('src') || ''), alt: decodeHTML($(li).find('img').attr('alt') || '') });
  const href = (li) => rooted(decodeHTML($(li).find('a').first().attr('href') || ''));
  const typed = $(el).children('li[data-type]').length > 0;
  return $(el).children('li').toArray().map((li) => {
    if (kind === 'videos' || kind === 'shorts') {
      const item = { video: 'https://youtu.be/' + $(li).find('.vid').attr('data-id'), name: text(li, '.vid > span') };
      if (typed) item.audience = $(li).attr('data-type') === 'i' ? 'Individual' : 'Couple';
      return item;
    }
    if (kind === 'webinars') return { video: 'https://youtu.be/' + $(li).attr('data-id'), title: decodeHTML($(li).attr('data-title') || ''), worksheet: href(li) };
    if (kind === 'books') return { cover: picture(li), title: text(li, 'b'), words: text(li, '.bk-go'), url: href(li) };
    if (kind === 'shelf') return { cover: picture(li), title: text(li, 'b'), url: href(li) };
    return { title: text(li, 'b'), author: text(li, 'i'), url: href(li) };
  });
}

function listFields(kind, sample) {
  const t = (label, max = 120) => ({ type: 'text', label, max });
  const videoLink = { type: 'youtube', label: 'YouTube link' };
  const coverPic = { type: 'image', label: 'Cover picture', decorative: true };
  const goes = { type: 'url', label: 'Where it goes' };
  if (kind === 'videos' || kind === 'shorts') {
    const f = { video: videoLink, name: t('Name shown on the video', 60) };
    if (sample.audience) f.audience = { type: 'choice', label: 'Shows under', options: ['Couple', 'Individual'] };
    return f;
  }
  if (kind === 'webinars') return { title: t('Title', 80), video: videoLink, worksheet: { type: 'url', label: 'Worksheet link (optional)' } };
  if (kind === 'books') return { title: t('Title'), cover: coverPic, words: t('Button words', 40), url: goes };
  if (kind === 'shelf') return { title: t('Title'), cover: coverPic, url: goes };
  return { title: t('Title'), author: t('Author', 80), url: goes };
}

/* values are kept in the same order as the fields, so an untouched list compares as unchanged */
function registerList($, el, scope, kind, label) {
  const raw = readList($, el, kind);
  if (!raw.length && kind !== 'videos') return; // an empty video spot can be filled from the editor
  const fields = listFields(kind, raw[0] || {});
  const items = raw.map((item) => Object.fromEntries(Object.keys(fields).map((k) => [k, item[k]])));
  const blank = Object.fromEntries(Object.entries(fields).map(([k, f]) => [k, f.type === 'image' ? { src: '', alt: '' } : f.type === 'choice' ? f.options[0] : '']));
  scope.n++;
  const key = 'list-' + kind + (scope.fields['list-' + kind] ? '-' + scope.n : '');
  scope.fields[key] = { type: 'list', label, min: 0, max: 60, blank, item: { type: 'group', fields } };
  scope.defaults[key] = items;
  $(el).attr('data-ed', key).attr('data-ed-k', 'list').attr('data-ed-list', kind);
}

function walk($, el, scope) {
  if (!el || el.type !== 'tag') return;
  const name = el.name;
  if (SKIP.has(name)) return;
  const $el = $(el);
  if ($el.is('[data-flow-slot], .bookbox, [data-ed-skip], p.powered')) return;

  const found = LISTS.find(([sel]) => $el.is(sel));
  if (found) return void registerList($, el, scope, found[1], found[2]);

  /* a photo: an <img> tag */
  if (name === 'img') {
    const src0 = ($el.attr('src') || '').trim();
    if (!src0 || /^(https?:)?\/\//.test(src0) || /^data:/.test(src0)) return;
    if ($el.closest('.brand, .foot-mark, [data-ed-skip]').length || $el.is('.brand-mark, .foot-mark')) return;
    const abs = src0.startsWith('/') ? src0 : '/' + src0.replace(/^\.\//, '');
    register($, el, scope, 'img', { src: abs, alt: decodeHTML($el.attr('alt') || '') }, { prop: 'src' });
    return;
  }

  /* a photo set through the stylesheet's photo variables */
  const style = $el.attr('style') || '';
  const bg = /(?:^|;)\s*(background-image|--pbg)\s*:\s*var\(--([a-z0-9-]+)\)/i.exec(style);
  if (bg && IMG_VARS[bg[2]]) register($, el, scope, 'bg', { src: IMG_VARS[bg[2]], alt: '' }, { prop: bg[1].toLowerCase() });

  /* a photo placed by a stylesheet rule: swapped by overriding that rule's photo variable on the element */
  if (!$el.attr('data-ed')) {
    for (const [sel, v] of CSS_PHOTOS) {
      let hit = false;
      try { hit = $el.is(sel); } catch { /* a selector cheerio cannot read */ }
      if (hit) { register($, el, scope, 'bg', { src: IMG_VARS[v], alt: '' }, { prop: '--' + v }); break; }
    }
  }

  const elKids = el.children.filter((c) => c.type === 'tag');
  const other = elKids.filter((c) => c.name !== 'svg');
  const hasSvg = elKids.some((c) => c.name === 'svg');
  const raw = trimWs(directTextOf(el));
  const hasLetters = /[A-Za-z0-9]/.test(raw) && !(/^\d{1,2}$/.test(raw));

  if (raw && hasLetters && $el.attr('data-ed')) {
    WARNINGS.push(`${scope.prefix}: <${name}> is both a photo and has words; only the photo is editable`);
  } else if (raw && hasLetters) {
    const allRich = other.every((c) => RICH.has(c.name));
    if (name === 'a' && $el.attr('href') !== undefined) {
      /* a link or link-button: its words and where it goes */
      if (other.length === 0) {
        const direct = hasSvg;
        const label = direct ? raw : trimWs(decodeHTML($el.html() || ''));
        register($, el, scope, 'link', { label: direct ? raw : trimWs(directTextOf(el)), href: rooted(decodeHTML($el.attr('href') || '')) }, { direct });
        return;
      }
    }
    if (allRich && other.length === 0) {
      register($, el, scope, 'text', raw, { direct: hasSvg });
      return;
    }
    if (allRich && !hasSvg) {
      /* words with bold, italic, line breaks or links inside: edited as one piece, never walked further */
      register($, el, scope, 'rich', ($el.html() || '').trim());
      return;
    }
    /* words mixed with styled spans: only the element's own words are editable */
    WARNINGS.push(`${scope.prefix}: mixed content in <${name}>: "${snippet(raw)}"`);
    register($, el, scope, 'text', raw, { direct: true });
  }
  el.children.forEach((c) => walk($, c, scope));
}

/* ------------------------------------------------------------------ one page */
function sectionId(page, $, s, i, used) {
  const $s = $(s);
  let base = $s.attr('id') || slugify(($s.find('h1,h2,h3').first().text() || '').trim()) || slugify(($s.attr('class') || '').split(' ')[0]) || 'section';
  base = slugify(base) || 'section';
  let id = base, n = 2;
  while (used.has(id)) id = base + '-' + n++;
  used.add(id);
  return id;
}

function sectionLabel(pageId, id, $, s) {
  const named = SECTION_NAMES[pageId] && SECTION_NAMES[pageId][id];
  if (named) return named;
  const $s = $(s), cls = $s.attr('class') || '';
  const head = trimWs(decodeHTML($s.find('h1,h2').first().text() || ''));
  if (/\bphero\b|\btyhero\b/.test(cls)) return 'Page banner' + (head ? ': ' + snippet(head) : '');
  if (/\bhero\b/.test(cls)) return 'Top banner';
  if (/\bcta\b/.test(cls)) return 'Closing call to action';
  return head ? snippet(head) : 'Section';
}

function describe(fields) {
  const c = {};
  for (const f of Object.values(fields)) c[f.type] = (c[f.type] || 0) + 1;
  const parts = [];
  if (c.text || c.richtext) parts.push(`${(c.text || 0) + (c.richtext || 0)} text${(c.text || 0) + (c.richtext || 0) === 1 ? '' : 's'}`);
  if (c.link) parts.push(`${c.link} button${c.link === 1 ? '' : 's'} or link${c.link === 1 ? '' : 's'}`);
  if (c.list) parts.push(`${c.list} list${c.list === 1 ? '' : 's'} you can add to`);
  if (c.image) parts.push(`${c.image} photo${c.image === 1 ? '' : 's'}`);
  return parts.join(', ');
}

function processPage(spec, registry, pageDefaults, siteScopes) {
  const fromPublic = path.join(PUB, spec.file);
  const html = fs.readFileSync(fs.existsSync(fromPublic) ? fromPublic : path.join(ROOT, '_templates', 'originals', spec.file), 'utf8');
  const $ = cheerio.load(html, { decodeEntities: false });
  const main = $('main#main');
  const used = new Set();
  const blocks = [];
  main.children('section').each((i, s) => {
    const id = sectionId(spec.id, $, s, i, used);
    const scope = makeScope(`${spec.id}/${id}`);
    walk($, s, scope);
    $(s).attr('data-ed-sec', id);
    if (!Object.keys(scope.fields).length) return;   /* nothing editable here (a form, say): left exactly as it is */
    const type = `${spec.id}-${id}`;
    const required = $(s).find('form, [data-flow-slot]').length > 0 || $(s).is('#book');
    registry[type] = { label: sectionLabel(spec.id, id, $, s), description: describe(scope.fields), maxCopies: 1, required, fields: scope.fields, defaults: scope.defaults };
    blocks.push({ id, type, hidden: false, userAdded: false, data: scope.defaults });
  });
  pageDefaults[spec.id] = { blocks };

  /* the header, mobile menu and footer are shared by every page: one editable "site" document */
  for (const part of [
    { sel: 'header.top', id: 'header', scope: 'header' },
    { sel: 'footer.foot', id: 'footer', scope: 'footer' },
  ]) {
    $(part.sel).each((i, el) => {
      const scope = (siteScopes[part.scope] = siteScopes[part.scope] || makeScope('site/' + part.scope));
      walk($, el, scope);
      $(el).attr('data-ed-sec', part.id);
    });
  }

  fs.mkdirSync(TPL, { recursive: true });
  fs.writeFileSync(path.join(TPL, spec.id + '.html'), $.html());
  return { count: blocks.length, fields: blocks.reduce((n, b) => n + Object.keys(b.data).length, 0) };
}

/* ------------------------------------------------------------------ run */
const registry = {};
const pageDefaults = {};
const siteScopes = {};
const summary = [];
for (const spec of PAGES) summary.push([spec.id, processPage(spec, registry, pageDefaults, siteScopes)]);

/* the shared header and footer are the same on every page, so they are described once, from the last page read */
const siteBlocks = [];
for (const [id, label, scopeName, description] of [
  ['header', 'Menu at the top', 'header', 'The menu links and the top button'],
  ['footer', 'Footer at the bottom', 'footer', 'The closing line, links and contact details'],
]) {
  const scope = siteScopes[scopeName];
  if (!scope || !Object.keys(scope.fields).length) continue;
  const type = 'site-' + id;
  registry[type] = { label, description, maxCopies: 1, required: true, fields: scope.fields, defaults: scope.defaults };
  siteBlocks.push({ id, type, hidden: false, userAdded: false, data: scope.defaults });
}
pageDefaults.site = { blocks: siteBlocks };

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'package.json'), '{ "type": "module" }\n');
const banner = '// Generated by scripts/editor-generate.js from the built pages. Do not edit by hand.\n';
fs.writeFileSync(path.join(OUT, 'registry.js'), banner + 'export const blockSchemas = ' + JSON.stringify(registry, null, 1) + ';\n');
fs.writeFileSync(path.join(OUT, 'pageDefaults.js'), banner + 'export const pageDefaults = ' + JSON.stringify(pageDefaults, null, 1) + ';\n');
fs.writeFileSync(path.join(OUT, 'pages.js'), banner + 'export const editablePages = ' + JSON.stringify([...PAGES.map(({ id, label, url }) => ({ id, label, url })), { id: 'site', label: 'Menu and footer (every page)', url: '/' }], null, 1) + ';\n');

console.log('page'.padEnd(18), 'sections editable'.padEnd(18), 'fields');
for (const [id, s] of summary) console.log(id.padEnd(18), String(s.count).padEnd(18), s.fields);
console.log('site (menu + footer):', Object.keys(siteScopes).map((k) => k + '=' + Object.keys(siteScopes[k].fields).length).join(', '));
console.log('block types:', Object.keys(registry).length, '| warnings (mixed content):', WARNINGS.length);
WARNINGS.slice(0, 40).forEach((w) => console.log('  ! ' + w));
