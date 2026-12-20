import { inPilot, samePlace } from './road.js';

export const SAVED_PLACE_TABLE = 'saved_road_places';
export const SAVED_PLACE_COLUMNS = 'id,kind,nickname,label,lat,lon';
export const MAX_RECENT_PLACES = 4;

export function placeName(place, t) {
  return place.kind === 'custom' ? place.nickname : t(place.kind === 'home' ? 'Home' : 'Work');
}

export function placePayload(kind, nickname, place) {
  const name = nickname.trim();
  if (!['home', 'work', 'custom'].includes(kind) || !place?.label || !inPilot(place.lat, place.lon)) return null;
  if (kind === 'custom' && (!name || name.length > 40 || /^(home|work)$/i.test(name))) return null;
  return { kind, nickname: kind === 'custom' ? name : null, label: place.label, lat: place.lat, lon: place.lon };
}

export function withRecentPlaces(previous, ...places) {
  const unique = [];
  for (const place of [...places, ...previous]) {
    if (!place || typeof place.label !== 'string' || !place.label.trim() || !inPilot(place.lat, place.lon)) continue;
    if (unique.some(candidate => samePlace(candidate, place))) continue;
    unique.push({ id: place.lat + ',' + place.lon, label: place.label, lat: place.lat, lon: place.lon });
    if (unique.length === MAX_RECENT_PLACES) break;
  }
  return unique;
}
