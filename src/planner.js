import { places } from './places.js';

export function searchPlaces(query, source = places) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return source.filter(p => words.every(word => (p.name + ' ' + p.detail + ' ' + p.id).toLowerCase().includes(word)));
}
export function favoriteIds(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter(id => places.some(p => p.id === id)))];
}
export function toggleFavorite(ids, id) {
  const safe = favoriteIds(ids);
  return safe.includes(id) ? safe.filter(x => x !== id) : favoriteIds([...safe, id]);
}
export function fieldsFromPlan(plan) {
  return { pickup: plan.pickup, destination: plan.destination, shared: (plan.ride_type || plan.rideType) === 'shared', passengers: plan.passengers, departure: plan.departure || '' };
}
