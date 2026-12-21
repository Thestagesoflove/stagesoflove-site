// Creates or rotates Thomas's starter access code, and can switch editing on or off.
// The code is shown once; only its hash is stored. Running again replaces the old code and signs everyone out.
//
//   npm run editor:set-code              needs SUPABASE_URL + SUPABASE_SERVICE_KEY in .env.local
//   npm run editor:set-code -- --sql     prints SQL to paste into the Supabase SQL editor (no keys needed)
//   npm run editor:set-code -- --off     turn editing off      (--on turns it back on)
//   npm run editor:set-code -- --local   use the local test store (.editor-dev)
import fs from 'node:fs';
import config from '../editor-content/config.js';
import { generateAccessCode, hashCode } from '../site-editor/server/auth.js';

const args = process.argv.slice(2);
const code = generateAccessCode();

if (args.includes('--sql')) {
  const hash = hashCode(code).replace(/'/g, "''");
  const id = config.siteId.replace(/'/g, "''");
  const name = config.siteName.replace(/'/g, "''");
  console.log(`\nPaste this into the Supabase SQL editor and run it:\n`);
  console.log(`insert into editor_sites (id, name, access_code_hash, editing_enabled, session_epoch) values ('${id}', '${name}', '${hash}', true, 1) on conflict (id) do update set access_code_hash = excluded.access_code_hash, editing_enabled = true, session_epoch = editor_sites.session_epoch + 1, updated_at = now();\n`);
  console.log(`Starter code for Thomas (shown once, not stored anywhere else):\n\n    ${code}\n`);
  process.exit(0);
}

if (fs.existsSync('.env.local')) process.loadEnvFile('.env.local');
if (args.includes('--local')) process.env.EDITOR_DEV_DIR ||= '.editor-dev';

const { setup } = await import('../editor-content/server.js');
const hasDb = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY);
if (!process.env.EDITOR_DEV_DIR && !hasDb) {
  console.error('STOP: no Supabase settings found (.env.local needs SUPABASE_URL and SUPABASE_SERVICE_KEY).\nUse --sql to get a statement to paste into Supabase instead, or --local for the test store.');
  process.exit(1);
}
const { adapter } = setup();
console.log(process.env.EDITOR_DEV_DIR ? `Using the local test store (${process.env.EDITOR_DEV_DIR}).\n` : 'Using your Supabase project.\n');
await adapter.ensureSite(config.siteId, config.siteName);

if (args.includes('--off')) {
  await adapter.setEditingEnabled(config.siteId, false);
  console.log('Editing is now OFF. Everyone has been signed out.');
} else if (args.includes('--on')) {
  await adapter.setEditingEnabled(config.siteId, true);
  console.log('Editing is now ON.');
} else {
  await adapter.setAccessCodeHash(config.siteId, hashCode(code));
  console.log(`New starter code (shown once, not stored):\n\n    ${code}\n\nEveryone signed in with the old code has been signed out.`);
}
