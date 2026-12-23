import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { campusPlaces, campusQuickPicks } from './places.js';
import { getCampusFare } from './fare.js';
import { favoriteIds, searchPlaces } from './planner.js';

test('campus search finds stops by local names, aliases and English terms', () => {
  const expected = {
    'teratai': 'campus-teratai',
    'SEROJA': 'campus-seroja',
    'Dataran Cendekiawan': 'campus-cendekia',
    'DC': 'campus-cendekia',
    'Engineering': 'campus-engineering',
    'PTAR': 'campus-ptar',
    'Gate 2': 'campus-gate-2',
  };
  for (const [query, id] of Object.entries(expected)) {
    assert.equal(searchPlaces(query, campusPlaces)[0]?.id, id, query);
  }
  assert.deepEqual(searchPlaces('i-City', campusPlaces), []);
  assert.deepEqual(searchPlaces('KTM Shah Alam', campusPlaces), []);
  assert.equal(searchPlaces('', campusPlaces).length, campusPlaces.length);
  assert.deepEqual(campusQuickPicks.map(place => place.id), [
    'campus-teratai', 'campus-seroja', 'campus-cendekia',
    'campus-engineering', 'campus-ptar', 'campus-sports',
  ]);
  assert.deepEqual(favoriteIds(['campus-teratai', 'campus-teratai', 'sek7']), ['campus-teratai', 'sek7']);
});

test('every distinct campus pair costs RM3 and invalid pairs have no campus fare', () => {
  for (const { id: pickup } of campusPlaces) {
    for (const { id: destination } of campusPlaces) {
      assert.equal(getCampusFare(pickup, destination), pickup === destination ? null : 3);
    }
  }
  assert.equal(getCampusFare('campus-teratai', 'icity'), null);
  assert.equal(getCampusFare('uitm', 'campus-seroja'), null);
  assert.equal(getCampusFare('', 'campus-ptar'), null);
});

test('every campus stop has a unique ID and is accepted by the save migration', () => {
  const migration = readFileSync(new URL('../supabase/migrations/009_campus_presets.sql', import.meta.url), 'utf8');
  const allowedIds = [...migration.matchAll(/'(campus-[a-z0-9-]+)'/g)].map(([, id]) => id);
  const catalogIds = campusPlaces.map(place => place.id);
  assert.equal(new Set(catalogIds).size, catalogIds.length);
  assert.deepEqual(allowedIds.sort(), catalogIds.sort());
});
