(() => {
  const API = (location.hostname === 'localhost' || location.hostname === '127.0.0.1')
    ? '/api/members' : (window.MEMBERS_ENDPOINT || '/api/members');
  const KEY = 'tk_admin_token';
  const $ = id => document.getElementById(id);
  let token = sessionStorage.getItem(KEY) || '', data = null, openIds = new Set();

  const call = async body => {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({ ok: false, error: 'Something went wrong. Please try again.' }));
    if (r.status === 401 && body.action !== 'admin_login') signOut();
    return j;
  };
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const btn = (text, cls, fn) => { const b = el('button', 'a-btn ' + (cls || ''), text); b.type = 'button'; b.addEventListener('click', fn); return b; };
  let tt; const toast = m => { const t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2400); };
  const when = s => s ? new Date(s).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Never';
  const KIND = { video: 'Video', file: 'File', audio: 'Audio', text: 'Notes', link: 'Link' };

  function signOut() { token = ''; sessionStorage.removeItem(KEY); $('app').hidden = true; $('login').hidden = false; $('out').hidden = true; }
  $('out').addEventListener('click', signOut);
  $('lform').addEventListener('submit', async e => {
    e.preventDefault(); const m = $('lmsg'); m.textContent = '';
    const j = await call({ action: 'admin_login', password: $('pw').value });
    if (!j.ok) { m.textContent = j.error; return; }
    token = j.token; sessionStorage.setItem(KEY, token); $('pw').value = ''; await start();
  });
  async function start() { $('login').hidden = true; $('app').hidden = false; $('out').hidden = false; await refresh(); }
  async function refresh() {
    const j = await call({ action: 'overview' });
    if (!j.ok) return; data = j; render();
  }

  document.querySelectorAll('.a-tabs button').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.a-tabs button').forEach(x => x.setAttribute('aria-selected', String(x === b)));
    ['content', 'clients', 'progress', 'answers'].forEach(t => $('t-' + t).hidden = t !== b.dataset.t);
    if (b.dataset.t === 'answers') loadAnswers();
  }));

  // ---- dialog helper ----
  function ask(title, fields, onSave, saveText = 'Save') {
    $('dtitle').textContent = title; $('dmsg').textContent = ''; $('dsave').textContent = saveText;
    const body = $('dbody'); body.replaceChildren(); fields(body);
    const dlg = $('dlg'); dlg.showModal();
    $('dcancel').onclick = () => dlg.close();
    $('dform').onsubmit = async e => {
      e.preventDefault(); $('dsave').disabled = true;
      const err = await onSave();
      $('dsave').disabled = false;
      if (err) { $('dmsg').textContent = err; return; }
      dlg.close(); await refresh();
    };
  }
  const field = (parent, label, node, hint) => { const d = el('div', 'f'); const l = el('label', null, label); d.append(l, node); if (hint) d.append(el('small', null, hint)); parent.append(d); return node; };
  const input = (v = '', type = 'text') => { const i = document.createElement('input'); i.type = type; i.value = v; return i; };
  const area = (v = '', rows = 4) => { const t = document.createElement('textarea'); t.rows = rows; t.value = v; return t; };

  // ---- programs & content ----
  function render() { renderPrograms(); renderClients(); renderProgress(); }

  function renderPrograms() {
    const box = $('programs'); box.replaceChildren();
    if (!data.programs.length) box.append(el('p', 'empty', 'No programs yet. Click "Add a program" to start.'));
    data.programs.forEach((p, idx) => {
      const d = el('details', 'card'); d.open = openIds.has(p.id);
      d.addEventListener('toggle', () => d.open ? openIds.add(p.id) : openIds.delete(p.id));
      const items = data.items.filter(i => i.program_id === p.id).sort((a, b) => a.sort - b.sort);
      const s = el('summary'); s.append(el('span', 'ttl', p.title), el('span', 'meta', `${items.length} item${items.length === 1 ? '' : 's'}`));
      const arrows = arrowsFor(idx, data.programs.length, dir => move('programs', data.programs.map(x => x.id), idx, dir));
      arrows.addEventListener('click', e => e.stopPropagation()); s.append(arrows); d.append(s);
      const inn = el('div', 'in');
      if (p.description) inn.append(el('p', 'a-help', p.description));
      const ul = el('ul', 'list');
      items.forEach((it, n) => {
        const li = el('li'); li.append(el('span', 'tag', KIND[it.kind]), el('span', 'nm', it.title));
        if (it.lesson) li.append(el('span', 'meta', (it.section ? it.section + ' · ' : '') + it.lesson));
        li.append(arrowsFor(n, items.length, dir => move('items', items.map(x => x.id), n, dir)));
        li.append(btn('Edit', 'ghost sm', () => itemDialog(p, it)));
        li.append(btn('Remove', 'danger sm', () => { if (confirm(`Remove "${it.title}"? Clients will no longer see it.`)) act({ action: 'delete_item', id: it.id }, 'Removed'); }));
        ul.append(li);
      });
      if (!items.length) ul.append(el('li', 'empty', 'Nothing here yet.'));
      inn.append(ul);
      const row = el('div', 'a-row');
      row.append(btn('Add an item', '', () => itemDialog(p)), btn('Edit program', 'ghost', () => programDialog(p)),
        btn('Delete program', 'danger', () => { if (confirm(`Delete "${p.title}" and everything in it? This cannot be undone.`)) act({ action: 'delete_program', id: p.id }, 'Deleted'); }));
      inn.append(row); d.append(inn); box.append(d);
    });
  }
  function arrowsFor(i, n, fn) {
    const w = el('span', 'arrows');
    const up = el('button', null, '\u2191'), dn = el('button', null, '\u2193');
    up.type = dn.type = 'button'; up.disabled = i === 0; dn.disabled = i === n - 1; up.title = 'Move up'; dn.title = 'Move down';
    up.setAttribute('aria-label', 'Move up'); dn.setAttribute('aria-label', 'Move down');
    up.addEventListener('click', () => fn(-1)); dn.addEventListener('click', () => fn(1)); w.append(up, dn); return w;
  }
  async function move(table, ids, i, dir) {
    const a = [...ids]; [a[i], a[i + dir]] = [a[i + dir], a[i]];
    await call({ action: 'reorder', table, ids: a }); await refresh();
  }
  async function act(body, msg) { const j = await call(body); if (j.ok) { toast(msg); await refresh(); } else toast(j.error || 'Something went wrong'); }

  $('addprog').addEventListener('click', () => programDialog());
  function programDialog(p) {
    let t, d;
    ask(p ? 'Edit program' : 'Add a program', b => {
      t = field(b, 'Name', input(p?.title)); d = field(b, 'Short description', area(p?.description, 3), 'Clients see this under the name. Optional.');
    }, async () => {
      const j = await call({ action: 'save_program', id: p?.id, title: t.value, description: d.value });
      if (!j.ok) return j.error; openIds.add(j.id); toast('Saved'); return '';
    });
  }

  function itemDialog(p, it) {
    let kind, title, url, body, fileIn, fileNote, sectionIn, lessonIn, filePath = it?.file_path || '';
    const last = !it ? data.items.filter(x => x.program_id === p.id).sort((a, b) => a.sort - b.sort).pop() : null;
    ask(it ? 'Edit item' : 'Add to ' + p.title, b => {
      kind = field(b, 'What is it?', Object.assign(document.createElement('select'), { innerHTML: '<option value="video">Video (paste a YouTube link)</option><option value="file">Workbook or PDF (upload a file)</option><option value="audio">Audio (upload or paste a link)</option><option value="text">Notes or instructions (type them)</option><option value="link">Another link</option>' }));
      kind.value = it?.kind || 'video';
      title = field(b, 'Title', input(it?.title), 'What clients see, like "Stage 1 Worksheet".');
      sectionIn = field(b, 'Section (optional)', input(it ? it.section : last?.section), 'A group in the menu, like "Week One". Leave blank for a simple list.');
      lessonIn = field(b, 'Lesson page', input(it ? it.lesson : last?.lesson), 'Everything with the same lesson name shows on ONE page: the video, the notes and all the downloads. Leave blank for its own page.');
      const urlWrap = el('div'); url = field(urlWrap, 'Link', input(it?.url, 'url'), 'Paste the full link, starting with https://'); b.append(urlWrap);
      const fileWrap = el('div'); fileIn = field(fileWrap, 'File', input('', 'file'));
      fileNote = el('small', null, filePath ? 'A file is already attached. Choose a new one to replace it.' : 'PDF, Word, audio or any file.'); fileWrap.firstChild.append(fileNote); b.append(fileWrap);
      body = field(b, 'Notes for clients', area(it?.body, 4), 'Optional. Shown with the item, like "Print this and bring it to our session".');
      const sync = () => {
        const k = kind.value;
        urlWrap.hidden = !(k === 'video' || k === 'link' || k === 'audio');
        fileWrap.hidden = !(k === 'file' || k === 'audio');
        url.parentNode.querySelector('label').textContent = k === 'video' ? 'YouTube link' : 'Link';
      };
      kind.addEventListener('change', sync); sync();
    }, async () => {
      const k = kind.value;
      if (fileIn.files[0] && (k === 'file' || k === 'audio')) {
        const f = fileIn.files[0];
        const up = await call({ action: 'upload_url', filename: f.name });
        if (!up.ok) return up.error;
        if (up.url) {
          const r = await fetch(up.url, { method: 'PUT', headers: { 'Content-Type': f.type || 'application/octet-stream' }, body: f });
          if (!r.ok) return 'The file could not be uploaded. Please try again.';
        }
        filePath = up.path;
      }
      if (k === 'file' && !filePath) return 'Please choose a file to upload.';
      const j = await call({ action: 'save_item', id: it?.id, program_id: p.id, kind: k, title: title.value, url: (k === 'video' || k === 'link' || k === 'audio') ? url.value : '', file_path: (k === 'file' || k === 'audio') ? filePath : '', body: body.value, section: sectionIn.value, lesson: lessonIn.value });
      if (!j.ok) return j.error; openIds.add(p.id); toast('Saved'); return '';
    }, it ? 'Save' : 'Add');
  }

  // ---- clients ----
  $('addclient').addEventListener('click', () => clientDialog());
  function renderClients() {
    const box = $('clients'); box.replaceChildren();
    if (!data.clients.length) box.append(el('p', 'empty', 'No clients yet. Click "Add a client" to create their access code.'));
    data.clients.forEach(c => {
      const d = el('div', 'card' + (c.active ? '' : ' off')); const in_ = el('div', 'in'); in_.style.paddingTop = '1rem';
      const top = el('div', 'a-row'); top.append(el('strong', null, c.name), el('span', 'pill' + (c.active ? '' : ' no'), c.active ? 'Active' : 'Access off'));
      in_.append(top);
      const cr = el('div', 'a-row'); cr.style.margin = '.6rem 0';
      cr.append(el('span', 'code', c.code),
        btn('Copy code', 'ghost sm', async () => { try { await navigator.clipboard.writeText(c.code); toast('Code copied'); } catch { toast(c.code); } }),
        btn('New code', 'ghost sm', () => { if (confirm(`Give ${c.name} a new code? The old one will stop working.`)) act({ action: 'regen_code', id: c.id }, 'New code ready'); }));
      in_.append(cr);
      const names = data.programs.filter(p => c.program_ids.includes(p.id)).map(p => p.title);
      in_.append(el('p', 'a-help', names.length ? 'Sees: ' + names.join(', ') : 'Not given any programs yet.'));
      if (c.note) in_.append(el('p', 'a-help', 'Note: ' + c.note));
      const row = el('div', 'a-row');
      row.append(btn('Edit', 'ghost sm', () => clientDialog(c)),
        btn(c.active ? 'Turn access off' : 'Turn access on', 'ghost sm', () => act({ action: 'save_client', id: c.id, name: c.name, note: c.note, active: !c.active }, c.active ? 'Access turned off' : 'Access turned on')),
        btn('Delete', 'danger sm', () => { if (confirm(`Delete ${c.name} and their progress? This cannot be undone.`)) act({ action: 'delete_client', id: c.id }, 'Deleted'); }));
      in_.append(row); d.append(in_); box.append(d);
    });
  }
  function clientDialog(c) {
    let name, note, checks;
    ask(c ? 'Edit client' : 'Add a client', b => {
      name = field(b, 'Name', input(c?.name), 'A person or a couple, like "Jim and Cathy".');
      note = field(b, 'Private note', area(c?.note, 2), 'Only you see this. Optional.');
      checks = el('div', 'checks');
      data.programs.forEach(p => { const l = el('label'); const i = document.createElement('input'); i.type = 'checkbox'; i.value = p.id; i.checked = c ? c.program_ids.includes(p.id) : false; l.append(i, document.createTextNode(p.title)); checks.append(l); });
      if (!data.programs.length) checks.append(el('p', 'empty', 'Add a program first, then you can give it to a client.'));
      field(b, 'Which programs can they see?', checks);
    }, async () => {
      const ids = [...checks.querySelectorAll('input:checked')].map(i => i.value);
      const j = await call({ action: 'save_client', id: c?.id, name: name.value, note: note.value, active: c ? c.active : true, program_ids: ids });
      if (!j.ok) return j.error;
      toast(j.code ? `Their code is ${j.code}` : 'Saved'); return '';
    });
  }

  // ---- progress ----
  function renderProgress() {
    const box = $('progress'); box.replaceChildren();
    if (!data.clients.length) box.append(el('p', 'empty', 'Progress will show here once you have clients.'));
    data.clients.forEach(c => {
      const d = el('details', 'card'); const s = el('summary');
      const bar = el('span', 'bar'); const fill = el('i'); fill.style.width = (c.total ? Math.round(c.done / c.total * 100) : 0) + '%'; bar.append(fill);
      s.append(el('span', 'ttl', c.name), bar, el('span', 'meta', `${c.done} of ${c.total} done`)); d.append(s);
      const inn = el('div', 'in'); inn.append(el('p', 'a-help', 'Last active: ' + when(c.last_active)));
      const tbl = el('table'); tbl.innerHTML = '<thead><tr><th>Program</th><th>Item</th><th>Status</th><th>When</th></tr></thead>'; const tb = el('tbody');
      data.programs.filter(p => c.program_ids.includes(p.id)).forEach(p => data.items.filter(i => i.program_id === p.id).sort((a, b) => a.sort - b.sort).forEach(i => {
        const st = c.status[i.id]; const tr = el('tr');
        [p.title, i.title, st?.done ? 'Done' : st?.opened ? 'Opened' : 'Not started', st ? when(st.at) : ''].forEach(t => tr.append(el('td', null, t))); tb.append(tr);
      }));
      tbl.append(tb); inn.append(tbl); d.append(inn); box.append(d);
    });
  }

  // ---- worksheet answers ----
  const WS = () => window.TK_WORKSHEETS || {};
  async function loadAnswers() {
    const box = $('answers'); box.replaceChildren(el('p', 'empty', 'Loading...'));
    const j = await call({ action: 'ws_overview' }); box.replaceChildren();
    if (!j.ok) { box.append(el('p', 'empty', j.error || 'Could not load answers.')); return; }
    if (!j.rows.length) { box.append(el('p', 'empty', 'No answers yet. They show up here as clients fill in their worksheets.')); return; }
    const byClient = new Map(); j.rows.forEach(r => { if (!byClient.has(r.client_id)) byClient.set(r.client_id, { name: r.client, rows: [] }); byClient.get(r.client_id).rows.push(r); });
    byClient.forEach((c, cid) => {
      const d = el('details', 'card'); const s = el('summary');
      s.append(el('span', 'ttl', c.name), el('span', 'meta', c.rows.length + ' worksheet' + (c.rows.length === 1 ? '' : 's') + ' · last ' + when(c.rows[0].updated_at))); d.append(s);
      const inn = el('div', 'in'); const ul = el('ul', 'list');
      c.rows.forEach(r => {
        const li = el('li'); const def = WS()[r.worksheet_id];
        li.append(el('span', 'tag', r.done ? 'Finished' : 'In progress'), el('span', 'nm', def ? def.title : r.worksheet_id), el('span', 'meta', r.answered + ' answered · ' + when(r.updated_at)));
        li.append(btn('Read', 'ghost sm', () => viewAnswers(cid, c.name, r)));
        ul.append(li);
      });
      inn.append(ul); d.append(inn); box.append(d);
    });
  }
  async function viewAnswers(cid, who, r) {
    const j = await call({ action: 'ws_view', client_id: cid, w: r.worksheet_id });
    if (!j.ok || !j.answers) { toast('Nothing saved there yet'); return; }
    const a = j.answers, def = WS()[r.worksheet_id];
    ask((def ? def.title : r.worksheet_id) + ' · ' + who, b => {
      const wrap = el('div', 'ans'); wrap.style.cssText = 'max-height:60vh;overflow:auto;padding-right:.5rem';
      const row = (q, v) => { const p = el('div'); p.style.margin = '0 0 1rem'; const l = el('strong', null, q); l.style.display = 'block'; const t = el('div', null, String(v || '').trim() || '(no answer)'); t.style.whiteSpace = 'pre-wrap'; if (!String(v || '').trim()) t.style.opacity = '.5'; p.append(l, t); wrap.append(p); };
      if (a.name || a.date) row('Name and date', [a.name, a.date].filter(Boolean).join('  ·  '));
      if (def) def.sections.forEach(s => s.fields.forEach(f => {
        if (f.kind === 'info') return;
        if (f.kind === 'grid') f.rows.forEach((rw, ri) => f.cols.forEach((c, ci) => { const v = a[f.id + '__' + ri + '__' + ci]; if (v && v.trim()) row((f.label || '') + ' · ' + (f.rowLabel || '') + ' ' + rw + ' · ' + c, v); }));
        else row(f.label, a[f.id]);
      }));
      else Object.entries(a).filter(([k]) => !k.startsWith('__')).forEach(([k, v]) => row(k, v));
      b.append(wrap);
    }, async () => '', 'Close');
  }
  $('ansrefresh').addEventListener('click', loadAnswers);

  if (token) start();
})();
