# UiTM SmartRide V2.3 — Supabase campus journey-planning pilot

Mobile-friendly React/Vite campus journey planner with Supabase Auth and PostgreSQL. The earlier prototype remains on main. This branch replaces hardcoded accounts with email/password authentication, email confirmation, private student profiles, password reset, and personal journey plans. Without backend configuration the public planner still runs.

**Not a live ride-booking service.** Campus presets remain illustrative. Road mode uses provider road distance and estimated duration when configured; neither mode is live navigation or a transport quote. Saving a plan does not dispatch any vehicle or reserve or pay for a ride. A self-reported matric number and verified email are not proof of current university enrollment. Obtain university authorization and confirm the approved email domain before any student pilot.

## Upgrade an existing V2.3 project to V2.4

1. Keep your private `.env.local` in the folder containing package.json, then run `npm ci`.
2. In the existing Supabase project SQL Editor, run only `supabase/migrations/004_driver_applications.sql`. It is safe to rerun and does not remove existing profiles or journey plans.
3. Restart the app. A signed-in student with a completed profile can open **Become a driver**, submit one application, and view its status.
4. Submission is not approval. V2.4 deliberately gives applicants no permission to update status and includes no passenger acceptance, payment, document upload, or live driver mode. An authorized administrator workflow must be implemented and independently reviewed before those features are enabled.

Use invented test credentials unless the university has approved collecting real driver information. Do not upload identity documents to this prototype.

## Upgrade an existing V2.1 or V2.2 project

1. Download V2.3 into a separate directory. Privately copy your existing `.env.local` next to the new package.json (never commit it). Run `npm ci` and `npm run dev` (Windows PowerShell: `npm.cmd ci`, `npm.cmd run dev`).
2. In the existing Supabase project's SQL Editor, run **only** `supabase/migrations/003_road_journeys.sql`. It also includes the V2.2 edit migration. Do not rerun schema.sql. It creates a separate owner-only road_journey_plans table and retains profiles and all existing preset plans. It is rerunnable. Retest two authorized accounts and denied access before use with students.
3. In Explore choose **Road route** (new) or **Campus presets** (existing). Road mode requires an approved Geoapify project key. Campus presets continue to work without it.
4. In road mode, search two public places, choose actual geocoding results, then calculate the route. Search results are limited to an approximate Shah Alam / nearby Klang Valley pilot rectangle (latitude 2.85–3.35, longitude 101.25–101.90), and routes up to 100 km. No live location permission is requested. Changing or swapping endpoints clears the previous route and requires a new calculation.
5. Confirm the displayed road distance, time estimate, and illustrative fare (RM3 plus RM1/km; divide by the number of travellers for shared plans). The Road route mode uses actual provider road-route distance, not fixed campus fares. Save, edit/recalculate, or remove road journeys in My plans under Saved road journeys. Preset plans remain under their own heading. No booking or payment occurs.

## Live pickup tracking (demo)

Two phones, one as the rider and one as the driver. No SQL: it uses Supabase Realtime Broadcast and Presence, and nothing is stored.

1. Rider: Explore, Road route, pick two places, Calculate, then **Request a driver**.
2. Driver: open the **Driver** tab. The request appears. Tap **Accept** and allow location. The driver should keep the screen open.
3. The rider sees the driver's marker move, plus distance and a rough ETA. The driver taps **I've arrived at pickup** when there.

**No Supabase dashboard access?** You only need the project URL and publishable key (they are public by design, so a teammate can send them). Put them in `.env.local` with `VITE_STUDENT_EMAIL_DOMAIN=demo.test` and `VITE_LIVE_DEMO=true`; in demo mode nobody signs in and each person types a first name. Or create your own free Supabase project and use its URL and key.

Phone GPS only works on HTTPS (the GitHub Pages site is fine; `http://192.168.x.x` is not). Any signed-in student can open the Driver tab: there is no driver role or approval yet. Channels are public, so add private channels and a driver role before a real pilot. Keep the app open on both phones, because a closed tab ends the ride.

## Connect road routing (optional)

Ask the project owner/authorized supervisor to create or supply a restricted Geoapify browser key. Consult the provider's eligibility, terms, privacy policy, usage limits and project approval. No paid upgrade is needed for a small development pilot; verify limits before use. The app does not create any provider account for you.

Add a fourth line to your existing `.env.local`:

```dotenv
VITE_GEOAPIFY_KEY=your_approved_browser_key
```

Restrict the key to approved localhost and deployment origins/referrers in the provider dashboard, keep it out of Git and screenshots, and restart Vite. Vite variables are included in browser code: this must be a restricted browser key, not a secret/server key. If not configured or a request fails, no road estimate is invented. The previous campus preset mode remains available. Use the correct localhost port in the provider settings.

Geoapify geocoding and routing requests happen only when the user chooses Search or Calculate. The service sees submitted public location queries, route coordinates, and normal network metadata, but receives no student ID, email, password, or Supabase token from this app. Avoid sensitive/private addresses; get the institution's privacy approval before a pilot. Only explicitly saved road plans store labels, coordinates, distance and estimated duration in the owner's RLS-protected Supabase table. No location history, precise device GPS tracking or driver matching is included. Maps load Geoapify/OpenStreetMap raster tiles and plot the returned route using Leaflet. Travel time is an estimate, not live traffic or turn-by-turn navigation. Client estimates are editable/untrusted and never used for charging.

Official provider docs:
- https://apidocs.geoapify.com/docs/geocoding/
- https://apidocs.geoapify.com/docs/routing/
- https://apidocs.geoapify.com/docs/maps/map-tiles/
- https://myprojects.geoapify.com/help/api-keys/

## Run

```sh
npm ci
npm run dev
npm test
npm run build
```

On PowerShell if npm.ps1 is blocked, use npm.cmd instead.

## Connect Supabase (new database)

1. Create an educational/test project in the Supabase Dashboard, using an authorized account. No paid upgrade is necessary for the development pilot.
2. In the Connect dialog or Project Settings → API Keys, get your Project URL and **publishable key** (sb_publishable_...). Never place the secret key, service-role key, database password or personal access token in Vite or Git.
3. Make a new file `.env.local` beside package.json by copying `.env.example`. Add the project URL, publishable key, and confirmed approved student email domain (without @). The placeholder is intentionally empty. Restart Vite after editing.
4. Open Authentication → Providers / Sign In, enable email/password and **Confirm email**, and review password policy (at least eight characters). Keep real account data out until security checks pass. The default email sender is restricted/rate-limited; configure an authorized SMTP sender for actual student testing as needed.
5. Open Authentication → URL Configuration. Set the Site URL and add the exact local redirect URL `http://localhost:5173/uitm-smartride/`. Use the actual port if different. For an approved production deployment, add its precise HTTPS URL too. The SDK uses PKCE, so open confirmation/recovery links in the same browser used to request them. Use a regular browser for authentication, not the VS Code embedded preview.
6. Open SQL Editor, click New query and copy the contents of `supabase/schema.sql`. Change the literal `replace-with-approved-domain.invalid` to the same confirmed student domain as the env variable, then run the SQL once in a **new project**. If using an existing project, review migrations first; do not rerun blindly.
7. Verify the new profiles, journey_plans and road_journey_plans tables have row-level security enabled; the SQL denies anonymous access and limits authenticated records to the owner with an email-confirmed approved-domain account. Never disable RLS to troubleshoot. Profile changes and account deletion require additional approved workflows.
8. Launch the app and test sign-up, email confirmation, password reset, sign-out, profile creation, saving/removing plans and reloading from another device. Test two separate accounts and an unconfirmed or non-approved-domain account to verify access is denied. Use authorized test accounts and invented matric identifiers during development, not real student records.

Supabase docs: https://supabase.com/docs/guides/getting-started/quickstarts/reactjs ; https://supabase.com/docs/guides/database/postgres/row-level-security ; https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail

The Supabase SDK manages access/refresh tokens; no passwords are kept in application database tables. The public browser key is not privileged; RLS is the security boundary. Account enrollment verification, privacy notice, retention/erasure workflow, restricted email delivery, rule auditing and transport approvals remain launch prerequisites. The client fare estimate is not trusted for operational billing, which is not implemented.

## Before publishing

Real ride matching, eligible/approved drivers, live GPS tracking, notifications, payments and operational backend remain future work. Complete privacy and compliance reviews, security tests, abuse monitoring, support contacts and device testing first. Do not expose demo data or misrepresent saved plans as bookings. Keep the existing GitHub Pages deployment on main until reviewed and authorized. Build variables must be supplied at build time; never commit secret credentials.
