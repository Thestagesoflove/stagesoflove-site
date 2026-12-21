// Server-side sanitizer. Authoritative: whatever the browser sent, only the
// allowlisted markup in shared/allowlist.js is ever stored.

import sanitizeHtml from 'sanitize-html';
import { ALLOWED_TAGS, ALLOWED_LINK_SCHEMES, safeHref } from '../shared/allowlist.js';

const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&#x27;': "'", '&nbsp;': ' ' };
const decode = (s) => s.replace(/&(amp|lt|gt|quot|nbsp|#39|#x27);/g, (m) => ENTITIES[m] ?? m);

export const sanitize = {
  // Plain text: every tag removed, entities decoded back to characters.
  text(value) {
    const stripped = sanitizeHtml(String(value ?? ''), {
      allowedTags: [],
      allowedAttributes: {},
      disallowedTagsMode: 'discard',
    });
    return decode(stripped);
  },

  // Rich text: bold, italic, links, and line breaks only.
  rich(value) {
    return sanitizeHtml(String(value ?? ''), {
      allowedTags: ALLOWED_TAGS,
      allowedAttributes: { a: ['href', 'target', 'rel'] },
      allowedSchemes: ALLOWED_LINK_SCHEMES,
      allowProtocolRelative: false,
      disallowedTagsMode: 'discard',
      transformTags: {
        a: (tagName, attribs) => {
          const href = safeHref(attribs.href);
          const external = /^https?:/i.test(href);
          return {
            tagName: 'a',
            attribs: {
              ...(href ? { href } : {}),
              ...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {}),
            },
          };
        },
      },
    });
  },
};
