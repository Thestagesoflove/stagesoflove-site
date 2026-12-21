// File-backed adapter for local development and automated tests only.
// It refuses to run in production, because serverless functions do not share
// memory or disk between requests. Same contract as the Supabase adapter.

import fs from 'node:fs';
import path from 'node:path';

export function createMemoryAdapter({ dir = '.editor-dev' } = {}) {
  if (process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production') {
    throw new Error('The memory adapter is for local development only.');
  }

  const dataFile = path.resolve(dir, 'data.json');
  const mediaDir = path.resolve(dir, 'media');
  let db = { sites: {}, drafts: {}, versions: {}, attempts: [] };

  try {
    db = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  } catch {
    /* first run */
  }

  const persist = () => {
    fs.mkdirSync(path.dirname(dataFile), { recursive: true });
    fs.writeFileSync(dataFile, JSON.stringify(db));
  };
  const key = (siteId, page) => `${siteId}:${page}`;
  const clone = (v) => JSON.parse(JSON.stringify(v));

  const adapter = {
    dev: {
      mediaDir,
      saveMedia(relPath, buffer) {
        const target = path.join(mediaDir, relPath);
        if (!target.startsWith(mediaDir)) throw new Error('bad path');
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, buffer);
      },
    },

    async getSite(siteId) {
      const s = db.sites[siteId];
      return s ? clone(s) : null;
    },
    async ensureSite(siteId, name) {
      db.sites[siteId] ??= { id: siteId, name, accessCodeHash: null, editingEnabled: true, sessionEpoch: 1 };
      persist();
    },
    async setAccessCodeHash(siteId, hash) {
      const s = db.sites[siteId];
      if (!s) throw new Error(`site "${siteId}" does not exist; run the seed script first`);
      s.accessCodeHash = hash;
      s.sessionEpoch += 1;
      persist();
    },
    async setEditingEnabled(siteId, enabled) {
      const s = db.sites[siteId];
      if (!s) throw new Error(`site "${siteId}" does not exist`);
      s.editingEnabled = enabled;
      s.sessionEpoch += 1;
      persist();
    },

    async getPublished(siteId, page) {
      const list = db.versions[key(siteId, page)] ?? [];
      const latest = list[list.length - 1];
      return latest ? clone({ versionNo: latest.versionNo, data: latest.data, createdAt: latest.createdAt }) : null;
    },
    async getDraft(siteId, page) {
      const d = db.drafts[key(siteId, page)];
      return d ? clone(d) : null;
    },
    async saveDraft(siteId, page, data) {
      db.drafts[key(siteId, page)] = { data: clone(data), updatedAt: new Date().toISOString() };
      persist();
    },
    async publish(siteId, page, data, { note = null, by = null } = {}) {
      const k = key(siteId, page);
      const list = (db.versions[k] ??= []);
      const versionNo = (list[list.length - 1]?.versionNo ?? 0) + 1;
      list.push({ versionNo, data: clone(data), note, createdBy: by, createdAt: new Date().toISOString() });
      db.versions[k] = list.slice(-20);
      db.drafts[k] = { data: clone(data), updatedAt: new Date().toISOString() };
      persist();
      return versionNo;
    },
    async listVersions(siteId, page) {
      const list = db.versions[key(siteId, page)] ?? [];
      return clone(
        [...list].reverse().map(({ versionNo, createdAt, note, createdBy }) => ({ versionNo, createdAt, note, createdBy }))
      );
    },
    async restore(siteId, page, versionNo, { by = null } = {}) {
      const found = (db.versions[key(siteId, page)] ?? []).find((v) => v.versionNo === versionNo);
      if (!found) throw new Error(`version ${versionNo} not found`);
      return this.publish(siteId, page, found.data, { note: `Restored version ${versionNo}`, by });
    },

    async recordLogin(siteId, ipHash, succeeded) {
      db.attempts.push({ siteId, ipHash, succeeded, at: Date.now() });
      db.attempts = db.attempts.slice(-500);
      persist();
    },
    async countRecentFailures(siteId, ipHash, sinceMs) {
      const since = Date.now() - sinceMs;
      const recent = db.attempts.filter((a) => a.siteId === siteId && !a.succeeded && a.at >= since);
      return { byIp: recent.filter((a) => a.ipHash === ipHash).length, bySite: recent.length };
    },

    async signUpload(siteId, relPath) {
      return {
        signedUrl: `/api/editor/dev-upload?path=${encodeURIComponent(relPath)}`,
        token: 'dev',
        path: relPath,
        publicUrl: `/dev-media/${relPath}`,
        format: 'raw',
      };
    },
    mediaBaseUrl() {
      return '/dev-media/';
    },
  };

  // The dev server and the admin scripts are separate processes sharing one
  // file, so re-read it whenever it changes on disk.
  let loadedAt = 0;
  const sync = () => {
    try {
      const modified = fs.statSync(dataFile).mtimeMs;
      if (modified !== loadedAt) {
        db = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
        loadedAt = modified;
      }
    } catch {
      /* no file yet */
    }
  };
  for (const [name, fn] of Object.entries(adapter)) {
    if (typeof fn !== 'function') continue;
    adapter[name] = (...args) => {
      sync();
      const result = fn.apply(adapter, args);
      try {
        loadedAt = fs.statSync(dataFile).mtimeMs;
      } catch {
        /* nothing persisted yet */
      }
      return result;
    };
  }

  return adapter;
}
