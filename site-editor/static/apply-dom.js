// The browser's way of changing a page: the real DOM. Used by the editor's live preview.
import { A } from './apply-core.js';

const sel = (key) => `[${A.id}="${String(key).replace(/"/g, '')}"]`;

export function domApi(doc = document) {
  const api = {
    sections: (id) => [...doc.querySelectorAll(`[${A.sec}="${String(id).replace(/"/g, '')}"]`)],
    fieldEls: (els, key) => {
      const out = [];
      for (const e of els) {
        if (e.matches(sel(key))) out.push(e);
        out.push(...e.querySelectorAll(sel(key)));
      }
      return out;
    },
    attr: (el, name) => el.getAttribute(name) ?? undefined,
    setAttr: (el, name, value) => el.setAttribute(name, value),
    setText(el, value, direct) {
      if (!direct) {
        el.textContent = value;
        return;
      }
      const nodes = [...el.childNodes].filter((n) => n.nodeType === 3 && n.nodeValue.trim());
      if (!nodes.length) {
        el.insertBefore(doc.createTextNode(value), el.firstChild);
        return;
      }
      const lead = /^\s*/.exec(nodes[0].nodeValue)[0];
      const tail = /\s*$/.exec(nodes[nodes.length - 1].nodeValue)[0];
      nodes[0].nodeValue = lead + value + tail;
      nodes.slice(1).forEach((n) => n.remove());
    },
    setHtml: (el, value) => {
      el.innerHTML = value;
    },
    hide: (el) => {
      el.style.display = 'none';
    },
    reorder(ids) {
      const secs = ids.map((id) => api.sections(id)[0]).filter(Boolean);
      if (secs.length < 2) return;
      const parent = secs[0].parentElement;
      const kids = [...parent.children];
      const set = new Set(secs);
      const slots = kids.map((k, i) => (set.has(k) ? i : -1)).filter((i) => i >= 0);
      if (slots.every((slot, j) => kids[slot] === secs[j])) return;
      const next = kids.slice();
      slots.forEach((slot, j) => { next[slot] = secs[j]; });
      next.forEach((k) => parent.appendChild(k));
    },
  };
  return api;
}
