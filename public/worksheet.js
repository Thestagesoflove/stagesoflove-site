/* Fillable online worksheet. Reads ?w=<id> from worksheets.js, autosaves answers as you type,
   and lets the client print / save as PDF or download their answers as a text file.
   Demo: answers are kept in this browser. Live: the same answers go to the client's record (api/members.js, ws_get / ws_save). */
(() => {
  /* Signed-in clients: answers also go to their record on the server (api/members.js ws_save / ws_get / ws_all), so Thomas can read them and they follow the client to any device. Without a login (the public Webinars page) answers stay in this browser. */
  const API = (location.hostname === 'localhost' || location.hostname === '127.0.0.1') ? '/api/members' : (window.MEMBERS_ENDPOINT || '/api/members');
  const tok = () => localStorage.getItem('tk_members_token') || '';
  async function api(body) { const t = tok(); if (!t) return null; try { const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify(body) }); return await r.json(); } catch { return null; } }
  const local = id => { try { return JSON.parse(localStorage.getItem('tk_ws_' + id)) || {}; } catch { return {}; } };
  async function push(id) { const a = local(id); if (!tok() || !Object.keys(a).length) return false; const j = await api({ action: 'ws_save', w: id, answers: a }); return !!(j && j.ok); }
  async function hydrate() { /* pull this client's saved answers; push anything only this browser has */
    const j = await api({ action: 'ws_all' }); if (!j || !j.ok) return 0; let n = 0; const remote = j.answers || {};
    for (const [id, a] of Object.entries(remote)) { const l = local(id); if ((a.__ts || 0) > (l.__ts || 0)) { localStorage.setItem('tk_ws_' + id, JSON.stringify(a)); n++; } else if ((l.__ts || 0) > (a.__ts || 0)) push(id); }
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('tk_ws_')) { const id = k.slice(6); if (!remote[id] && Object.keys(local(id)).length) push(id); } }
    return n; }
  /* Worksheets Thomas builds in the admin live in the database. Load them into the same table as the built-in ones. */
  let defsP;
  function defs(force) {
    if (force) defsP = null;
    return defsP || (defsP = (async () => {
      try {
        const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'ws_defs' }) });
        const j = await r.json(); if (!j || !j.ok) return;
        const T = window.TK_WORKSHEETS = window.TK_WORKSHEETS || {};
        const B = window.TK_WS_BUILTIN = window.TK_WS_BUILTIN || Object.assign({}, T);   // the worksheets that came with the site
        Object.keys(T).forEach(k => { if (T[k] && T[k].custom) delete T[k]; });
        Object.keys(B).forEach(k => { T[k] = B[k]; });
        Object.entries(j.defs || {}).forEach(([id, d]) => { T[id] = Object.assign({ eyebrow: 'Worksheet', sub: '', pdf: '' }, B[id] || {}, d, { id, custom: true, edited: !!B[id] }); });
      } catch { /* built-in worksheets still work */ }
    })());
  }
  function mount(root, id, opts = {}) {
  const W = (window.TK_WORKSHEETS || {})[id];
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  if (!W) { root.innerHTML = ''; root.append(el('p', '', 'That worksheet could not be found.')); return null; }
  if (!opts.keepTitle) document.title = W.title + ' | The Stages of Love';
  const KEY = 'tk_ws_' + id;
  let data = {}; try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* empty */ }
  const state = el('span', 'ws-state', ''); let timer;
  function save() { if (opts.preview) return; state.className = 'ws-state'; state.textContent = 'Saving…'; clearTimeout(timer); timer = setTimeout(async () => { data.__ts = Date.now(); localStorage.setItem(KEY, JSON.stringify(data)); const synced = tok() ? await push(id) : false; state.className = 'ws-state ok'; state.textContent = synced ? 'Saved. Thomas can see your answers, and you can pick this up on any device.' : 'Saved on this device. You can close this and come back any time.'; }, 500); }
  const grow = t => { t.style.height = 'auto'; t.style.height = Math.max(t.scrollHeight + 2, 0) + 'px'; };
  function input(kind, key, label, hint) {
    const box = el('div', 'ws-f'); const lab = el('label', 'l', label); lab.htmlFor = 'f_' + key;
    if (hint) lab.append(el('span', 'hint', hint));
    const f = kind === 'text' ? el('input') : el('textarea'); if (kind === 'text') f.type = 'text';
    f.id = 'f_' + key; f.value = data[key] || ''; f.autocomplete = 'off';
    f.addEventListener('input', () => { data[key] = f.value; if (f.tagName === 'TEXTAREA') grow(f); save(); });
    box.append(lab, f); return box;
  }
  root.innerHTML = '';
  const top = el('div', 'ws-top'); const back = el('a', 'ws-back', '← Back to the Client Library'); back.href = 'members.html'; if (opts.noBack) top.append(state); else top.append(back, state); if (!opts.noTop) root.append(top);
  root.append(el('p', 'ws-eyebrow', W.eyebrow), el('h1', '', W.title), el('p', 'ws-sub', W.sub));
  const who = el('div', 'ws-who'); who.append(input('text', 'name', 'Name'), input('text', 'date', 'Date')); root.append(who);
  if (!data.date) { const d = who.querySelector('#f_date'); d.value = data.date = new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }); }
  W.sections.forEach((s, n) => {
    const sec = el('section', 'ws-sec'); sec.append(el('h2', '', s.title)); if (s.intro) sec.append(el('p', 'ws-intro', s.intro));
    s.fields.forEach(f => {
      if (f.kind === 'grid') {
        const box = el('div', 'ws-f'); if (f.label) box.append(el('p', 'l', f.label));
        const tb = el('table', 'ws-grid'); const hr = el('tr'); hr.append(el('th', '', f.rowLabel || ''));
        f.cols.forEach(c => hr.append(el('th', '', c))); const th = el('thead'); th.append(hr); tb.append(th);
        const body = el('tbody');
        f.rows.forEach((r, ri) => {
          const tr = el('tr'); tr.append(el('td', 'd', r));
          f.cols.forEach((c, ci) => { const k = `${f.id}__${ri}__${ci}`; const td = el('td'); td.dataset.c = c; const t = el('textarea'); t.value = data[k] || ''; t.setAttribute('aria-label', `Day ${r}: ${c}`); t.addEventListener('input', () => { data[k] = t.value; grow(t); save(); }); td.append(t); tr.append(td); });
          body.append(tr);
        });
        tb.append(body); box.append(tb); sec.append(box);
      } else if (f.kind === 'info') sec.append(el('p', 'ws-intro', f.text));
      else sec.append(input(f.kind === 'text' ? 'text' : 'long', f.id, f.label, f.hint));
    });
    root.append(sec);
  });
  const tools = el('div', 'ws-tools');
  const pr = el('button', 'btn btn-lg', 'Print or save as PDF'); pr.type = 'button'; pr.addEventListener('click', () => {
    /* print a clean copy built just for paper, so nothing else on the page can get in the way */
    document.getElementById('tk-print')?.remove();
    const sheet = el('div'); sheet.id = 'tk-print';
    sheet.append(el('p', 'pr-eyebrow', W.eyebrow), el('h1', '', W.title), el('p', 'pr-sub', W.sub));
    const meta = el('p', 'pr-meta'); meta.append(el('b', '', 'Name: '), document.createTextNode((data.name || '') + '     '), el('b', '', 'Date: '), document.createTextNode(data.date || '')); sheet.append(meta);
    const ans = (v, min) => { const a = el('div', 'pr-ans', v || ''); a.style.minHeight = min; return a; };
    W.sections.forEach(s => {
      const sec = el('section', 'pr-sec'); sec.append(el('h2', '', s.title)); if (s.intro) sec.append(el('p', 'pr-intro', s.intro));
      s.fields.forEach(f => {
        if (f.kind === 'info') return;
        if (f.kind === 'grid') {
          const t = el('table', 'pr-grid'); const hr = el('tr'); hr.append(el('th', '', f.rowLabel || '')); f.cols.forEach(c => hr.append(el('th', '', c))); t.append(hr);
          f.rows.forEach((r, ri) => { const tr = el('tr'); tr.append(el('td', 'pr-d', r)); f.cols.forEach((c, ci) => tr.append(el('td', '', data[`${f.id}__${ri}__${ci}`] || ''))); t.append(tr); });
          sec.append(t);
        } else { const b = el('div', 'pr-f'); b.append(el('p', 'pr-l', f.label)); b.append(ans(data[f.id], f.kind === 'text' ? '1.6rem' : '4.5rem')); sec.append(b); }
      });
      sheet.append(sec);
    });
    document.body.append(sheet); document.body.classList.add('tk-printing');
    const done = () => { document.body.classList.remove('tk-printing'); sheet.remove(); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done); window.print();
  });
  const dl = el('button', 'btn btn-lg ghost', 'Download my answers'); dl.type = 'button';
  dl.addEventListener('click', () => {
    const out = [W.title.toUpperCase(), W.eyebrow, '', 'Name: ' + (data.name || ''), 'Date: ' + (data.date || ''), ''];
    W.sections.forEach(s => {
      out.push('== ' + s.title + ' ==', '');
      s.fields.forEach(f => {
        if (f.kind === 'info') return;
        if (f.kind === 'grid') { out.push(f.label); f.rows.forEach((r, ri) => { out.push('  ' + (f.rowLabel || '') + ' ' + r); f.cols.forEach((c, ci) => out.push('    ' + c + ': ' + (data[`${f.id}__${ri}__${ci}`] || ''))); }); out.push(''); }
        else out.push(f.label, (data[f.id] || '(no answer yet)'), '');
      });
    });
    const a = el('a'); a.href = URL.createObjectURL(new Blob([out.join('\n')], { type: 'text/plain' })); a.download = W.id + '-my-answers.txt'; document.body.append(a); a.click(); a.remove();
  });
  tools.append(pr, dl); root.append(tools);
  root.append(el('p', 'ws-note', 'Everything is optional. Your answers save as you type, and if you are signed in to the Client Library, only you and Thomas can see them.'));
  root.querySelectorAll('textarea').forEach(grow);
  if (tok() && !opts.synced) api({ action: 'ws_get', w: id }).then(j => { if (j && j.ok && j.answers && (j.answers.__ts || 0) > (local(id).__ts || 0)) { localStorage.setItem(KEY, JSON.stringify(j.answers)); mount(root, id, { ...opts, synced: true }); } else if (j && j.ok && (local(id).__ts || 0) > ((j.answers || {}).__ts || 0)) push(id); });
  window.addEventListener('beforeprint', () => root.querySelectorAll('textarea').forEach(grow));
  window.addEventListener('afterprint', () => document.body.classList.remove('pr-ws'));
  return { state, tools, print: () => pr.click(), download: () => dl.click() };
  }
  window.TKWS = { mount, push, hydrate, defs };
  const r = document.getElementById('ws');
  if (r && !r.dataset.manual) defs().then(() => mount(r, new URLSearchParams(location.search).get('w') || 'heart-path-1'));
})();
