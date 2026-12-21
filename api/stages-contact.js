// Contact form for The Stages of Love. Emails the message to Thomas and sends the visitor nothing.
// Env: RESEND_API_KEY (required), TK_NOTIFY_EMAIL (Thomas's inbox), TK_FROM_EMAIL (verified sender),
//      QUIZ_ALLOWED_ORIGIN (the site allowed to call this)
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', process.env.QUIZ_ALLOWED_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false });

  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  if (b.website) return res.status(200).json({ ok: true }); // honeypot: bots fill this in
  const clean = (v, n) => String(v || '').trim().slice(0, n);
  const name = clean(b.name, 120), email = clean(b.email, 200), who = clean(b.who, 40), message = clean(b.message, 4000);
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 3) {
    return res.status(400).json({ ok: false, error: 'Please add your name, a valid email, and a short message.' });
  }
  const apiKey = process.env.RESEND_API_KEY, to = process.env.TK_NOTIFY_EMAIL;
  if (!apiKey || !to) return res.status(503).json({ ok: false, error: 'Messages are not set up yet. Please email or call instead.' });

  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const text = `New message from the website\n\nName: ${name}\nEmail: ${email}\nThis is for: ${who || 'not said'}\n\n${message}`;
  const html = `<div style="font:16px/1.6 Arial,sans-serif;color:#2B2927"><p><strong>New message from the website</strong></p><p>Name: ${esc(name)}<br>Email: ${esc(email)}<br>This is for: ${esc(who || 'not said')}</p><p style="white-space:pre-wrap">${esc(message)}</p></div>`;
  try {
    const { Resend } = await import('resend');
    const out = await new Resend(apiKey).emails.send({
      from: process.env.TK_FROM_EMAIL || 'onboarding@resend.dev', to, replyTo: email,
      subject: `New message from ${name}`, text, html
    });
    if (out?.error) throw new Error(out.error.message || 'send failed');
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('stages-contact:', e.message);
    return res.status(502).json({ ok: false, error: 'We could not send that just now. Please email or call instead.' });
  }
}
