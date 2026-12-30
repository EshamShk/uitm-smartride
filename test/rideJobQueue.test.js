import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addRideJob, acceptRideJob, driverJobQueue, arriveAtRideJob,
  startRideJob, completeRideJob, cancelRideJob,
} from '../src/rideJobQueue.js';

const request = (id, riderId) => ({
  id, riderId, pickup: 'Kolej Teratai', destination: 'Menara SAAS', fareCents: 300,
});

test('a driver can accept B while A is travelling, then pick up B after A finishes', () => {
  let jobs = addRideJob([], request('a', 'rider-a'));
  jobs = acceptRideJob(jobs, 'a');
  jobs = arriveAtRideJob(jobs, 'a');
  jobs = startRideJob(jobs, 'a');
  jobs = addRideJob(jobs, request('b', 'rider-b'));
  jobs = acceptRideJob(jobs, 'b');
  assert.equal(driverJobQueue(jobs).current.id, 'a');
  assert.deepEqual(driverJobQueue(jobs).next.map(job => job.id), ['b']);
  assert.throws(() => arriveAtRideJob(jobs, 'b'), /current job/);
  jobs = completeRideJob(jobs, 'a');
  assert.equal(driverJobQueue(jobs).current.id, 'b');
  jobs = arriveAtRideJob(jobs, 'b');
  jobs = startRideJob(jobs, 'b');
  jobs = completeRideJob(jobs, 'b');
  assert.equal(driverJobQueue(jobs).current, null);
  assert.deepEqual(jobs.map(job => job.status), ['completed', 'completed']);
});

test('accepted jobs retain their acceptance order', () => {
  let jobs = ['a', 'b', 'c'].reduce((list, id) => addRideJob(list, request(id, id)), []);
  jobs = acceptRideJob(jobs, 'b');
  jobs = acceptRideJob(jobs, 'a');
  assert.deepEqual(driverJobQueue(jobs).incoming.map(job => job.id), ['c']);
  assert.equal(driverJobQueue(jobs).current.id, 'b');
  assert.deepEqual(driverJobQueue(jobs).next.map(job => job.id), ['a']);
  jobs = cancelRideJob(jobs, 'b');
  assert.equal(driverJobQueue(jobs).current.id, 'a');
});

test('reject duplicate jobs and invalid transitions', () => {
  let jobs = addRideJob([], request('a', 'rider-a'));
  assert.throws(() => addRideJob(jobs, request('a', 'rider-b')), /unique/);
  assert.throws(() => startRideJob(jobs, 'a'), /current job/);
  jobs = acceptRideJob(jobs, 'a');
  assert.throws(() => acceptRideJob(jobs, 'a'), /not incoming/);
  jobs = startRideJob(arriveAtRideJob(jobs, 'a'), 'a');
  assert.throws(() => cancelRideJob(jobs, 'a'), /cannot be cancelled/);
});
