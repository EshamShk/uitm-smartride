# Driver demo job queue

Apply `011_driver_job_queue.sql` to the shared development project after migrations 006 and 010. Deploy the matching app build after the migration.

## Prepare the demo

Keep the driver's existing paired session as the root session. Each additional rider needs a separate idle demo session with that rider's existing membership. Link that rider-only session to the root session using `driver_session_id`. Leave the root's `driver_session_id` empty.

The project setup person can link an already-created rider-only session with this SQL after replacing both placeholders with the appropriate session IDs. Check the IDs before running it.

```sql
update private.ride_demo_sessions
set driver_session_id = '<driver-root-session-uuid>'::uuid
where id = '<additional-rider-session-uuid>'::uuid
  and id <> '<driver-root-session-uuid>'::uuid
  and status = 'idle'
  and driver_session_id is null;
```

Repeat for each additional rider. This links demo jobs to the driver; it does not create accounts or sessions. Use the project's existing paired-demo setup process for the rider-only sessions.

## Try it

Open separate sessions for the driver and two riders. Rider A requests a trip, then the driver accepts, marks arrival and starts it. Rider B requests a trip while A is in progress. The driver can accept B as the next job. After completing A, the driver can mark arrival for B and start B's trip.

Requests still expire after 90 seconds if unaccepted. Alerts require the driver screen to remain open. This is a paired simulation, not real dispatch.
