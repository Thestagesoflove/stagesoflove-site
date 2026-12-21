import assert from 'node:assert/strict';
import { initialState, makeReducer } from '../site-editor/client/store.js';
const r = makeReducer({});
const page0 = { blocks: [{ id: 'a', type: 't', hidden: false, data: { f1: { src: '/images/old.jpg', alt: '' }, f2: 'x' } }] };
let s = r(initialState, { type: 'load', pageId: 'home', page: page0 });
const src = () => s.docs.home.page.blocks[0].data.f1.src;
s = r(s, { type: 'setValue', pageId: 'home', blockId: 'a', path: 'f1', value: { src: '/media/new.webp', alt: '' } });
assert.equal(src(), '/media/new.webp');
s = r(s, { type: 'undo' });
assert.equal(src(), '/images/old.jpg', 'undo brings the old picture back');
assert.equal(s.docs.home.saveState, 'unsaved', 'undo is saved again');
s = r(s, { type: 'redo' });
assert.equal(src(), '/media/new.webp', 'redo');
// typing in one box groups into one step
let t = r(initialState, { type: 'load', pageId: 'home', page: page0 });
for (const v of ['h', 'he', 'hel', 'hell', 'hello']) t = r(t, { type: 'setValue', pageId: 'home', blockId: 'a', path: 'f2', value: v });
t = r(t, { type: 'undo' });
assert.equal(t.docs.home.page.blocks[0].data.f2, 'x', 'one undo reverses the whole typing burst');
console.log('undo checks passed');
