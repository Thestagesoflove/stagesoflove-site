// The single source of truth for what markup a client may save.
// The browser sanitizer (on paste and typing) and the server sanitizer (on
// save, authoritative) both read this file.

export const ALLOWED_TAGS = ['b', 'strong', 'i', 'em', 'a', 'br'];
export const ALLOWED_LINK_SCHEMES = ['http', 'https', 'mailto', 'tel'];

// Hard limits are twice the soft limit shown in the editor, so a client can
// exceed a soft limit while editing but never store something absurd.
export const HARD_LIMIT_FACTOR = 2;

export const MAX_BLOCKS_PER_PAGE = 40;

// Returns the href if it is safe to store, otherwise ''.
export function safeHref(value) {
  const href = String(value ?? '').trim();
  if (!href) return '';
  if (href.startsWith('/') && !href.startsWith('//')) return href;
  if (href.startsWith('#')) return href;
  const match = href.match(/^([a-z][a-z0-9+.-]*):/i);
  if (!match) return '';
  return ALLOWED_LINK_SCHEMES.includes(match[1].toLowerCase()) ? href : '';
}
