// The server's way of changing a page: cheerio, with entities kept exactly as written in the page.
import { A } from './apply-core.js';

const encText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const encAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const sel = (key) => `[${A.id}="${String(key).replace(/"/g, '')}"]`;

export function cheerioApi($) {
  const api = {
    sections: (id) => $(`[${A.sec}="${String(id).replace(/"/g, '')}"]`).toArray(),
    fieldEls: (els, key) => {
      const out = [];
      for (const e of els) {
        if ($(e).is(sel(key))) out.push(e);
        out.push(...$(e).find(sel(key)).toArray());
      }
      return out;
    },
    attr: (el, name) => $(el).attr(name),
    setAttr: (el, name, value) => $(el).attr(name, encAttr(value)),
    setText(el, value, direct) {
      if (!direct) return void $(el).html(encText(value));
      const nodes = el.children.filter((c) => c.type === 'text' && c.data.trim());
      if (!nodes.length) return void $(el).prepend(encText(value));
      const lead = /^\s*/.exec(nodes[0].data)[0];
      const tail = /\s*$/.exec(nodes[nodes.length - 1].data)[0];
      nodes[0].data = lead + encText(value) + tail;
      nodes.slice(1).forEach((n) => $(n).remove());
    },
    setHtml: (el, value) => $(el).html(value),
    hide: (el) => $(el).remove(),
    reorder(ids) {
      const secs = ids.map((id) => api.sections(id)[0]).filter(Boolean);
      if (secs.length < 2) return;
      const parent = $(secs[0]).parent();
      const kids = parent.children().toArray();
      const set = new Set(secs);
      const slots = kids.map((k, i) => (set.has(k) ? i : -1)).filter((i) => i >= 0);
      if (slots.every((slot, j) => kids[slot] === secs[j])) return; // already in this order: leave the page untouched
      const next = kids.slice();
      slots.forEach((slot, j) => { next[slot] = secs[j]; });
      parent.empty().append(next);
    },
  };
  return api;
}
