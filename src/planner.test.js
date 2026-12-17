import test from 'node:test';
import assert from 'node:assert/strict';
import { searchPlaces, favoriteIds, toggleFavorite, fieldsFromPlan } from './planner.js';

test('location search matches mixed-case words and destination details', () => {
  assert.deepEqual(searchPlaces('  SEKSYEN 7 ').map(p=>p.id), ['sek7']);
  assert.deepEqual(searchPlaces('hospital').map(p=>p.id), ['sek7']);
  assert.equal(searchPlaces('').length, 10);
  assert.equal(searchPlaces('unknown').length, 0);
});
test('favorites exclude invalid ids and duplicate values', () => {
  assert.deepEqual(favoriteIds(['sek7','sek7','invalid','uitm']), ['sek7','uitm']);
  assert.deepEqual(toggleFavorite(['sek7'],'sek7'), []);
  assert.deepEqual(toggleFavorite([],'ktm'), ['ktm']);
});
test('editing a saved plan preserves its route, type, passengers and departure', () => {
  assert.deepEqual(fieldsFromPlan({pickup:'uitm',destination:'sek7',ride_type:'shared',passengers:3,departure:'2026-12-20T08:00'}), {pickup:'uitm',destination:'sek7',shared:true,passengers:3,departure:'2026-12-20T08:00'});
});
