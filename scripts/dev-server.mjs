// Local stand-in for Vercel, for testing the editor: node scripts/dev-server.mjs  (http://localhost:3100)
// Uses a throwaway file store in .editor-dev, never the real database.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

process.env.EDITOR_DEV_DIR ||= '.editor-dev';
const pageFn = (await import('../api/page.js')).default;
const editorFn = (await import('../api/editor/[...path].js')).default;
const PAGES = { '/': 'home', '/index': 'home', '/index.html': 'home' };
for (const id of ['couples', 'new-couples', 'individuals', 'about', 'testimonials', 'books', 'webinars', 'emotional-resolution', 'seven-stages', 'datenight', 'contact']) { PAGES['/' + id] = id; PAGES['/' + id + '.html'] = id; }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.pdf': 'application/pdf' };
const PUBLIC = path.resolve('public');
const media = path.resolve(process.env.EDITOR_DEV_DIR, 'media');

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const p = url.pathname.replace(/\/$/, '') || '/';
    if (p.startsWith('/api/editor')) {
      if (req.method !== 'GET' && req.method !== 'HEAD' && !p.startsWith('/api/editor/dev-upload')) {
        const chunks = [];
        for await (const c of req) chunks.push(c);
        try { req.body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { req.body = {}; }
      }
      return editorFn(req, res);
    }
    if (p.startsWith('/dev-media/')) {
      const f = path.resolve(media, decodeURIComponent(p.slice(11)));
      if (!f.startsWith(media) || !fs.existsSync(f)) { res.statusCode = 404; return res.end(); }
      res.setHeader('Content-Type', TYPES[path.extname(f)] || 'image/webp');
      return fs.createReadStream(f).pipe(res);
    }
    if (p === '/edit/preview') { req.url = `/api/page?preview=1&page=${url.searchParams.get('page') || 'home'}`; return pageFn(req, res); }
    if (PAGES[p]) { req.url = `/api/page?p=${PAGES[p]}`; return pageFn(req, res); }
    const rel = p === '/edit' ? '/edit.html' : p;
    let f = path.join(PUBLIC, rel);
    if (!f.startsWith(PUBLIC)) { res.statusCode = 403; return res.end(); }
    if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f += '.html';
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.statusCode = 404; return res.end('Not found'); }
    res.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream');
    fs.createReadStream(f).pipe(res);
  })
  .listen(3100, () => console.log('http://localhost:3100'));
