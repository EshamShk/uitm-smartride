import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DRIVER_REGISTRATION_KEY, validateDriverRegistration, registrationSubmission, readDriverRegistration,
} from '../src/driverRegistration.js';

const profile = { displayName: ' Demo Driver ', vehicleType: 'Sedan', seats: 4 };

test('validates the simple registration', () => {
  assert.deepEqual(validateDriverRegistration(profile), { ...profile, displayName: 'Demo Driver' });
  assert.equal(validateDriverRegistration({ ...profile, displayName: ' ' }), null);
  assert.equal(validateDriverRegistration({ ...profile, vehicleType: 'Bus' }), null);
  assert.equal(validateDriverRegistration({ ...profile, seats: 5 }), null);
});

test('reads the demo registration from the signed-in account', () => {
  const registration = registrationSubmission(profile);
  assert.equal(registration.status, 'pending');
  assert.deepEqual(readDriverRegistration({ user_metadata: { [DRIVER_REGISTRATION_KEY]: registration } }), registration);
  assert.equal(readDriverRegistration({ user_metadata: {} }), null);
  assert.equal(readDriverRegistration({ user_metadata: { [DRIVER_REGISTRATION_KEY]: null } }), null);
});

test('does not interpret a client-provided approval as an approved driver', () => {
  const user = { user_metadata: { [DRIVER_REGISTRATION_KEY]: { ...profile, status: 'approved' } } };
  assert.equal(readDriverRegistration(user).status, 'pending');
});
