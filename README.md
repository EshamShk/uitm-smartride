# UiTM SmartRide — journey planning and e-hailing foundation

Mobile-friendly React/Vite journey planner with Supabase Auth, private saved plans, campus fare estimates, and road-route previews. **Ride booking and driver onboarding are unavailable. This repository is not ready to accept or dispatch real trips.** See [the production readiness checklist](docs/REAL_EHAILING_READINESS.md) for the repo audit, target architecture, legal and operational gates, and launch checklist.

## Existing V2.3 database notes

The current app does not expose driver applications or ride booking. Do not apply the driver-application migration to a new project for this branch. If an existing Supabase project already has the driver application table, coordinate with its owner before changing permissions or removing records; the table may contain personal and vehicle information. See the production checklist for the required review.

## Upgrade an existing V2.1 or V2.2 project

1. Download V2.3 into a separate directory. Privately copy your existing `.env.local` next to the new package.json (never commit it). Run `npm ci` and `npm run dev` (Windows PowerShell: `npm.cmd ci`, `npm.cmd run dev`).
2. In the existing Supabase project's SQL Editor, run **only** `supabase/migrations/003_road_journeys.sql`. It also includes the V2.2 edit migration. Do not rerun schema.sql. It creates a separate owner-only road_journey_plans table and retains profiles and all existing preset plans. It is rerunnable. Retest two authorized accounts and denied access before use with students.
3. In Explore choose **Road route** or **Campus presets**. Road mode currently uses public Photon place search and OSRM route previews; it does not need a Geoapify key. Campus presets continue to work without a map service.
4. In road mode, search two public places, choose actual geocoding results, then calculate the route. Search results are limited to an approximate Shah Alam / nearby Klang Valley pilot rectangle (latitude 2.85–3.35, longitude 101.25–101.90), and routes up to 100 km. No live location permission is requested. Changing or swapping endpoints clears the previous route and requires a new calculation.
5. Confirm the displayed road distance, time estimate, and illustrative fare (RM3 plus RM1/km; divide by the number of travellers for shared plans). The Road route mode uses actual provider road-route distance, not fixed campus fares. Save, edit/recalculate, or remove road journeys in Advance Plans under Saved road journeys. Preset plans remain under their own heading. No booking or payment occurs.

## Journey review and saved road journey library

After calculating a road route, select **Review journey**. Review the endpoints, estimated road distance and travel time, departure, and illustrative fare breakdown. Return to the planner to make changes or save the private plan. The review does not request a driver or initiate a payment.

In **Advance Plans → Saved road journeys**, search pickup and destination labels, filter private/shared plans, and sort by most recently saved, shortest road distance or lowest personal estimate. Summary values reflect the currently shown plans, not actual spending or confirmed trips. Existing saved plans can still be edited or removed. This update uses the existing road journey table and requires no new database migration.

## Advance Plans and public-area shortcuts

The former My plans tab is now **Advance Plans**. Choose **Plan ahead**, select two public road locations (or campus presets), calculate/review the estimate, and select a future date and time. Dates are interpreted as Malaysia time (UTC+08:00). Existing dated plans are grouped as upcoming or past departure dates; undated plans remain available. A past date is not a completed trip. Edit/reschedule or remove private plans as before. No reservation, dispatch, payment or driver request occurs. The inactive Driver navigation has been removed from the planner interface; existing disabled service components and safety boundaries are unchanged.

Suggested places use existing campus-area presets. Recent destinations come only from the signed-in owner's saved road journeys; no GPS or extra search history is collected. The Home, Work/Campus and extra shortcut slots store only IDs of existing public-area presets, not private addresses or schematic coordinates. Choosing a shortcut pre-fills a search; explicitly select the actual matching road location before calculating. To use arbitrary public road locations, search in the planner itself.

**Existing database update:** after the owner reviews the new owner-only RLS table, run only `supabase/migrations/005_saved_place_shortcuts.sql` on a development Supabase project that already has the approved base schema (and 003 road journeys). It is independent of the unused driver application migration 004. Existing plans and profiles remain untouched. Without 005, road/campus journey planning continues to work and the saved-place panel reports that setup is needed. New test projects can run 005 after the approved base schema. Verify two authorized test accounts cannot read, update or remove one another's shortcuts, and verify anonymous access is denied. No real student addresses or driver data are needed for testing.

## Ride bookings and driver onboarding

Both features are currently unavailable in the app. The previous browser-to-browser ride path has been removed. There is no authoritative ride database, dispatch service, verified driver/vehicle registry, payment processing, private ride access, or operational safety system in this repository.

Do not accept real trip requests or collect real driver documents through this application. Read [the production readiness checklist](docs/REAL_EHAILING_READINESS.md) before planning any launch.

## Road previews and directions

Place search currently uses Photon and route previews use OSRM. Search and route coordinates are sent to those services, along with ordinary network metadata. Use public meeting points only. The providers are public services; review their terms, availability, and attribution requirements before any wider deployment, and select an institution-approved provider with suitable limits for a real pilot.

The route shown in SmartRide is a planning preview, not turn-by-turn guidance or live traffic. Place search and route coordinates are sent to the selected providers. Obtain an approved commercial mapping provider and review its terms, data processing, reliability, and attribution before any operational launch.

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

## Release status

This repository is a journey planner and development foundation, not an operating e-hailing platform. Real dispatch, driver/vehicle eligibility checks, payments, safety support, privacy operations, and APAD operating authorization are not implemented. Keep ride booking and driver onboarding unavailable until every required gate in [the production readiness checklist](docs/REAL_EHAILING_READINESS.md) is evidenced and reviewed.

The project uses a browser publishable key only. Never commit secret keys, service-role credentials, database passwords, or personal access tokens. Build variables are included in browser output and must never contain server secrets.
