import { places } from './places.js';

// Campus departure times are interpreted in Malaysia (UTC+08:00), not the device timezone.
const OFFSET_MS = 8 * 60 * 60 * 1000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

export function minimumDeparture(now = Date.now()) {
  const nextMinute = Math.floor(now / 60000) * 60000 + 60000;
  return new Date(nextMinute + OFFSET_MS).toISOString().slice(0, 16);
}

export function departureTime(value) {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return null;
  const time = Date.parse(value + ':00+08:00');
  if (!Number.isFinite(time) || new Date(time + OFFSET_MS).toISOString().slice(0, 16) !== value) return null;
  return time;
}

export function departureError(value, { required = false, now = Date.now() } = {}) {
  if (!value) return required ? 'Choose a future departure date and time.' : '';
  const time = departureTime(value);
  return time === null || time <= now ? 'Choose a future departure date and time.' : '';
}

export function departureGroup(value, now = Date.now()) {
  const time = departureTime(value);
  return time === null ? 'flexible' : time > now ? 'upcoming' : 'past';
}

export function filterByDeparture(plans, group = 'all', now = Date.now()) {
  return group === 'all' ? plans.slice() : plans.filter(plan => departureGroup(plan.departure, now) === group);
}

export const departureFilters = [
  ['all', 'All dates'],
  ['upcoming', 'Upcoming plans'],
  ['past', 'Past departure dates'],
  ['flexible', 'No departure date'],
];

export const shortcutKinds = ['home', 'work', 'custom'];
export function shortcutPlace(id) {
  return places.find(place => place.id === id) || null;
}

export function publicPlaceQuery(place) {
  if (!place) return '';
  return place.name.includes('Shah Alam') ? place.name : place.name + ' Shah Alam';
}

export function validShortcut(kind, placeId) {
  return shortcutKinds.includes(kind) && !!shortcutPlace(placeId);
}

// Recent means a destination from the owner's already-saved plans, not searches or GPS history.
export function recentDestinations(plans, limit = 4) {
  if (!Number.isInteger(limit) || limit < 1) return [];
  const seen = new Set();
  const result = [];
  const sorted = plans.slice().sort((a, b) => (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0));
  for (const plan of sorted) {
    const label = typeof plan.destination_label === 'string' ? plan.destination_label.trim() : '';
    const key = label.toLowerCase();
    if (!label || seen.has(key)) continue;
    seen.add(key);
    result.push(label);
    if (result.length >= limit) break;
  }
  return result;
}
