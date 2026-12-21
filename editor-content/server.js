// Shared setup for the editor's functions. Loaded lazily so the public site never depends on it:
// if anything here is missing or broken, pages are served with their built-in content.
import config from './config.js';
import { blockSchemas } from './registry.js';
import { pageDefaults } from './pageDefaults.js';
import { createEditorHandler } from '../site-editor/server/handler.js';
import { createSupabaseAdapter } from '../site-editor/server/adapters/supabase.js';
import { createMemoryAdapter } from '../site-editor/server/adapters/memory.js';
import { sanitize } from '../site-editor/server/sanitize.js';

const DEV_SECRET = 'dev-only-secret-not-for-production-use-0123456789';
const isDeployed = () => Boolean(process.env.VERCEL_ENV) || process.env.NODE_ENV === 'production';

let cached;
export function setup() {
  if (cached) return cached;
  const { SUPABASE_URL, SUPABASE_SERVICE_KEY, EDITOR_SESSION_SECRET, EDITOR_DEV_DIR } = process.env;

  let adapter;
  if (EDITOR_DEV_DIR) adapter = createMemoryAdapter({ dir: EDITOR_DEV_DIR });
  else if (SUPABASE_URL && SUPABASE_SERVICE_KEY) adapter = createSupabaseAdapter({ url: SUPABASE_URL, serviceKey: SUPABASE_SERVICE_KEY });
  else if (!isDeployed()) adapter = createMemoryAdapter({ dir: '.editor-dev' });
  else throw new Error('Editor is not configured: set SUPABASE_URL and SUPABASE_SERVICE_KEY.');

  const sessionSecret = EDITOR_SESSION_SECRET || (!isDeployed() ? DEV_SECRET : null);
  if (!sessionSecret || sessionSecret.length < 32) throw new Error('Editor is not configured: set EDITOR_SESSION_SECRET (32+ characters).');

  const schema = { registry: blockSchemas, pageDefaults };
  cached = {
    config,
    adapter,
    schema,
    sanitize,
    editor: createEditorHandler({ config, adapter, schema, env: { sessionSecret, requireOwnCode: process.env.EDITOR_REQUIRE_OWN_CODE !== '0' } }),
  };
  return cached;
}

const isProduction = () => process.env.VERCEL_ENV === 'production';

export async function editorRoute(req, res) {
  try {
    return await setup().editor(req, res);
  } catch (err) {
    console.error('editor unavailable:', err);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ error: 'The editor is not available right now.', detail: isProduction() ? undefined : String(err?.message || err) }));
  }
}
