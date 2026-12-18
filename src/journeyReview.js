import { roadFare } from './road.js';

// Preview only. All prices are estimated from the current road-planner formula.
export function reviewRoadPlan({ route, shared = false, passengers = 2 }) {
  if (!route || !Number.isInteger(route.durationS) || route.durationS < 1 || route.durationS > 86400) {
    throw new Error('invalid_route');
  }
  const travellers = shared ? passengers : 1;
  if (shared && (!Number.isInteger(travellers) || travellers < 2 || travellers > 4)) {
    throw new Error('invalid_travellers');
  }
  const estimate = roadFare(route.distanceM, travellers);
  const baseCents = Math.round(roadFare(1).total * 100);
  const totalCents = Math.round(estimate.total * 100);
  return {
    distanceM: route.distanceM,
    durationMinutes: Math.max(1, Math.round(route.durationS / 60)),
    travellers,
    baseFare: baseCents / 100,
    distanceFare: (totalCents - baseCents) / 100,
    total: estimate.total,
    personalEstimate: estimate.perPerson,
  };
}
