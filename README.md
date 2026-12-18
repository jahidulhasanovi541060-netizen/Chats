# RandomTalk — Full starter project

A responsive anonymous text-chat starter with:
- WhatsApp-style green theme by default + Minimal White switch in Settings
- Mobile-first custom Messenger-like layout
- Adult-only entry gate (18+)
- Anonymous Supabase sign-in (no email/password account)
- Random waiting-room matchmaking SQL function
- Realtime text messages
- Message search, emoji picker, message counter, report and block controls
- Phone/email-like text warning
- No phone/email/social-ID exchange, no direct calls, no image/voice uploads

## Important status
The project opens in **Demo mode** until you add your own Supabase project URL and public anon key to `app.js`. Demo mode does not connect strangers; messages stay in the current browser session. After Supabase setup, the included SQL provides a basic matchmaking and messaging backend. Before a public launch, get the SQL and app reviewed, add stronger moderation, rate limits, abuse detection, privacy/terms pages, and test with multiple devices. Do not market it as fully production-ready just because it deploys.

## A. Create Supabase backend
1. Open https://supabase.com/ and create an account/project.
2. Create a new project and save the database password privately.
3. Open **SQL Editor → New query**.
4. Copy all of `supabase/schema.sql`, paste it, and click **Run**.
5. In **Authentication → Providers**, enable **Anonymous Sign-ins**.
6. In **Database → Replication / Publications**, enable Realtime for `public.rt_messages` (dashboard wording may vary).
7. Open **Project Settings → API**. Copy the Project URL and the `anon` / publishable public key. Never copy the `service_role` secret into the website.

## B. Connect the website
1. Open `app.js`.
2. Replace `SUPABASE_URL = ""` with your Supabase Project URL.
3. Replace `SUPABASE_ANON_KEY = ""` with the public anon/publishable key.
4. Save the file. Do not put any service-role key in frontend code.

## C. Upload to GitHub from Android
1. Download and extract `RandomTalk-Full-Project.zip` on your phone.
2. Sign in to https://github.com/ and create a **Public** repository named `randomtalk`.
3. Open the repository → **Add file → Upload files**.
4. Upload the contents of the extracted project (index.html, styles.css, app.js, README.md, and the `supabase` folder). Do not upload the ZIP inside the repository.
5. Press **Commit changes**.

## D. Publish with Cloudflare Pages
1. Create/sign in at https://dash.cloudflare.com/
2. Open **Workers & Pages → Create → Pages → Connect to Git**.
3. Connect GitHub and select `randomtalk`.
4. Framework preset: **None**.
5. Build command: leave blank.
6. Build output directory: `/` (or `.` if Cloudflare asks for a relative path).
7. Click **Save and Deploy**.
8. Cloudflare gives you a `*.pages.dev` address. Open it on two separate devices/browsers to test.

## E. Before sharing publicly
- Confirm the 18+ restriction and local laws applicable to your service.
- Test matchmaking, sending, leaving, and rematching on at least two separate devices.
- Test report submission and review the reports table regularly.
- Add a real moderation/admin workflow, rate limiting, spam prevention, abuse monitoring, privacy policy, terms, and a contact for safety reports.
- Configure Supabase database backups and monitor usage/quotas.
- Never promise full anonymity: IP/network providers and hosting services may process technical data.
- The included SQL is a starting point. Have its security and privacy reviewed before public production use.

## Troubleshooting
- **Demo mode**: Supabase URL/key are empty or not configured.
- **No match**: a second user must open the site and press Start; stale waiting rooms close after 3 minutes.
- **Messages not appearing live**: enable Realtime for `rt_messages`.
- **Anonymous login fails**: enable Anonymous Sign-ins in Supabase Auth.
- **Permission error**: rerun the SQL in a fresh project and check RLS policies.

## Project files
- `index.html` — app structure and dialogs
- `styles.css` — responsive design and themes
- `app.js` — app logic and Supabase connection
- `supabase/schema.sql` — starter database schema, RLS and matching functions

This is an educational starter, not a managed hosted service. You own the Supabase, GitHub, and Cloudflare accounts and their settings.
