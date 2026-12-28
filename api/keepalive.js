// Vercel cron (see vercel.json) calls this so the free Supabase project is not paused for inactivity.
// It reads one small table and returns no data.
import { db } from './_members.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) return res.status(200).json({ ok: true, skipped: 'database not connected yet' });
  try {
    await db.select('programs', {});
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('keepalive:', e.message);
    return res.status(500).json({ ok: false });
  }
}
