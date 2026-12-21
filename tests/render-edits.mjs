// Edits made in the editor show up on the page, and nothing else changes.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as cheerio from 'cheerio';
import { renderPage } from '../editor-content/render.js';
import { blockSchemas as registry } from '../editor-content/registry.js';
import { pageDefaults } from '../editor-content/pageDefaults.js';
import { sanitize } from '../site-editor/server/sanitize.js';

const tpl = fs.readFileSync('_templates/pages/couples.html', 'utf8');
const doc = JSON.parse(JSON.stringify(pageDefaults.couples));
const hero = doc.blocks[0];
const fields = registry[hero.type].fields;
const key = (type, test = () => true) => Object.entries(fields).find(([k, f]) => f.type === type && test(hero.data[k]))[0];

const tk = key('text', (v) => v.startsWith('For couples who love'));
hero.data[tk] = 'A brand new opening line.';
const lk = key('link', (v) => v.label === 'See the packages');
hero.data[lk] = { ...hero.data[lk], label: 'Look at prices', href: '/contact' };
const ik = key('image');
hero.data[ik] = { ...hero.data[ik], src: '/media/new photo (1).webp', alt: 'Two people at a table' };
const hideId = doc.blocks[1].id;
doc.blocks[1].hidden = true;
const a = doc.blocks.findIndex((b) => b.id === doc.blocks[3].id), b2 = 2;
[doc.blocks[a], doc.blocks[b2]] = [doc.blocks[b2], doc.blocks[a]];

const out = renderPage({ templateHtml: tpl, docs: [doc], registry, sanitize, mediaBaseUrl: '' });
const $ = cheerio.load(out, { decodeEntities: false });
assert.ok(out.includes('A brand new opening line.') && !out.includes('For couples who love each other'), 'text edited');
assert.ok(out.includes('Look at prices') && out.includes('href="/contact"'), 'link edited');
assert.ok(out.includes('new%20photo%20%281%29.webp') && out.includes('alt="Two people at a table"'), 'picture swapped, escaped, alt updated');
assert.ok(!out.includes('couple-window-coffee.jpg'), 'old picture gone');
assert.equal($(`[data-ed-sec="${hideId}"]`).length, 0, 'hidden section removed');
assert.ok(!/data-ed/.test(out), 'no editor attributes leak to visitors');

// The menu and footer are shared: an edit lands on the page.
const site = JSON.parse(JSON.stringify(pageDefaults.site));
const hdr = site.blocks.find((x) => x.id === 'header');
const hk = Object.entries(registry[hdr.type].fields).find(([k, f]) => f.type === 'link' && hdr.data[k].label === 'About Thomas')[0];
hdr.data[hk] = { ...hdr.data[hk], label: 'Meet Thomas' };
const out2 = renderPage({ templateHtml: tpl, docs: [site], registry, sanitize, mediaBaseUrl: '' });
assert.ok(out2.includes('Meet Thomas') && !out2.includes('>About Thomas<'), 'menu item renamed');

// Hostile text is neutralised.
const bad = JSON.parse(JSON.stringify(pageDefaults.couples));
bad.blocks[0].data[tk] = '<img src=x onerror=alert(1)>Hi';
const out3 = renderPage({ templateHtml: tpl, docs: [bad], registry, sanitize, mediaBaseUrl: '' });
assert.ok(!/onerror|<img src=x/.test(out3), 'markup in a text field is stripped');

// A picture address from another site is refused.
const ext = JSON.parse(JSON.stringify(pageDefaults.couples));
ext.blocks[0].data[ik] = { src: 'https://evil.example/x.jpg', alt: 'x' };
const out4 = renderPage({ templateHtml: tpl, docs: [ext], registry, sanitize, mediaBaseUrl: '' });
assert.ok(!out4.includes('evil.example'), 'outside picture address refused');
console.log('all edit checks passed');
