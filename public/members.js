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
  const lessonDone = l => l.items.length > 0 && l.items.every(i => i.done);

  async function load(keep) {
    const j = await call({ action: 'library' });
    if (!j.ok) { $('gnote').className = 'm-note bad'; $('gnote').textContent = j.error || ''; return; }
    gate.hidden = true; lib.hidden = false;
    programs = j.programs; name = j.name || '';
    if (keep) return;
    if (programs.length === 1) openProgram(programs[0]); else home();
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
      const texts = cur.items.filter(i => i.kind === 'text'), vids = cur.items.filter(i => i.kind === 'video' && ytId(i.url));
      const audios = cur.items.filter(i => i.kind === 'audio' && i.url), rest = cur.items.filter(i => i.kind === 'file' || i.kind === 'link' || (i.kind === 'audio' && !i.url) || (i.kind === 'video' && !ytId(i.url)));
      texts.forEach(i => { if (i.body) main.append(el('div', 'cv-text', i.body)); });
      vids.forEach(i => {
        const f = document.createElement('iframe');
        f.src = `https://www.youtube-nocookie.com/embed/${ytId(i.url)}?rel=0`; f.title = i.title; f.allowFullscreen = true; f.loading = 'lazy';
        f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'; f.className = 'item-video';
        if (vids.length > 1) main.append(el('p', 'cv-cap', i.title));
        main.append(f);
        if (i.body) main.append(el('div', 'cv-text', i.body));
      });
      audios.forEach(i => { main.append(el('p', 'cv-cap', i.title)); const a = document.createElement('audio'); a.controls = true; a.src = i.url; a.className = 'item-audio'; main.append(a); });
      if (rest.length) {
        main.append(el('h3', 'cv-dh', 'Downloads'));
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
        main.append(ul);
      }
      if (!texts.some(i => i.body) && !vids.length && !audios.length && !rest.length) main.append(el('p', 'm-empty', 'Nothing has been added to this lesson yet.'));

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
    function renderAll() { renderSide(); renderMain(); }
    renderAll();
  }
  function backBtn() { const b = el('button', 'cv-back', '← All programs'); b.type = 'button'; b.addEventListener('click', home); return b; }

  if (token) load();
})();
