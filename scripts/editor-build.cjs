// Builds the editor and its preview script into public/ (both are committed).
const { spawnSync } = require('child_process');
const run = (env) => {
  const r = spawnSync('npx', ['vite', 'build', '-c', 'vite.editor.config.mjs'], { stdio: 'inherit', shell: true, env: { ...process.env, ...env } });
  if (r.status) process.exit(r.status);
};
run({ EDITOR_BUILD: 'preview' });
run({ EDITOR_BUILD: '' });

const fs = require('fs');
fs.renameSync('public/edit-app/index.html', 'public/edit.html');
