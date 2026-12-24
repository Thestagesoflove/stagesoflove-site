# The Stages of Love: going live (editor, Client Library, emails)

The public pages work today with no setup. Three things need Thomas's accounts before they work for real:
the **site editor** (`/edit`), the **Client Library + admin**, and the **contact form / quiz emails**.
All three share one Supabase project and one Vercel project.

## 1. Supabase (one project for everything)
1. Create the project (Thomas's account, invite Woodley).
2. SQL editor, run in this order: `supabase/001_site_editor.sql`, `supabase/thomas-members.sql` (includes the worksheet answers table), then `supabase/thomas-library-seed.sql` (the whole Client Library plus one TEST client; run once). Relationship ReFresh and Partners for Life start empty until Thomas says they are up to date; then run `supabase/optional-refresh-and-partners-content.sql`.
3. Copy the project URL and the **service role** key. They go into Vercel only, never into a file or the browser.

## 2. Resend (contact form and quiz email)
Create an account, verify the domain (DNS records), make an API key.

## 3. Vercel environment variables (Production, then redeploy)
| Name | What it is |
|---|---|
| `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` | from step 1 |
| `EDITOR_SESSION_SECRET` | any random string, 32+ characters |
| `MEMBERS_SECRET` | any random string, signs Client Library logins |
| `MEMBERS_ADMIN_PASSWORD` | the password for `/admin.html` (Woodley picks it, hands it to Thomas) |
| `RESEND_API_KEY`, `TK_FROM_EMAIL`, `TK_NOTIFY_EMAIL` | email sending (from address, and where messages go) |
| `QUIZ_ALLOWED_ORIGIN`, `QUIZ_SITE_URL` | the site address, e.g. https://thestagesoflove.com |

`MEMBERS_DEMO` must **not** be set.

## 4. Turn demo mode off
`public/mode.js` says `window.TK_DEMO = true`. Change it to `false` and push. Until then the quiz email, contact form, Client Library and admin run on sample data in the browser (nothing is sent or saved).

## 5. Thomas's editor access code
`npm run editor:set-code -- --sql` prints one SQL statement and a code. Run the statement in the Supabase SQL editor and send Thomas the code. He signs in at `/edit` with it, then chooses his own password.

## Test it
Sign in at `/edit`, change a sentence, Publish, reload the page, then use Restore previous to put it back. Then check worksheet answers: fill one in at `/members.html`, reload, open it on another device, and read it in `/admin.html` under Worksheet answers (finishing one also emails `TK_NOTIFY_EMAIL`). Delete the TEST client when done. Then check `/members.html`, `/admin.html`, the contact form and the quiz end to end.

---

# What Thomas can edit at /edit
Every heading, paragraph, button label and link address, and every photo (upload or swap, with a short description for each), on 10 pages plus the menu and footer (shared by every page). He can hide a section, move sections up or down, publish, undo, and restore any of the last 20 published versions of a page. He can change his own password.
He cannot add brand-new sections or remove the booking forms. Pages not in the editor: Client Library, admin, quiz.

# For Woodley, after changing a page's HTML
Pages live in `_templates/originals/` (the editor serves them; they are no longer in `public/`).
1. Edit the file in `_templates/originals/`.
2. `npm run editor:generate` (marks the editable pieces) and `npm run test:editor`.
3. Section ids come from each section's heading, so renaming a heading in the HTML (not the editor) can orphan Thomas's saved edits for that section. Prefer giving sections an `id` first.
4. `npm run editor:build` only if the editor itself changes (output is committed).
Run locally without any keys: `npm run editor:dev`, then `npm run editor:set-code -- --local`, then open http://localhost:3100/edit.
