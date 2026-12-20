import test from 'node:test';
import assert from 'node:assert/strict';
import { placePayload, withRecentPlaces } from './savedPlaces.js';

const campus = { id: 'campus', label: 'UiTM Main Gate', lat: 3.07, lon: 101.52 };
const shop = { label: 'Central i-City', lat: 3.06, lon: 101.48 };

test('saved place payload keeps exact coordinates and validates custom names and coverage', () => {
  assert.deepEqual(placePayload('home', '', campus), {
    kind: 'home', nickname: null, label: campus.label, lat: campus.lat, lon: campus.lon,
  });
  assert.equal(placePayload('custom', '  Meeting point  ', shop).nickname, 'Meeting point');
  assert.equal(placePayload('custom', 'home', shop), null);
  assert.equal(placePayload('custom', ' ', shop), null);
  assert.equal(placePayload('work', '', { ...campus, lat: 20 }), null);
});

test('recent places prioritize the latest route, deduplicate coordinates and remain bounded', () => {
  const previous = [campus, { ...shop, label: 'Old shop label' }, null,
    { ...campus, lat: 3.08 }, { ...campus, lat: 3.09 }, { ...campus, lat: 3.10 }];
  const recent = withRecentPlaces(previous, shop, campus);
  assert.deepEqual(recent.map(place => place.label).slice(0, 2), [shop.label, campus.label]);
  assert.equal(recent.length, 4);
});
