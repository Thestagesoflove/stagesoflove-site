// The editor API. Framework-agnostic: takes Node-style (req, res), so it runs as
// a Vercel Function today and can be wrapped for another host later.

import {
  verifyCode,
  hashCode,
  hashPassword,
  isStarterHash,
  checkNewPassword,
  createSession,
  readSession,
  parseCookies,
  sessionCookie,
  sameOrigin,
  hashIp,
  SESSION_COOKIE,
} from './auth.js';
import { validatePage } from '../shared/validate.js';
import { sanitize } from './sanitize.js';

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES_PER_IP = 5;
const MAX_FAILURES_PER_SITE = 30;
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
const MAX_PDF_BYTES = 25 * 1024 * 1024;

function send(res, status, body, headers = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      try {
        return JSON.parse(req.body);
      } catch {
        return {};
      }
    }
    return req.body;
  }
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
  } catch {
    return {};
  }
}

const routeOf = (req) => new URL(req.url, 'http://x').pathname.replace(/^\/api\/editor\/?/, '').replace(/\/$/, '');
const queryOf = (req) => Object.fromEntries(new URL(req.url, 'http://x').searchParams);

// config:  { siteId, siteName, pages: ['home'] }
// schema:  { registry, pageDefaults }
// env:     { sessionSecret }
export function createEditorHandler({ config, adapter, schema, env }) {
  const { registry, pageDefaults } = schema;

  const deps = () => ({ sanitize, mediaBaseUrl: adapter.mediaBaseUrl(config.siteId) });
  const knownPage = (page) => config.pages.includes(page) && pageDefaults[page];

  async function currentSession(req) {
    const token = parseCookies(req.headers.cookie)[SESSION_COOKIE];
    if (!token) return null;
    const session = await readSession(token, env.sessionSecret);
    if (!session || session.siteId !== config.siteId) return null;
    const site = await adapter.getSite(config.siteId);
    if (!site || !site.editingEnabled || site.sessionEpoch !== session.epoch) return null;
    return { site };
  }

  async function login(req, res) {
    const { code } = await readBody(req);
    const ipHash = await hashIp(req, env.sessionSecret);

    const failures = await adapter.countRecentFailures(config.siteId, ipHash, LOGIN_WINDOW_MS);
    if (failures.byIp >= MAX_FAILURES_PER_IP || failures.bySite >= MAX_FAILURES_PER_SITE) {
      return send(res, 429, { error: 'Too many attempts. Please wait 15 minutes and try again.' });
    }

    const site = await adapter.getSite(config.siteId);
    // Always do the hashing work so timing does not reveal whether a code is set.
    const ok = verifyCode(code, site?.accessCodeHash ?? hashCode('not-a-real-code'));
    const valid = Boolean(site?.accessCodeHash) && ok;

    await adapter.recordLogin(config.siteId, ipHash, valid);

    if (!valid) return send(res, 401, { error: "That code didn't work. Check it and try again." });
    if (!site.editingEnabled) {
      return send(res, 403, { error: 'Editing is turned off for this site right now. Please contact Creatively We Design.' });
    }

    const token = await createSession({ siteId: config.siteId, epoch: site.sessionEpoch }, env.sessionSecret);
    return send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(req, token) });
  }

  const mustChange = (site) => Boolean(env.requireOwnCode) && isStarterHash(site.accessCodeHash);

  // The client chooses their own password. Needs the current one, so a left-open browser cannot change it.
  async function changeCode(req, res, session) {
    const { current, next } = await readBody(req);
    const ipHash = await hashIp(req, env.sessionSecret);
    const failures = await adapter.countRecentFailures(config.siteId, ipHash, LOGIN_WINDOW_MS);
    if (failures.byIp >= MAX_FAILURES_PER_IP || failures.bySite >= MAX_FAILURES_PER_SITE) {
      return send(res, 429, { error: 'Too many attempts. Please wait 15 minutes and try again.' });
    }
    const valid = verifyCode(current, session.site.accessCodeHash);
    await adapter.recordLogin(config.siteId, ipHash, valid);
    if (!valid) return send(res, 401, { error: 'Your current code or password is not right. Please check it and try again.' });

    const problem = checkNewPassword(next, current);
    if (problem) return send(res, 400, { error: problem });

    await adapter.setAccessCodeHash(config.siteId, hashPassword(next));
    const site = await adapter.getSite(config.siteId);
    const token = await createSession({ siteId: config.siteId, epoch: site.sessionEpoch }, env.sessionSecret);
    return send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(req, token) });
  }

  async function getDraft(res, query) {
    if (!knownPage(query.page)) return send(res, 404, { error: 'Unknown page' });
    const [draft, published] = await Promise.all([
      adapter.getDraft(config.siteId, query.page),
      adapter.getPublished(config.siteId, query.page),
    ]);
    const base = pageDefaults[query.page];
    const page = draft?.data ?? published?.data ?? base;
    const unpublished =
      Boolean(draft) && JSON.stringify(draft.data) !== JSON.stringify(published?.data ?? base);
    // A page saved before a section gained new pieces shows the site's own values for them.
    const filled = { ...page, blocks: (page?.blocks ?? []).map((b) => ({ ...b, data: { ...registry[b.type]?.defaults, ...b.data } })) };
    return send(res, 200, {
      page: filled,
      source: draft ? 'draft' : published ? 'published' : 'default',
      publishedVersion: published?.versionNo ?? 0,
      unpublished,
    });
  }

  async function saveDraft(res, body) {
    if (!knownPage(body.page)) return send(res, 404, { error: 'Unknown page' });
    const { page, errors } = validatePage(body.data, registry, deps(), 'draft', pageDefaults[body.page]);
    if (errors.length) return send(res, 400, { error: errors[0], errors });
    await adapter.saveDraft(config.siteId, body.page, page);
    return send(res, 200, { page, savedAt: new Date().toISOString() });
  }

  async function publish(res, body) {
    if (!knownPage(body.page)) return send(res, 404, { error: 'Unknown page' });
    const source = body.data ?? (await adapter.getDraft(config.siteId, body.page))?.data;
    if (!source) return send(res, 400, { error: 'There is nothing to publish yet.' });
    const { page, errors } = validatePage(source, registry, deps(), 'publish', pageDefaults[body.page]);
    if (errors.length) return send(res, 422, { error: errors[0], errors });
    const versionNo = await adapter.publish(config.siteId, body.page, page, { note: body.note ?? null, by: 'client' });
    return send(res, 200, { versionNo, page });
  }

  async function uploadUrl(res, body) {
    const pdf = body.contentType === 'application/pdf';
    if (!pdf && body.contentType !== 'image/webp') return send(res, 400, { error: 'Images must be converted to WebP first.' });
    const size = Number(body.size);
    if (!Number.isFinite(size) || size <= 0 || size > (pdf ? MAX_PDF_BYTES : MAX_UPLOAD_BYTES)) {
      return send(res, 400, { error: pdf ? 'That PDF is over 25 MB. Please try a smaller one.' : 'That image is too large. Please try a smaller one.' });
    }
    const year = new Date().getFullYear();
    const id = globalThis.crypto.randomUUID();
    const relPath = `${config.siteId}/${year}/${id}.${pdf ? 'pdf' : 'webp'}`;
    return send(res, 200, await adapter.signUpload(config.siteId, relPath));
  }

  // Local development only (memory adapter): receives the upload the signed URL would.
  async function devUpload(req, res, query) {
    if (!adapter.dev) return send(res, 404, { error: 'Not found' });
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const buffer = Buffer.concat(chunks);
    if (buffer.length > MAX_PDF_BYTES) return send(res, 413, { error: 'Too large' });
    const rel = String(query.path ?? '');
    if (!rel.startsWith(`${config.siteId}/`) || !/\.(webp|pdf)$/.test(rel) || rel.includes('..')) {
      return send(res, 400, { error: 'Bad path' });
    }
    adapter.dev.saveMedia(rel, buffer);
    return send(res, 200, { ok: true });
  }

  return async function handler(req, res) {
    try {
      const route = routeOf(req);
      const query = queryOf(req);

      if (route === 'login' && req.method === 'POST') {
        if (!sameOrigin(req)) return send(res, 403, { error: 'Forbidden' });
        return await login(req, res);
      }

      if (route === 'session' && req.method === 'GET') {
        const session = await currentSession(req);
        return send(
          res,
          200,
          session
            ? {
                authenticated: true,
                siteId: config.siteId,
                siteName: session.site.name,
                mediaBaseUrl: adapter.mediaBaseUrl(config.siteId),
                mustChange: mustChange(session.site),
              }
            : { authenticated: false }
        );
      }

      if (route === 'logout' && req.method === 'POST') {
        if (!sameOrigin(req)) return send(res, 403, { error: 'Forbidden' });
        return send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(req, null) });
      }

      const session = await currentSession(req);
      if (!session) return send(res, 401, { error: 'Please sign in again.' });
      if (req.method !== 'GET' && !sameOrigin(req)) return send(res, 403, { error: 'Forbidden' });

      if (route === 'change-code' && req.method === 'POST') return await changeCode(req, res, session);
      if (mustChange(session.site)) {
        return send(res, 403, { error: 'Please choose your own password before editing.', mustChange: true });
      }

      if (route === 'draft' && req.method === 'GET') return await getDraft(res, query);
      if (route === 'draft' && req.method === 'PUT') return await saveDraft(res, await readBody(req));
      if (route === 'publish' && req.method === 'POST') return await publish(res, await readBody(req));
      if (route === 'upload-url' && req.method === 'POST') return await uploadUrl(res, await readBody(req));
      if (route === 'dev-upload' && req.method === 'PUT') return await devUpload(req, res, query);

      if (route === 'versions' && req.method === 'GET') {
        if (!knownPage(query.page)) return send(res, 404, { error: 'Unknown page' });
        return send(res, 200, { versions: await adapter.listVersions(config.siteId, query.page) });
      }

      if (route === 'restore' && req.method === 'POST') {
        const body = await readBody(req);
        if (!knownPage(body.page)) return send(res, 404, { error: 'Unknown page' });
        const versionNo = await adapter.restore(config.siteId, body.page, Number(body.versionNo), { by: 'client' });
        const published = await adapter.getPublished(config.siteId, body.page);
        return send(res, 200, { versionNo, page: published?.data });
      }

      return send(res, 404, { error: 'Not found' });
    } catch (err) {
      console.error('editor api error', err);
      return send(res, 500, { error: 'Something went wrong on our side. Please try again.' });
    }
  };
}

// Public, cacheable read of the published page. No session needed.
export function createContentHandler({ config, adapter, schema }) {
  return async function content(req, res) {
    try {
      const { page } = Object.fromEntries(new URL(req.url, 'http://x').searchParams);
      if (req.method !== 'GET' || !config.pages.includes(page) || !schema.pageDefaults[page]) {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        return res.end(JSON.stringify({ page: null }));
      }
      const published = await adapter.getPublished(config.siteId, page);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=300');
      return res.end(
        JSON.stringify({
          page: published?.data ?? null,
          version: published?.versionNo ?? 0,
          mediaBaseUrl: adapter.mediaBaseUrl(config.siteId),
        })
      );
    } catch (err) {
      console.error('content api error', err);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      return res.end(JSON.stringify({ page: null }));
    }
  };
}
