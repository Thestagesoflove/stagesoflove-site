// Field builders. A block declares its editable fields with these; the editor
// UI and the server validator both read the same declaration.
//
// Only text, rich text (bold, italic, links), images, links, fixed choices, and
// repeatable lists of those are editable. There is deliberately no field type
// for fonts, colors, or spacing.

export const text = (opts = {}) => ({ type: 'text', max: 120, multiline: false, ...opts });
export const richtext = (opts = {}) => ({ type: 'richtext', max: 600, ...opts });
export const image = (opts = {}) => ({ type: 'image', ...opts });
export const link = (opts = {}) => ({ type: 'link', labelMax: 40, ...opts });
export const choice = (options, opts = {}) => ({ type: 'choice', options, ...opts });
export const number = (opts = {}) => ({ type: 'number', min: 0, maxValue: 1_000_000, ...opts });
export const icon = (options, opts = {}) => ({ type: 'icon', options, ...opts });
export const youtube = (opts = {}) => ({ type: 'youtube', ...opts });
export const url = (opts = {}) => ({ type: 'url', ...opts });
export const list = (item, opts = {}) => ({ type: 'list', item, min: 0, max: 12, ...opts });
export const group = (fields, opts = {}) => ({ type: 'group', fields, ...opts });
