import test from 'node:test';
import assert from 'node:assert/strict';
import { validPos, distanceM, etaMin } from './road.js';

test('validPos accepts real coordinates and rejects junk from other phones', () => {
  assert.equal(validPos({ lat: 3.07, lon: 101.52 }), true);
  for (const bad of [null, {}, { lat: '3', lon: 101 }, { lat: NaN, lon: 1 }, { lat: 91, lon: 0 }, { lat: 0, lon: 181 }])
    assert.equal(validPos(bad), false);
});
test('distanceM is straight-line metres and symmetric', () => {
  const a = { lat: 3.07, lon: 101.52 }, b = { lat: 3.08, lon: 101.52 };
  assert.ok(Math.abs(distanceM(a, b) - 1112) <= 2); // 0.01 degree of latitude
  assert.equal(distanceM(a, b), distanceM(b, a));
  assert.equal(distanceM(a, a), 0);
});
test('etaMin is at least one minute and grows with distance', () => {
  assert.equal(etaMin(0), 1);
  assert.equal(etaMin(2500), 6);
  assert.ok(etaMin(10000) > etaMin(2500));
});
