import { useEffect, useState } from 'react';
import { validatePage } from '../shared/validate.js';
import { clientSanitize } from './sanitize.js';

const cacheKey = (pageId) => `cwd-editor:published:${pageId}`;

// The header, footer, and sticky button all ask for the same site content at once:
// share one request per page.
const inflight = new Map();
function fetchContent(pageId) {
  if (!inflight.has(pageId)) {
    const request = fetch(`/api/content?page=${encodeURIComponent(pageId)}`)
      .then((res) => {
        const isJson = (res.headers.get('content-type') || '').includes('application/json');
        return res.ok && isJson ? res.json() : null;
      })
      .finally(() => setTimeout(() => inflight.delete(pageId), 5000));
    inflight.set(pageId, request);
  }
  return inflight.get(pageId);
}

function readCache(pageId, registry, defaultsPage) {
  try {
    const raw = localStorage.getItem(cacheKey(pageId));
    if (!raw) return null;
    const { page: cached, mediaBaseUrl } = JSON.parse(raw);
    const { page } = validatePage(cached, registry, { sanitize: clientSanitize, mediaBaseUrl }, 'draft', defaultsPage);
    return page.blocks.length ? page : null;
  } catch {
    return null;
  }
}

// Public page content: the site's built-in defaults render immediately; the
// published version (if any) is fetched in the background and swapped in.
// If the API is missing, slow, or returns anything unusable, visitors simply
// keep the defaults, so the editor can never take the public site down.
export default function usePageContent({ pageId, defaultsPage, registry }) {
  const [page, setPage] = useState(() => readCache(pageId, registry, defaultsPage) ?? defaultsPage);

  useEffect(() => {
    let alive = true;

    fetchContent(pageId)
      .then((json) => {
        if (!alive || !json?.page) return;
        const { page: clean } = validatePage(
          json.page,
          registry,
          { sanitize: clientSanitize, mediaBaseUrl: json.mediaBaseUrl },
          'draft',
          defaultsPage
        );
        if (!clean.blocks.length) return;
        setPage(clean);
        try {
          localStorage.setItem(cacheKey(pageId), JSON.stringify({ page: clean, mediaBaseUrl: json.mediaBaseUrl }));
        } catch {
          /* private mode or full storage: fine */
        }
      })
      .catch(() => {});

    return () => {
      alive = false;
    };
  }, [pageId, defaultsPage, registry]);

  return page;
}
