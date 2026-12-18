import test from 'node:test';
import assert from 'node:assert/strict';
import { minimumDeparture, departureTime, departureError, departureGroup, filterByDeparture, recentDestinations, validShortcut, publicPlaceQuery, shortcutPlace } from './advancePlans.js';

const now = Date.parse('2026-12-19T02:00:30+08:00');
test('departure uses Malaysia time and the next whole minute', () => {
  assert.equal(minimumDeparture(now), '2026-12-19T02:01');
  assert.equal(departureTime('2026-12-19T02:01'), Date.parse('2026-12-18T18:01:00Z'));
  assert.equal(departureTime('2026-02-30T02:01'), null);
  assert.equal(departureTime('2026-12-19T25:01'), null);
});
test('advance plans require future departures; normal plans may be flexible', () => {
  assert.ok(departureError('', {required:true,now}));
  assert.equal(departureError('', {now}), '');
  assert.ok(departureError('2026-12-19T02:00', {required:true,now}));
  assert.equal(departureError('2026-12-19T02:01', {required:true,now}), '');
});
test('date filters preserve old and undated plans without marking trips completed', () => {
  const plans=[{id:'next',departure:'2026-12-19T02:01'},{id:'old',departure:'2026-12-19T01:00'},{id:'flex',departure:''}];
  assert.equal(departureGroup('bad',now),'flexible');
  assert.deepEqual(filterByDeparture(plans,'upcoming',now).map(x=>x.id),['next']);
  assert.deepEqual(filterByDeparture(plans,'past',now).map(x=>x.id),['old']);
  assert.deepEqual(filterByDeparture(plans,'flexible',now).map(x=>x.id),['flex']);
  assert.equal(filterByDeparture(plans,'all',now).length,3);
});
test('saved shortcuts only accept known public campus-area preset IDs', () => {
  assert.equal(validShortcut('home','uitm'),true);
  assert.equal(validShortcut('work','icity'),true);
  assert.equal(validShortcut('custom','ktm'),true);
  assert.equal(validShortcut('custom','123-private-address'),false);
  assert.equal(validShortcut('unknown','uitm'),false);
  assert.equal(publicPlaceQuery(shortcutPlace('uitm')),'UiTM Shah Alam');
  assert.equal(publicPlaceQuery(shortcutPlace('icity')),'i-City Shah Alam');
});
test('recent destinations are deduplicated from saved plans in newest-first order', () => {
  const plans=[{destination_label:'Campus library',created_at:'2026-12-01'},{destination_label:'Public stop B',created_at:'2026-12-02'},{destination_label:'campus library',created_at:'2026-12-03'},{destination_label:'',created_at:'2026-12-04'}];
  assert.deepEqual(recentDestinations(plans),['campus library','Public stop B']);
  assert.deepEqual(recentDestinations(plans,1),['campus library']);
  assert.equal(plans[0].destination_label,'Campus library');
});
