// Runs inside the editor's preview frame (the real page, served with ?preview=1).
// The editor sends the draft; this lays it on the untouched page and outlines the chosen section.
//
// Parent -> frame: cwd-preview-page | cwd-preview-highlight | cwd-preview-scroll
// Frame -> parent: cwd-preview-ready | cwd-preview-select | cwd-preview-hover
import { applyPage, A } from './apply-core.js';
import { domApi } from './apply-dom.js';
import { validatePage } from '../shared/validate.js';
import { clientSanitize } from '../client/sanitize.js';
import { blockSchemas as registry } from '../../editor-content/registry.js';

const origin = window.location.origin;
const post = (m) => window.parent.postMessage(m, origin);

// The page exactly as it was built: every update starts from here, so removed or reordered content comes back.
const pristine = [...document.body.children].filter((n) => n.tagName !== 'SCRIPT').map((n) => n.cloneNode(true));
let marks = { selectedId: null, hoveredId: null };
const overlays = { selected: null, hovered: null };

const secEl = (id) => (id ? document.querySelector(`[${A.sec}="${CSS.escape(id)}"]`) : null);

function draw() {
  for (const k of ['selected', 'hovered']) {
    overlays[k]?.remove();
    overlays[k] = null;
    const el = secEl(k === 'selected' ? marks.selectedId : marks.hoveredId);
    if (!el || el.style.display === 'none') continue;
    const r = el.getBoundingClientRect();
    if (!r.height) continue;
    const box = document.createElement('div');
    box.setAttribute('aria-hidden', 'true');
    box.style.cssText = `position:absolute;left:0;right:0;top:${r.top + window.scrollY}px;height:${r.height}px;pointer-events:none;z-index:2147483000;box-sizing:border-box;` +
      (k === 'selected'
        ? 'border:3px solid #AB0F07;background:rgba(171,15,7,.06)'
        : 'border:2px dashed #AB0F07');
    document.body.appendChild(box);
    overlays[k] = box;
  }
}

function render(msg) {
  const keep = window.scrollY;
  document.body.querySelectorAll(':scope > :not(script)').forEach((n) => n.remove());
  const script = document.body.querySelector('script');
  for (const n of pristine) document.body.insertBefore(n.cloneNode(true), script);
  const api = domApi(document);
  for (const doc of [msg.page, msg.site]) {
    if (!doc) continue;
    const { page } = validatePage(doc, registry, { sanitize: clientSanitize, mediaBaseUrl: msg.mediaBaseUrl }, 'draft');
    applyPage(api, page, registry, { normalizeRich: clientSanitize.rich });
  }
  window.scrollTo(0, keep);
  draw();
}

window.addEventListener('message', (e) => {
  if (e.origin !== origin || e.source !== window.parent) return;
  const msg = e.data;
  if (msg?.type === 'cwd-preview-page') render(msg);
  else if (msg?.type === 'cwd-preview-highlight') {
    marks = { selectedId: msg.selectedId, hoveredId: msg.hoveredId };
    draw();
  } else if (msg?.type === 'cwd-preview-scroll') {
    const r = secEl(msg.id)?.getBoundingClientRect();
    if (r && (r.top < 0 || r.top > window.innerHeight * 0.6)) window.scrollTo({ top: r.top + window.scrollY - 80, behavior: 'smooth' });
  }
});

const sectionOf = (e) => e.target.closest?.(`[${A.sec}]`)?.getAttribute(A.sec) ?? null;
document.addEventListener(
  'click',
  (e) => {
    // Nothing on the page should act while editing: no links, buttons or forms.
    e.preventDefault();
    e.stopPropagation();
    const id = sectionOf(e);
    if (id) post({ type: 'cwd-preview-select', id });
  },
  true
);
document.addEventListener('submit', (e) => e.preventDefault(), true);
let lastHover = null;
document.addEventListener('mousemove', (e) => {
  const id = sectionOf(e);
  if (id !== lastHover) {
    lastHover = id;
    post({ type: 'cwd-preview-hover', id });
  }
});
window.addEventListener('resize', draw);

post({ type: 'cwd-preview-ready' });
