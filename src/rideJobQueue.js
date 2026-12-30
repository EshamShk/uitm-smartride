// Pure transitions for one driver's ordered demo jobs.
// Persistence and cross-device synchronization are handled by the caller.
const queuedStatuses = new Set(['accepted', 'arrived', 'in_progress']);
const terminalStatuses = new Set(['completed', 'cancelled']);

function updateJob(jobs, id, update) {
  const index = jobs.findIndex(job => job.id === id);
  if (index < 0) throw new Error('Job not found');
  const next = update(jobs[index]);
  return jobs.map((job, i) => i === index ? next : job);
}

export function addRideJob(jobs, { id, riderId, pickup, destination, fareCents }) {
  if (typeof id !== 'string' || !id || jobs.some(job => job.id === id)) {
    throw new Error('A unique job ID is required');
  }
  if (typeof riderId !== 'string' || !riderId ||
      typeof pickup !== 'string' || !pickup.trim() ||
      typeof destination !== 'string' || !destination.trim() ||
      pickup.trim().toLowerCase() === destination.trim().toLowerCase() ||
      !Number.isSafeInteger(fareCents) || fareCents < 0) {
    throw new Error('Invalid ride details');
  }
  return [...jobs, {
    id, riderId, pickup: pickup.trim(), destination: destination.trim(),
    fareCents, status: 'requested', queueOrder: null,
  }];
}

export function driverJobQueue(jobs) {
  const incoming = jobs.filter(job => job.status === 'requested');
  const accepted = jobs.filter(job => queuedStatuses.has(job.status))
    .sort((a, b) => a.queueOrder - b.queueOrder);
  return { incoming, current: accepted[0] || null, next: accepted.slice(1) };
}

export function acceptRideJob(jobs, id) {
  const order = Math.max(0, ...jobs.map(job => job.queueOrder || 0)) + 1;
  return updateJob(jobs, id, job => {
    if (job.status !== 'requested') throw new Error('Job is not incoming');
    return { ...job, status: 'accepted', queueOrder: order };
  });
}

function advanceHead(jobs, id, from, to) {
  if (driverJobQueue(jobs).current?.id !== id) {
    throw new Error('Finish the current job first');
  }
  return updateJob(jobs, id, job => {
    if (job.status !== from) throw new Error('Invalid trip transition');
    return { ...job, status: to };
  });
}

export const arriveAtRideJob = (jobs, id) => advanceHead(jobs, id, 'accepted', 'arrived');
export const startRideJob = (jobs, id) => advanceHead(jobs, id, 'arrived', 'in_progress');
export const completeRideJob = (jobs, id) => advanceHead(jobs, id, 'in_progress', 'completed');

export function cancelRideJob(jobs, id) {
  return updateJob(jobs, id, job => {
    if (terminalStatuses.has(job.status) || job.status === 'in_progress') {
      throw new Error('Job cannot be cancelled');
    }
    return { ...job, status: 'cancelled' };
  });
}
