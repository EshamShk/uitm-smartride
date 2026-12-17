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


test('shared estimate is split among travellers', () => {
  const campus={id:'uitm',x:38,y:52}; const zone={id:'sek7',x:24,y:50,fixedFare:5,distanceKm:3.4};
  assert.equal(computeTrip({pickup:campus,destination:zone,zones:[zone],baseFare:3,ratePerKm:1,rideType:'shared',sharedPax:2}).finalFare,2.5);
});

test('missing destination returns zero estimate', () => {
  assert.equal(computeTrip({pickup:{id:'uitm',x:38,y:52},destination:null}).finalFare,0);
});
