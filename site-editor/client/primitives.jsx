// Small render helpers used by the site's section components. They render the
// plain markup the site always had; editing happens in the side panel, never
// on the page itself.

import { Fragment, useMemo } from 'react';
import { sanitizeRich } from './sanitize.js';

// Plain text. With no `as`, renders just a text node (no wrapper element).
export function EditableText({ as: Tag = Fragment, value, path: _path, ...rest }) {
  if (Tag === Fragment) return value ?? null;
  return <Tag {...rest}>{value}</Tag>;
}

// Rich text: bold, italic, links, and line breaks only.
export function EditableRichText({ as: Tag = 'span', value, path: _path, ...rest }) {
  const html = useMemo(() => sanitizeRich(value ?? ''), [value]);
  return <Tag {...rest} dangerouslySetInnerHTML={{ __html: html }} />;
}

// Image. Children is a render function so the site keeps its own <img> markup.
export function EditableImage({ value, children }) {
  const v = value ?? { src: '', alt: '' };
  return children(v.src, v.alt);
}

// Link or button. render(label, href) returns the site's own element.
export function EditableLink({ value, render }) {
  const v = value ?? { label: '', href: '' };
  return render(v.label, v.href);
}

export const ListControls = () => null;
export const ListAdd = () => null;
