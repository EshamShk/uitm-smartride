// Google Maps URLs work on the web and in the mobile app without an API key.
export function jobPlaceQuery(route, side) {
  const label = typeof route?.[side] === 'string' ? route[side].trim() : '';
  return label && route?.kind === 'campus' ? `${label}, UiTM Shah Alam, Malaysia` : label;
}

function mapPoint(place, fallback) {
  return Number.isFinite(place?.lat) && Number.isFinite(place?.lon)
    ? `${place.lat},${place.lon}` : fallback;
}

export function googleMapsJobUrl(route, mode = 'preview', points = {}) {
  if (!['preview', 'pickup', 'destination'].includes(mode)) return '';
  const pickup = mapPoint(points.pickup, jobPlaceQuery(route, 'pickup'));
  const destination = mapPoint(points.destination, jobPlaceQuery(route, 'destination'));
  if (!pickup || !destination) return '';
  const url = new URL('https://www.google.com/maps/dir/');
  url.searchParams.set('api', '1');
  url.searchParams.set('travelmode', 'driving');
  if (mode === 'preview') {
    url.searchParams.set('origin', pickup);
    url.searchParams.set('destination', destination);
  } else {
    url.searchParams.set('destination', mode === 'pickup' ? pickup : destination);
    url.searchParams.set('dir_action', 'navigate');
  }
  return url.toString();
}
