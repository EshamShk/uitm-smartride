# UiTM SmartRide V2.4 — campus journey-planning pilot

Mobile-friendly React/Vite planner with Supabase Auth, private saved plans, campus fare estimates, road-route previews, and a two-phone ride-navigation demo. Without Supabase account configuration, the public planner can still run.

**This is not a real e-hailing service.** Campus and road fares are illustrative. A route preview is not turn-by-turn navigation; the driver demo can open Google Maps for directions. Saving a plan does not dispatch a vehicle, reserve a ride, or collect payment. A confirmed university email and self-reported matric number do not prove enrollment or driver eligibility. Obtain university authorization and independently verify drivers before any student pilot.

## Upgrade an existing V2.3 project to V2.4

1. Keep your private `.env.local` in the folder containing package.json, then run `npm ci`.
2. In the existing Supabase project SQL Editor, run only `supabase/migrations/004_driver_applications.sql`. It is safe to rerun and does not remove existing profiles or journey plans.
3. Restart the app. A signed-in student with a completed profile can open **Become a driver**, submit one application, and view its status.
4. Submission is not approval. V2.4 deliberately gives applicants no permission to update status and includes no passenger acceptance, payment, document upload, or live driver mode. An authorized administrator workflow must be implemented and independently reviewed before those features are enabled.

Use invented test credentials unless the university has approved collecting real driver information. Do not upload identity documents to this prototype.

## Upgrade an existing V2.1 or V2.2 project

1. Download V2.3 into a separate directory. Privately copy your existing `.env.local` next to the new package.json (never commit it). Run `npm ci` and `npm run dev` (Windows PowerShell: `npm.cmd ci`, `npm.cmd run dev`).
2. In the existing Supabase project's SQL Editor, run **only** `supabase/migrations/003_road_journeys.sql`. It also includes the V2.2 edit migration. Do not rerun schema.sql. It creates a separate owner-only road_journey_plans table and retains profiles and all existing preset plans. It is rerunnable. Retest two authorized accounts and denied access before use with students.
3. In Explore choose **Road route** or **Campus presets**. Road mode currently uses public Photon place search and OSRM route previews; it does not need a Geoapify key. Campus presets continue to work without a map service.
4. In road mode, search two public places, choose actual geocoding results, then calculate the route. Search results are limited to an approximate Shah Alam / nearby Klang Valley pilot rectangle (latitude 2.85–3.35, longitude 101.25–101.90), and routes up to 100 km. No live location permission is requested. Changing or swapping endpoints clears the previous route and requires a new calculation.
5. Confirm the displayed road distance, time estimate, and illustrative fare (RM3 plus RM1/km; divide by the number of travellers for shared plans). The Road route mode uses actual provider road-route distance, not fixed campus fares. Save, edit/recalculate, or remove road journeys in My plans under Saved road journeys. Preset plans remain under their own heading. No booking or payment occurs.

## Live ride navigation (private demo only)

The two-phone flow is explicitly disabled by default. It uses Supabase Realtime Broadcast and Presence; no ride record is stored. Channels are public and are not an authorization boundary. Use only fictional names and locations in a private test. Do not enable this for real riders.

For a controlled test, put these settings in your private `.env.local` beside package.json, along with the Supabase URL, publishable key, and a valid `VITE_STUDENT_EMAIL_DOMAIN` value:

```dotenv
VITE_LIVE_DEMO=true
VITE_LIVE_RIDES_ENABLED=true
```

Restart Vite after changing settings. Both settings must be true. Keep `VITE_LIVE_RIDES_ENABLED=false` in public builds.

1. Rider: Explore → Road route, select two public places, then choose **Request demo driver** to start waiting immediately. Calculating the route first is optional and only needed to preview its estimated fare and time.
2. Driver: open **Driver → Live ride demo**, choose **Go online (demo)**, then accept the fictional request.
3. Driver: choose **Open pickup directions** to open Google Maps, then mark arrival. Confirm the demo participant before choosing **Start demo trip**.
4. During the trip, use **Open destination directions**. Choose **Complete demo trip** to end location sharing.

Location permission is requested only after a demo request is accepted. GPS generally requires HTTPS; local network addresses such as `http://192.168.x.x` are not secure contexts. The rider/driver names, pickup and destination, and active driver location can be visible to other people connected to these public channels. Google Maps receives the destination coordinates when its directions link is opened. Do not use this flow with real trips, accounts, or personal information.

Before a real service, replace public demo channels with private, server-authorized rides, approved-driver checks, durable ride states, and atomic ride acceptance. Add identity verification, cancellation and support operations, safety review, privacy controls, and tested incident handling first.

## Road previews and directions

Place search currently uses Photon and route previews use OSRM. Search and route coordinates are sent to those services, along with ordinary network metadata. Use public meeting points only. The providers are public services; review their terms, availability, and attribution requirements before any wider deployment, and select an institution-approved provider with suitable limits for a real pilot.

The route shown in SmartRide is a preview, not turn-by-turn guidance or live traffic. During the driver demo, **Open pickup directions** and **Open destination directions** create a Google Maps directions link. Google Maps may open in the browser or its app. Google receives the destination coordinates. The driver should follow the navigation app’s directions.

## Review a road journey

After selecting public pickup and destination locations and calculating a road route, choose **Review journey** to see the endpoints, duration, distance, private/shared type, departure and estimated fare breakdown. The review is a planning step only; Save to My plans retains the owner-scoped personal record. It does not send a driver request, book transport or make a payment. No migration is needed.

## Saved road journey library

In My plans, search saved road journeys by pickup or destination, filter by journey type, and sort by newest, shortest distance or lowest personal fare estimate. The summary shows the count, distance and estimated personal cost of visible saved plans, not actual spending or confirmed bookings. Search and filtering are local to the signed-in account; no database migration or new personal data is required. Existing edit and remove actions are retained.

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
