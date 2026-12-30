// The welcome email a client gets with their access code. Sent through Resend.
// Env: RESEND_API_KEY, TK_FROM_EMAIL (verified sender), TK_NOTIFY_EMAIL (replies go here), TK_SITE_URL (optional).
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const listed = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

export const emailList = s => String(s || '').split(/[,;]/).map(a => a.trim()).filter(Boolean);

export function libraryUrl(req) {
  const base = process.env.TK_SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || req.headers.host || '';
  return 'https://' + base.trim().replace(/^https?:\/\//, '').replace(/\/+$/, '') + '/members';
}

export function welcomeEmail({ name, code, programs, url }) {
  const what = programs.length ? listed(programs) : 'your client library';
  const p = 'margin:0 0 14px';
  const html = `<div style="background:#F6EEE3;padding:24px 12px;font:16px/1.6 Arial,Helvetica,sans-serif;color:#2B2725">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;margin:0 auto;background:#FFFFFF;border-radius:14px">
<tr><td style="padding:22px;text-align:center;border-bottom:1px solid #EEE5D8;font:26px Georgia,serif">The <i>Stages</i> of <i>Love</i></td></tr>
<tr><td style="padding:26px 24px">
<p style="${p}">Hi ${esc(name)},</p>
<p style="${p}">Welcome! Your access to <strong>${esc(what)}</strong> is ready.</p>
<div style="background:#F6EEE3;border-radius:10px;padding:14px;text-align:center;margin:0 0 18px"><div style="font-size:13px;color:#6B625C">Your access code</div><div style="font:26px Consolas,Menlo,monospace;letter-spacing:1px">${esc(code)}</div></div>
<p style="margin:0 0 20px;text-align:center"><a href="${esc(url)}" style="display:inline-block;background:#A4473F;color:#FFFFFF;text-decoration:none;font-weight:bold;border-radius:999px;padding:12px 30px">Open my library</a></p>
<p style="margin:0 0 4px"><strong>Keep it handy</strong></p>
<p style="${p}">Bookmark your library page and keep this email. Once you sign in, this browser remembers you, so use your own device.</p>
<p style="${p}">Questions? Just reply to this email.</p>
<p style="margin:0">Warmly,<br>Thomas</p>
</td></tr></table></div>`;
  const text = `Hi ${name},\n\nWelcome! Your access to ${what} is ready.\n\nYour access code: ${code}\nOpen your library: ${url}\n\nKeep it handy: bookmark your library page and keep this email. Once you sign in, this browser remembers you, so use your own device.\n\nQuestions? Just reply to this email.\n\nWarmly,\nThomas`;
  return { subject: 'Welcome to The Stages of Love', html, text };
}

export async function sendWelcome(to, details) {
  const key = process.env.RESEND_API_KEY, from = process.env.TK_FROM_EMAIL;
  if (!key || !from) throw new Error('Email is not set up yet (missing ' + (!key ? 'RESEND_API_KEY' : 'TK_FROM_EMAIL') + ').');
  const { Resend } = await import('resend');
  const reply = process.env.TK_NOTIFY_EMAIL;
  const out = await new Resend(key).emails.send({ from, to: emailList(to), ...(reply ? { replyTo: reply } : {}), ...welcomeEmail(details) });
  if (out.error) throw new Error(out.error.message || 'The email could not be sent.');
}
