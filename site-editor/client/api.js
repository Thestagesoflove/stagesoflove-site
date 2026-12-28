// Thin client for the editor API. The session cookie is httpOnly, so the
// browser never sees or stores the access code or any token.

async function request(method, path, body) {
  const res = await fetch(`/api/editor/${path}`, {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* empty or non-JSON response */
  }
  return { ok: res.ok, status: res.status, json: json ?? {} };
}

export const api = {
  session: () => request('GET', 'session'),
  login: (code) => request('POST', 'login', { code }),
  logout: () => request('POST', 'logout', {}),
  changeCode: (current, next) => request('POST', 'change-code', { current, next }),
  getDraft: (page) => request('GET', `draft?page=${encodeURIComponent(page)}`),
  saveDraft: (page, data) => request('PUT', 'draft', { page, data }),
  publish: (page, data) => request('POST', 'publish', { page, data }),
  versions: (page) => request('GET', `versions?page=${encodeURIComponent(page)}`),
  restore: (page, versionNo) => request('POST', 'restore', { page, versionNo }),
  uploadUrl: (contentType, size) => request('POST', 'upload-url', { contentType, size }),
};

// Sends the already-compressed WebP to the signed URL the server issued.
export async function uploadToSignedUrl(upload, blob) {
  let init;
  if (upload.format === 'raw') {
    init = { method: 'PUT', credentials: 'same-origin', headers: { 'Content-Type': blob.type || 'image/webp' }, body: blob };
  } else {
    const form = new FormData();
    form.append('cacheControl', '31536000');
    form.append('', blob);
    init = { method: 'PUT', headers: { 'x-upsert': 'false' }, body: form };
  }
  const res = await fetch(upload.signedUrl, init);
  if (!res.ok) throw new Error('The upload did not go through. Please try again.');
}
