// Shared helpers for The Stages of Love members area.
// Env: SUPABASE_URL, SUPABASE_SERVICE_KEY (server only), MEMBERS_SECRET (signs login tokens),
//      MEMBERS_ADMIN_PASSWORD (Thomas's admin password), QUIZ_ALLOWED_ORIGIN (the site allowed to call the API).
// MEMBERS_DEMO=1 runs everything in memory with sample data, for local testing only.
import crypto from 'node:crypto';

const env = k => process.env[k];
export const DEMO = env('MEMBERS_DEMO') === '1';
const BUCKET = 'members-files';

export function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', env('QUIZ_ALLOWED_ORIGIN') || '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

// ---- signed tokens (no accounts: a code or the admin password buys a signed token) ----
const secret = () => env('MEMBERS_SECRET') || (DEMO ? 'demo-secret' : '');
const b64 = s => Buffer.from(s).toString('base64url');
const mac = body => crypto.createHmac('sha256', secret()).update(body).digest('base64url');
export function sign(payload, days) {
  const body = b64(JSON.stringify({ ...payload, exp: Date.now() + days * 864e5 }));
  return body + '.' + mac(body);
}
export function verify(token) {
  if (!token || !secret()) return null;
  const [body, sig] = String(token).split('.');
  if (!body || !sig) return null;
  const good = mac(body);
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  try { const p = JSON.parse(Buffer.from(body, 'base64url').toString()); return p.exp > Date.now() ? p : null; } catch { return null; }
}
export const safeEqual = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

// ---- store: Supabase over REST, or memory in demo mode ----
const mem = { programs: [], items: [], clients: [], client_programs: [], progress: [], worksheet_answers: [], custom_worksheets: [] };
let seeded = false;
function seedDemo() {
  if (seeded) return; seeded = true;
  const id = () => crypto.randomUUID(), now = new Date().toISOString();
  const tune = { id: id(), title: 'The Couples Tune Up', description: 'Short video lessons for the two of you. Start with the introduction.', sort: 1, created_at: now };
  const pfl = { id: id(), title: 'Partners for Life', description: 'Have a binder ready. Print the workbook and the assignment, one of each per person. Watch the webinar together, then book your private one-on-one session.', sort: 2, created_at: now };
  const ref = { id: id(), title: 'Relationship ReFresh', description: 'Chapters will be added here.', sort: 3, created_at: now };
  mem.programs.push(tune, pfl, ref);
  const v = (p, title, url, sort) => mem.items.push({ id: id(), program_id: p.id, kind: 'video', title, body: '', url, file_path: '', sort, created_at: now });
  v(tune, 'Conflict', 'https://www.youtube.com/watch?v=2hJkB-ryD10', 1);
  v(tune, 'Your Superpower', 'https://www.youtube.com/watch?v=nuABnfA7Ubc', 2);
  v(tune, 'The Mirror', 'https://www.youtube.com/watch?v=ZBSy7bf9xDI', 3);
  mem.items.push({ id: id(), program_id: pfl.id, kind: 'text', title: 'Before you begin', body: 'Have a binder available. Print the 24-page workbook, one per person.', url: '', file_path: '', sort: 1, created_at: now });
  mem.items.push({ id: id(), program_id: pfl.id, kind: 'file', title: 'Partners for Life Workbook', body: '', url: '', file_path: 'demo/workbook.pdf', sort: 2, created_at: now });
  const c = { id: id(), name: 'Sample Couple', code: 'HEART-1234', active: true, note: 'Demo client', last_seen: null, created_at: now };
  mem.clients.push(c);
  mem.client_programs.push({ client_id: c.id, program_id: tune.id }, { client_id: c.id, program_id: pfl.id });
}

const match = (row, eq) => Object.entries(eq || {}).every(([k, v]) => row[k] === v);
const sbHeaders = () => ({ apikey: env('SUPABASE_SERVICE_KEY'), Authorization: 'Bearer ' + env('SUPABASE_SERVICE_KEY'), 'Content-Type': 'application/json' });
const qs = (eq, order) => {
  const p = Object.entries(eq || {}).map(([k, v]) => `${k}=eq.${encodeURIComponent(v)}`);
  if (order) p.push(`order=${order}.asc`);
  return p.length ? '?' + p.join('&') : '';
};
async function sb(path, opts = {}) {
  const r = await fetch(env('SUPABASE_URL') + path, { ...opts, headers: { ...sbHeaders(), ...(opts.headers || {}) } });
  const text = await r.text();
  if (!r.ok) throw new Error(`Database error ${r.status}: ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : null;
}

export const db = {
  async select(table, eq, order) {
    if (DEMO) { seedDemo(); let rows = mem[table].filter(r => match(r, eq)); if (order) rows = [...rows].sort((a, b) => (a[order] > b[order]) - (a[order] < b[order])); return rows.map(r => ({ ...r })); }
    return (await sb(`/rest/v1/${table}${qs(eq, order)}`)) || [];
  },
  async insert(table, row) {
    row = { id: table === 'client_programs' || table === 'progress' ? undefined : crypto.randomUUID(), created_at: new Date().toISOString(), ...row };
    if (table === 'client_programs' || table === 'progress') { delete row.id; delete row.created_at; }
    if (DEMO) { seedDemo(); mem[table].push(row); return { ...row }; }
    const out = await sb(`/rest/v1/${table}`, { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(row) });
    return out[0];
  },
  async update(table, eq, patch) {
    if (DEMO) { seedDemo(); mem[table].filter(r => match(r, eq)).forEach(r => Object.assign(r, patch)); return; }
    await sb(`/rest/v1/${table}${qs(eq)}`, { method: 'PATCH', body: JSON.stringify(patch) });
  },
  async remove(table, eq) {
    if (DEMO) { seedDemo(); mem[table] = mem[table].filter(r => !match(r, eq)); return; }
    await sb(`/rest/v1/${table}${qs(eq)}`, { method: 'DELETE' });
  },
  async upsert(table, row, onConflict) {
    if (DEMO) { seedDemo(); const keys = onConflict.split(','); const ex = mem[table].find(r => keys.every(k => r[k] === row[k])); if (ex) Object.assign(ex, row); else mem[table].push({ ...row }); return; }
    await sb(`/rest/v1/${table}?on_conflict=${onConflict}`, { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(row) });
  }
};

// ---- private file storage ----
export async function signedDownload(path) {
  if (DEMO) return '#demo-file-' + encodeURIComponent(path);
  const out = await sb(`/storage/v1/object/sign/${BUCKET}/${path}`, { method: 'POST', body: JSON.stringify({ expiresIn: 3600 }) });
  return env('SUPABASE_URL') + '/storage/v1' + out.signedURL;
}
export async function signedUpload(filename) {
  const clean = String(filename || 'file').replace(/[^\w.\- ]+/g, '_').slice(-120);
  const path = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}-${clean}`;
  if (DEMO) return { path, url: null, demo: true };
  const out = await sb(`/storage/v1/object/upload/sign/${BUCKET}/${path}`, { method: 'POST', body: '{}' });
  return { path, url: env('SUPABASE_URL') + '/storage/v1' + out.url };
}
export async function removeFile(path) {
  if (DEMO || !path) return;
  try { await sb(`/storage/v1/object/${BUCKET}/${path}`, { method: 'DELETE' }); } catch { /* already gone */ }
}

export const normCode = c => String(c || '').toUpperCase().replace(/\s+/g, '').trim();
const WORDS = ['HEART', 'LOVE', 'SPARK', 'TRUST', 'GRACE', 'BLOOM', 'LIGHT', 'JOY', 'HOME', 'PATH'];
export async function newCode() {
  for (let i = 0; i < 30; i++) {
    const c = WORDS[crypto.randomInt(WORDS.length)] + '-' + String(crypto.randomInt(1000, 10000));
    if (!(await db.select('clients', { code: c })).length) return c;
  }
  throw new Error('Could not make a unique code');
}
