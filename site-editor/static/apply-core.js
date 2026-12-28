// Puts a page's content (what Thomas saved) onto the page's HTML.
//
// The same rules run in two places: on the server (for visitors, with cheerio) and in the
// editor's live preview (in the browser, with the real DOM). To keep the two from drifting
// apart, all the decisions live here, and each place only supplies a small "api" that knows
// how to read and change its own kind of document.
//
// api = {
//   sections(id)            -> [element]   the section(s) tagged data-ed-sec="id"
//   fieldEls(els, key)      -> [element]   the pieces tagged data-ed="key" inside (or on) those sections
//   attr(el, name)          -> string|undefined
//   setAttr(el, name, value)
//   setText(el, value, direct)   direct = replace only the element's own words, keep icons and other children
//   setHtml(el, value)
//   hide(el)
//   reorder(ids)            -> void        put the sections in this order, leaving untagged sections where they are
// }

import { renderList } from './lists.js';

export const A = { id: 'data-ed', kind: 'data-ed-k', direct: 'data-ed-d', prop: 'data-ed-p', sec: 'data-ed-sec', list: 'data-ed-list' };

// A picture address, made safe to sit inside url('...') inside a style attribute.
export const cssUrl = (src) => `url('${String(src).replace(/[\\'"()\s<>]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0'))}')`;

// Swaps one declaration (background-image or --pbg) in an inline style, keeping the rest as they were.
export function restyle(style, prop, src) {
  const decl = `${prop}:${cssUrl(src)}`;
  const re = new RegExp(`(^|;)(\\s*)${prop.replace(/[-]/g, '\\-')}\\s*:\\s*[^;]+`, 'i');
  if (re.test(style || '')) return String(style).replace(re, (m, a, b) => `${a}${b}${decl}`);
  return (style ? String(style).replace(/;?\s*$/, ';') : '') + decl;
}

// Is this value just the page's original? Then the page is left exactly as it was.
export function isOriginal(field, value, original, normalize) {
  const same = (a, b) => a === b || (normalize && field.type === 'richtext' && a === normalize(b));
  switch (field.type) {
    case 'text':
      return same(value, original);
    case 'richtext':
      return same(value, original);
    case 'link':
      return Boolean(original) && value?.label === original.label && value?.href === original.href;
    case 'list':
      return JSON.stringify(value) === JSON.stringify(original);
    case 'image':
      return Boolean(original) && value?.src === original.src && (value?.alt ?? '') === (original.alt ?? '');
    default:
      return false;
  }
}

function applyField(api, el, field, value) {
  const direct = api.attr(el, A.direct) === '1';
  switch (field.type) {
    case 'text':
      api.setText(el, value, direct);
      break;
    case 'richtext':
      api.setHtml(el, value);
      break;
    case 'list':
      api.setHtml(el, renderList(api.attr(el, A.list), value));
      break;
    case 'link':
      if (value?.label) api.setText(el, value.label, direct);
      if (value?.href) api.setAttr(el, 'href', value.href);
      break;
    case 'image': {
      const prop = api.attr(el, A.prop);
      if (prop === 'src') {
        if (value?.src) api.setAttr(el, 'src', value.src.replace(/[\s()'"<>]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')));
        if (value?.alt !== undefined) api.setAttr(el, 'alt', value.alt);
      } else if (prop && value?.src) api.setAttr(el, 'style', restyle(api.attr(el, 'style') || '', prop, value.src));
      break;
    }
    default:
      break;
  }
}

// page: { blocks: [{ id, type, hidden, data }] }, already validated.
// registry: { [type]: { fields, defaults, required } }
export function applyPage(api, page, registry, { normalizeRich } = {}) {
  const order = [];
  for (const block of page?.blocks ?? []) {
    const def = registry[block.type];
    if (!def) continue;
    const els = api.sections(block.id);
    if (!els.length) continue;
    if (block.hidden && !def.required) {
      els.forEach((el) => api.hide(el));
      continue;
    }
    order.push(block.id);
    for (const [key, field] of Object.entries(def.fields)) {
      const value = block.data?.[key];
      if (value === undefined || isOriginal(field, value, def.defaults[key], normalizeRich)) continue;
      for (const el of api.fieldEls(els, key)) applyField(api, el, field, value);
    }
  }
  if (order.length > 1) api.reorder(order);
}
