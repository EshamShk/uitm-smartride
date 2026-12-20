import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewRoadPlan } from './journeyReview.js';

const route = { distanceM: 4623, durationS: 720 };

test('private review displays the same estimate and road metrics as the planner', () => {
  assert.deepEqual(reviewRoadPlan({ route }), {
    distanceM: 4623, durationMinutes: 12, travellers: 1,
    baseFare: 3, distanceFare: 4.62, total: 7.62, personalEstimate: 7.62,
  });
});

test('shared review splits the total without changing the route or entire fare', () => {
  const summary = reviewRoadPlan({ route, shared: true, passengers: 3 });
  assert.equal(summary.travellers, 3);
  assert.equal(summary.total, 7.62);
  assert.equal(summary.personalEstimate, 2.54);
  assert.equal(summary.distanceM, 4623);
});

test('unavailable routes and invalid traveller counts cannot produce review estimates', () => {
  assert.throws(() => reviewRoadPlan({ route: null }), /invalid_route/);
  assert.throws(() => reviewRoadPlan({ route: { distanceM: 0, durationS: 720 } }), /invalid_fare/);
  assert.throws(() => reviewRoadPlan({ route, shared: true, passengers: 1 }), /invalid_travellers/);
  assert.throws(() => reviewRoadPlan({ route, shared: true, passengers: 5 }), /invalid_travellers/);
});
