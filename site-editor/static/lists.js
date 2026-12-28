// Repeating things Thomas can add to, remove from and reorder: videos and books.
// One renderer per kind, used by both the live site and the editor preview, so they cannot drift apart.

const enc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Accepts whatever YouTube gives you when you copy a link, or the bare 11-character id.
export function youtubeId(value) {
  const s = String(value ?? '').trim().replace(/&amp;/g, '&');
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  const m = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/))([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/i.exec(s);
  return m ? m[1] : '';
}

const slug = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'video';
const thumb = (id) => `<img loading="lazy" src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="">`;
const out = (href) => (/^https?:|\.pdf($|\?)/i.test(href) ? ' target="_blank" rel="noopener"' : '');
const cover = (item, extra = '') => (item.cover?.src ? `<img class="cover"${extra} src="${enc(item.cover.src)}" alt="${enc(item.title)}">` : '');
const link = (href, cls, inner) => (href ? `<a${cls ? ` class="${cls}"` : ''} href="${enc(href)}"${out(href)}>${inner}</a>` : `<span${cls ? ` class="${cls}"` : ''}>${inner}</span>`);

function video(item, says) {
  const id = youtubeId(item.video);
  if (!id) return '';
  const type = item.audience ? ` data-type="${item.audience === 'Individual' ? 'i' : 'c'}"` : '';
  return `<li${type}><button class="vid" data-id="${id}" aria-label="${says}: ${enc(item.name)}">${thumb(id)}<span class="play" aria-hidden="true"></span><span>${enc(item.name)}</span></button></li>`;
}

const RENDER = {
  videos: (item) => video(item, 'Play video testimonial'),
  shorts: (item) => video(item, 'Play video'),
  webinars: (item, used) => {
    const id = youtubeId(item.video);
    if (!id) return '';
    let anchor = slug(item.title);
    while (used.has(anchor)) anchor += '-2';
    used.add(anchor);
    const t = enc(item.title);
    const sheet = item.worksheet ? `<a href="${enc(item.worksheet)}">Fill in the worksheet</a>` : '';
    return `<li class="wb" id="${anchor}" data-id="${id}" data-title="${t}"><button class="wb-play" type="button" aria-label="Watch: ${t}">${thumb(id)}<span class="play" aria-hidden="true"></span></button><div class="wb-body"><h2>${t}</h2><div class="wb-links"><button class="wb-watch" type="button">Watch</button>${sheet}<button class="wb-copy" type="button">Copy link</button></div></div></li>`;
  },
  // books page: the cover and the words under it go to the same place
  books: (item) =>
    `<li>${link(item.url, '', `${cover(item)}<b>${enc(item.title)}</b>`)}${item.words ? link(item.url, 'bk-go', enc(item.words)) : ''}</li>`,
  shelf: (item) => `<li>${link(item.url, 'shelf-link', `${cover(item, ' loading="lazy"')}<b>${enc(item.title)}</b>`)}</li>`,
  reads: (item, used, i) => `<li><span class="n">${i + 1}</span>${link(item.url, '', `<b>${enc(item.title)}</b><i>${enc(item.author)}</i>`)}</li>`,
};

export function renderList(kind, items) {
  const used = new Set();
  const make = RENDER[kind];
  return make ? (items ?? []).map((item) => item || {}).map((item, i) => make(item, used, i)).join('') : '';
}
