import { supabase, unwrap } from './supabase.js';

export const rideDemoEnabled = import.meta.env.VITE_SMARTRIDE_RIDE_DEMO === 'true';

export async function demoRide(action = 'status', expectedVersion = null, routeDetails = null, signal) {
  const request = supabase.rpc('smartride_demo_ride', {
    action, expected_version: expectedVersion, route_details: routeDetails,
  });
  return unwrap(await (signal ? request.abortSignal(signal) : request));
}

export function demoRideError(error) {
  if (error?.code === 'PT403') return 'This account has no demo role.';
  if (error?.code === 'PT409') return 'The ride status changed. Check the latest update and try again.';
  if (error?.code === 'PT400') return 'Choose a different pickup and destination, then recalculate the route.';
  return 'Could not connect to the ride demo. Try again.';
}

export async function advanceDemo(action = 'status', version = null, departure = null, route = null, signal) {
  const query = supabase.rpc('smartride_advance_demo', {
    action, expected_version: version, new_departure: departure, route_details: route,
  });
  return unwrap(await (signal ? query.abortSignal(signal) : query));
}

export function advanceDemoError(error) {
  if (error?.message === 'advance_invalid_departure') return 'Choose a time 30 minutes to 30 days ahead (Malaysia time).';
  if (error?.message === 'advance_booking_exists') return 'You already have an upcoming demo booking. Open Advance to manage it.';
  if (error?.code === 'PGRST202') return 'Run the Advance Booking database migration first.';
  return demoRideError(error);
}
