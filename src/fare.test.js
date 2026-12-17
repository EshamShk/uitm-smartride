import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeTrip } from './fare.js';

test('campus fixed fare is the same both ways', () => {
  const campus = { id: 'uitm', x: 38, y: 52 };
  const sek13 = { id: 'sek13', x: 82, y: 36, fixedFare: 7, distanceKm: 6.2 };
  const opts = { zones: [sek13], baseFare: 3, ratePerKm: 1, rideType: 'private', sharedPax: 2 };
  assert.equal(computeTrip({ ...opts, pickup: campus, destination: sek13 }).finalFare, 7);
  assert.equal(computeTrip({ ...opts, pickup: sek13, destination: campus }).finalFare, 7);
});
