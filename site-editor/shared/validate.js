// Validates and cleans a page document against a block registry.
// Pure functions, no DOM and no Node APIs: the browser uses it to check drafts
// before saving, and the server runs the same code as the authoritative gate.
//
// deps: {
//   sanitize: { text(str) -> plain text, rich(html) -> allowed-markup html },
//   mediaBaseUrl?: string   // absolute URL prefix that uploaded images may use
// }
// mode: 'draft' (lenient: autosave) or 'publish' (strict: alt text, minimums)

import { HARD_LIMIT_FACTOR, MAX_BLOCKS_PER_PAGE, safeHref } from './allowlist.js';
import { youtubeId } from '../static/lists.js';
import { group } from './fields.js';

const hardLimit = (max) => Math.round(max * HARD_LIMIT_FACTOR);

function newId(type) {
  const rand = globalThis.crypto?.randomUUID?.().slice(0, 8) ?? Math.random().toString(36).slice(2, 10);
  return `${type}-${rand}`;
}

function cleanValue(field, value, deps, mode, path) {
  const errors = [];

  switch (field.type) {
    case 'text': {
      let s = deps.sanitize.text(String(value ?? ''));
      if (!field.multiline) s = s.replace(/\s*\n+\s*/g, ' ');
      return { value: s.trim().slice(0, hardLimit(field.max)), errors };
    }

    case 'richtext': {
      const html = deps.sanitize.rich(String(value ?? ''));
      const cap = hardLimit(field.max) * 4; // markup overhead allowance
      return { value: html.length > cap ? deps.sanitize.rich(html.slice(0, cap)) : html, errors };
    }

    case 'image': {
      const v = value && typeof value === 'object' ? value : {};
      const src = String(v.src ?? '').trim();
      const local = src.startsWith('/') && !src.startsWith('//');
      const uploaded = deps.mediaBaseUrl && src.startsWith(deps.mediaBaseUrl);
      const allowed = src === '' || local || uploaded;
      const alt = deps.sanitize.text(String(v.alt ?? '')).replace(/\s+/g, ' ').trim().slice(0, 200);
      if (!allowed) errors.push(`${path}: that image address is not allowed`);
      if (allowed && src && !alt && mode === 'publish' && !field.decorative) errors.push(`${path}: add a short description (alt text) for this image`);
      return { value: { src: allowed ? src : '', alt }, errors };
    }

    case 'link': {
      const v = value && typeof value === 'object' ? value : {};
      const label = deps.sanitize
        .text(String(v.label ?? ''))
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, hardLimit(field.labelMax));
      return { value: { label, href: safeHref(v.href) }, errors };
    }

    case 'choice': {
      const options = field.options ?? [];
      return { value: options.includes(value) ? value : (field.default ?? options[0] ?? ''), errors };
    }

    case 'icon': {
      const options = field.options ?? [];
      return { value: options.includes(value) ? value : options[0] ?? '', errors };
    }

    case 'number': {
      const n = Number(value);
      const lo = field.min ?? 0;
      const hi = field.maxValue ?? 1_000_000_000;
      return { value: Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo, errors };
    }

    case 'youtube': {
      const link = String(value ?? '').trim().slice(0, 300);
      if (mode === 'publish' && !youtubeId(link)) errors.push(`${path.split('.')[0]}: one of the videos needs a YouTube link. Paste it, or remove that video.`);
      return { value: link, errors };
    }

    case 'url':
      return { value: safeHref(value), errors };

    case 'list': {
      const arr = Array.isArray(value) ? value.slice(0, field.max) : [];
      if (mode === 'publish' && arr.length < field.min) {
        errors.push(`${path}: needs at least ${field.min} item${field.min === 1 ? '' : 's'}`);
      }
      const items = arr.map((item, i) => {
        const r = cleanValue(field.item, item, deps, mode, `${path} #${i + 1}`);
        errors.push(...r.errors);
        return r.value;
      });
      return { value: items, errors };
    }

    case 'group': {
      const v = value && typeof value === 'object' ? value : {};
      const out = {};
      for (const [key, sub] of Object.entries(field.fields)) {
        const r = cleanValue(sub, v[key], deps, mode, `${path}.${key}`);
        out[key] = r.value;
        errors.push(...r.errors);
      }
      return { value: out, errors };
    }

    default:
      return { value: null, errors: [`${path}: unknown field type`] };
  }
}

// registry: { [type]: { label, fields, defaults, locked?, maxCopies? } }
// defaultsPage: the site's default page, used to enforce locked-block integrity.
export function validatePage(input, registry, deps, mode, defaultsPage) {
  const errors = [];
  const incoming = Array.isArray(input?.blocks) ? input.blocks : [];
  if (incoming.length > MAX_BLOCKS_PER_PAGE) errors.push(`A page can have at most ${MAX_BLOCKS_PER_PAGE} sections.`);

  const seen = new Set();
  const counts = {};
  const blocks = [];

  for (const b of incoming.slice(0, MAX_BLOCKS_PER_PAGE)) {
    const def = registry[b?.type];
    if (!def) continue; // unknown block types are dropped

    let id = typeof b.id === 'string' && /^[a-z0-9_-]{1,60}$/i.test(b.id) ? b.id : null;
    if (!id || seen.has(id)) id = newId(b.type);
    seen.add(id);

    counts[b.type] = (counts[b.type] ?? 0) + 1;
    if (def.maxCopies && counts[b.type] > def.maxCopies) {
      errors.push(`"${def.label}" can only be used ${def.maxCopies} time${def.maxCopies === 1 ? '' : 's'}.`);
      continue;
    }

    if (def.locked) {
      blocks.push({ id, type: b.type, hidden: false, userAdded: false, data: {} });
      continue;
    }

    // A section stored before it became editable has no data yet: start from the site's own copy.
    const hasData = b.data && typeof b.data === 'object' && Object.keys(b.data).length > 0;
    const cleaned = cleanValue(group(def.fields), hasData ? { ...def.defaults, ...b.data } : def.defaults, deps, mode, def.label);
    errors.push(...cleaned.errors);
    blocks.push({ id, type: b.type, hidden: def.required ? false : Boolean(b.hidden), userAdded: Boolean(b.userAdded), data: cleaned.value });
  }

  // Locked blocks (forms, booking, analytics-adjacent) must all exist, never be
  // hidden, and keep their order relative to one another.
  if (defaultsPage) {
    const lockedDefault = defaultsPage.blocks.filter((b) => registry[b.type]?.locked).map((b) => b.id);
    const lockedNow = blocks.filter((b) => registry[b.type]?.locked).map((b) => b.id);
    if (JSON.stringify(lockedDefault) !== JSON.stringify(lockedNow)) {
      errors.push('Protected sections (forms, booking, and similar) cannot be changed.');
    }
  }

  // Required sections (booking calendar, contact form) have editable words but
  // the tool itself must stay on the page: never removed, never hidden.
  if (defaultsPage) {
    for (const d of defaultsPage.blocks) {
      if (registry[d.type]?.required && !blocks.some((b) => b.type === d.type)) {
        errors.push(`"${registry[d.type].label}" is required and cannot be removed.`);
      }
    }
  }

  return { page: { blocks }, errors };
}
