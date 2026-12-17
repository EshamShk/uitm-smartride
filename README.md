# UiTM SmartRide V2.0 — campus journey-planning pilot

A mobile-friendly React/Vite campus mobility interface. The earlier prototype remains on main. This branch replaces the hardcoded demo accounts with Firebase-ready email/password authentication, email verification, private student profiles, and personal saved journey plans. The public planner works without Firebase configuration.

**Not a live ride-booking service.** Fare estimates and map coordinates are illustrative, not actual quotes or navigation. Saving a plan does not dispatch a driver, match riders, charge money or reserve a ride. The previous simulated driver dashboard, fake ride history and demo login are not exposed in this pilot. University student status is not verified by a self-reported matric number. Verify the approved email domain with UiTM before enabling accounts.

## Run locally

```sh
npm ci
npm run dev
npm test
npm run build
```

## Connect your own Firebase project

1. Create a project and register a Web app in the Firebase console. Obtain its public web configuration (API key, auth domain, project ID, app ID). Do not use a university portal password, service-account key, or admin credential.
2. Under Authentication, enable Email/Password and configure authorized domains and verification/reset email templates. Enable email enumeration protection and an appropriate password policy.
3. Create a Firestore database in production mode. Confirm the approved student email domain with the university; the app does not implement university SSO or student directory verification.
4. Copy `.env.example` to `.env.local` and set the five values. The domain value must not include an @.
5. Update the placeholder in `firestore.rules` to the approved full email domain, escaping dots with `[.]` in the regex. The placeholder intentionally denies ordinary accounts until configured. Confirm the same domain in both the rules and frontend.
6. Deploy the rules through the Firebase console or Firebase CLI from the project directory. Never deploy open/test-mode rules.
7. Restart the dev server. Register using an account you control; verify the email, complete the profile and save a journey. Test a second account cannot read the first account's profile/plans. Test unverified email and non-approved domain denial, invalid documents, and deletion. Run a Firebase Emulator rules test before a public release.

Firebase docs: https://firebase.google.com/docs/web/setup ; https://firebase.google.com/docs/auth/web/password-auth ; https://firebase.google.com/docs/firestore/security/rules-conditions

The app uses Firebase SDK-managed auth sessions and tokens. No passwords are stored in Firestore or the repository. Profiles and saved plans are private by UID and verified email domain. Shared fares are estimates divided by the chosen number of travellers; no payment processor exists. No Admin SDK or server secret is used in the frontend.

## Before publishing

This is a development pilot, not a university-approved service. Complete privacy and data retention/erasure arrangements (self-service account deletion is not yet implemented), support contacts, Firebase App Check/abuse monitoring where appropriate, device testing, a rules audit, and university/transport approvals. Real ride matching, approved-driver workflows, real GPS routing, live notifications, payment and any operational transport backend remain future work. Retain the previous branch for academic demonstrations rather than mixing demo data into real accounts.

Build with `npm run build`; the existing GitHub Pages script is available, but do not deploy the live account-enabled app until the above checks and approvals are complete. Configure the public environment variables in the deployment build, not as committed secrets.
