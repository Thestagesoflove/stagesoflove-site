# The Stages of Love: go-live setup sheet (Supabase, Vercel, Resend)

Everything needed to turn the Client Library, worksheet answers, the site editor, the contact form and the quiz emails on for real.
Do these in order. Do not put any key or password in a file, an email or these notes. Paste them straight into Vercel.

Who does what: **Thomas** signs in to his own accounts and creates the project and keys (he must be there, the codes go to his email). **Woodley** runs the SQL, adds the variables to Vercel, flips demo mode off, and tests.

---

## Part 1. Supabase (the database)

Where: supabase.com, signed in as Thomas, project already created or create one now ("stagesoflove", region closest to San Francisco: West US).

1. **Invite Woodley:** Project Settings > Team (or Organization > Team) > Invite woodley@creativelywedesign.com.
2. **Run the SQL, in this order.** Supabase left menu > **SQL Editor** > New query > paste the whole file > Run. Each should say "Success".
   1. `supabase/001_site_editor.sql` (the site editor's tables)
   2. `supabase/thomas-members.sql` (programs, lessons, clients, progress, **worksheet answers**, the private file bucket)
   3. `supabase/thomas-library-seed.sql` (loads the whole Client Library: 9 programs, 173 lessons and files, plus one TEST client. Run it ONCE only)
   4. `supabase/add-custom-worksheets.sql` (the table for worksheets Thomas builds himself in the admin Worksheets tab). Only needed if `thomas-members.sql` was run BEFORE Dec 23; a fresh run of the current `thomas-members.sql` already includes it. Safe to run twice.
   5. Later, only when Thomas says Relationship ReFresh and Partners for Life are up to date: `supabase/optional-refresh-and-partners-content.sql` (80 items). Until then those two programs show "Updated content is coming soon." so nothing old is visible, as promised to Thomas on Dec 21-22.
3. **Copy two values** (Project Settings > **API** or "API Keys"):
   - **Project URL**, looks like `https://abcdefgh.supabase.co`  -> this is `SUPABASE_URL`
   - The **service_role** key (on the newer screen it is called the **secret** key, starts `sb_secret_...`; the old style is a long `eyJ...` string) -> this is `SUPABASE_SERVICE_KEY`
   - Do NOT use the "anon" / "publishable" key. Never put the service key in the site files or in the browser.
4. Check: **Table Editor** shows `programs` (9 rows), `items` (173), `clients` (1), `worksheet_answers` (empty). **Storage** shows a private bucket called `members-files`.

The TEST client's code is at the bottom of `thomas-library-seed.sql` (search for `TEST-`). It sees every program. Use it to test, then delete it in the admin page before launch.

## Part 2. Resend (emails: contact form, quiz, "client finished a worksheet" alerts)

Where: resend.com, signed in as Thomas.
1. **Domains > Add Domain** > `thestagesoflove.com`. Resend shows 3 to 4 DNS records (SPF, DKIM, and usually a return-path). They get added where the domain's DNS is managed (Wix today; ask Thomas where the domain is registered). Do not remove his existing MX records, or his email stops. Wait until the domain says **Verified**.
2. **API Keys > Create API Key** (permission: Sending access, domain: thestagesoflove.com) -> copy it once -> this is `RESEND_API_KEY`.
3. Until the domain is verified, set `TK_FROM_EMAIL` to `onboarding@resend.dev`. Resend only delivers those to Thomas's own Resend login email, which is fine for testing.

## Part 3. Vercel (hosting)

Where: vercel.com, Thomas's account (team Thestagesoflove), project `stagesoflove-site` connected to GitHub repo `Thestagesoflove/stagesoflove-site`, branch `main`.
Also: Thomas upgrades to **Pro** and adds `woodley-cwd` as a team member BEFORE the repo is made private (Hobby cannot deploy a private repo with a second person).

**Project > Settings > Environment Variables.** Add each one for **Production** (and Preview if asked). Then **Deployments > latest > Redeploy**.

| Variable | What to put | Where it comes from |
|---|---|---|
| `SUPABASE_URL` | `https://xxxx.supabase.co` | Supabase, Part 1 step 3 |
| `SUPABASE_SERVICE_KEY` | the service_role / secret key | Supabase, Part 1 step 3 |
| `MEMBERS_SECRET` | a long random string (40+ characters) | make one, see below |
| `EDITOR_SESSION_SECRET` | a different long random string (32+ characters) | make one, see below |
| `MEMBERS_ADMIN_PASSWORD` | the password for `/admin.html` (Thomas's Client Library admin) | Woodley picks a strong one, hands it to Thomas in person or by phone, never by email |
| `RESEND_API_KEY` | `re_...` | Resend, Part 2 step 2 |
| `TK_FROM_EMAIL` | `Thomas Kuster <hello@thestagesoflove.com>` (an address on the verified domain) or `onboarding@resend.dev` until verified | Thomas decides the sender name |
| `TK_NOTIFY_EMAIL` | `thomas@thestagesoflove.com` | where contact messages and "finished a worksheet" alerts go |
| `QUIZ_SITE_URL` | `https://stagesoflove-site.vercel.app` now, `https://www.thestagesoflove.com` after the domain moves | the site address, no trailing slash |
| `QUIZ_ALLOWED_ORIGIN` | the same address as `QUIZ_SITE_URL` | same |

Do **not** add `MEMBERS_DEMO` (it must not exist).

Make a random secret in PowerShell (run it twice, once for each secret, and paste straight into Vercel):

```powershell
-join ((48..57)+(65..90)+(97..122) | Get-Random -Count 48 | ForEach-Object {[char]$_})
```

## Part 4. Turn demo mode off

1. In the site repo, `public/mode.js` says `window.TK_DEMO = true;`. Change it to `window.TK_DEMO = false;`, commit, push to `main` (Vercel redeploys).
2. Do this only after Parts 1 to 3 are done, or the library and forms will fail.
3. The grey "Demo" pill and the demo hints on the sign-in pages disappear.

## Part 5. Thomas's site-editor code

In the site repo folder: `npm run editor:set-code -- --sql` prints one SQL statement and a one-time code. Run the SQL statement in the Supabase SQL Editor, send Thomas the code. He signs in at `/edit` with it and then chooses his own password.

## Part 6. Test it for real (about 15 minutes)

- [ ] `/members.html`: sign in with the TEST code. All programs show; Relationship ReFresh and Partners for Life say "coming soon".
- [ ] Open a lesson > Worksheets > type something. The note under it says "Thomas can see your answers". Reload; the answer is still there. Open the same code in a private window; the answer is there too (this proves it is in the database, not the browser).
- [ ] Tap **I am finished with this worksheet**. Thomas gets an email "Test client finished a worksheet".
- [ ] `/admin.html` > Worksheets > New worksheet: add two questions, Save, then add it to a lesson with "+ Worksheet", open it as the TEST client and answer it.
- [ ] `/admin.html`: sign in with `MEMBERS_ADMIN_PASSWORD`. **Worksheet answers** tab shows the answer. Open it with **Read**.
- [ ] Admin > Clients: add a real client, copy their code, sign in as them in a private window.
- [ ] Admin > Clients: **delete the TEST client**.
- [ ] A file Download (a PDF in a lesson) opens. A Google Drive "Open" audio link opens.
- [ ] Contact form sends and arrives in Thomas's inbox. Quiz "email me my result" arrives.
- [ ] `/edit`: sign in, change a sentence, Publish, reload the page, then Restore previous.
- [ ] A "Copy link to this lesson" link, opened in a private window, signs in and lands on that lesson.

## Known limits (say these out loud to Thomas)

- The PDFs, worksheets and course files that ship with the site live in the public site folder. Someone who guesses a file link could open it without signing in. The class audio is on Google Drive, "anyone with the link". Moving all of these into the private storage bucket is a good next step.
- Clients sign in with a code, not an account. A code shared with a friend works for the friend.
- Worksheet answers for clients who are not signed in (the public Webinars page) stay only in that visitor's browser.

## Later (not needed for handoff)

- Domain: find where thestagesoflove.com is registered, point it at Vercel, keep the MX (email) records, do not cancel Wix until done.
- Remove noindex and the robots block; Search Console and Analytics under Thomas's account.
- Bring the 8 Wix clients over: add each in the admin page, pick their programs, send them their code.
- Each of his four accounts gets its own password and two-step verification (with Thomas present).
