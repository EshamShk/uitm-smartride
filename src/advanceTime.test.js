import test from 'node:test';
import assert from 'node:assert/strict';
import { malaysiaDepartureInput, parseAdvanceDeparture } from './advanceTime.js';

test('booking windows use Malaysia time regardless of browser or system timezone', () => {
  const now = Date.parse('2026-12-20T08:00:00Z');
  assert.equal(parseAdvanceDeparture('2026-12-20T16:30', now), '2026-12-20T08:30:00.000Z');
  assert.equal(parseAdvanceDeparture('2026-12-20T16:29', now), null);
  assert.equal(parseAdvanceDeparture('2027-01-19T16:01', now), null);
  assert.equal(parseAdvanceDeparture('2026-12-32T16:30', now), null);
  assert.equal(malaysiaDepartureInput('2026-12-20T23:00:00Z'), '2026-12-21T07:00');
});
