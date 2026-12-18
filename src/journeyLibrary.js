import { roadFare } from './road.js';
import { departureTime } from './advancePlans.js';

export function planEstimate(plan) {
  try {
    return roadFare(plan.distance_m, plan.passengers).perPerson;
  } catch {
    return null;
  }
}

const createdTime = plan => Date.parse(plan.created_at) || 0;

// These are local views of the signed-in user's saved plans, not bookings.
export function selectRoadPlans(plans, { query = '', type = 'all', sort = 'newest' } = {}) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const selected = plans.filter(plan => {
    const searchable = `${plan.pickup_label || ''} ${plan.destination_label || ''}`.toLowerCase();
    return (type === 'all' || plan.ride_type === type) && words.every(word => searchable.includes(word));
  });
  return selected.sort((a, b) => {
    if (sort === 'departure') {
      const difference = (departureTime(a.departure) ?? Infinity) - (departureTime(b.departure) ?? Infinity);
      if (difference) return difference;
    }
    if (sort === 'shortest') {
      const distance = (Number.isFinite(a.distance_m) ? a.distance_m : Infinity) - (Number.isFinite(b.distance_m) ? b.distance_m : Infinity);
      if (distance) return distance;
    }
    if (sort === 'lowest') {
      const difference = (planEstimate(a) ?? Infinity) - (planEstimate(b) ?? Infinity);
      if (difference) return difference;
    }
    return createdTime(b) - createdTime(a);
  });
}

export function summarizeRoadPlans(plans) {
  let distanceM = 0;
  let totalCents = 0;
  let estimateAvailable = true;
  for (const plan of plans) {
    const estimate = planEstimate(plan);
    if (estimate === null) {
      estimateAvailable = false;
      continue;
    }
    distanceM += plan.distance_m;
    totalCents += Math.round(estimate * 100);
  }
  return {
    count: plans.length,
    distanceM: estimateAvailable ? distanceM : null,
    estimatedPersonalCost: estimateAvailable ? totalCents / 100 : null,
  };
}
