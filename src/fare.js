import { isCampusStop } from './places.js';

const CAMPUS = 'uitm';
export const CAMPUS_FARE = 3;

export function getCampusFare(pickupId, destinationId) {
  return pickupId !== destinationId && isCampusStop(pickupId) && isCampusStop(destinationId) ? CAMPUS_FARE : null;
}

export function distanceKm(p1, p2) {
  const km = Math.hypot(p2.x - p1.x, p2.y - p1.y) * 0.14;
  return Math.max(1.2, Number(km.toFixed(1)));
}

export function computeTrip({ pickup, destination, zones, baseFare, ratePerKm, rideType, sharedPax }) {
  if (!pickup || !destination) return { distanceKm: 0, baseTotal: 0, finalFare: 0, isFixed: false };

  // Same price in both directions when one end is the campus
  const other = pickup.id === CAMPUS ? destination : destination.id === CAMPUS ? pickup : null;
  const zone = other && zones.find((z) => z.id === other.id && z.fixedFare !== null);
  const km = other?.distanceKm || distanceKm(pickup, destination);
  const baseTotal = zone ? zone.fixedFare : Number((baseFare + km * ratePerKm).toFixed(2));
  const finalFare = rideType === 'shared' ? Number((baseTotal / sharedPax).toFixed(2)) : baseTotal;

  return { distanceKm: km, baseTotal, finalFare, isFixed: Boolean(zone) };
}
