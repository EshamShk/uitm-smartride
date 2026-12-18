# Real e-hailing readiness and launch checklist

**Status: NOT READY FOR REAL RIDES.** This checklist records what the repository contains, the production architecture it needs, and the evidence required before a licensed operator accepts passenger trips. Completing code items alone does not grant permission to operate.

This review is based on the repository source and its Supabase migrations. The team has not supplied access to the teammate-owned Supabase project, APAD application/operating status, a payment-provider account, or an operational support team. Those external systems are therefore not verified here.

## 1. What the repository currently is

### Existing foundations

- React and Vite web application with Supabase Auth.
- Student-domain email confirmation and owner-only saved journey data.
- Campus fare estimates and road-route previews.
- Supabase browser client uses a publishable key; environment files are ignored by Git.
- The base schema enables RLS and scopes profile and saved-plan rows to their owner. The private student-check helper has a fixed empty search path and limited execute grants.
- The review branch includes a CI workflow for dependency installation, unit tests, and a production build.

These are useful foundations for journey planning. They do not implement a transport service.

### Gaps and risks found

- The existing main branch ride implementation uses browser-to-browser Supabase Realtime Broadcast and Presence. Ride state exists in page memory, public channels are not an authorization boundary, and an accept is not protected by a database transaction. A dropped or reloaded page can lose the workflow. The review branch removes that path from the app.
- There is no durable ride table, quote record, dispatch queue, server-side transition API, payment ledger, webhook handler, or operations console.
- Driver application fields are declarations and identifiers, not independently verified credentials. The form has collected contact and vehicle/licence information, but there is no complete administrator review or approved-driver authorization workflow. The review branch disables the intake UI. If migration 004 was already applied to a Supabase project, hiding the form does not revoke its Data API grants; the project owner must review and restrict those grants with a reviewed migration and a data-retention decision.
- Student email confirmation and a self-reported matric number do not verify current enrollment, identity, driver eligibility, or vehicle eligibility.
- Fares are calculated by the browser for planning. They are not a trusted quote and must never be charged as-is.
- Campus preset positions are schematic. They are not valid coordinates for dispatch or navigation.
- The public Photon and OSRM endpoints are useful for a limited preview, but the repository has no production mapping agreement, availability guarantee, or operational routing provider.
- This is a Vite web client with a static GitHub Pages deployment script. It has no API service or native driver app for reliable background location.
- The current CI workflow does not yet test database migrations, row-level policies, concurrent ride acceptance, payment callbacks, mobile location behavior, abuse controls, or operational recovery.

## 2. Target production architecture

Use the database as the source of truth. Use Realtime only to deliver authorized updates; it must not decide who owns or accepts a ride.

1. **Rider app:** sign in, set a precise pickup and destination, receive a server-generated fare quote, confirm a request, follow its status, cancel under published rules, and access support and safety tools.
2. **Driver app:** sign in, pass approval checks, go online, receive eligible offers, accept one offer, navigate, share location only while permitted and relevant, and perform explicit arrival, start, and completion steps.
3. **Operations console:** restricted staff roles for credential review, driver/vehicle suspension, trip support, refunds, incident handling, audit review, and service monitoring.
4. **Trusted API layer:** Supabase Edge Functions or another server API verifies the user session and role, validates each request, applies rate limits, and calls narrowly scoped database functions. No production authorization decision is made only in React.
5. **Postgres transaction core:** durable records for rides, quotes, ride events, driver eligibility, vehicles, payment events, and safety cases. Database functions enforce legal status changes and atomic driver acceptance.
6. **Private update delivery:** private ride topics authorized against a ride-membership table. Only the rider, assigned driver, and explicitly authorized operations staff can join. Clients cannot choose another ride's topic and obtain its data.
7. **External providers:** an institution-approved commercial maps/routing provider, a payment service provider, push/SMS delivery, and identity/credential verification services. Each needs a reviewed contract, data-processing terms, availability plan, and a verified webhook or callback design.

Suggested data boundaries:

- Identity and account records are separate from trips.
- Driver, vehicle, credential status, and approval history are separate from public driver profile details.
- A ride has a server-calculated quote, an authoritative current state, and an append-only event history.
- Current driver location is available only for an active assigned trip or permitted dispatch window, with a short documented retention period.
- Payment intent, provider reference, webhook events, refunds, and settlement reconciliation are separate from fare estimates.
- Safety reports and identity documents have stricter access than ordinary ride records.

### Ride lifecycle and acceptance

Recommended lifecycle:

- requested
- searching
- accepted
- driver_arriving
- arrived
- in_progress
- completed

Terminal outcomes should include rider cancellation, driver cancellation, operator cancellation, no-driver/expired, and payment/refund failure where relevant. Define which roles may cause each transition, the allowed time window, rider/driver notifications, and financial consequences.

Driver acceptance must be an atomic server-side operation. In one transaction, verify that the ride is still searching, the driver and vehicle are approved and unexpired, the driver is online and eligible, and the driver has no conflicting active trip. Claim the ride with a conditional update or lock so that two simultaneous taps cannot assign two drivers. Write the event and dispatch/outbox record in the same transaction. Make requests and callbacks idempotent so retries do not create duplicate trips or charges.

## 3. Launch checklist

Each item needs an owner, evidence link, date, and reviewer. Keep every box unchecked until the evidence exists.

### A. Operating authority and service scope

- [ ] Identify the legal company or institution that will operate the platform and own passenger/driver contracts.
- [ ] Confirm the relevant APAD operating licence, application eligibility, licensed territory, and licence conditions with APAD and Malaysian transport counsel before accepting bookings.
- [ ] Confirm that the operator is registered in the correct e-hailing operator class and is permitted to offer the exact service, territory, fare model, and vehicle type planned.
- [ ] Obtain written UiTM/campus approval for any university name, branding, locations, data access, student recruitment, or campus-only transport operation.
- [ ] Define the launch area, hours, passenger eligibility, private/shared ride rules, service limits, and who is on duty for operations.
- [ ] Approve rider terms, driver terms, cancellation and refund rules, fare disclosures, complaint handling, and contact details.
- [ ] Confirm tax, invoicing, driver settlement, consumer-protection, and record-keeping obligations with qualified local advisers.

### B. Driver and vehicle eligibility

- [ ] Verify identity and eligibility through an approved process; do not treat a checkbox or uploaded image as verification.
- [ ] Verify each driver meets the current APAD/JPJ requirements, including Malaysian citizenship, valid PSV, and registration with a licensed operator.
- [ ] Verify each vehicle has a current e-hailing vehicle permit (eVP), required insurance, roadworthiness, inspection status, registration, passenger capacity, and any operator-specific conditions.
- [ ] Record credential type, issuer, expiry, verifier, verification time, and next recheck date; automatically stop dispatch when a required credential expires.
- [ ] Define secure document collection, access, retention, deletion, and breach procedures before collecting identity or licence images.
- [ ] Implement an administrator review workflow with MFA, least-privilege roles, immutable decisions, reason codes, and an appeal/contact path.
- [ ] Ensure applicants cannot approve themselves, edit their own approval state, or set driver roles through user-editable metadata.
- [ ] Provide driver onboarding, service and safety training, vehicle inspection checks, and a process to suspend a driver or vehicle immediately.

### C. Rider and account controls

- [ ] Decide whether accounts require verified university enrollment, phone verification, or other identity checks; document the purpose and evidence.
- [ ] Keep authentication and authorization separate: a valid login does not make a user a driver or operator.
- [ ] Require MFA for privileged operations staff and protect account recovery against takeover.
- [ ] Implement account deletion, correction, access requests, consent/version history, and support escalation.
- [ ] Avoid collecting matric numbers, identity documents, or other fields unless a reviewed purpose and retention period exist.
- [ ] Add abuse controls for fake accounts, repeated requests, harassment, location scraping, and account sharing.

### D. Booking, dispatch, and trip records

- [ ] Add durable rides, quote snapshots, event history, dispatch offers, and idempotency keys.
- [ ] Define a validated status machine and enforce it in server/database code; clients may request an action but cannot write a status directly.
- [ ] Make driver acceptance atomic and test simultaneous accept attempts, retries, stale offers, and disconnected clients.
- [ ] Add matching rules for driver distance, vehicle capacity, service area, accessibility needs, driver availability, and fair offer expiry.
- [ ] Define what happens when no driver accepts, the driver declines, the rider cancels, either party loses connectivity, or GPS is stale.
- [ ] Persist enough state to restore a trip after a browser/app restart; use notifications and a support fallback for missed updates.
- [ ] Store an immutable audit event for each important state change with actor, server time, source, and safe metadata.
- [ ] Prevent duplicate requests with idempotency keys and server-side rate limits.
- [ ] Define scheduled rides, shared rides, wait times, tolls, surcharges, and accessibility options before exposing those controls.
- [ ] Use a pickup confirmation step such as a short trip PIN before start; confirm vehicle plate and driver identity in the rider app.
- [ ] Show the assigned driver's verified display name, vehicle make/model, plate, and live pickup ETA only after assignment.
- [ ] Make cancellation, rebooking, driver reassignment, destination change, and trip completion rules visible before confirmation.

### E. Pricing and payments

- [ ] Move quote calculation to the trusted server; pin pricing rules, currency, route source, rounding, tolls, taxes, and quote expiry.
- [ ] Show the rider the quote and cancellation rules before they confirm; record the exact quote accepted.
- [ ] Recalculate final fare under published rules and explain differences to the rider.
- [ ] Select a payment provider after reviewing Malaysian availability, marketplace/driver payout support, refunds, disputes, settlement timing, and service terms.
- [ ] Keep raw card details out of SmartRide; use provider-hosted/tokenized collection and signed server-side webhooks.
- [ ] Make payment operations idempotent and reconcile provider transactions against ride records and driver payouts.
- [ ] Define cash handling, failed payments, cancellations, partial refunds, chargebacks, promotions, and payout holds.
- [ ] Do not add a stored-value wallet or hold customer funds without specific legal and provider review.
- [ ] Add receipts, support references, reconciliation reports, accounting controls, and tamper-evident financial audit records.

### F. Navigation and location privacy

- [ ] Replace schematic campus points with verified pickup points or a production geocoder; never dispatch from illustrative x/y map positions.
- [ ] Select a commercial mapping/routing provider with approved terms, attribution, service limits, availability, and data-processing terms.
- [ ] Explain what location is collected, when tracking begins/ends, who can see it, where it is sent, and how long it is retained.
- [ ] Request location permission only when needed; stop updates on cancellation/completion and when the trip is no longer active.
- [ ] Restrict each location update to the assigned driver and active ride. Validate coordinates, rate-limit updates, reject impossible jumps, and monitor abuse.
- [ ] Ensure a rider cannot query or subscribe to another rider's location or trip, even if they guess an identifier.
- [ ] Support stale GPS, denied permissions, poor network, app backgrounding, battery limits, and manual support fallback.
- [ ] Use a native driver app or a formally tested mobile architecture for background location; a web tab that must remain open is not a reliable dispatch device.
- [ ] Review cross-border data transfer and third-party map access in the privacy impact assessment.

### G. Supabase and application security

- [ ] Use separate development, staging, and production Supabase projects with separate credentials and synthetic staging data.
- [ ] Keep only publishable keys in the browser. Store secret/service-role keys only in server-side secrets and rotate them if exposed.
- [ ] Enable RLS on every exposed table. Use explicit grants, ownership/assignment policies, and negative tests for anonymous, rider, driver, and admin access.
- [ ] Do not use user-editable user_metadata for roles or approval. Keep authoritative roles in protected records/app metadata and verify them server-side.
- [ ] Remove public Realtime access for operational rides. Use private topics with RLS policies that check current ride membership for read and write.
- [ ] Treat Realtime as transport only; sensitive state must remain in the database and be recoverable after reconnect.
- [ ] Keep functions narrowly scoped. Review SECURITY DEFINER use, fixed search_path, execute grants, input validation, and function ownership.
- [ ] Add MFA and audit logs for administrator actions; prevent support staff from viewing documents or trips they do not need.
- [ ] Add rate limits, abuse detection, secure headers, dependency scanning, secret scanning, and a documented key rotation process.
- [ ] Apply database changes through reviewed migrations. Back up before production migrations and test rollback or forward-fix steps.
- [ ] Ask the Supabase project owner to review RLS, Realtime authorization, Storage policies, Auth settings, backups/PITR, region, quotas, and production plan limits.

### H. Privacy and Malaysian data obligations

- [ ] Name the data controller and data processors; maintain a data inventory covering account, trip, precise location, driver documents, payments, support, and safety records.
- [ ] Publish a clear privacy notice before collecting personal data. State purpose, sharing, retention, access/correction/deletion contact, and third-party services.
- [ ] Complete a Data Protection Impact Assessment for precise and ongoing location tracking and high-risk driver/rider information.
- [ ] Set a retention schedule by data category; automatically delete or de-identify expired location history and unnecessary credentials.
- [ ] Review hosting region, backups, analytics, support access, and cross-border transfers with the privacy owner.
- [ ] Assess whether the organization must appoint/register a DPO. JPDP guidance includes thresholds of more than 20,000 data subjects, more than 10,000 subjects for sensitive/financial data, or processing involving regular and systematic monitoring. Obtain a qualified assessment for continuous location tracking.
- [ ] Create a breach response plan, escalation contacts, evidence preservation, and regulator/user communications. JPDP's current guideline specifies a 72-hour notification window to the Commissioner for qualifying breaches and a seven-day period to notify affected people where significant harm applies; verify the facts and current rules with the privacy owner.
- [ ] Keep a breach register and rehearse the incident process; include contractual breach notification obligations for providers.

### I. Passenger and driver safety operations

- [ ] Staff a support channel for active trips, emergencies, complaints, lost items, accessibility, refunds, and safety incidents.
- [ ] Define a clear emergency flow with local emergency services/campus security; the app is not an emergency service.
- [ ] Provide in-trip trip sharing, verified driver/vehicle details, emergency contact actions, and a fast way to report a concern.
- [ ] Define incident severity, escalation, evidence access, response times, retention, law-enforcement requests, and follow-up ownership.
- [ ] Add rider and driver blocking, deactivation, fraud/harassment review, and appeal procedures.
- [ ] Train operations staff and drivers; run tabletop exercises for collision, assault allegation, missing passenger, account takeover, and location-data breach.
- [ ] Establish 24/7 or clearly limited service coverage and stop accepting rides when no trained operations contact is available.

### J. Testing and release controls

- [ ] Unit-test fare calculation, state transitions, eligibility expiry, quote expiry, and input validation.
- [ ] Add local/staging database tests for RLS and every role; prove forbidden reads/writes fail.
- [ ] Test atomic acceptance with concurrent requests and retries; prove only one eligible driver wins.
- [ ] Test payment webhook signatures, duplicate delivery, refunds, failed/cancelled rides, and reconciliation.
- [ ] Add end-to-end tests for rider request through cancellation/completion, app restart, network loss, GPS denial, stale location, and notification recovery.
- [ ] Test on supported real Android/iOS devices, including backgrounding, lock screen, battery saver, permissions, accessibility, and low bandwidth.
- [ ] Run dependency/security scanning, secret scanning, static analysis, and an independent penetration test before launch.
- [ ] Load-test dispatch, Realtime connections, location updates, and booking spikes; set measurable availability and response-time targets.
- [ ] Create dev/staging/prod deployment gates, migration review, backups, rollback/forward-fix runbooks, monitoring, alerts, and an on-call schedule.
- [ ] Complete a limited closed operational pilot only after licensing, campus authorization, insurance, approved drivers/vehicles, support and safety coverage, and privacy review are evidenced.
- [ ] Get written launch sign-off from the accountable company, APAD/legal owner, privacy owner, security owner, transport operations owner, and payment/finance owner.

## 4. Malaysia-specific source checks

These are starting points for the accountable team to verify against current licence terms and qualified advice:

- APAD describes the e-hailing company licence as an operator-side brokerage licence and lists operator obligations: [APAD e-hailing company licence](https://helpdesk.apad.gov.my/help/article/e-hailing-company-syarikat-e-hailing-licence).
- APAD's current driver guidance lists Malaysian citizenship, registration with a licensed operator, valid JPJ PSV, and an active APAD eVP: [APAD driver requirements](https://helpdesk.apad.gov.my/help/article/e-hailing-driver-requirements).
- APAD lists roadworthiness, licence conditions, and inspection/audit cooperation among licensed-operator responsibilities: [APAD operator responsibilities](https://helpdesk.apad.gov.my/help/article/operator-responsibilities-after-licensing).
- Malaysia's Personal Data Protection (Amendment) Act 2024 commencement dates are in the Federal Gazette: [P.U. (B) 522](https://www.pdp.gov.my/ppdpv1/wp-content/uploads/2024/12/PENETAPAN-TARIKH-PERMULAAN-KUAT-KUASA-1.pdf).
- The DPO threshold and regular/systematic monitoring examples are in the Commissioner's [DPO guideline](https://www.pdp.gov.my/wp-content/uploads/2025/08/GP_DPO_ENG.pdf).
- Breach notification timeframes and affected-person criteria are in the Commissioner's [Data Breach Notification guideline](https://www.pdp.gov.my/wp-content/uploads/2025/02/GARIS-PANDUAN-PERLINDUNGAN-DATA-PERIBADI_-PEMBERITAHUAN-PELANGGARAN-DATA.pdf).
- Supabase Realtime authorization requires private channels and policies on realtime.messages; public channels can be joined and broadcast to by anyone with the project anon/publishable key when public access is enabled: [Realtime Authorization](https://supabase.com/docs/guides/realtime/authorization) and [Realtime Settings](https://supabase.com/docs/guides/realtime/settings).

## 5. Decisions required from the accountable team

Record decisions here before implementation proceeds beyond journey planning:

- Operating entity and APAD application/licence owner:
- UiTM/campus approval contact and permitted scope:
- Supabase project owner and isolated staging project:
- Identity and driver/vehicle verification provider/process:
- Payment provider and settlement model:
- Production mapping provider and commercial terms:
- Supported Android/iOS devices and background-location approach:
- Safety/support operating hours and emergency escalation owner:
- Privacy/DPO owner and data-retention schedule:
- Target pilot area, service hours, passenger rules, and fare policy:
