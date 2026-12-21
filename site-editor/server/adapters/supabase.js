// Supabase implementation of the storage adapter. This file is the only place
// that knows about Supabase; moving to Cloudflare means writing one more
// adapter with the same methods.
//
// Adapter contract (all methods async):
//   getSite(siteId) -> { id, name, accessCodeHash, editingEnabled, sessionEpoch } | null
//   ensureSite(siteId, name)
//   setAccessCodeHash(siteId, hash)         // also invalidates every session
//   setEditingEnabled(siteId, enabled)
//   getPublished(siteId, page) -> { versionNo, data, createdAt } | null
//   getDraft(siteId, page) -> { data, updatedAt } | null
//   saveDraft(siteId, page, data)
//   publish(siteId, page, data, { note, by }) -> versionNo   // keeps newest 20
//   listVersions(siteId, page) -> [{ versionNo, createdAt, note, createdBy }]
//   restore(siteId, page, versionNo, { by }) -> versionNo
//   recordLogin(siteId, ipHash, succeeded)
//   countRecentFailures(siteId, ipHash, sinceMs) -> { byIp, bySite }
//   signUpload(siteId, path) -> { signedUrl, token, path, publicUrl }
//   mediaBaseUrl(siteId) -> string          // prefix every uploaded image URL must start with

import { createClient } from '@supabase/supabase-js';

const BUCKET = 'site-media';

function check({ data, error }) {
  if (error) throw new Error(error.message);
  return data;
}

export function createSupabaseAdapter({ url, serviceKey }) {
  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  return {
    async getSite(siteId) {
      const row = check(await db.from('editor_sites').select('*').eq('id', siteId).maybeSingle());
      return row
        ? {
            id: row.id,
            name: row.name,
            accessCodeHash: row.access_code_hash,
            editingEnabled: row.editing_enabled,
            sessionEpoch: row.session_epoch,
          }
        : null;
    },

    async ensureSite(siteId, name) {
      check(await db.from('editor_sites').upsert({ id: siteId, name }, { onConflict: 'id', ignoreDuplicates: true }));
    },

    async setAccessCodeHash(siteId, hash) {
      const site = await this.getSite(siteId);
      if (!site) throw new Error(`site "${siteId}" does not exist; run the seed script first`);
      check(
        await db
          .from('editor_sites')
          .update({ access_code_hash: hash, session_epoch: site.sessionEpoch + 1, updated_at: new Date().toISOString() })
          .eq('id', siteId)
      );
    },

    async setEditingEnabled(siteId, enabled) {
      const site = await this.getSite(siteId);
      if (!site) throw new Error(`site "${siteId}" does not exist`);
      check(
        await db
          .from('editor_sites')
          .update({ editing_enabled: enabled, session_epoch: site.sessionEpoch + 1, updated_at: new Date().toISOString() })
          .eq('id', siteId)
      );
    },

    async getPublished(siteId, page) {
      const row = check(
        await db
          .from('editor_versions')
          .select('version_no, data, created_at')
          .eq('site_id', siteId)
          .eq('page', page)
          .order('version_no', { ascending: false })
          .limit(1)
          .maybeSingle()
      );
      return row ? { versionNo: row.version_no, data: row.data, createdAt: row.created_at } : null;
    },

    async getDraft(siteId, page) {
      const row = check(
        await db.from('editor_drafts').select('data, updated_at').eq('site_id', siteId).eq('page', page).maybeSingle()
      );
      return row ? { data: row.data, updatedAt: row.updated_at } : null;
    },

    async saveDraft(siteId, page, data) {
      check(
        await db
          .from('editor_drafts')
          .upsert({ site_id: siteId, page, data, updated_at: new Date().toISOString() }, { onConflict: 'site_id,page' })
      );
    },

    async publish(siteId, page, data, { note = null, by = null } = {}) {
      return check(await db.rpc('editor_publish', { p_site: siteId, p_page: page, p_data: data, p_note: note, p_by: by }));
    },

    async listVersions(siteId, page) {
      const rows = check(
        await db
          .from('editor_versions')
          .select('version_no, created_at, note, created_by')
          .eq('site_id', siteId)
          .eq('page', page)
          .order('version_no', { ascending: false })
          .limit(20)
      );
      return rows.map((r) => ({ versionNo: r.version_no, createdAt: r.created_at, note: r.note, createdBy: r.created_by }));
    },

    async restore(siteId, page, versionNo, { by = null } = {}) {
      return check(await db.rpc('editor_restore', { p_site: siteId, p_page: page, p_version_no: versionNo, p_by: by }));
    },

    async recordLogin(siteId, ipHash, succeeded) {
      check(await db.from('editor_login_attempts').insert({ site_id: siteId, ip_hash: ipHash, succeeded }));
    },

    async countRecentFailures(siteId, ipHash, sinceMs) {
      const since = new Date(Date.now() - sinceMs).toISOString();
      const count = async (extra) => {
        let q = db
          .from('editor_login_attempts')
          .select('id', { count: 'exact', head: true })
          .eq('site_id', siteId)
          .eq('succeeded', false)
          .gte('created_at', since);
        if (extra) q = q.eq('ip_hash', ipHash);
        const { count: n, error } = await q;
        if (error) throw new Error(error.message);
        return n ?? 0;
      };
      return { byIp: await count(true), bySite: await count(false) };
    },

    async signUpload(siteId, path) {
      const signed = check(await db.storage.from(BUCKET).createSignedUploadUrl(path));
      const publicUrl = db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      return { signedUrl: signed.signedUrl, token: signed.token, path, publicUrl, format: 'form' };
    },

    mediaBaseUrl(siteId) {
      return `${url.replace(/\/$/, '')}/storage/v1/object/public/${BUCKET}/${siteId}/`;
    },
  };
}
