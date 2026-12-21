# The Stages of Love: website

Static site in `public/` plus a few small server functions in `api/` (Client Library, quiz email, contact form). Hosted on Vercel; database and file storage on Supabase; email through Resend.

Right now the site runs in **demo mode** (`public/demo.js` answers the forms and Client Library with fake data inside the browser). To go live, follow `notes/MEMBERS-SETUP.md` and `notes/THOMAS-ACCOUNTS-CHECKLIST.md`, then set `window.TK_DEMO = false` (or remove the `demo.js` script tags).

Environment variables (set in Vercel, never in the code): `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `MEMBERS_SECRET`, `MEMBERS_ADMIN_PASSWORD`, `RESEND_API_KEY`, `TK_FROM_EMAIL`, `TK_NOTIFY_EMAIL`, `QUIZ_SITE_URL`, `QUIZ_ALLOWED_ORIGIN`.
