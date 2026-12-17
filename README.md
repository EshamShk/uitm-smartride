# UiTM SmartRide V2.0 — Supabase campus journey-planning pilot

Mobile-friendly React/Vite campus journey planner with Supabase Auth and PostgreSQL. The earlier prototype remains on main. This branch replaces hardcoded accounts with email/password authentication, email confirmation, private student profiles, password reset, and personal journey plans. Without backend configuration the public planner still runs.

**Not a live ride-booking service.** Fares and route coordinates are illustrative, not navigation or quotes. Saving a plan does not dispatch any vehicle or reserve or pay for a ride. A self-reported matric number and verified email are not proof of current university enrollment. Obtain university authorization and confirm the approved email domain before any student pilot.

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
7. Verify the new profiles and journey_plans tables have row-level security enabled; the SQL denies anonymous access and limits authenticated records to the owner with an email-confirmed approved-domain account. Never disable RLS to troubleshoot. Profile changes and account deletion require additional approved workflows.
8. Launch the app and test sign-up, email confirmation, password reset, sign-out, profile creation, saving/removing plans and reloading from another device. Test two separate accounts and an unconfirmed or non-approved-domain account to verify access is denied. Use authorized test accounts and invented matric identifiers during development, not real student records.

Supabase docs: https://supabase.com/docs/guides/getting-started/quickstarts/reactjs ; https://supabase.com/docs/guides/database/postgres/row-level-security ; https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail

The Supabase SDK manages access/refresh tokens; no passwords are kept in application database tables. The public browser key is not privileged; RLS is the security boundary. Account enrollment verification, privacy notice, retention/erasure workflow, restricted email delivery, rule auditing and transport approvals remain launch prerequisites. The client fare estimate is not trusted for operational billing, which is not implemented.

## Before publishing

Real ride matching, eligible/approved drivers, GPS routing, live notifications, payments and operational backend remain future work. Complete privacy and compliance reviews, security tests, abuse monitoring, support contacts and device testing first. Do not expose demo data or misrepresent saved plans as bookings. Keep the existing GitHub Pages deployment on main until reviewed and authorized. Build variables must be supplied at build time; never commit secret credentials.
