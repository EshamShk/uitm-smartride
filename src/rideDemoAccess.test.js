import assert from 'node:assert/strict';
import test from 'node:test';
import { getRideDemoRole, isRideDemoTab } from './rideDemoAccess.js';

test('only the confirmed account that owns a supported membership has a demo role', () => {
  assert.equal(getRideDemoRole(true, 'rider-id', { owner: 'rider-id', role: 'rider' }), 'rider');
  assert.equal(getRideDemoRole(true, 'driver-id', { owner: 'driver-id', role: 'driver' }), 'driver');
  assert.equal(getRideDemoRole(true, 'student-id', null), null);
  assert.equal(getRideDemoRole(true, 'student-id', { owner: 'driver-id', role: 'driver' }), null);
  assert.equal(getRideDemoRole(true, 'student-id', { owner: 'student-id', role: 'admin' }), null);
  assert.equal(getRideDemoRole(true, null, { owner: 'driver-id', role: 'driver' }), null);
  assert.equal(getRideDemoRole(false, 'rider-id', { owner: 'rider-id', role: 'rider' }), null);
});

test('instant and scheduled ride views share the demo access gate', () => {
  assert.equal(isRideDemoTab('demo'), true);
  assert.equal(isRideDemoTab('advance'), true);
  for (const tab of ['home', 'plans', 'profile', 'help']) {
    assert.equal(isRideDemoTab(tab), false);
  }
});
