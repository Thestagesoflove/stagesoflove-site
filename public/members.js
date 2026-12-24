(() => {
  const API = (location.hostname === 'localhost' || location.hostname === '127.0.0.1')
    ? '/api/members' : (window.MEMBERS_ENDPOINT || '/api/members');
  const KEY = 'tk_members_token';
  const $ = id => document.getElementById(id);
  const gate = $('gate-wrap'), lib = $('library');
  let token = localStorage.getItem(KEY) || '';
  let programs = [], name = '';

  async function call(body) {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({ ok: false, error: 'Something went wrong. Please try again.' }));
    if (r.status === 401 && body.action !== 'login') { signOut(); }
    return j;
  }
  function signOut() { token = ''; localStorage.removeItem(KEY); lib.hidden = true; gate.hidden = false; programs = []; }
  $('signout').addEventListener('click', signOut);

  $('gate').addEventListener('submit', async e => {
    e.preventDefault();
    const note = $('gnote'), code = $('code').value.trim();
    if (!code) { note.className = 'm-note bad'; note.textContent = 'Please enter your access code.'; return; }
    note.className = 'm-note'; note.textContent = 'Checking...';
    try {
      const j = await call({ action: 'login', code });
      if (!j.ok) { note.className = 'm-note bad'; note.textContent = j.error; return; }
      token = j.token; localStorage.setItem(KEY, token); $('code').value = ''; await load();
    } catch { note.className = 'm-note bad'; note.textContent = 'We could not reach the Client Library. Please try again.'; }
  });

  function ytId(u) {
    try {
      const x = new URL(u);
      if (x.hostname.includes('youtu.be')) return x.pathname.slice(1);
      if (x.hostname.includes('youtube')) return x.searchParams.get('v') || (x.pathname.match(/\/(?:embed|shorts)\/([\w-]+)/) || [])[1] || '';
    } catch { /* not a link */ }
    return '';
  }
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const CHECK = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10.5l3.2 3.2L15 6.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const FILE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v13H7z M14 3v5h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';

  // ---- build lessons: items that share a section + lesson are one page ----
  function lessonsOf(p) {
    const out = [], map = new Map();
    p.items.forEach(i => {
      const sec = (i.section || '').trim(), title = (i.lesson || '').trim() || i.title, key = sec + '\u0000' + title;
      let l = map.get(key); if (!l) { l = { key, section: sec, title, items: [] }; map.set(key, l); out.push(l); }
      l.items.push(i);
    });
    return out;
  }
  const WS_RE = /worksheet\.html\?w=([\w-]+)/;
  const wsId = i => i.kind === 'link' && i.url && ((i.url.match(WS_RE) || [])[1] || '');
  const lessonDone = l => l.items.length > 0 && l.items.every(i => i.done);

  async function load(keep) {
    const j = await call({ action: 'library' });
    if (!j.ok) { $('gnote').className = 'm-note bad'; $('gnote').textContent = j.error || ''; return; }
    gate.hidden = true; lib.hidden = false;
    programs = j.programs; name = j.name || '';
    try { await window.TKWS.defs(); } catch { /* built-in worksheets still show */ }
    try { await window.TKWS.hydrate(); } catch { /* answers stay on this device */ }
    if (keep) return;
    const want = fromHash();
    if (want) openProgram(want.p, want.key); else if (programs.length === 1) openProgram(programs[0]); else home();
  }

  // ---- home: one card per program ----
  function home() {
    lib.classList.remove('in-course');
    $('eyebrow').textContent = 'Your programs';
    $('welcome').textContent = name ? `Welcome back, ${name}.` : 'Welcome back.';
    const box = $('programs'); box.replaceChildren(); box.className = 'cards';
    if (!programs.length) box.append(el('p', 'm-empty', 'Nothing has been added to your account yet. Thomas will let you know when it is ready.'));
    programs.forEach(p => {
      const ls = lessonsOf(p), d = ls.filter(lessonDone).length, pct = ls.length ? Math.round(d / ls.length * 100) : 0;
      const c = el('article', 'pcard');
      c.append(el('h2', null, p.title));
      if (p.description) c.append(el('p', 'pc-desc', p.description));
      const bar = el('div', 'prog-bar'); const f = el('i'); f.style.transform = `scaleX(${pct / 100})`; bar.append(f); c.append(bar);
      c.append(el('p', 'prog-count', ls.length ? `${d} of ${ls.length} lessons complete` : 'Coming soon'));
      const go = el('button', 'btn-sm solid', d ? 'Continue' : 'Start'); go.type = 'button'; go.addEventListener('click', () => openProgram(p)); c.append(go);
      box.append(c);
    });
  }

  // ---- course view: sidebar + lesson page ----
  function openProgram(p, startKey) {
    const ls = lessonsOf(p);
    lib.classList.add('in-course');
    $('eyebrow').textContent = ''; $('welcome').textContent = '';
    const box = $('programs'); box.replaceChildren(); box.className = '';
    if (!ls.length) { box.append(el('p', 'm-empty', 'Content is coming to this program soon.')); if (programs.length > 1) box.append(backBtn()); return; }
    const viewOf = {}, wsOpen = {};
    let cur = ls.find(l => l.key === startKey) || ls.find(l => !lessonDone(l)) || ls[0];

    const wrap = el('div', 'cv'), side = el('aside', 'cv-side'), main = el('article', 'cv-main');
    wrap.append(side, main); box.append(wrap);

    function renderSide() {
      side.replaceChildren();
      if (programs.length > 1) side.append(backBtn());
      side.append(el('h2', 'cv-title', p.title));
      const d = ls.filter(lessonDone).length, pct = Math.round(d / ls.length * 100);
      const pr = el('div', 'cv-prog'); const bar = el('div', 'prog-bar'); const f = el('i'); f.style.transform = `scaleX(${pct / 100})`; bar.append(f);
      pr.append(bar, el('span', null, `${pct}% complete`)); side.append(pr);
      const tog = el('button', 'cv-toggle', 'Lessons'); tog.type = 'button'; tog.setAttribute('aria-expanded', 'false');
      const list = el('div', 'cv-list');
      tog.addEventListener('click', () => { const o = !side.classList.contains('open'); side.classList.toggle('open', o); tog.setAttribute('aria-expanded', String(o)); });
      side.append(tog, list);
      const secs = []; ls.forEach(l => { let s = secs.find(x => x.name === l.section); if (!s) { s = { name: l.section, ls: [] }; secs.push(s); } s.ls.push(l); });
      secs.forEach(s => {
        const g = el('div', 'cv-sec'); let ul = el('ul', 'cv-lessons');
        if (s.name) {
          const h = el('button', 'cv-sec-h'); h.type = 'button';
          const sd = s.ls.filter(lessonDone).length;
          h.append(el('span', null, s.name), el('small', null, `${sd}/${s.ls.length}`));
          const open = s.ls.includes(cur); g.classList.toggle('closed', !open); h.setAttribute('aria-expanded', String(open));
          h.addEventListener('click', () => { const c = g.classList.toggle('closed'); h.setAttribute('aria-expanded', String(!c)); });
          g.append(h);
        }
        s.ls.forEach(l => {
          const li = el('li'); const b = el('button', 'cv-lesson' + (l === cur ? ' is-cur' : '') + (lessonDone(l) ? ' is-done' : '')); b.type = 'button';
          const dot = el('span', 'cv-dot'); dot.innerHTML = CHECK; b.append(dot, el('span', 'cv-lt', l.title));
          b.addEventListener('click', () => { cur = l; side.classList.remove('open'); renderAll(); window.scrollTo({ top: wrap.getBoundingClientRect().top + scrollY - 90, behavior: 'smooth' }); });
          li.append(b); ul.append(li);
        });
        g.append(ul); list.append(g);
      });
    }

    function renderMain() {
      main.replaceChildren();
      const idx = ls.indexOf(cur);
      if (cur.section) main.append(el('p', 'eyebrow', cur.section));
      main.append(el('h2', 'cv-h', cur.title));
      const lk = el('button', 'cv-link', 'Copy link to this lesson'); lk.type = 'button';
      lk.addEventListener('click', async () => { const u = lessonUrl(p, cur); try { await navigator.clipboard.writeText(u); } catch { const t = document.createElement('textarea'); t.value = u; document.body.append(t); t.select(); try { document.execCommand('copy'); } catch {} t.remove(); } lk.textContent = 'Link copied'; setTimeout(() => { lk.textContent = 'Copy link to this lesson'; }, 2200); });
      main.append(lk);
      const sheets = cur.items.map(wsId).filter(id => id && window.TK_WORKSHEETS && window.TK_WORKSHEETS[id]);
      const real = cur.items.filter(i => !wsId(i));
      const texts = real.filter(i => i.kind === 'text'), vids = real.filter(i => i.kind === 'video' && ytId(i.url));
      const audios = real.filter(i => i.kind === 'audio' && i.url), rest = real.filter(i => i.kind === 'file' || i.kind === 'link' || (i.kind === 'audio' && !i.url) || (i.kind === 'video' && !ytId(i.url)));
      let view = viewOf[cur.key] || 'watch'; if (view === 'work' && !sheets.length) view = 'watch';
      const watch = el('div', 'cv-watch'), work = el('div', 'cv-work');
      if (sheets.length) {
        const seg = el('div', 'cv-seg'); seg.setAttribute('role', 'tablist');
        const bw = el('button', null, 'Watch'), bk = el('button'); bk.append('Worksheets', el('b', null, String(sheets.length)));
        [bw, bk].forEach(x => { x.type = 'button'; x.setAttribute('role', 'tab'); });
        bw.setAttribute('aria-selected', String(view === 'watch')); bk.setAttribute('aria-selected', String(view === 'work'));
        bw.addEventListener('click', () => { viewOf[cur.key] = 'watch'; renderMain(); });
        bk.addEventListener('click', () => { viewOf[cur.key] = 'work'; renderMain(); });
        seg.append(bw, bk); main.append(seg);
      }
      vids.forEach(i => {
        const f = document.createElement('iframe');
        f.src = `https://www.youtube-nocookie.com/embed/${ytId(i.url)}?rel=0`; f.title = i.title; f.allowFullscreen = true; f.loading = 'lazy';
        f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'; f.className = 'item-video';
        if (vids.length > 1) watch.append(el('p', 'cv-cap', i.title));
        watch.append(f);
        if (i.body) watch.append(el('div', 'cv-text', i.body));
      });
      audios.forEach(i => { watch.append(el('p', 'cv-cap', i.title)); const a = document.createElement('audio'); a.controls = true; a.src = i.url; a.className = 'item-audio'; watch.append(a); });
      texts.forEach(i => { if (i.body) watch.append(el('div', 'cv-text', i.body)); });
      if (rest.length) {
        watch.append(el('h3', 'cv-dh', 'Resources'));
        const ul = el('ul', 'cv-dl');
        rest.forEach(i => {
          const li = el('li'); const ic = el('span', 'cv-ic'); ic.innerHTML = FILE;
          const b = el('button', 'btn-sm', i.kind === 'link' ? 'Open' : 'Download'); b.type = 'button';
          li.append(ic, el('span', 'cv-fn', i.title), b);
          b.addEventListener('click', async () => {
            const w = window.open('', '_blank'); b.disabled = true;
            const j = await call({ action: 'open', item: i.id }); b.disabled = false;
            if (!j.ok || !j.url) { if (w) w.close(); b.textContent = 'Not available'; return; }
            const u = new URL(j.url, location.href).href;
            if (w) w.location.href = u; else location.href = u;
          });
          ul.append(li);
        });
        watch.append(ul);
      }
      if (!texts.some(i => i.body) && !vids.length && !audios.length && !rest.length && !sheets.length) watch.append(el('p', 'm-empty', 'Nothing has been added to this lesson yet.'));
      if (sheets.length) {
        const defs = sheets.map(id => window.TK_WORKSHEETS[id]);
        const tabs = el('div', 'cv-wtabs'), cards = el('div', 'cv-wcards'), panel = el('div', 'cv-wpanel');
        const got = id => { try { return JSON.parse(localStorage.getItem('tk_ws_' + id)) || {}; } catch { return {}; } };
        const stat = d => { const a = got(d.id); if (a.__done) return ['done', 'Done']; const fs = d.sections.flatMap(s => s.fields).filter(f => f.kind !== 'info' && f.kind !== 'grid'); const n = fs.filter(f => (a[f.id] || '').trim()).length; return n ? ['prog', n + ' of ' + fs.length + ' answered'] : ['', 'Not started']; };
        let open = defs.length === 1 ? 0 : (wsOpen[cur.key] != null ? wsOpen[cur.key] : -1), sel = open < 0 ? 0 : open;
        const paint = () => {
          tabs.replaceChildren(); cards.replaceChildren();
          defs.forEach((d, n) => {
            const [k, t] = stat(d);
            const tb = el('button'); tb.type = 'button'; tb.setAttribute('role', 'tab'); tb.setAttribute('aria-selected', String(n === sel));
            const sp = el('span'); sp.append(d.title, el('small', null, t)); tb.append(el('span', 'dot ' + k), sp); tb.addEventListener('click', () => { sel = n; wsOpen[cur.key] = n; show(); }); tabs.append(tb);
            const c = el('button', 'cv-wcard'); c.type = 'button'; const cs = el('span'); cs.append(el('h4', null, d.title), el('p', null, d.eyebrow.split(' \u00b7 ')[1] + ' \u00b7 ' + t)); c.append(el('span', 'dot ' + k), cs, el('span', 'go', '\u203a'));
            c.addEventListener('click', () => { sel = n; open = n; wsOpen[cur.key] = n; show(); window.scrollTo({ top: wrap.getBoundingClientRect().top + scrollY - 90 }); }); cards.append(c);
          });
        };
        const fin = el('div', 'cv-wfin');
        const show = () => {
          paint(); panel.classList.toggle('is-open', open >= 0 || defs.length === 1);
          [...panel.querySelectorAll('.cv-wsheet')].forEach((p, i) => { p.hidden = i !== sel; });
          back.hidden = defs.length === 1;
          cards.hidden = open >= 0 || defs.length === 1; tabs.hidden = defs.length === 1;
          finPaint();
        };
        const back = el('button', 'cv-wback', '\u2190 All worksheets'); back.type = 'button'; back.addEventListener('click', () => { open = -1; wsOpen[cur.key] = -1; show(); });
        const finPaint = () => { fin.replaceChildren(); const d = defs[sel], a = got(d.id); const b = el('button', a.__done ? 'btn-sm' : 'btn-sm solid', a.__done ? '\u2713 Marked finished (tap to undo)' : 'I am finished with this worksheet'); b.type = 'button'; b.addEventListener('click', async () => { const x = got(d.id); x.__done = x.__done ? '' : new Date().toISOString(); x.__ts = Date.now(); localStorage.setItem('tk_ws_' + d.id, JSON.stringify(x)); window.TKWS.push(d.id); const want = !!x.__done; const mine = cur.items.filter(i => wsId(i) === d.id); mine.forEach(i => { i.done = want; }); const allFin = defs.every(q => got(q.id).__done); const was = lessonDone(cur); const flip = want ? (allFin ? cur.items : []) : (was ? cur.items : []); flip.forEach(i => { i.done = want; }); show(); await Promise.all([...new Set([...mine, ...flip])].map(i => call({ action: 'done', item: i.id, done: want }))); if (flip.length) renderAll(); }); fin.append(b); };
        defs.forEach(d => { const w = el('div', 'cv-wsheet'); const m = el('div', 'ws'); w.append(m); panel.append(w); window.TKWS.mount(m, d.id, { noBack: true, keepTitle: true }); m.addEventListener('input', () => setTimeout(() => { paint(); finPaint(); }, 700)); });
        work.append(tabs, cards, back, panel, fin);
        show();
      }
      main.append(view === 'work' ? work : watch);

      const nav = el('div', 'cv-nav');
      const prev = el('button', 'btn-sm', '← Previous'); prev.type = 'button'; prev.disabled = idx === 0;
      prev.addEventListener('click', () => { cur = ls[idx - 1]; renderAll(); window.scrollTo({ top: wrap.getBoundingClientRect().top + scrollY - 90 }); });
      const done = lessonDone(cur);
      const mid = el('button', 'btn-sm' + (done ? '' : ' solid'), done ? '✓ Completed (tap to undo)' : (idx < ls.length - 1 ? 'Mark complete and continue' : 'Mark complete')); mid.type = 'button';
      mid.addEventListener('click', async () => {
        const want = !lessonDone(cur); mid.disabled = true;
        cur.items.forEach(i => { i.done = want; });
        await Promise.all(cur.items.map(i => call({ action: 'done', item: i.id, done: want })));
        if (want && idx < ls.length - 1) cur = ls[idx + 1];
        renderAll(); if (want) window.scrollTo({ top: wrap.getBoundingClientRect().top + scrollY - 90 });
      });
      const next = el('button', 'btn-sm', 'Next →'); next.type = 'button'; next.disabled = idx === ls.length - 1;
      next.addEventListener('click', () => { cur = ls[idx + 1]; renderAll(); window.scrollTo({ top: wrap.getBoundingClientRect().top + scrollY - 90 }); });
      nav.append(prev, mid, next); main.append(nav);
    }
    function renderAll() { renderSide(); renderMain(); try { history.replaceState(null, '', lessonHash(p, cur)); } catch {} }
    renderAll();
  }
  function backBtn() { const b = el('button', 'cv-back', '← All programs'); b.type = 'button'; b.addEventListener('click', () => { try { history.replaceState(null, '', location.pathname + location.search); } catch {} home(); }); return b; }
  // a lesson link looks like members.html#lesson=<program id>~<section and lesson title>
  const lessonHash = (p, l) => '#lesson=' + encodeURIComponent(p.id) + '~' + encodeURIComponent(l.key.replace('\u0000', '|'));
  const lessonUrl = (p, l) => location.origin + location.pathname + lessonHash(p, l);
  function fromHash() {
    const m = location.hash.match(/^#lesson=([^~]+)~(.+)$/); if (!m) return null;
    try { const pid = decodeURIComponent(m[1]), key = decodeURIComponent(m[2]).replace('|', '\u0000'); const p = programs.find(x => String(x.id) === pid); return p ? { p, key } : null; } catch { return null; }
  }

  if (token) load();
})();
