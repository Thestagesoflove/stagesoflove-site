// Editor state: one working document per page, plus which page and section are
// open. All edits go through the reducer so autosave, the unsaved-changes
// warning, and history stay consistent.

export const getIn = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);

export function setIn(obj, path, value) {
  const keys = path.split('.');
  const root = Array.isArray(obj) ? [...obj] : { ...obj };
  let cur = root;
  for (let i = 0; i < keys.length - 1; i++) {
    const next = cur[keys[i]];
    cur[keys[i]] = Array.isArray(next) ? [...next] : { ...next };
    cur = cur[keys[i]];
  }
  cur[keys[keys.length - 1]] = value;
  return root;
}

// Finds the field declaration for a data path like "items.2.q".
export function fieldAt(fields, path) {
  let node = { type: 'group', fields };
  for (const seg of path.split('.')) {
    if (!node) return null;
    if (node.type === 'group') node = node.fields[seg];
    else if (node.type === 'list') node = node.item;
    else if (node.type === 'link' && seg === 'label') node = { type: 'text', max: node.labelMax, label: node.label };
    else if (node.type === 'image' && seg === 'alt') node = { type: 'text', max: 200, label: 'Image description' };
    else return null;
  }
  return node ?? null;
}

// A starter value for a new list item when the list is empty.
export function blankValue(field) {
  switch (field.type) {
    case 'text':
    case 'richtext':
      return 'Edit this text';
    case 'image':
      return { src: '', alt: '' };
    case 'link':
      return { label: 'Button', href: '/' };
    case 'choice':
    case 'icon':
      return field.options[0];
    case 'number':
      return 0;
    case 'list':
      return [];
    case 'group':
      return Object.fromEntries(Object.entries(field.fields).map(([k, f]) => [k, blankValue(f)]));
    default:
      return null;
  }
}

const newId = (type) => `${type}-${globalThis.crypto.randomUUID().slice(0, 8)}`;

const emptyDoc = { page: null, rev: 0, saveState: 'saved', unpublished: false, publishedVersion: 0, past: [], future: [], lastEdit: null };
const MAX_UNDO = 60;
const GROUP_MS = 1200; // typing in the same box within this time is one undo step

export const initialState = {
  current: null, // page id being edited
  selectedId: null, // section open in the panel, or null for the list
  docs: {}, // pageId -> { page, rev, saveState, unpublished, publishedVersion }
};

export const currentDoc = (state) => state.docs[state.current] ?? emptyDoc;

export function makeReducer(registry) {
  return function reducer(state, action) {
    const id = action.pageId ?? state.current;
    const doc = state.docs[id] ?? emptyDoc;

    const putDoc = (next, extra = {}) => ({ ...state, ...extra, docs: { ...state.docs, [id]: { ...doc, ...next } } });
    const edit = (page, extra = {}, groupKey = null) => {
      const now = Date.now();
      const grouped = groupKey && doc.lastEdit && doc.lastEdit.key === groupKey && now - doc.lastEdit.t < GROUP_MS;
      const past = grouped || !doc.page ? doc.past ?? [] : [...(doc.past ?? []).slice(-(MAX_UNDO - 1)), doc.page];
      return putDoc({ page, rev: doc.rev + 1, saveState: 'unsaved', unpublished: true, past, future: [], lastEdit: groupKey ? { key: groupKey, t: now } : null }, extra);
    };
    const mapBlock = (blockId, fn) => ({ ...doc.page, blocks: doc.page.blocks.map((b) => (b.id === blockId ? fn(b) : b)) });

    switch (action.type) {
      case 'load':
        return putDoc(
          {
            page: action.page,
            rev: doc.rev + 1,
            saveState: action.saveState ?? 'saved',
            unpublished: action.unpublished ?? false,
            publishedVersion: action.publishedVersion ?? doc.publishedVersion,
          },
          { current: state.current ?? id }
        );

      case 'switchPage':
        return { ...state, current: action.pageId, selectedId: null };

      case 'saveState':
        return putDoc({ saveState: action.value });

      case 'published':
        return putDoc({ saveState: 'saved', unpublished: false, publishedVersion: action.versionNo });

      case 'select':
        return { ...state, selectedId: action.id };

      case 'setValue':
        return edit(mapBlock(action.blockId, (b) => ({ ...b, data: setIn(b.data, action.path, action.value) })), {}, action.blockId + ':' + action.path);

      case 'undo': {
        const past = doc.past ?? [];
        if (!past.length) return state;
        return putDoc({ page: past[past.length - 1], past: past.slice(0, -1), future: [doc.page, ...(doc.future ?? [])], rev: doc.rev + 1, saveState: 'unsaved', unpublished: true, lastEdit: null });
      }

      case 'redo': {
        const future = doc.future ?? [];
        if (!future.length) return state;
        return putDoc({ page: future[0], future: future.slice(1), past: [...(doc.past ?? []), doc.page], rev: doc.rev + 1, saveState: 'unsaved', unpublished: true, lastEdit: null });
      }

      case 'reorder': {
        const blocks = [...doc.page.blocks];
        const from = blocks.findIndex((b) => b.id === action.id);
        const to = blocks.findIndex((b) => b.id === action.overId);
        if (from < 0 || to < 0 || from === to) return state;
        const [moved] = blocks.splice(from, 1);
        blocks.splice(to, 0, moved);
        return edit({ ...doc.page, blocks });
      }

      case 'moveBlock': {
        const blocks = [...doc.page.blocks];
        const i = blocks.findIndex((b) => b.id === action.id);
        const j = i + action.dir;
        if (i < 0 || j < 0 || j >= blocks.length) return state;
        [blocks[i], blocks[j]] = [blocks[j], blocks[i]];
        return edit({ ...doc.page, blocks });
      }

      case 'toggleHidden':
        return edit(mapBlock(action.id, (b) => ({ ...b, hidden: !b.hidden })));

      case 'duplicateBlock': {
        const blocks = [...doc.page.blocks];
        const i = blocks.findIndex((b) => b.id === action.id);
        if (i < 0) return state;
        const copy = { ...structuredClone(blocks[i]), id: newId(blocks[i].type), userAdded: true };
        blocks.splice(i + 1, 0, copy);
        return edit({ ...doc.page, blocks }, { selectedId: copy.id });
      }

      case 'removeBlock':
        return edit({ ...doc.page, blocks: doc.page.blocks.filter((b) => b.id !== action.id) }, { selectedId: null });

      case 'addBlock': {
        const def = registry[action.blockType];
        if (!def) return state;
        const blocks = [...doc.page.blocks];
        const after = blocks.findIndex((b) => b.id === action.afterId);
        const at = after >= 0 ? after + 1 : blocks.length;
        const block = {
          id: newId(action.blockType),
          type: action.blockType,
          hidden: false,
          userAdded: true,
          data: structuredClone(def.defaults),
        };
        blocks.splice(at, 0, block);
        return edit({ ...doc.page, blocks }, { selectedId: block.id });
      }

      default:
        return state;
    }
  };
}
