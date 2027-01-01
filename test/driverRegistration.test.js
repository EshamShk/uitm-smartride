import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateDriverRegistration, readDriverRegistration, saveDriverRegistration, removeDriverRegistration,
} from '../src/driverRegistration.js';

const profile = { displayName: ' Demo Driver ', vehicleType: 'Sedan', seats: 4 };
function storage() {
  const data = new Map();
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  };
}

test('validates the small demo form', () => {
  assert.deepEqual(validateDriverRegistration(profile), { ...profile, displayName: 'Demo Driver' });
  assert.equal(validateDriverRegistration({ ...profile, displayName: ' ' }), null);
  assert.equal(validateDriverRegistration({ ...profile, vehicleType: 'Bus' }), null);
  assert.equal(validateDriverRegistration({ ...profile, seats: 5 }), null);
});

test('keeps local registrations separate and allows removal', () => {
  const store = storage();
  saveDriverRegistration(store, 'one', profile);
  assert.equal(readDriverRegistration(store, 'one').displayName, 'Demo Driver');
  assert.equal(readDriverRegistration(store, 'two'), null);
  removeDriverRegistration(store, 'one');
  assert.equal(readDriverRegistration(store, 'one'), null);
});
