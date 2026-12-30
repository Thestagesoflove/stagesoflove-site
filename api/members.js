// One endpoint for the members area. POST { action, ... } with an optional Authorization: Bearer <token>.
// Client actions: login, library, open, done.  Admin actions: admin_login, overview, save_program, delete_program,
// save_item, delete_item, reorder, upload_url, save_client, delete_client, regen_code, ws_overview, ws_view.
// Worksheet answers (client): ws_get, ws_all, ws_save. Worksheets Thomas builds: ws_defs (public), wsdef_save, wsdef_delete (admin).
import { cors, db, sign, verify, safeEqual, normCode, newCode, signedDownload, signedUpload, removeFile, DEMO } from './_members.js';
import { sendWelcome, libraryUrl, emailList } from './_welcome.js';

const fail = (res, code, error) => res.status(code).json({ ok: false, error });
const KINDS = ['video', 'file', 'audio', 'text', 'link'];
const str = (v, n) => String(v ?? '').trim().slice(0, n);
// Custom worksheets Thomas builds in the admin. Kinds: text (one line), long (paragraph), grid (rows x columns), info (words only).
const cleanList = (a, max, len) => (Array.isArray(a) ? a : []).slice(0, max).map(x => str(x, len)).filter(Boolean);
function cleanDef(d) {
  if (!d || typeof d !== 'object') return null;
  const title = str(d.title, 120); if (!title) return null;
  const seen = new Set(); let n = 0;
  const sections = (Array.isArray(d.sections) ? d.sections : []).slice(0, 30).map(s => {
    s = s || {};
    const fields = (Array.isArray(s.fields) ? s.fields : []).slice(0, 60).map(f => {
      f = f || {};
      const kind = ['text', 'long', 'info', 'grid'].includes(f.kind) ? f.kind : 'long';
      let id = String(f.id || '').replace(/[^\w]/g, '').slice(0, 40);
      if (!id || seen.has(id)) id = 'q' + Date.now().toString(36) + (n++);
      seen.add(id);
      if (kind === 'info') { const text = str(f.text, 2000); return text ? { id, kind, text } : null; }
      const label = str(f.label, 400); if (!label) return null;
      const o = { id, kind, label }; if (f.hint) o.hint = str(f.hint, 300);
      if (kind === 'grid') { o.rowLabel = str(f.rowLabel, 30); o.rows = cleanList(f.rows, 20, 60); o.cols = cleanList(f.cols, 6, 80); if (!o.rows.length || !o.cols.length) return null; }
      return o;
    }).filter(Boolean);
    return { title: str(s.title, 160), intro: str(s.intro, 1500), fields };
  }).filter(s => s.title || s.fields.length);
  if (!sections.length) return null;
  return { title, eyebrow: str(d.eyebrow, 120) || 'Worksheet', sub: str(d.sub, 300), sections };
}
const slug = t => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 36) || 'worksheet';
const wait = ms => new Promise(r => setTimeout(r, ms));
// clean a worksheet answer object: text values and the two bookkeeping keys only
function cleanAnswers(a) {
  if (!a || typeof a !== 'object' || Array.isArray(a)) return null;
  const out = {};
  for (const [k, v] of Object.entries(a)) {
    if (!/^[\w.\-]{1,80}$/.test(k)) continue;
    if (k === '__ts') { const n = Number(v); if (Number.isFinite(n)) out.__ts = n; } else if (typeof v === 'string') out[k] = v.slice(0, 6000);
  }
  return JSON.stringify(out).length > 150000 ? null : out;
}
const answered = a => Object.entries(a || {}).filter(([k, v]) => !k.startsWith('__') && k !== 'name' && k !== 'date' && String(v).trim()).length;
async function notifyFinished(clientName, worksheet) {
  const key = process.env.RESEND_API_KEY, to = process.env.TK_NOTIFY_EMAIL; if (!key || !to || DEMO) return;
  try {
    const { Resend } = await import('resend');
    const site = process.env.QUIZ_SITE_URL || '';
    await new Resend(key).emails.send({ from: process.env.TK_FROM_EMAIL || 'onboarding@resend.dev', to, subject: clientName + ' finished a worksheet',
      text: clientName + ' marked a worksheet finished (' + worksheet + ').\n\nRead their answers: ' + site + '/admin.html (Worksheet answers tab).' });
  } catch (e) { console.error('notify:', e.message); }
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return fail(res, 405, 'Method not allowed');
  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const auth = verify((req.headers.authorization || '').replace(/^Bearer\s+/i, ''));
  try {
    switch (b.action) {
      // ---------- clients ----------
      case 'login': {
        const code = normCode(b.code);
        const [c] = code ? await db.select('clients', { code }) : [];
        if (!c || !c.active) { await wait(500); return fail(res, 401, 'That code was not recognized. Please check it and try again.'); }
        await db.update('clients', { id: c.id }, { last_seen: new Date().toISOString() });
        return res.json({ ok: true, name: c.name, token: sign({ role: 'client', cid: c.id }, 365) });
      }
      case 'library': {
        if (auth?.role !== 'client') return fail(res, 401, 'Please enter your code again.');
        const [c] = await db.select('clients', { id: auth.cid });
        if (!c || !c.active) return fail(res, 401, 'This code is no longer active.');
        const links = await db.select('client_programs', { client_id: c.id });
        const ids = new Set(links.map(l => l.program_id));
        const programs = (await db.select('programs', {}, 'sort')).filter(p => ids.has(p.id));
        const items = (await db.select('items', {}, 'sort')).filter(i => ids.has(i.program_id));
        const prog = Object.fromEntries((await db.select('progress', { client_id: c.id })).map(p => [p.item_id, p]));
        return res.json({
          ok: true, name: c.name,
          programs: programs.map(p => ({
            id: p.id, title: p.title, description: p.description,
            items: items.filter(i => i.program_id === p.id).map(i => ({
              id: i.id, kind: i.kind, title: i.title, body: i.body, section: i.section || '', lesson: i.lesson || '', url: i.kind === 'file' ? '' : i.url,
              hasFile: i.kind === 'file' || (!!i.file_path), done: !!prog[i.id]?.done_at
            }))
          }))
        });
      }
      case 'open': {
        if (auth?.role !== 'client') return fail(res, 401, 'Please enter your code again.');
        const [i] = await db.select('items', { id: b.item });
        if (!i) return fail(res, 404, 'Not found');
        const mine = (await db.select('client_programs', { client_id: auth.cid })).some(l => l.program_id === i.program_id);
        if (!mine) return fail(res, 403, 'Not available');
        const [ex] = await db.select('progress', { client_id: auth.cid, item_id: i.id });
        await db.upsert('progress', { client_id: auth.cid, item_id: i.id, opened_at: ex?.opened_at || new Date().toISOString(), done_at: ex?.done_at || null }, 'client_id,item_id');
        const url = i.file_path ? (/^files\//.test(i.file_path) ? '/' + i.file_path : await signedDownload(i.file_path)) : i.url;
        return res.json({ ok: true, url });
      }
      case 'done': {
        if (auth?.role !== 'client') return fail(res, 401, 'Please enter your code again.');
        const [i] = await db.select('items', { id: b.item });
        if (!i) return fail(res, 404, 'Not found');
        const mine = (await db.select('client_programs', { client_id: auth.cid })).some(l => l.program_id === i.program_id);
        if (!mine) return fail(res, 403, 'Not available');
        const [ex] = await db.select('progress', { client_id: auth.cid, item_id: i.id });
        const now = new Date().toISOString();
        await db.upsert('progress', { client_id: auth.cid, item_id: i.id, opened_at: ex?.opened_at || now, done_at: b.done ? now : null }, 'client_id,item_id');
        return res.json({ ok: true });
      }

      // ---------- worksheet answers (the client's own) ----------
      case 'ws_get': case 'ws_all': case 'ws_save': {
        if (auth?.role !== 'client') return fail(res, 401, 'Please enter your code again.');
        const [c] = await db.select('clients', { id: auth.cid });
        if (!c || !c.active) return fail(res, 401, 'This code is no longer active.');
        if (b.action === 'ws_all') {
          const rows = await db.select('worksheet_answers', { client_id: c.id });
          return res.json({ ok: true, answers: Object.fromEntries(rows.map(x => [x.worksheet_id, x.answers])) });
        }
        const w = String(b.w || ''); if (!/^[\w-]{1,60}$/.test(w)) return fail(res, 400, 'Unknown worksheet.');
        const [ex] = await db.select('worksheet_answers', { client_id: c.id, worksheet_id: w });
        if (b.action === 'ws_get') return res.json({ ok: true, answers: ex ? ex.answers : null });
        const answers = cleanAnswers(b.answers); if (!answers) return fail(res, 400, 'Those answers could not be saved.');
        const done = !!answers.__done;
        await db.upsert('worksheet_answers', { client_id: c.id, worksheet_id: w, answers, done, updated_at: new Date().toISOString() }, 'client_id,worksheet_id');
        if (done && !ex?.done) await notifyFinished(c.name, w);
        return res.json({ ok: true });
      }

      // worksheets Thomas has built: public, so the worksheet page and the library can show them
      case 'ws_defs': {
        const rows = await db.select('custom_worksheets', {});
        return res.json({ ok: true, defs: Object.fromEntries(rows.map(r => [r.id, r.def])) });
      }

      // ---------- Thomas ----------
      case 'admin_login': {
        const pw = process.env.MEMBERS_ADMIN_PASSWORD || (DEMO ? 'demo' : '');
        if (!pw || !safeEqual(b.password || '', pw)) { await wait(700); return fail(res, 401, 'That password is not right.'); }
        return res.json({ ok: true, token: sign({ role: 'admin' }, 30) });
      }
    }
    if (auth?.role !== 'admin') return fail(res, 401, 'Please sign in.');
    switch (b.action) {
      case 'overview': {
        const [programs, items, clients, links, progress] = await Promise.all([
          db.select('programs', {}, 'sort'), db.select('items', {}, 'sort'), db.select('clients', {}),
          db.select('client_programs', {}), db.select('progress', {})
        ]);
        return res.json({
          ok: true, programs, items,
          clients: clients.map(c => {
            const pids = links.filter(l => l.client_id === c.id).map(l => l.program_id);
            const mine = items.filter(i => pids.includes(i.program_id));
            const pr = progress.filter(p => p.client_id === c.id);
            const times = [c.last_seen, ...pr.flatMap(p => [p.opened_at, p.done_at])].filter(Boolean).sort();
            return {
              ...c, program_ids: pids, total: mine.length, done: mine.filter(i => pr.some(p => p.item_id === i.id && p.done_at)).length,
              last_active: times[times.length - 1] || null,
              status: Object.fromEntries(pr.map(p => [p.item_id, { opened: !!p.opened_at, done: !!p.done_at, at: p.done_at || p.opened_at }]))
            };
          })
        });
      }
      case 'ws_overview': {
        const [rows, clients] = await Promise.all([db.select('worksheet_answers', {}), db.select('clients', {})]);
        const nm = Object.fromEntries(clients.map(c => [c.id, c.name]));
        return res.json({ ok: true, rows: rows.map(x => ({ client_id: x.client_id, client: nm[x.client_id] || 'Unknown', worksheet_id: x.worksheet_id, done: !!x.done, updated_at: x.updated_at, answered: answered(x.answers) }))
          .sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at))) });
      }
      case 'ws_view': {
        const [x] = await db.select('worksheet_answers', { client_id: b.client_id, worksheet_id: String(b.w || '') });
        return res.json({ ok: true, answers: x ? x.answers : null, updated_at: x?.updated_at || null });
      }
      case 'wsdef_save': {
        const def = cleanDef(b.def); if (!def) return fail(res, 400, 'Please give the worksheet a title and at least one question.');
        let id = String(b.id || ''); if (!/^[\w-]{1,60}$/.test(id)) id = 'c-' + slug(def.title) + '-' + Math.random().toString(36).slice(2, 6);
        await db.upsert('custom_worksheets', { id, def, updated_at: new Date().toISOString() }, 'id');
        return res.json({ ok: true, id, def });
      }
      case 'wsdef_delete': {
        const id = String(b.id || ''); if (!/^[\w-]{1,60}$/.test(id)) return fail(res, 400, 'That worksheet cannot be removed here.');
        await db.remove('custom_worksheets', { id });
        return res.json({ ok: true });
      }
      case 'save_program': {
        const title = str(b.title, 160); if (!title) return fail(res, 400, 'Please give the program a name.');
        const row = { title, description: str(b.description, 2000) };
        if (b.id) { await db.update('programs', { id: b.id }, row); return res.json({ ok: true, id: b.id }); }
        const all = await db.select('programs', {});
        const p = await db.insert('programs', { ...row, sort: all.length ? Math.max(...all.map(x => x.sort)) + 1 : 1 });
        return res.json({ ok: true, id: p.id });
      }
      case 'delete_program': {
        const its = await db.select('items', { program_id: b.id });
        for (const i of its) await removeFile(i.file_path);
        await db.remove('items', { program_id: b.id }); await db.remove('client_programs', { program_id: b.id });
        await db.remove('programs', { id: b.id }); return res.json({ ok: true });
      }
      case 'save_item': {
        const kind = KINDS.includes(b.kind) ? b.kind : null; const title = str(b.title, 200);
        if (!kind || !title) return fail(res, 400, 'Please choose a type and give it a title.');
        const row = { kind, title, body: str(b.body, 6000), url: str(b.url, 600), file_path: str(b.file_path, 300), section: str(b.section, 120), lesson: str(b.lesson, 160) };
        if (kind === 'video' || kind === 'link') { if (!/^https?:\/\//i.test(row.url) && !(kind === 'link' && /^worksheet\.html\?w=[\w-]+$/.test(row.url))) return fail(res, 400, 'Please paste a full link starting with https://'); }
        if (b.id) { await db.update('items', { id: b.id }, row); return res.json({ ok: true, id: b.id }); }
        const sib = await db.select('items', { program_id: b.program_id });
        const it = await db.insert('items', { ...row, program_id: b.program_id, sort: sib.length ? Math.max(...sib.map(x => x.sort)) + 1 : 1 });
        return res.json({ ok: true, id: it.id });
      }
      case 'delete_item': {
        const [i] = await db.select('items', { id: b.id }); if (i) await removeFile(i.file_path);
        await db.remove('progress', { item_id: b.id }); await db.remove('items', { id: b.id }); return res.json({ ok: true });
      }
      case 'reorder': {
        const table = b.table === 'programs' ? 'programs' : 'items';
        const ids = Array.isArray(b.ids) ? b.ids : [];
        for (let n = 0; n < ids.length; n++) await db.update(table, { id: ids[n] }, { sort: n + 1 });
        return res.json({ ok: true });
      }
      case 'upload_url': return res.json({ ok: true, ...(await signedUpload(b.filename)) });
      case 'save_client': {
        const name = str(b.name, 160); if (!name) return fail(res, 400, 'Please add a name.');
        const row = { name, note: str(b.note, 1000), active: b.active !== false };
        if (b.email !== undefined) {
          // A couple can have two addresses, typed with a comma between them.
          const list = emailList(str(b.email, 400));
          if (list.length > 2) return fail(res, 400, 'Use no more than two email addresses.');
          if (list.some(a => !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(a))) return fail(res, 400, 'Please check the email address. For two, put a comma between them.');
          row.email = list.join(', ');
        }
        let id = b.id, code;
        if (id) await db.update('clients', { id }, row);
        else { code = await newCode(); const c = await db.insert('clients', { ...row, code }); id = c.id; }
        if (Array.isArray(b.program_ids)) {
          await db.remove('client_programs', { client_id: id });
          for (const pid of b.program_ids) await db.insert('client_programs', { client_id: id, program_id: pid });
        }
        return res.json({ ok: true, id, code });
      }
      case 'send_welcome': {
        const [c] = await db.select('clients', { id: b.id });
        if (!c) return fail(res, 404, 'That client could not be found.');
        if (!c.email) return fail(res, 400, 'Add an email address for this client first.');
        if (!c.active) return fail(res, 400, 'Turn their access on before sending.');
        const [programs, links] = await Promise.all([db.select('programs', {}, 'sort'), db.select('client_programs', { client_id: c.id })]);
        const names = programs.filter(p => links.some(l => l.program_id === p.id)).map(p => p.title.trim());
        if (!names.length) return fail(res, 400, 'Give them a program before sending.');
        try { await sendWelcome(c.email, { name: c.name, code: c.code, programs: names, url: libraryUrl(req) }); }
        catch (e) { console.error('welcome email', e.message); return fail(res, 502, e.message); }
        await db.update('clients', { id: c.id }, { welcome_sent_at: new Date().toISOString() });
        return res.json({ ok: true });
      }
      case 'regen_code': {
        const code = await newCode(); await db.update('clients', { id: b.id }, { code }); return res.json({ ok: true, code });
      }
      case 'delete_client': {
        await db.remove('progress', { client_id: b.id }); await db.remove('worksheet_answers', { client_id: b.id }); await db.remove('client_programs', { client_id: b.id });
        await db.remove('clients', { id: b.id }); return res.json({ ok: true });
      }
      default: return fail(res, 400, 'Unknown action');
    }
  } catch (e) {
    console.error('members:', e.message);
    return fail(res, 500, 'Something went wrong on our side. Please try again.');
  }
}
