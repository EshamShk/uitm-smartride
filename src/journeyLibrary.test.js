import test from 'node:test';
import assert from 'node:assert/strict';
import { selectRoadPlans, summarizeRoadPlans, planEstimate } from './journeyLibrary.js';

const plans = [
  { id: 'a', pickup_label: 'Public stop A', destination_label: 'Campus library', ride_type: 'private', passengers: 1, distance_m: 1000, created_at: '2026-12-01T08:00:00Z' },
  { id: 'b', pickup_label: 'Campus library', destination_label: 'Public stop B', ride_type: 'shared', passengers: 2, distance_m: 3000, created_at: '2026-12-02T08:00:00Z' },
  { id: 'c', pickup_label: 'Public stop C', destination_label: 'Sports hall', ride_type: 'private', passengers: 1, distance_m: 2000, created_at: '2026-12-03T08:00:00Z' },
];
const ids = rows => rows.map(row => row.id);

test('journey library searches both endpoints and supports combined ride-type filters', () => {
  assert.deepEqual(ids(selectRoadPlans(plans, { query: '  CAMPUS public ', type: 'shared' })), ['b']);
  assert.deepEqual(ids(selectRoadPlans(plans, { query: 'sports' })), ['c']);
  assert.deepEqual(selectRoadPlans(plans, { query: 'missing' }), []);
});

test('journey library sorts by newest, shortest and personal estimate without modifying source rows', () => {
  assert.deepEqual(ids(selectRoadPlans(plans)), ['c', 'b', 'a']);
  assert.deepEqual(ids(selectRoadPlans(plans, { sort: 'shortest' })), ['a', 'c', 'b']);
  assert.deepEqual(ids(selectRoadPlans(plans, { sort: 'lowest' })), ['b', 'a', 'c']);
  assert.deepEqual(ids(plans), ['a', 'b', 'c']);
});

test('journey summary adds only the displayed plans and their per-person estimates', () => {
  assert.deepEqual(summarizeRoadPlans(plans), { count: 3, distanceM: 6000, estimatedPersonalCost: 12 });
  assert.deepEqual(summarizeRoadPlans(selectRoadPlans(plans, { type: 'shared' })), { count: 1, distanceM: 3000, estimatedPersonalCost: 3 });
  assert.deepEqual(summarizeRoadPlans([]), { count: 0, distanceM: 0, estimatedPersonalCost: 0 });
});

test('invalid estimates are never presented as a zero-cost plan', () => {
  const invalid = { ...plans[0], passengers: 0 };
  assert.equal(planEstimate(invalid), null);
  assert.deepEqual(summarizeRoadPlans([invalid]), { count: 1, distanceM: null, estimatedPersonalCost: null });
});

test('soonest departure sorts dated plans before flexible plans', () => {
  const dated = [{...plans[0],departure:'2026-12-22T08:00'},{...plans[1],departure:''},{...plans[2],departure:'2026-12-20T08:00'}];
  assert.deepEqual(ids(selectRoadPlans(dated,{sort:'departure'})),['c','a','b']);
});
