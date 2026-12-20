// Restrict optional Geoapify browser keys to approved origins and referrers.
export const mapKey = (import.meta.env?.VITE_GEOAPIFY_KEY || '').trim();
export const mapConfigured = true;
export const ROAD_TABLE = 'road_journey_plans';
export const ROAD_COLUMNS =
  'id,pickup_label,pickup_lat,pickup_lon,destination_label,destination_lat,destination_lon,distance_m,duration_s,ride_type,passengers,departure,created_at';
export const pilotBounds = { south: 2.85, north: 3.35, west: 101.25, east: 101.90 };

export function inPilot(lat, lon) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= pilotBounds.south &&
    lat <= pilotBounds.north &&
    lon >= pilotBounds.west &&
    lon <= pilotBounds.east
  );
}

export function compactRoadLabel(label) {
  return label.split(',').map(part => part.trim()).filter(Boolean).slice(0, 2).join(', ');
}

export function samePlace(a, b) {
  return (
    !!a &&
    !!b &&
    Math.abs(a.lat - b.lat) < 0.00001 &&
    Math.abs(a.lon - b.lon) < 0.00001
  );
}

export function parseLocations(data) {
  if (!Array.isArray(data?.features)) throw new Error('invalid_response');
  const seen = new Set();
  return data.features
    .flatMap((f) => {
      const p = f?.properties;
      const c = f?.geometry?.coordinates;
      if (
        !p ||
        f.geometry?.type !== 'Point' ||
        !Array.isArray(c) ||
        p.country_code?.toLowerCase() !== 'my' ||
        !inPilot(c[1], c[0])
      ) {
        return [];
      }
      const label =
        typeof p.formatted === 'string' ? p.formatted.trim().slice(0, 250) : '';
      if (!label) return [];
      const key = c[0].toFixed(5) + ',' + c[1].toFixed(5);
      if (seen.has(key)) return [];
      seen.add(key);
      return [{ id: key, label, lat: c[1], lon: c[0] }];
    })
    .slice(0, 6);
}

export function parsePhotonLocations(data) {
  if (!Array.isArray(data?.features)) throw new Error('invalid_response');
  const seen = new Set();
  return data.features
    .flatMap((f) => {
      const p = f?.properties;
      const c = f?.geometry?.coordinates;
      if (
        !p ||
        f.geometry?.type !== 'Point' ||
        !Array.isArray(c) ||
        (p.countrycode && p.countrycode.toLowerCase() !== 'my') ||
        !inPilot(c[1], c[0])
      ) {
        return [];
      }
      const streetPart =
        p.street && p.street !== p.name
          ? [p.housenumber, p.street].filter(Boolean).join(' ')
          : '';
      const rawParts = [p.name, streetPart, p.district, p.city, p.state].filter(
        (part) => typeof part === 'string' && part.trim()
      );
      const label = [...new Set(rawParts.map((part) => part.trim()))]
        .join(', ')
        .slice(0, 250);
      if (!label) return [];
      const key = c[0].toFixed(5) + ',' + c[1].toFixed(5);
      if (seen.has(key)) return [];
      seen.add(key);
      return [{ id: key, label, lat: c[1], lon: c[0] }];
    })
    .slice(0, 6);
}

function validateRoute(distance, time, g) {
  if (
    !Number.isFinite(distance) ||
    distance < 1 ||
    distance > 100000 ||
    !Number.isFinite(time) ||
    time < 1 ||
    time > 86400
  ) {
    throw new Error('no_route');
  }
  const lines =
    g?.type === 'MultiLineString'
      ? g.coordinates
      : g?.type === 'LineString'
      ? [g.coordinates]
      : null;
  if (
    !Array.isArray(lines) ||
    !lines.length ||
    lines.some(
      (line) =>
        !Array.isArray(line) ||
        line.length < 2 ||
        line.some(
          (c) =>
            !Array.isArray(c) ||
            !Number.isFinite(c[0]) ||
            !Number.isFinite(c[1]) ||
            Math.abs(c[0]) > 180 ||
            Math.abs(c[1]) > 90
        )
    )
  ) {
    throw new Error('invalid_response');
  }
  return { distanceM: Math.round(distance), durationS: Math.round(time), lines };
}

export function parseRoute(data) {
  const f = data?.features?.[0];
  return validateRoute(f?.properties?.distance, f?.properties?.time, f?.geometry);
}

export function parseOsrmRoute(data) {
  if (data?.code !== 'Ok' || !Array.isArray(data?.routes) || !data.routes.length) {
    throw new Error('no_route');
  }
  const r = data.routes[0];
  return validateRoute(Number(r?.distance), Number(r?.duration), r?.geometry);
}

export function roadFare(distanceM, passengers = 1) {
  if (
    !Number.isInteger(distanceM) ||
    distanceM < 1 ||
    distanceM > 100000 ||
    !Number.isInteger(passengers) ||
    passengers < 1 ||
    passengers > 4
  ) {
    throw new Error('invalid_fare');
  }
  const cents = 300 + Math.round(distanceM / 10);
  return { total: cents / 100, perPerson: Math.round(cents / passengers) / 100 };
}

async function fetchJson(url, { signal, fetcher = fetch } = {}) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  else signal?.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(abort, 15000);
  try {
    const response = await fetcher(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(
        response.status === 429
          ? 'rate_limit'
          : response.status === 401 || response.status === 403
          ? 'key_rejected'
          : 'service_error'
      );
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

function geoapifyUrl(path, key, params) {
  const url = new URL(`https://api.geoapify.com/v1/${path}`);
  url.search = new URLSearchParams({ ...params, format: 'geojson', apiKey: key }).toString();
  return url;
}

export async function searchRoadPlaces(query, options = {}) {
  const text = query.trim();
  if (text.length < 3 || text.length > 150) throw new Error('invalid_query');
  const key = options.key ?? mapKey;
  if (key) {
    const url = geoapifyUrl('geocode/search', key, {
      text,
      filter: 'countrycode:my',
      bias: 'proximity:101.52,3.07',
      limit: '10',
    });
    return parseLocations(await fetchJson(url, options));
  }
  const url = new URL('https://photon.komoot.io/api/');
  url.searchParams.set('q', text);
  url.searchParams.set('lat', '3.07');
  url.searchParams.set('lon', '101.52');
  url.searchParams.set('limit', '10');
  url.searchParams.set(
    'bbox',
    `${pilotBounds.west},${pilotBounds.south},${pilotBounds.east},${pilotBounds.north}`
  );
  const data = await fetchJson(url, options);
  return parsePhotonLocations(data);
}

export async function getRoadRoute(pickup, destination, options = {}) {
  if (
    !pickup ||
    !destination ||
    !inPilot(pickup.lat, pickup.lon) ||
    !inPilot(destination.lat, destination.lon) ||
    samePlace(pickup, destination)
  ) {
    throw new Error('invalid_endpoints');
  }
  const key = options.key ?? mapKey;
  if (key) {
    const url = geoapifyUrl('routing', key, {
      waypoints: `${pickup.lat},${pickup.lon}|${destination.lat},${destination.lon}`,
      mode: 'drive',
      units: 'metric',
    });
    return parseRoute(await fetchJson(url, options));
  }
  const url = `https://router.project-osrm.org/route/v1/driving/${pickup.lon},${pickup.lat};${destination.lon},${destination.lat}?overview=full&geometries=geojson`;
  const data = await fetchJson(url, options);
  return parseOsrmRoute(data);
}

export function savedEndpoint(plan, side) {
  return {
    label: plan[side + '_label'],
    lat: Number(plan[side + '_lat']),
    lon: Number(plan[side + '_lon']),
  };
}

export function roadMessage(error) {
  return (
    {
      not_configured: 'Road routing is not configured.',
      rate_limit: 'Map service is temporarily rate limited. Try again later.',
      key_rejected: 'Map service key was rejected. Check the project configuration.',
      invalid_query: 'Enter at least 3 characters.',
      invalid_endpoints: 'Select two different locations.',
      no_route: 'No supported road route was returned.',
      invalid_response: 'Map service returned an invalid result.',
    }[error?.message] || 'Could not contact the map service. Try again.'
  );
}

// --- live pickup tracking helpers (pure, tested in live.test.js) ---
export function validPos(p) {
  return (
    !!p &&
    Number.isFinite(p.lat) &&
    Number.isFinite(p.lon) &&
    Math.abs(p.lat) <= 90 &&
    Math.abs(p.lon) <= 180
  );
}

// Straight-line (haversine) distance in metres.
export function mapsDirectionsUrl(place) {
  if (!validPos(place)) return '';
  const url = new URL('https://www.google.com/maps/dir/');
  url.searchParams.set('api', '1');
  url.searchParams.set('destination', `${place.lat},${place.lon}`);
  url.searchParams.set('travelmode', 'driving');
  url.searchParams.set('dir_action', 'navigate');
  return url.toString();
}

export function distanceM(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return Math.round(2 * 6371000 * Math.asin(Math.sqrt(h)));
}

// shortcut: straight line at 25 km/h, not road-based; upgrade to an OSRM driver->pickup call if ETAs feel off.
export const etaMin = (m) => Math.max(1, Math.round(m / 1000 / 25 * 60));
