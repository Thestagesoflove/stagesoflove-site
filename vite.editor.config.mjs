import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

// Two small bundles, committed to public/ so the site needs no build step on Vercel:
//   npm run editor:build        -> public/edit-app/   (the editor itself, served at /edit)
//   npm run editor:build:preview -> public/js/editor/preview.js   (runs inside the preview frame)
const preview = process.env.EDITOR_BUILD === 'preview';
const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(
  preview
    ? {
        publicDir: false,
        build: {
          outDir: 'public/js/editor',
          emptyOutDir: true,
          lib: { entry: `${root}site-editor/static/preview.js`, formats: ['es'], fileName: () => 'preview.js' },
          minify: true,
        },
      }
    : {
        root: `${root}editor-src`,
        base: '/edit-app/',
        publicDir: false,
        plugins: [react()],
        build: { outDir: `${root}public/edit-app`, emptyOutDir: true },
      }
);
