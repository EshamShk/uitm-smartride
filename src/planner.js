import { isCampusStop, places } from './places.js';

function searchableText(text) {
  return text.toLowerCase().replace(/[\u2018\u2019']/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function searchPlaces(query, source = places) {
  const words = searchableText(query).split(' ').filter(Boolean);
  return source.filter(place => {
    const text = searchableText([place.name, place.detail, place.id, place.aliases].filter(Boolean).join(' '));
    return words.every(word => text.includes(word));
  });
}
export function favoriteIds(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter(id => isCampusStop(id) || places.some(p => p.id === id)))];
}
export function toggleFavorite(ids, id) {
  const safe = favoriteIds(ids);
  return safe.includes(id) ? safe.filter(x => x !== id) : favoriteIds([...safe, id]);
}
export function fieldsFromPlan(plan) {
  return { pickup: plan.pickup, destination: plan.destination, shared: (plan.ride_type || plan.rideType) === 'shared', passengers: plan.passengers, departure: plan.departure || '' };
}
