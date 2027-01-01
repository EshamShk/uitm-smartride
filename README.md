# UiTM SmartRide — journey planning and e-hailing foundation

Mobile-friendly React/Vite journey planner with Supabase Auth, private saved plans, campus fare estimates, and road-route previews. **Ride booking and driver onboarding are unavailable. This repository is not ready to accept or dispatch real trips.** See [the production readiness checklist](docs/REAL_EHAILING_READINESS.md) for the repo audit, target architecture, legal and operational gates, and launch checklist.

## Existing V2.3 database notes

The current app does not expose driver applications or ride booking. Do not apply the driver-application migration to a new project for this branch. If an existing Supabase project already has the driver application table, coordinate with its owner before changing permissions or removing records; the table may contain personal and vehicle information. See the production checklist for the required review.

## Upgrade an existing V2.1 or V2.2 project

1. Download V2.3 into a separate directory. Privately copy your existing `.env.local` next to the new package.json (never commit it). Run `npm ci` and `npm run dev` (Windows PowerShell: `npm.cmd ci`, `npm.cmd run dev`).
2. In the existing Supabase project's SQL Editor, apply `supabase/migrations/003_road_journeys.sql` if road plans are not set up, then apply `supabase/migrations/008_saved_road_places.sql`. These migrations retain profiles and existing plans. Leave the base schema untouched. Retest two authorized accounts and denied access before use with students.
3. In Explore choose **Road route** or **Campus presets**. Road mode uses Photon and OSRM by default. Set `VITE_GEOAPIFY_KEY` to use Geoapify for search and route calculations. Campus presets continue to work without a map service.
4. In road mode, search two public places, choose actual geocoding results, then calculate the route. Search results are limited to an approximate Shah Alam / nearby Klang Valley pilot rectangle (latitude 2.85–3.35, longitude 101.25–101.90), and routes up to 100 km. No live location permission is requested. Changing or swapping endpoints clears the previous route and requires a new calculation.
5. Confirm the displayed road distance, time estimate, and illustrative fare (RM3 plus RM1/km; divide by the number of travellers for shared plans). The Road route mode uses actual provider road-route distance, not fixed campus fares. Save, edit/recalculate, or remove road journeys in My plans under Saved road journeys. Preset plans remain under their own heading. No booking or payment occurs.
6. In **Account → Saved places**, add, edit, or remove public meeting points. These places appear as pickup and destination shortcuts in the road planner.

## Campus presets

Choose two different stops within the UiTM Shah Alam main campus. Both private and shared journeys show a fixed total of RM3. Use the star in the journey review to store a favourite destination in the current browser. Off-campus trips use Road route.

Apply `supabase/migrations/009_campus_presets.sql` after the base schema to enable saving new campus plans. Existing preset plans can still be viewed and edited. Confirm a campus trip appears in My plans after refreshing.

## Simple demo driver registration

Signed-in students can open **Account → Driver registration (demo)** and submit a display name, vehicle type and seat count. The sample is saved to their Supabase account and can be viewed or edited on another device after signing in. The app shows a pending demo status. Students can remove the sample.

This uses account metadata for a self-reported demo profile. It does not provide an administrator review queue, approve applications or activate driver access. Do not collect identity documents or use the demo status to decide driver eligibility. Existing paired demo access remains separate.

## Ride bookings and driver onboarding

Real ride booking and driver onboarding are unavailable. The app contains an isolated simulation for paired test accounts.

Do not accept real trip requests or collect real driver documents through this application. Read [the production readiness checklist](docs/REAL_EHAILING_READINESS.md) before planning any launch.

## Direct campus demo orders

After applying the paired demo migrations, apply `supabase/migrations/010_campus_ride_demo.sql` to the same development project. This extends the existing ride demo with campus stops and a fixed RM3 total fare. Rebuild and deploy the app with the demo enabled. A paired rider can select two Campus presets and tap **Order now – RM3 (demo)**. The paired driver can view and accept the request in **Driver → Demo rides**. Saving a plan remains separate from ordering. This demo still supports one active ride per pair.

## Journey planning and paired demos in one test build

1. Use an isolated Supabase development project with the base schema installed. Apply `006_instant_ride_demo.sql` and then `007_advance_demo.sql` in the migrations directory. Advance Booking uses the same rider and driver membership as Demo rides. On an existing development project with a pair, keep those membership rows.
2. For a new pair, have a Supabase administrator create one row in `private.ride_demo_sessions` and add two confirmed test-account user IDs to `private.ride_demo_members`, one with the `rider` role and one with the `driver` role. Use the same session ID for both rows.
3. Set `VITE_SMARTRIDE_RIDE_DEMO=true` in `.env.local` and restart the dev server or rebuild for hosting. Each account uses the same app URL. Demo menus appear after Supabase confirms the signed-in account's membership.

   | Account | Demo menu |
   | --- | --- |
   | Regular student | Journey planning, with no demo menu |
   | Paired rider | **Advance** opens scheduled demos. **Demo rides** in the same menu shows instant ride status. Start either request with sample public stops in **Explore → Road route**. |
   | Paired driver | **Driver** opens instant demos. **Advance** in the same menu opens scheduled requests for confirmation. |

4. Test with a regular student and the two paired accounts in separate browser profiles. Check that both test accounts see the same demo request and that switching to a regular account removes demo access. Use an isolated Supabase test project for a hosted combined demo. For a planning-only deployment, use `VITE_SMARTRIDE_RIDE_DEMO=false`.

## Road previews and directions

Search queries go to Photon and route coordinates go to OSRM by default. With a configured Geoapify key, Geoapify handles both requests. MapLibre uses OpenFreeMap for the basemap. When WebGL is unavailable, the route preview uses Leaflet with Geoapify tiles if configured. Use public meeting points only. Review the selected providers' terms, availability, privacy, and attribution requirements before inviting students.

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
6. Open SQL Editor, click New query and copy the contents of `supabase/schema.sql`. Change the literal `replace-with-approved-domain.invalid` to the same confirmed student domain as the env variable, then run the SQL once in a **new project**. Run `supabase/migrations/008_saved_road_places.sql` in a separate query. Use the upgrade steps above for existing projects.
7. Verify that `profiles`, `journey_plans`, `road_journey_plans` and `saved_road_places` have row-level security enabled. Verify the relevant owner and email-confirmation restrictions before inviting users. Profile changes and account deletion require additional approved workflows.
8. Launch the app and test sign-up, email confirmation, password reset, sign-out, profile creation, saving/removing plans and reloading from another device. Test two separate accounts and an unconfirmed or non-approved-domain account to verify access is denied. Use authorized test accounts and invented matric identifiers during development, not real student records.

Supabase docs: https://supabase.com/docs/guides/getting-started/quickstarts/reactjs ; https://supabase.com/docs/guides/database/postgres/row-level-security ; https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail

The Supabase SDK manages access/refresh tokens; no passwords are kept in application database tables. The public browser key is not privileged; RLS is the security boundary. Account enrollment verification, privacy notice, retention/erasure workflow, restricted email delivery, rule auditing and transport approvals remain launch prerequisites. The client fare estimate is not trusted for operational billing, which is not implemented.

## Release status

This repository is a journey planner and development foundation, not an operating e-hailing platform. Real dispatch, driver/vehicle eligibility checks, payments, safety support, privacy operations, and APAD operating authorization are not implemented. Keep ride booking and driver onboarding unavailable until every required gate in [the production readiness checklist](docs/REAL_EHAILING_READINESS.md) is evidenced and reviewed.

The project uses a browser publishable key only. Never commit secret keys, service-role credentials, database passwords, or personal access tokens. Build variables are included in browser output and must never contain server secrets.
