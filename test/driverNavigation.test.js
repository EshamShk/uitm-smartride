import test from 'node:test';
import assert from 'node:assert/strict';
import { googleMapsJobUrl, jobPlaceQuery } from '../src/driverNavigation.js';

test('preview includes both stops and encodes place names', () => {
  const url = new URL(googleMapsJobUrl({ pickup: 'A & B', destination: 'Central Mall' }));
  assert.equal(url.searchParams.get('api'), '1');
  assert.equal(url.searchParams.get('origin'), 'A & B');
  assert.equal(url.searchParams.get('destination'), 'Central Mall');
  assert.equal(url.searchParams.get('travelmode'), 'driving');
  assert.equal(url.searchParams.has('dir_action'), false);
});

test('navigation uses the chosen stop and device location as origin', () => {
  const route = { kind: 'campus', pickup: 'Kolej Teratai', destination: 'Menara SAAS' };
  const url = new URL(googleMapsJobUrl(route, 'pickup', { pickup: { lat: 3.1, lon: 101.5 } }));
  assert.equal(url.searchParams.get('destination'), '3.1,101.5');
  assert.equal(url.searchParams.get('dir_action'), 'navigate');
  assert.equal(url.searchParams.has('origin'), false);
  assert.match(jobPlaceQuery(route, 'destination'), /UiTM Shah Alam/);
  assert.equal(googleMapsJobUrl(null), '');
});
