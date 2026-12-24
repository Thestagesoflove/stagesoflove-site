# Members area: setup and how it works

## Demo mode (what is on the site right now)
The site runs as a pure demo with no server: `demo.js` answers the quiz email, contact form, members and admin calls inside the browser and keeps fake data in that browser (localStorage). Nothing is sent or saved anywhere. Fake clients are pre-loaded.
- Members: `/members.html`, code `HEART-1234` (others: LOVE-5821, GRACE-3047, BLOOM-7712; PATH-2290 is switched off).
- Admin: `/admin.html`, password `demo`. Add clients, programs and items; "Reset demo data" in the bottom-left note puts everything back.
- To go real, set `window.TK_DEMO = false` (or remove the `demo.js` script tags) and follow the checklist below. Remove the demo hints on the members and admin login pages too.

## What exists
- `members.html` / `members.js`: clients enter an access code, see only their programs, open items, tick "done".
- `admin.html` / `admin.js`: Thomas's page. Programs and content, clients and codes, progress.
- `/api/members` (in the main site's `api/members.js` + `api/_members.js`): the one server endpoint both pages talk to.
- `supabase/thomas-members.sql` (tables + private file bucket) and `supabase/thomas-library-seed.sql` (his starting programs).

## Try it locally (no accounts needed)
`node stagesoflove-site/dev/server.mjs` then open http://localhost:5412/members.html
Sample client code: `HEART-1234`. Admin page: `/admin.html`, password `demo`. Data resets when the server stops.

## Go live checklist
1. Create a Supabase project (one for Thomas). In the SQL editor run `supabase/thomas-members.sql`, then `thomas-library-seed.sql`.
2. In Vercel (the project that serves `/api`), add env vars:
   - `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` (server only, never in the browser)
   - `MEMBERS_SECRET` (long random string that signs login tokens)
   - `MEMBERS_ADMIN_PASSWORD` (Thomas's admin password; you pick it and hand it to him)
   - `QUIZ_ALLOWED_ORIGIN` (his site address)
   - `MEMBERS_DEMO` must NOT be set.
3. Add `noindex` for `/admin.html` (already in the page) and do not link to it from the site.
4. Thomas's first job: open the admin page, check his programs, add the workbooks, videos and a client.

## Still to add / decide
- Direct YouTube links for the Couples Tune Up videos not readable from the old site, and all workbooks/PDFs/webinars.
- Relationship ReFresh "chapters" once Thomas finishes rewriting.
- Large files: uploads go straight to private storage from the browser (no size limit from our server; Supabase's plan limit applies).
- Optional later: email when a client finishes a program, assignments, a "forgot my code" flow.
