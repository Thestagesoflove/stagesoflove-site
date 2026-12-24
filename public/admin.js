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
  async function start() { $('login').hidden = true; $('app').hidden = false; $('out').hidden = false; try { await window.TKWS.defs(true); } catch { /* built-in worksheets still work */ } await refresh(); }
  async function refresh() {
    const j = await call({ action: 'overview' });
    if (!j.ok) return; data = j; render();
  }

  document.querySelectorAll('.a-tabs button').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.a-tabs button').forEach(x => x.setAttribute('aria-selected', String(x === b)));
    ['content', 'worksheets', 'clients', 'progress', 'answers'].forEach(t => $('t-' + t).hidden = t !== b.dataset.t);
    if (b.dataset.t === 'answers') loadAnswers();
    if (b.dataset.t === 'worksheets') loadWs();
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

  // ---- programs, sections, lessons (course builder) ----
  // A program holds SECTIONS (the headings clients see), a section holds LESSONS (one page each),
  // and a lesson holds PIECES (video, worksheet, downloads, audio, notes, links).
  // Behind the scenes a piece is one "item" that carries its section and lesson name.
  let view = { pid: null, lkey: null, draft: null };   // draft = a lesson that has no pieces yet: { section, title }
  const secOf = i => (i.section || '').trim();
  const lkeyOf = i => secOf(i) + '\u0000' + ((i.lesson || '').trim() || i.title);
  const isWs = i => i.kind === 'link' && /worksheet\.html\?w=/.test(i.url || '');
  const WSDEF = () => window.TK_WORKSHEETS || {};
  function structure(pid) {
    const items = data.items.filter(i => i.program_id === pid).sort((a, b) => a.sort - b.sort), secs = [];
    items.forEach(i => {
      const sn = secOf(i); let s = secs.find(x => x.name === sn);
      if (!s) { s = { name: sn, lessons: [] }; secs.push(s); }
      const k = lkeyOf(i); let l = s.lessons.find(x => x.key === k);
      if (!l) { l = { key: k, title: (i.lesson || '').trim() || i.title, section: sn, items: [] }; s.lessons.push(l); }
      l.items.push(i);
    });
    return secs;
  }
  const idsOf = secs => secs.flatMap(s => s.lessons.flatMap(l => l.items.map(i => i.id)));
  const payload = (i, over) => ({ action: 'save_item', id: i.id, program_id: i.program_id, kind: i.kind, title: i.title, url: i.url || '', file_path: i.file_path || '', body: i.body || '', section: i.section || '', lesson: i.lesson || '', ...over });
  async function saveAll(items, over) { for (const i of items) { const j = await call(payload(i, over)); if (!j.ok) return j.error || 'Something went wrong.'; } return ''; }
  async function saveOrder(pid, secs) { await call({ action: 'reorder', table: 'items', ids: idsOf(secs) }); await refresh(); }
  const swap = (a, i, d) => { [a[i], a[i + d]] = [a[i + d], a[i]]; };
  const secLabel = (s, all) => s.name || (all.length > 1 ? 'Lessons not in a section' : 'Lessons');
  const chips = items => {
    const n = {}; items.forEach(i => { const k = isWs(i) ? 'Worksheet' : KIND[i.kind]; n[k === 'Notes' ? 'Notes' : k] = (n[k] || 0) + 1; });
    return ['Video', 'Worksheet', 'File', 'Audio', 'Notes', 'Link'].filter(k => n[k]).map(k => k + (n[k] > 1 ? ' \u00d7' + n[k] : ''));
  };

  function render() { renderPrograms(); renderClients(); renderProgress(); }

  function renderPrograms() {
    const box = $('programs'); box.replaceChildren();
    const p = view.pid && data.programs.find(x => x.id === view.pid);
    if (view.pid && !p) view = { pid: null, lkey: null, draft: null };
    $('phead').hidden = !!p;
    if (!p) return programList(box);
    if (view.lkey || view.draft) return lessonView(box, p);
    builderView(box, p);
  }

  function programList(box) {
    if (!data.programs.length) box.append(el('p', 'empty', 'No programs yet. Click "Add a program" to start.'));
    data.programs.forEach((p, idx) => {
      const secs = structure(p.id), nl = secs.reduce((n, s) => n + s.lessons.length, 0);
      const c = el('div', 'card prog'); const top = el('div', 'prog-top');
      const txt = el('div', 'prog-txt'); txt.append(el('h3', null, p.title));
      txt.append(el('p', 'meta', `${secs.length > 1 || (secs[0] && secs[0].name) ? secs.filter(s => s.name).length + ' section' + (secs.filter(s => s.name).length === 1 ? '' : 's') + ' · ' : ''}${nl} lesson${nl === 1 ? '' : 's'}`));
      if (p.description) txt.append(el('p', 'a-help', p.description));
      top.append(txt, arrowsFor(idx, data.programs.length, dir => move('programs', data.programs.map(x => x.id), idx, dir)), btn('Open', '', () => { view = { pid: p.id, lkey: null, draft: null }; renderPrograms(); window.scrollTo(0, 0); }));
      c.append(top); box.append(c);
    });
  }

  function builderView(box, p) {
    const secs = structure(p.id);
    const crumb = el('div', 'crumb'); crumb.append(btn('\u2190 All programs', 'ghost sm', () => { view = { pid: null, lkey: null, draft: null }; renderPrograms(); }));
    box.append(crumb);
    const head = el('div', 'a-bar'); head.append(el('h2', null, p.title));
    const hr = el('div', 'a-row'); hr.append(btn('Edit name & description', 'ghost sm', () => programDialog(p)),
      btn('Delete program', 'danger sm', () => { if (confirm(`Delete "${p.title}" and everything in it? This cannot be undone.`)) { view.pid = null; act({ action: 'delete_program', id: p.id }, 'Deleted'); } }));
    head.append(hr); box.append(head);
    if (p.description) box.append(el('p', 'a-help', p.description));
    box.append(el('p', 'a-help', 'Clients see this as a menu: sections in order, and the lessons inside each one. Open a lesson to add its video, worksheet, downloads or notes. Use the arrows to reorder.'));

    secs.forEach((s, si) => {
      const w = el('section', 'sec'); const h = el('div', 'sec-h');
      h.append(el('h3', null, secLabel(s, secs)));
      const r = el('div', 'a-row');
      if (s.name) r.append(btn('Rename', 'ghost sm', () => sectionRename(p, s)));
      if (secs.length > 1) r.append(arrowsFor(si, secs.length, dir => { swap(secs, si, dir); saveOrder(p.id, secs); }));
      if (s.name) r.append(btn('Remove section', 'danger sm', () => {
        const n = s.lessons.reduce((a, l) => a + l.items.length, 0);
        if (confirm(`Remove the section "${s.name}" with its ${s.lessons.length} lesson${s.lessons.length === 1 ? '' : 's'} (${n} item${n === 1 ? '' : 's'})? Clients will no longer see them. This cannot be undone.`)) removeItems(s.lessons.flatMap(l => l.items), 'Section removed');
      }));
      h.append(r); w.append(h);
      s.lessons.forEach((l, li) => {
        const row = el('div', 'les'); const nm = el('button', 'les-nm', l.title); nm.type = 'button'; nm.addEventListener('click', () => openLesson(l.key));
        const cw = el('div', 'chips'); chips(l.items).forEach(t => cw.append(el('span', 'chip', t)));
        const mid = el('div', 'les-mid'); mid.append(nm, cw); row.append(mid);
        if (s.lessons.length > 1) row.append(arrowsFor(li, s.lessons.length, dir => { swap(s.lessons, li, dir); saveOrder(p.id, secs); }));
        row.append(btn('Open', 'ghost sm', () => openLesson(l.key))); w.append(row);
      });
      w.append(btn('+ Add a lesson', 'ghost sm add', () => { view.draft = { section: s.name, title: '' }; view.lkey = null; renderPrograms(); window.scrollTo(0, 0); }));
      box.append(w);
    });
    if (!secs.length) box.append(el('p', 'empty', 'Nothing in this program yet.'));
    const add = el('div', 'a-row'); add.style.marginTop = '.5rem';
    add.append(btn('+ Add a section', '', () => sectionAdd(p)));
    if (!secs.length) add.append(btn('+ Add a lesson without a section', 'ghost', () => { view.draft = { section: '', title: '' }; renderPrograms(); }));
    box.append(add);
  }
  function openLesson(key) { view.lkey = key; view.draft = null; renderPrograms(); window.scrollTo(0, 0); }

  function sectionAdd(p) {
    let nm;
    ask('Add a section', b => { nm = field(b, 'Section name', input(''), 'The heading in the client menu, like "Week One" or "Part Two". You will add its first lesson next.'); },
      async () => { const v = nm.value.trim(); if (!v) return 'Please type a name.'; view.draft = { section: v, title: '' }; view.lkey = null; return ''; }, 'Next: add a lesson');
  }
  function sectionRename(p, s) {
    let nm;
    ask('Rename section', b => { nm = field(b, 'Section name', input(s.name)); },
      async () => { const v = nm.value.trim(); if (!v) return 'Please type a name.'; const e = await saveAll(s.lessons.flatMap(l => l.items), { section: v }); if (!e) toast('Renamed'); return e; });
  }
  async function removeItems(items, msg) { for (const i of items) await call({ action: 'delete_item', id: i.id }); view.lkey = null; view.draft = null; toast(msg); await refresh(); }

  function lessonView(box, p) {
    const secs = structure(p.id); let lesson = null;
    if (view.lkey) { secs.forEach(s => s.lessons.forEach(l => { if (l.key === view.lkey) lesson = l; })); if (!lesson) { view.lkey = null; return builderView(box, p); } }
    const draft = view.draft, isNew = !lesson;
    const crumb = el('div', 'crumb'); crumb.append(btn('\u2190 ' + p.title, 'ghost sm', () => { view.lkey = null; view.draft = null; renderPrograms(); window.scrollTo(0, 0); }));
    box.append(crumb);
    const head = el('div', 'a-bar'); head.append(el('h2', null, isNew ? 'New lesson' : lesson.title)); box.append(head);

    // details
    const dc = el('div', 'card pad'); dc.append(el('h4', null, 'Lesson details'));
    const tIn = field(dc, 'Lesson name', input(isNew ? draft.title : lesson.title), 'What clients see in the menu, like "Trust" or "Week 1".');
    const names = secs.map(s => s.name).filter(Boolean);
    const sSel = document.createElement('select');
    names.forEach(n => sSel.append(new Option(n, n))); sSel.append(new Option('(No section)', '')); sSel.append(new Option('+ New section\u2026', '\u0001new'));
    sSel.value = isNew ? (names.includes(draft.section) || !draft.section ? draft.section : '\u0001new') : lesson.section;
    const sNew = input(isNew && draft.section && !names.includes(draft.section) ? draft.section : ''); sNew.placeholder = 'New section name';
    const sw = el('div'); sw.append(sSel, sNew); field(dc, 'Section', sw);
    const syncS = () => { sNew.hidden = sSel.value !== '\u0001new'; }; sSel.addEventListener('change', syncS); syncS();
    const secVal = () => sSel.value === '\u0001new' ? sNew.value.trim() : sSel.value;
    const dmsg = el('p', 'a-msg'); dc.append(dmsg);
    if (!isNew) {
      dc.append(btn('Save details', '', async () => {
        const t = tIn.value.trim(); if (!t) { dmsg.textContent = 'Please give the lesson a name.'; return; }
        const e = await saveAll(lesson.items, { lesson: t, section: secVal() }); if (e) { dmsg.textContent = e; return; }
        view.lkey = secVal() + '\u0000' + t; toast('Saved'); await refresh();
      }));
    }
    box.append(dc);

    // pieces
    const pc = el('div', 'card pad'); pc.append(el('h4', null, 'What is in this lesson'));
    pc.append(el('p', 'a-help', 'Clients see one page: the video first, then the worksheet, downloads and notes. Add as many pieces as you need.'));
    const ul = el('ul', 'list');
    const items = isNew ? [] : lesson.items;
    items.forEach((it, n) => {
      const li = el('li'); li.append(el('span', 'tag', isWs(it) ? 'Worksheet' : KIND[it.kind]), el('span', 'nm', it.title));
      if (items.length > 1) li.append(arrowsFor(n, items.length, dir => { swap(lesson.items, n, dir); saveOrder(p.id, secs); }));
      li.append(btn('Edit', 'ghost sm', () => pieceDialog(p, () => ({ section: lesson.section, lesson: lesson.title }), null, it)),
        btn('Remove', 'danger sm', () => { if (confirm(`Remove "${it.title}" from this lesson?`)) { if (items.length === 1) { view.lkey = null; view.draft = { section: lesson.section, title: lesson.title }; } act({ action: 'delete_item', id: it.id }, 'Removed'); } }));
      ul.append(li);
    });
    if (!items.length) ul.append(el('li', 'empty', isNew ? 'Name the lesson above, then add its first piece.' : 'Nothing here yet.'));
    pc.append(ul);
    const ctx = () => {
      if (!isNew) return { section: lesson.section, lesson: lesson.title };
      const t = tIn.value.trim(); return t ? { section: secVal(), lesson: t } : null;
    };
    const after = (c) => { if (isNew) { view.draft = null; view.lkey = c.section + '\u0000' + c.lesson; } };
    const addRow = el('div', 'a-row addrow');
    [['video', '+ Video'], ['worksheet', '+ Worksheet'], ['file', '+ File to download'], ['audio', '+ Audio'], ['text', '+ Notes'], ['link', '+ Link']].forEach(([k, t]) =>
      addRow.append(btn(t, 'ghost sm', () => { const c = ctx(); if (!c) { dmsg.textContent = 'Please name the lesson first.'; tIn.focus(); return; } pieceDialog(p, () => c, k, null, after); })));
    pc.append(addRow); box.append(pc);

    if (!isNew) {
      const dz = el('div', 'a-row'); dz.style.marginTop = '1rem';
      dz.append(btn('Remove this lesson', 'danger sm', () => { if (confirm(`Remove the lesson "${lesson.title}" and everything in it? Clients will no longer see it.`)) removeItems(lesson.items, 'Lesson removed'); }));
      box.append(dz);
    }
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
      if (!j.ok) return j.error; if (!p) view = { pid: j.id, lkey: null, draft: null }; toast('Saved'); return '';
    });
  }

  // one piece of a lesson: video, worksheet, file, audio, notes or link
  function pieceDialog(p, ctxFn, kindPre, it, after) {
    const kind = it ? (isWs(it) ? 'worksheet' : it.kind) : kindPre;
    const heads = { video: 'Add a video', worksheet: 'Add a worksheet', file: 'Add a file to download', audio: 'Add audio', text: 'Add notes', link: 'Add a link' };
    let title, url, body, fileIn, wsSel, filePath = it?.file_path || '';
    ask(it ? 'Edit' : heads[kind], b => {
      if (kind === 'worksheet') {
        wsSel = document.createElement('select'); const defs = WSDEF(), groups = {};
        Object.keys(defs).filter(id => id !== '__preview').forEach(id => { const g = defs[id].custom ? 'My worksheets' : (defs[id].eyebrow || 'Other').split(' \u00b7 ')[0]; (groups[g] = groups[g] || []).push(id); });
        Object.keys(groups).sort((a, c) => (a === 'My worksheets' ? -1 : c === 'My worksheets' ? 1 : a.localeCompare(c))).forEach(g => { const og = document.createElement('optgroup'); og.label = g; groups[g].sort((a, c) => defs[a].title.localeCompare(defs[c].title)).forEach(id => og.append(new Option(defs[id].title, id))); wsSel.append(og); });
        const cur = it && (it.url.match(/w=([\w-]+)/) || [])[1]; if (cur) wsSel.value = cur;
        field(b, 'Which worksheet?', wsSel, 'Clients fill it in right on the page, and you read their answers under "Worksheet answers".');
        return;
      }
      title = field(b, 'Title', input(it?.title || (kind === 'video' ? ctxFn().lesson : kind === 'text' ? 'Notes' : '')), kind === 'file' ? 'What clients see, like "Trust workbook (PDF)".' : 'What clients see.');
      if (kind === 'video' || kind === 'link' || kind === 'audio') url = field(b, kind === 'video' ? 'YouTube link' : 'Link', input(it?.url, 'url'), 'Paste the full link, starting with https://');
      if (kind === 'file' || kind === 'audio') {
        const w = el('div'); fileIn = field(w, 'File', input('', 'file')); w.firstChild.append(el('small', null, filePath ? 'A file is already attached. Choose a new one to replace it.' : 'PDF, Word, audio or any file.')); b.append(w);
      }
      body = field(b, kind === 'text' ? 'Notes' : 'Note for clients (optional)', area(it?.body, kind === 'text' ? 7 : 3), kind === 'text' ? 'Instructions or reading shown on the lesson page.' : 'Shown with it, like "Print this and bring it to our session".');
    }, async () => {
      const c = ctxFn(); let row;
      if (kind === 'worksheet') {
        const def = WSDEF()[wsSel.value]; if (!def) return 'Please choose a worksheet.';
        row = { kind: 'link', title: def.title + ': fill it in online', url: 'worksheet.html?w=' + wsSel.value, file_path: '', body: it?.body || '' };
      } else {
        if (kind === 'file' || kind === 'audio') {
          const f = fileIn.files[0];
          if (f) {
            const up = await call({ action: 'upload_url', filename: f.name }); if (!up.ok) return up.error;
            if (up.url) { const r = await fetch(up.url, { method: 'PUT', headers: { 'Content-Type': f.type || 'application/octet-stream' }, body: f }); if (!r.ok) return 'The file could not be uploaded. Please try again.'; }
            filePath = up.path;
          }
          if (kind === 'file' && !filePath) return 'Please choose a file to upload.';
        }
        if (kind === 'text' && !body.value.trim()) return 'Please type the notes.';
        row = { kind, title: title.value, url: (kind === 'video' || kind === 'link' || kind === 'audio') ? url.value : '', file_path: (kind === 'file' || kind === 'audio') ? filePath : '', body: body.value };
      }
      const j = await call({ action: 'save_item', id: it?.id, program_id: p.id, section: c.section, lesson: c.lesson, ...row });
      if (!j.ok) return j.error; if (after) after(c); toast('Saved'); return '';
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

  // ---- worksheet builder: Thomas makes his own fillable worksheets ----
  // A worksheet is saved as data (title, sections, questions) in the database and shows up in "+ Worksheet" inside any lesson.
  const T = () => window.TK_WORKSHEETS || {};
  const customs = () => Object.values(T()).filter(d => d && d.custom).sort((a, b) => a.title.localeCompare(b.title));
  const builtins = () => Object.values(T()).filter(d => d && !d.custom && d.id !== '__preview');
  const qid = (() => { let n = 0; return () => 'q' + Date.now().toString(36) + (n++); })();
  const clone = o => JSON.parse(JSON.stringify(o));
  const KINDNAME = { text: 'Short answer', long: 'Long answer', grid: 'Table', info: 'Words only' };
  let wsEdit = null;   // { id, draft, saved: Set of question ids that were already saved, answers: number }

  async function loadWs() {
    const box = $('wsbox'); box.replaceChildren(el('p', 'empty', 'Loading...'));
    await window.TKWS.defs(true); wsEdit = null; $('whead').hidden = false; renderWsList();
  }
  function renderWsList() {
    const box = $('wsbox'); box.replaceChildren(); $('whead').hidden = false;
    const mine = customs();
    if (!mine.length) box.append(el('p', 'empty', 'You have not built a worksheet yet. Click "New worksheet", or make an editable copy of one of the ready-made ones below.'));
    mine.forEach(d => {
      const n = d.sections.reduce((a, s) => a + s.fields.filter(f => f.kind !== 'info').length, 0);
      const c = el('div', 'card prog'); const top = el('div', 'prog-top'); const txt = el('div', 'prog-txt');
      txt.append(el('h3', null, d.title), el('p', 'meta', `${d.eyebrow || 'Worksheet'} \u00b7 ${n} question${n === 1 ? '' : 's'}`));
      top.append(txt, btn('Preview', 'ghost sm', () => window.open('worksheet.html?w=' + encodeURIComponent(d.id), '_blank')), btn('Edit', '', () => openWsEditor(d)),
        btn('Delete', 'danger sm', () => { if (confirm(`Delete the worksheet "${d.title}"? Lessons that use it will no longer show it. Clients' saved answers are kept.`)) act({ action: 'wsdef_delete', id: d.id }, 'Deleted').then(loadWs); }));
      c.append(top); box.append(c);
    });
    const det = el('details', 'card'); const s = el('summary'); s.append(el('span', 'ttl', 'Ready-made worksheets'), el('span', 'meta', builtins().length + ' worksheets')); det.append(s);
    const inn = el('div', 'in'); inn.append(el('p', 'a-help', 'These came with the site and cannot be edited. To change the wording, make your own copy: it is saved as a new worksheet that you can edit. Clients who already answered the original keep their answers there.'));
    const ul = el('ul', 'list'); builtins().sort((a, b) => (a.eyebrow || '').localeCompare(b.eyebrow || '') || a.title.localeCompare(b.title)).forEach(d => {
      const li = el('li'); li.append(el('span', 'nm', d.title), el('span', 'meta', d.eyebrow || ''), btn('Make my own copy', 'ghost sm', () => copyBuiltin(d)));
      ul.append(li);
    });
    inn.append(ul); det.append(inn); box.append(det);
  }
  async function copyBuiltin(d) {
    const def = clone({ title: d.title + ' (my copy)', eyebrow: 'My worksheets', sub: d.sub || '', sections: d.sections });
    const j = await call({ action: 'wsdef_save', def });
    if (!j.ok) { toast(j.error || 'Something went wrong'); return; }
    await window.TKWS.defs(true); toast('Copy made. You can edit it now.'); openWsEditor(T()[j.id]);
  }
  $('addws').addEventListener('click', () => openWsEditor(null));

  async function openWsEditor(d) {
    const draft = d ? clone({ title: d.title, eyebrow: d.eyebrow, sub: d.sub || '', sections: d.sections })
      : { title: '', eyebrow: 'My worksheets', sub: '', sections: [{ title: '', intro: '', fields: [{ id: qid(), kind: 'long', label: '' }] }] };
    const saved = new Set(d ? d.sections.flatMap(s => s.fields.map(f => f.id)) : []);
    wsEdit = { id: d ? d.id : null, draft, saved, answers: 0 };
    if (d) { const j = await call({ action: 'ws_overview' }); if (j.ok) wsEdit.answers = j.rows.filter(r => r.worksheet_id === d.id).length; }
    $('whead').hidden = true; renderWsEditor(); window.scrollTo(0, 0);
  }

  function renderWsEditor() {
    const box = $('wsbox'); box.replaceChildren();
    const E = wsEdit, D = E.draft;
    const crumb = el('div', 'crumb'); crumb.append(btn('\u2190 All worksheets', 'ghost sm', () => { if (confirm('Leave without saving? Unsaved changes will be lost.')) loadWs(); })); box.append(crumb);
    const head = el('div', 'a-bar'); head.append(el('h2', null, E.id ? 'Edit worksheet' : 'New worksheet')); box.append(head);
    if (E.answers) box.append(el('p', 'a-help wsnote', `${E.answers} client${E.answers === 1 ? ' has' : 's have'} already answered this worksheet. You can fix wording freely. Removing a question hides its saved answers, so only do that if you mean to.`));

    const dc = el('div', 'card pad'); dc.append(el('h4', null, 'About this worksheet'));
    const tI = field(dc, 'Title', input(D.title), 'What clients see at the top, like "The Trust Bridge".'); tI.addEventListener('input', () => D.title = tI.value);
    const sI = field(dc, 'Short description (optional)', input(D.sub), 'One line under the title.'); sI.addEventListener('input', () => D.sub = sI.value);
    const eI = field(dc, 'Small label above the title (optional)', input(D.eyebrow), 'Also used to group worksheets in the picker, like "Love Sparks \u00b7 Trust".'); eI.addEventListener('input', () => D.eyebrow = eI.value);
    box.append(dc);

    D.sections.forEach((s, si) => {
      const sc = el('section', 'sec'); const sh = el('div', 'sec-h');
      sh.append(el('h3', null, 'Section ' + (si + 1)));
      const r = el('div', 'a-row');
      if (D.sections.length > 1) r.append(arrowsFor(si, D.sections.length, dir => { swap(D.sections, si, dir); renderWsEditor(); }));
      r.append(btn('Remove section', 'danger sm', () => {
        const had = s.fields.some(f => E.saved.has(f.id));
        if (had && E.answers && !confirm('Clients have answered questions in this section. Removing it hides their answers. Remove anyway?')) return;
        if (!had && s.fields.some(f => (f.label || f.text || '').trim()) && !confirm('Remove this section and its questions?')) return;
        D.sections.splice(si, 1); renderWsEditor();
      }));
      sh.append(r); sc.append(sh);
      const st = field(sc, 'Section heading', input(s.title), 'Like "Where are we now?". Leave blank for a worksheet with no headings.'); st.addEventListener('input', () => s.title = st.value);
      const sn = field(sc, 'Instructions for this section (optional)', area(s.intro, 2)); sn.addEventListener('input', () => s.intro = sn.value);
      s.fields.forEach((f, fi) => sc.append(questionCard(s, f, fi)));
      const add = el('div', 'a-row addrow');
      [['text', '+ Short answer'], ['long', '+ Long answer'], ['grid', '+ Table'], ['info', '+ Words only']].forEach(([k, t]) => add.append(btn(t, 'ghost sm', () => {
        const f = { id: qid(), kind: k }; if (k === 'info') f.text = ''; else f.label = '';
        if (k === 'grid') { f.rowLabel = 'Day'; f.rows = ['1', '2', '3', '4', '5', '6', '7']; f.cols = ['', '']; }
        s.fields.push(f); renderWsEditor();
      })));
      sc.append(add); box.append(sc);
    });
    box.append(btn('+ Add a section', 'ghost', () => { D.sections.push({ title: '', intro: '', fields: [{ id: qid(), kind: 'long', label: '' }] }); renderWsEditor(); }));

    const pv = el('div', 'card pad'); pv.style.marginTop = '1.2rem'; pv.append(el('h4', null, 'Preview'));
    pv.append(el('p', 'a-help', 'This is how clients will see it. Nothing typed here is saved.'));
    const pr = el('div', 'ws wsprev'); const prw = el('div', 'wrap'); pr.append(prw); pv.append(btn('Show / refresh preview', 'ghost sm', () => {
      T().__preview = Object.assign({ pdf: '' }, clone(D), { id: '__preview', sub: D.sub || '' });
      window.TKWS.mount(prw, '__preview', { preview: true, noTop: true, noBack: true, keepTitle: true });
    }), pr); box.append(pv);

    const bar = el('div', 'a-row savebar'); bar.append(btn('Save worksheet', '', saveWs), btn('Cancel', 'ghost', () => { if (confirm('Leave without saving? Unsaved changes will be lost.')) loadWs(); })); box.append(bar);
  }

  function questionCard(s, f, fi) {
    const E = wsEdit; const c = el('div', 'q');
    const top = el('div', 'q-h'); top.append(el('span', 'tag', KINDNAME[f.kind]));
    const r = el('div', 'a-row');
    if (s.fields.length > 1) r.append(arrowsFor(fi, s.fields.length, dir => { swap(s.fields, fi, dir); renderWsEditor(); }));
    r.append(btn('Remove', 'danger sm', () => {
      if (E.saved.has(f.id) && E.answers && !confirm('Clients have answered this question. Removing it hides their answers. Remove anyway?')) return;
      s.fields.splice(fi, 1); renderWsEditor();
    }));
    top.append(r); c.append(top);
    if (f.kind === 'info') {
      const t = field(c, 'Words (shown to clients, nothing to fill in)', area(f.text, 3)); t.addEventListener('input', () => f.text = t.value); return c;
    }
    const l = field(c, f.kind === 'grid' ? 'Title of the table' : 'Question', area(f.label, 2)); l.addEventListener('input', () => f.label = l.value);
    const h = field(c, 'Small help text under it (optional)', input(f.hint || '')); h.addEventListener('input', () => f.hint = h.value);
    if (f.kind === 'grid') {
      const rl = field(c, 'What do the rows stand for?', input(f.rowLabel || ''), 'Like "Day" or "Week". Shown at the top of the first column.'); rl.addEventListener('input', () => f.rowLabel = rl.value);
      const rows = field(c, 'Rows (one per line)', area((f.rows || []).join('\n'), 4)); rows.addEventListener('input', () => f.rows = rows.value.split('\n').map(x => x.trim()).filter(Boolean));
      const cols = field(c, 'Columns (one per line, up to 6)', area((f.cols || []).join('\n'), 3), 'The headings clients answer under, like "What happened?".'); cols.addEventListener('input', () => f.cols = cols.value.split('\n').map(x => x.trim()).filter(Boolean));
    }
    return c;
  }

  async function saveWs() {
    const E = wsEdit, D = E.draft;
    if (!D.title.trim()) { toast('Please give the worksheet a title.'); return; }
    let empty = 0, total = 0;
    D.sections.forEach(s => s.fields.forEach(f => { total++; if (!(f.kind === 'info' ? f.text : f.label || '').trim()) empty++; if (f.kind === 'grid' && (!(f.rows || []).length || !(f.cols || []).filter(Boolean).length)) empty++; }));
    if (empty) { toast('Every question needs its words, and every table needs rows and columns.'); return; }
    if (!total) { toast('Add at least one question.'); return; }
    const j = await call({ action: 'wsdef_save', id: E.id, def: D });
    if (!j.ok) { toast(j.error || 'Something went wrong'); return; }
    await window.TKWS.defs(true); toast('Saved. You can now add it to any lesson with "+ Worksheet".'); loadWs();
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
