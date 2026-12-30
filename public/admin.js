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
        Object.keys(defs).filter(id => id !== '__preview').forEach(id => { const g = (defs[id].custom && !defs[id].edited) ? 'My worksheets' : (defs[id].eyebrow || 'Other').split(' \u00b7 ')[0]; (groups[g] = groups[g] || []).push(id); });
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
      in_.append(el('p', 'a-help', !c.email ? 'No email yet. Click Edit to add one.' : c.email + (c.welcome_sent_at ? ' · Welcome email sent ' + when(c.welcome_sent_at) : ' · Welcome email not sent yet')));
      const row = el('div', 'a-row');
      if (c.email && c.active) row.append(btn(c.welcome_sent_at ? 'Send again' : 'Send welcome email', 'ghost sm', () => { if (confirm(`Email ${c.name} their access code at ${c.email}?`)) sendTo([c]); }));
      row.append(btn('Edit', 'ghost sm', () => clientDialog(c)),
        btn(c.active ? 'Turn access off' : 'Turn access on', 'ghost sm', () => act({ action: 'save_client', id: c.id, name: c.name, note: c.note, active: !c.active }, c.active ? 'Access turned off' : 'Access turned on')),
        btn('Delete', 'danger sm', () => { if (confirm(`Delete ${c.name} and their progress? This cannot be undone.`)) act({ action: 'delete_client', id: c.id }, 'Deleted'); }));
      in_.append(row); d.append(in_); box.append(d);
    });
  }
  const waiting = () => data.clients.filter(c => c.active && c.email && !c.welcome_sent_at && c.program_ids.length);
  async function sendTo(list) {
    let sent = 0; const failed = [];
    for (const c of list) {
      if (sent || failed.length) await new Promise(r => setTimeout(r, 700)); // Resend allows about two a second
      const j = await call({ action: 'send_welcome', id: c.id });
      if (j.ok) sent++; else failed.push(`${c.name}: ${j.error}`);
    }
    await refresh();
    if (failed.length) alert(`Sent ${sent}. Not sent:\n` + failed.join('\n')); else toast(sent === 1 ? 'Welcome email sent' : `${sent} welcome emails sent`);
  }
  $('sendall').addEventListener('click', () => {
    const list = waiting();
    if (!list.length) return toast('Nobody is waiting for a welcome email');
    if (confirm(`Send a welcome email to these ${list.length}?\n\n` + list.map(c => `${c.name} (${c.email})`).join('\n'))) sendTo(list);
  });
  function clientDialog(c) {
    let name, note, checks, mail, send;
    ask(c ? 'Edit client' : 'Add a client', b => {
      name = field(b, 'Name', input(c?.name), 'A person or a couple, like "Jim and Cathy".');
      mail = field(b, 'Email', input(c?.email), 'Where their welcome email and access code go. For a couple, type both with a comma between them.'); mail.inputMode = 'email';
      note = field(b, 'Private note', area(c?.note, 2), 'Only you see this. Optional.');
      checks = el('div', 'checks');
      data.programs.forEach(p => { const l = el('label'); const i = document.createElement('input'); i.type = 'checkbox'; i.value = p.id; i.checked = c ? c.program_ids.includes(p.id) : false; l.append(i, document.createTextNode(p.title)); checks.append(l); });
      if (!data.programs.length) checks.append(el('p', 'empty', 'Add a program first, then you can give it to a client.'));
      field(b, 'Which programs can they see?', checks);
      const l = el('label'); send = document.createElement('input'); send.type = 'checkbox'; send.checked = !c; l.append(send, document.createTextNode('Send welcome email with their access code'));
      const wrap = el('div', 'checks'); wrap.append(l); b.append(wrap);
    }, async () => {
      const ids = [...checks.querySelectorAll('input:checked')].map(i => i.value);
      const j = await call({ action: 'save_client', id: c?.id, name: name.value, email: mail.value.trim(), note: note.value, active: c ? c.active : true, program_ids: ids });
      if (!j.ok) return j.error;
      let msg = j.code ? `Their code is ${j.code}` : 'Saved';
      if (send.checked && mail.value.trim()) {
        const s = await call({ action: 'send_welcome', id: j.id });
        if (s.ok) msg = 'Saved and welcome email sent'; else alert('Saved, but the email was not sent: ' + s.error);
      }
      toast(msg); return '';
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
  const allWs = () => Object.values(T()).filter(d => d && d.id !== '__preview');
  const builtins = () => allWs().filter(d => !d.custom || d.edited);
  const qid = (() => { let n = 0; return () => 'q' + Date.now().toString(36) + (n++); })();
  const clone = o => JSON.parse(JSON.stringify(o));
  const KINDNAME = { text: 'Short answer', long: 'Long answer', grid: 'Table', info: 'Words only' };
  let wsEdit = null;   // { id, draft, saved: Set of question ids that were already saved, answers: number }

  async function loadWs() {
    const box = $('wsbox'); box.replaceChildren(el('p', 'empty', 'Loading...'));
    await window.TKWS.defs(true); wsEdit = null; $('whead').hidden = false; renderWsList();
  }
  let wsQuery = '';
  const wsProgram = d => (d.eyebrow || 'My worksheets').split(' \u00b7 ')[0];
  const wsModule = d => (d.eyebrow || '').split(' \u00b7 ').slice(1).join(' \u00b7 ');
  function renderWsList() {
    const box = $('wsbox'); box.replaceChildren(); $('whead').hidden = false;
    const q = el('input'); q.type = 'search'; q.className = 'wb-search'; q.placeholder = 'Search worksheets by name or module'; q.value = wsQuery; q.setAttribute('aria-label', 'Search worksheets');
    const out = el('div'); box.append(q, out);
    const draw = () => {
      out.replaceChildren(); const s = wsQuery.trim().toLowerCase();
      const items = allWs().filter(d => !s || (d.title + ' ' + (d.eyebrow || '')).toLowerCase().includes(s));
      if (!items.length) { out.append(el('p', 'empty', s ? 'No worksheet matches "' + wsQuery + '".' : 'No worksheets yet. Click "New worksheet".')); return; }
      const groups = {}; items.forEach(d => { (groups[wsProgram(d)] = groups[wsProgram(d)] || []).push(d); });
      Object.keys(groups).sort((a, c) => (a === 'My worksheets' ? -1 : c === 'My worksheets' ? 1 : a.localeCompare(c))).forEach(g => {
        const det = el('details', 'card'); det.open = !!s || g === 'My worksheets'; const sm = el('summary'); sm.append(el('span', 'ttl', g), el('span', 'meta', groups[g].length + (groups[g].length === 1 ? ' worksheet' : ' worksheets'))); det.append(sm);
        const inn = el('div', 'in'); const ul = el('ul', 'list');
        groups[g].sort((a, c) => (wsModule(a) || '').localeCompare(wsModule(c) || '', undefined, { numeric: true }) || a.title.localeCompare(c.title)).forEach(d => {
          const li = el('li'); const nm = el('span', 'nm', d.title); li.append(nm);
          const mod = wsModule(d); if (mod) li.append(el('span', 'meta', mod));
          if (d.edited) li.append(el('span', 'tag', 'Edited')); else if (d.custom) li.append(el('span', 'tag', 'Mine'));
          li.append(btn('Preview', 'ghost sm', () => window.open('worksheet.html?w=' + encodeURIComponent(d.id), '_blank')), btn('Edit', 'sm', () => openWsEditor(d)));
          if (d.edited) li.append(btn('Restore original', 'ghost sm', () => { if (confirm('Put "' + d.title + '" back the way it came with the site? Your changes to its wording are removed. Clients\' saved answers are kept.')) act({ action: 'wsdef_delete', id: d.id }, 'Restored').then(loadWs); }));
          else if (d.custom) li.append(btn('Delete', 'danger sm', () => { if (confirm('Delete the worksheet "' + d.title + '"? Lessons that use it will no longer show it. Clients\' saved answers are kept.')) act({ action: 'wsdef_delete', id: d.id }, 'Deleted').then(loadWs); }));
          ul.append(li);
        });
        inn.append(ul); det.append(inn); out.append(det);
      });
    };
    q.addEventListener('input', () => { wsQuery = q.value; draw(); }); draw();
  }
  $('addws').addEventListener('click', () => openWsEditor(null));

  // ---- the editor: palette (left), the worksheet itself (middle), settings for the chosen question (right) ----
  // Internally the worksheet is one flat list of pieces; "Section heading" pieces start a new section when saved.
  const PIECES = [['text', '\u2014', 'Short answer', 'One line'], ['long', '\u00b6', 'Long answer', 'A paragraph'], ['grid', '\u25a6', 'Table', 'Rows and columns'], ['info', 'T', 'Words only', 'Instructions, nothing to fill in'], ['head', '\u25ad', 'Section heading', 'Starts a new part']];
  const KINDNAME2 = { text: 'Short answer', long: 'Long answer', grid: 'Table', info: 'Words only', head: 'Section heading' };
  const flatten = secs => secs.flatMap(s => [...((s.title || s.intro) ? [{ id: qid(), kind: 'head', title: s.title || '', intro: s.intro || '' }] : []), ...s.fields.map(f => ({ ...clone(f) }))]);
  const unflatten = items => {
    const out = []; let cur = null;
    items.forEach(it => {
      if (it.kind === 'head') { cur = { title: it.title || '', intro: it.intro || '', fields: [] }; out.push(cur); return; }
      if (!cur) { cur = { title: '', intro: '', fields: [] }; out.push(cur); }
      const f = { id: it.id, kind: it.kind }; if (it.kind === 'info') f.text = it.text || ''; else { f.label = it.label || ''; if (it.hint) f.hint = it.hint; }
      if (it.kind === 'grid') { f.rowLabel = it.rowLabel || ''; f.rows = it.rows || []; f.cols = it.cols || []; }
      cur.fields.push(f);
    });
    return out;
  };
  const newPiece = k => {
    const p = { id: qid(), kind: k };
    if (k === 'head') { p.title = ''; p.intro = ''; } else if (k === 'info') p.text = ''; else p.label = '';
    if (k === 'grid') { p.rowLabel = 'Day'; p.rows = ['1', '2', '3', '4', '5', '6', '7']; p.cols = ['', '']; }
    return p;
  };
  const mainKey = it => it.kind === 'head' ? 'title' : it.kind === 'info' ? 'text' : 'label';

  async function openWsEditor(d) {
    E_reset(d); if (d) { const j = await call({ action: 'ws_overview' }); if (j.ok) wsEdit.answers = j.rows.filter(r => r.worksheet_id === d.id).length; }
    $('whead').hidden = true; renderWsEditor(); window.scrollTo(0, 0);
  }
  function E_reset(d) {
    wsEdit = { id: d ? d.id : null, title: d ? d.title : '', sub: d ? d.sub || '' : '', eyebrow: d ? d.eyebrow || 'My worksheets' : 'My worksheets',
      items: d ? flatten(clone(d.sections)) : [], sel: null, dirty: false, answers: 0, saved: new Set(d ? d.sections.flatMap(s => s.fields.map(f => f.id)) : []) };
  }
  const dirty = () => { wsEdit.dirty = true; };
  const leave = () => { if (!wsEdit.dirty || confirm('Leave without saving? Your changes will be lost.')) loadWs(); };

  function addPiece(kind, index) {
    const E = wsEdit, p = newPiece(kind);
    if (index == null) { const si = E.items.findIndex(x => x.id === E.sel); index = si < 0 ? E.items.length : si + 1; }
    E.items.splice(index, 0, p); E.sel = p.id; dirty(); renderWsEditor(p.id);
  }

  function renderWsEditor(focusId) {
    const box = $('wsbox'), keep = window.scrollY; box.replaceChildren();
    const E = wsEdit;
    const bar = el('div', 'wb-bar'); const left = el('div', 'a-row'); left.append(btn('\u2190 All worksheets', 'ghost sm', leave), el('b', null, E.id ? 'Edit worksheet' : 'New worksheet'));
    const right = el('div', 'a-row'); right.append(btn('Preview', 'ghost', showPreview), btn('Save', '', saveWs)); bar.append(left, right); box.append(bar);
    if (E.answers) box.append(el('p', 'a-help wsnote', `${E.answers} client${E.answers === 1 ? ' has' : 's have'} already answered this worksheet. Fixing wording is fine. Removing a question hides its saved answers.`));

    const grid = el('div', 'wb'); box.append(grid);

    // left: the pieces
    const pal = el('div', 'wb-pal'); pal.append(el('h4', null, 'Add to your worksheet'), el('p', 'wb-hint', 'Drag one onto the page, or just click it.'));
    PIECES.forEach(([k, ic, nm, sm]) => {
      const c = el('div', 'wb-chip'); c.draggable = true; c.tabIndex = 0; c.setAttribute('role', 'button');
      const i = el('i', null, ic); const t = el('span'); t.append(el('b', null, nm), el('small', null, sm)); c.append(i, t);
      c.addEventListener('click', () => addPiece(k)); c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); addPiece(k); } });
      c.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', 'new:' + k); e.dataTransfer.effectAllowed = 'copyMove'; });
      pal.append(c);
    });
    grid.append(pal);

    // middle: the page
    const page = el('div', 'wb-page'); const paper = el('div', 'wb-paper'); page.append(paper);
    const ti = input(E.title); ti.className = 'wb-title'; ti.placeholder = 'Name your worksheet'; ti.maxLength = 120; ti.addEventListener('input', () => { E.title = ti.value; dirty(); }); ti.addEventListener('focus', () => { if (E.sel) { E.sel = null; renderPanel(); markSel(); } });
    paper.append(ti);
    const list = el('div', 'wb-list'); paper.append(list);
    const line = el('div', 'wb-line'); line.hidden = true;
    const empty = el('div', 'wb-empty', 'Drag a question here, or click one on the left to start.');
    const cardEls = {};
    if (!E.items.length) list.append(empty);
    E.items.forEach((it, i) => {
      const c = el('div', 'wb-q' + (it.kind === 'head' ? ' head' : '') + (E.sel === it.id ? ' sel' : '')); cardEls[it.id] = c; c.dataset.id = it.id;
      const grip = el('span', 'wb-grip', '\u22ee\u22ee'); grip.title = 'Drag to move'; grip.addEventListener('mousedown', () => { c.draggable = true; }); grip.addEventListener('mouseup', () => { c.draggable = false; });
      c.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', 'move:' + it.id); e.dataTransfer.effectAllowed = 'copyMove'; setTimeout(() => c.classList.add('drag'), 0); });
      c.addEventListener('dragend', () => { c.draggable = false; c.classList.remove('drag'); line.hidden = true; });
      c.addEventListener('click', () => { if (E.sel !== it.id) { E.sel = it.id; markSel(); renderPanel(); } });
      const tag = el('span', 'wb-tag', KINDNAME2[it.kind]);
      const top = el('div', 'wb-q-h'); top.append(grip, tag); c.append(top);
      const ta = area(it[mainKey(it)] || '', it.kind === 'head' ? 1 : 2); ta.className = 'wb-edit' + (it.kind === 'head' ? ' h' : '');
      ta.placeholder = it.kind === 'head' ? 'Section heading, like "Where are we now?"' : it.kind === 'info' ? 'Type your instructions here' : it.kind === 'grid' ? 'Title of the table' : 'Type your question here';
      const fit = () => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; };
      ta.addEventListener('input', () => { it[mainKey(it)] = ta.value; dirty(); fit(); }); ta.addEventListener('focus', () => { if (E.sel !== it.id) { E.sel = it.id; markSel(); renderPanel(); } });
      c.append(ta); setTimeout(fit, 0);
      if (it.kind === 'text') c.append(el('div', 'wb-fake'));
      if (it.kind === 'long') c.append(el('div', 'wb-fake t'));
      if (it.kind === 'head') { const ia = area(it.intro || '', 1); ia.className = 'wb-edit sub'; ia.placeholder = 'Instructions for this section (optional)'; ia.addEventListener('input', () => { it.intro = ia.value; dirty(); ia.style.height = 'auto'; ia.style.height = ia.scrollHeight + 'px'; }); ia.addEventListener('focus', () => { if (E.sel !== it.id) { E.sel = it.id; markSel(); renderPanel(); } }); c.append(ia); }
      if (it.kind === 'grid') { const sm = el('div', 'wb-gridsum'); sm.textContent = (it.rows || []).length + ' rows \u00d7 ' + (it.cols || []).length + ' columns. Change them on the right.'; c.append(sm); it._sum = sm; }
      list.append(c);
    });
    list.append(line);
    const markSel = () => { Object.entries(cardEls).forEach(([id, c]) => c.classList.toggle('sel', id === E.sel)); };

    // drag and drop
    const place = e => {
      const cards = [...list.querySelectorAll('.wb-q')]; let idx = cards.length;
      for (let i = 0; i < cards.length; i++) { const r = cards[i].getBoundingClientRect(); if (e.clientY < r.top + r.height / 2) { idx = i; break; } }
      return idx;
    };
    const showLine = idx => {
      const cards = [...list.querySelectorAll('.wb-q')]; line.hidden = false;
      if (idx >= cards.length) list.append(line); else list.insertBefore(line, cards[idx]);
    };
    paper.addEventListener('dragover', e => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; empty.classList.add('over'); showLine(place(e)); });
    paper.addEventListener('dragleave', e => { if (!paper.contains(e.relatedTarget)) { line.hidden = true; empty.classList.remove('over'); } });
    paper.addEventListener('drop', e => {
      e.preventDefault(); const data = e.dataTransfer.getData('text/plain') || ''; const idx = place(e); line.hidden = true;
      if (data.startsWith('new:')) addPiece(data.slice(4), idx);
      else if (data.startsWith('move:')) {
        const from = E.items.findIndex(x => x.id === data.slice(5)); if (from < 0) return;
        const [m] = E.items.splice(from, 1); E.items.splice(idx > from ? idx - 1 : idx, 0, m); dirty(); renderWsEditor();
      }
    });
    grid.append(page);

    // right: settings
    const side = el('div', 'wb-side'); grid.append(side);
    function renderPanel() {
      side.replaceChildren(); const it = E.items.find(x => x.id === E.sel);
      if (!it) {
        side.append(el('h4', null, 'About this worksheet'));
        const s = field(side, 'Short description (optional)', input(E.sub), 'One line under the title.'); s.addEventListener('input', () => { E.sub = s.value; dirty(); });
        const g = field(side, 'Group name (optional)', input(E.eyebrow), 'Shows above the title, and groups it in the lesson picker.'); g.addEventListener('input', () => { E.eyebrow = g.value; dirty(); });
        side.append(el('p', 'wb-hint', 'Click any question on the page to change its settings here.')); return;
      }
      side.append(el('h4', null, KINDNAME2[it.kind]));
      if (it.kind !== 'head') {
        const f = el('div', 'f'); f.append(el('label', null, 'Type')); const seg = el('div', 'wb-seg');
        [['text', 'Short'], ['long', 'Long'], ['grid', 'Table'], ['info', 'Words']].forEach(([k, n]) => { const b = el('button', k === it.kind ? 'on' : '', n); b.type = 'button'; b.addEventListener('click', () => {
          if (k === it.kind) return; const txt = it[mainKey(it)] || ''; const np = newPiece(k); np.id = it.id; np[mainKey(np)] = txt; if (k === 'info') delete np.label; if (it.hint) np.hint = it.hint;
          E.items[E.items.indexOf(it)] = np; dirty(); renderWsEditor(); }); seg.append(b); });
        f.append(seg); side.append(f);
        if (it.kind !== 'info') { const h = field(side, 'Help text (optional)', input(it.hint || ''), 'A small note under the question.'); h.addEventListener('input', () => { it.hint = h.value; dirty(); }); }
      }
      if (it.kind === 'grid') {
        const rl = field(side, 'What do the rows stand for?', input(it.rowLabel || ''), 'Like "Day" or "Week".'); rl.addEventListener('input', () => { it.rowLabel = rl.value; dirty(); });
        const rows = field(side, 'Rows (one per line)', area((it.rows || []).join('\n'), 5)); rows.addEventListener('input', () => { it.rows = rows.value.split('\n').map(x => x.trim()).filter(Boolean); dirty(); if (it._sum) it._sum.textContent = it.rows.length + ' rows \u00d7 ' + (it.cols || []).length + ' columns. Change them on the right.'; });
        const cols = field(side, 'Columns (one per line, up to 6)', area((it.cols || []).join('\n'), 3), 'The headings clients answer under.'); cols.addEventListener('input', () => { it.cols = cols.value.split('\n').map(x => x.trim()).filter(Boolean); dirty(); if (it._sum) it._sum.textContent = (it.rows || []).length + ' rows \u00d7 ' + it.cols.length + ' columns. Change them on the right.'; });
      }
      const i = E.items.indexOf(it); const mv = el('div', 'a-row wb-mv');
      mv.append(btn('\u2191 Move up', 'ghost sm', () => { if (i > 0) { swap(E.items, i, -1); dirty(); renderWsEditor(); } }), btn('\u2193 Move down', 'ghost sm', () => { if (i < E.items.length - 1) { swap(E.items, i, 1); dirty(); renderWsEditor(); } }));
      side.append(mv);
      side.append(btn('Delete this', 'danger sm', () => {
        if (E.saved.has(it.id) && E.answers && !confirm('Clients have answered this question. Removing it hides their answers. Remove anyway?')) return;
        E.items.splice(i, 1); E.sel = null; dirty(); renderWsEditor(); }));
    }
    renderPanel();
    window.scrollTo(0, keep);
    if (focusId && cardEls[focusId]) { const ta = cardEls[focusId].querySelector('textarea'); if (ta) ta.focus({ preventScroll: false }); }
  }

  function buildDef() {
    const E = wsEdit; return { title: E.title.trim(), eyebrow: E.eyebrow.trim() || 'My worksheets', sub: E.sub.trim(), sections: unflatten(E.items) };
  }
  function showPreview() {
    const D = buildDef(); if (!D.sections.some(s => s.fields.length)) { toast('Add a question first, then preview.'); return; }
    if (!D.title) D.title = 'Your worksheet title';
    T().__preview = Object.assign({ pdf: '' }, D, { id: '__preview' });
    const ov = el('div', 'wb-ov'); const card = el('div', 'wb-ov-card'); const x = btn('Close preview', '', () => ov.remove()); x.classList.add('wb-ov-x');
    const host = el('div', 'ws'); const w = el('div', 'wrap'); host.append(w); card.append(x, el('p', 'a-help', 'This is how clients will see it. Nothing typed here is saved.'), host); ov.append(card);
    ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); }); document.body.append(ov);
    window.TKWS.mount(w, '__preview', { preview: true, noBack: true, keepTitle: true });
  }
  async function saveWs() {
    const E = wsEdit, D = buildDef();
    if (!D.title) { toast('Please name your worksheet first.'); return; }
    const real = E.items.filter(x => x.kind !== 'head'); if (!real.length) { toast('Add at least one question.'); return; }
    const bad = E.items.find(x => x.kind !== 'head' && !(x[mainKey(x)] || '').trim());
    if (bad) { E.sel = bad.id; renderWsEditor(bad.id); toast('One of the pieces is empty. Type its words or delete it.'); return; }
    const g = E.items.find(x => x.kind === 'grid' && (!(x.rows || []).length || !(x.cols || []).length));
    if (g) { E.sel = g.id; renderWsEditor(); toast('A table needs at least one row and one column.'); return; }
    const j = await call({ action: 'wsdef_save', id: E.id, def: D });
    if (!j.ok) { toast(j.error || 'Something went wrong'); return; }
    await window.TKWS.defs(true); E.dirty = false; toast('Saved. Add it to any lesson with "+ Worksheet".'); loadWs();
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
