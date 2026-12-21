// Emails a visitor their questionnaire result link for The Stages of Love.
// Sends one email to the address they typed. It does NOT store the address or add it to any list.
// Env: RESEND_API_KEY (required), TK_FROM_EMAIL (verified sender), QUIZ_SITE_URL (where quiz.html lives),
//      QUIZ_ALLOWED_ORIGIN (the site allowed to call this, for example https://www.thestagesoflove.com)
const TITLES = {
  a: 'Stuck in the same fight',
  b: 'Close, but running on autopilot',
  c: 'Ready to start something new together'
};

export default async function handler(req, res) {
  const origin = process.env.QUIZ_ALLOWED_ORIGIN || '*';
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false });

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const email = String(body.email || '').trim();
  const r = String(body.result || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200 || !TITLES[r]) {
    return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
  }
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return res.status(503).json({ ok: false, error: 'Email is not set up yet.' });

  const base = (process.env.QUIZ_SITE_URL || 'https://www.thestagesoflove.com/quiz').replace(/\/$/, '');
  const link = `${base}#r=${r}`;
  const title = TITLES[r];
  const text = `Here is your result from The Stages of Love questionnaire.\n\nThe description closest to you right now: ${title}\n\nYour link: ${link}\n\nWhen you are ready, Thomas offers a free first conversation: https://thestagesoflove.as.me/?appointmentType=18096655\n\nThis is a one-time email. You have not been added to any list.\n\nThe Stages of Love offers coaching, not therapy.`;
  const html = `<div style="font:16px/1.6 Arial,sans-serif;color:#2B2927;max-width:520px"><p>Here is your result from The Stages of Love questionnaire.</p><p style="font-size:20px;margin:20px 0"><strong>${title}</strong></p><p><a href="${link}" style="background:#A64740;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;display:inline-block">See my result</a></p><p>When you are ready, Thomas offers a <a href="https://thestagesoflove.as.me/?appointmentType=18096655">free first conversation</a>.</p><p style="font-size:13px;color:#55504A">This is a one-time email. You have not been added to any list. The Stages of Love offers coaching, not therapy.</p></div>`;

  try {
    const { Resend } = await import('resend');
    const out = await new Resend(apiKey).emails.send({
      from: process.env.TK_FROM_EMAIL || 'onboarding@resend.dev',
      to: email, subject: 'Your result from The Stages of Love', text, html
    });
    if (out?.error) throw new Error(out.error.message || 'send failed');
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('stages-quiz-result:', e.message);
    return res.status(502).json({ ok: false, error: 'We could not send that just now. Please try again in a moment.' });
  }
}
