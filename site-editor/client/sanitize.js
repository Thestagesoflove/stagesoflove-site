// Browser-side sanitizers. They run on paste and typing in the editor and, as a
// defensive second pass, on rich text before the public site renders it.
// The server runs its own sanitizer on every save and is authoritative.

import { ALLOWED_TAGS, safeHref } from '../shared/allowlist.js';

// Removed together with everything inside them.
const DROP_WITH_CONTENT = new Set([
  'script', 'style', 'iframe', 'object', 'embed', 'noscript', 'template', 'svg', 'math',
  'form', 'input', 'textarea', 'select', 'button', 'link', 'meta', 'base', 'title', 'head',
]);

// Pasted from Word, Google Docs, or the web: these become line breaks.
const BLOCK_TAGS = new Set(['p', 'div', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'tr', 'blockquote', 'section', 'article']);

function walk(node, doc) {
  const out = doc.createDocumentFragment();
  const children = [...node.childNodes];

  children.forEach((child, i) => {
    if (child.nodeType === 3) {
      out.appendChild(doc.createTextNode(child.textContent));
      return;
    }
    if (child.nodeType !== 1) return;

    const tag = child.tagName.toLowerCase();
    if (DROP_WITH_CONTENT.has(tag)) return;

    if (tag === 'br') {
      out.appendChild(doc.createElement('br'));
      return;
    }

    const inner = walk(child, doc);

    if (ALLOWED_TAGS.includes(tag)) {
      const el = doc.createElement(tag);
      if (tag === 'a') {
        const href = safeHref(child.getAttribute('href'));
        if (href) {
          el.setAttribute('href', href);
          if (/^https?:/i.test(href)) {
            el.setAttribute('target', '_blank');
            el.setAttribute('rel', 'noopener noreferrer');
          }
        }
      }
      el.appendChild(inner);
      out.appendChild(el);
      return;
    }

    // Anything else is unwrapped: its text survives, its markup does not.
    out.appendChild(inner);
    if (BLOCK_TAGS.has(tag) && i < children.length - 1) out.appendChild(doc.createElement('br'));
  });

  return out;
}

export function sanitizeRich(html) {
  const holder = document.createElement('template');
  holder.innerHTML = String(html ?? '');
  const box = document.createElement('div');
  box.appendChild(walk(holder.content, document));
  return box.innerHTML;
}

export function sanitizeText(value) {
  const holder = document.createElement('template');
  holder.innerHTML = String(value ?? '');
  return holder.content.textContent ?? '';
}

export const clientSanitize = { text: sanitizeText, rich: sanitizeRich };
