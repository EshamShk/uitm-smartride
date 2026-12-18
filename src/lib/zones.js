// Real GPS coordinates + circular geofence radii around UiTM Shah Alam
export const STUDENT_ZONES = [
    { id: 'uitm', name: 'UiTM Shah Alam (Main Gate / Kolej Perindu)', short: 'UiTM Campus', type: 'campus', lat: 3.0698, lng: 101.5037, radiusKm: 1.05, fixedFare: null },
    { id: 'sek2', name: 'Seksyen 2 (Medan Selera / Kolej Melati)', short: 'Seksyen 2', type: 'fixed', lat: 3.0748, lng: 101.5078, radiusKm: 0.55, fixedFare: 4.00 },
    { id: 'sek6', name: 'Seksyen 6 (Pasar Moden / Residential)', short: 'Seksyen 6', type: 'fixed', lat: 3.0815, lng: 101.5085, radiusKm: 0.60, fixedFare: 4.00 },
    { id: 'sek7', name: 'Seksyen 7 (Komersial / Jakel / Hospital)', short: 'Seksyen 7', type: 'fixed', lat: 3.0712, lng: 101.4882, radiusKm: 1.05, fixedFare: 5.00 },
    { id: 'icity', name: 'i-City Central Mall & Theme Park', short: 'i-City', type: 'fixed', lat: 3.0645, lng: 101.4847, radiusKm: 0.65, fixedFare: 6.00 },
    { id: 'sek9', name: 'Seksyen 9 (Plaza Masalam / Concorde)', short: 'Seksyen 9', type: 'fixed', lat: 3.0838, lng: 101.5228, radiusKm: 0.75, fixedFare: 6.00 },
    { id: 'sek13', name: 'Seksyen 13 (Stadium / MSU / Giant)', short: 'Seksyen 13', type: 'fixed', lat: 3.0833, lng: 101.5476, radiusKm: 1.20, fixedFare: 7.00 },
    { id: 'sek14', name: 'Seksyen 14 (SACC Mall / PKNS / Avisena)', short: 'Seksyen 14', type: 'fixed', lat: 3.0725, lng: 101.5197, radiusKm: 0.75, fixedFare: 8.00 },
    { id: 'aeon', name: 'AEON Mall Shah Alam', short: 'AEON Mall', type: 'distance', lat: 3.0772, lng: 101.5518, radiusKm: null, fixedFare: null },
    { id: 'ktm', name: 'KTM Komuter Shah Alam (Seksyen 19)', short: 'KTM Shah Alam', type: 'distance', lat: 3.0494, lng: 101.5218, radiusKm: null, fixedFare: null },
  ];
  
  // Quick-tap shortcuts (users can still search or pin anywhere across Shah Alam / Selangor)
  export const QUICK_PRESETS = [
    { id: 'ptar', name: 'Perpustakaan Tun Abdul Razak (PTAR)', short: 'PTAR', lat: 3.0686, lng: 101.5015 },
    { id: 'fskm', name: 'Fakulti Sains Komputer & Matematik (FSKM)', short: 'FSKM', lat: 3.0715, lng: 101.5002 },
    { id: 'mawar', name: 'Kolej Mawar, UiTM Shah Alam', short: 'Kolej Mawar', lat: 3.0664, lng: 101.4988 },
    { id: 'sek7-chip', name: 'Seksyen 7 (Komersial / Jakel)', short: 'Seksyen 7', lat: 3.0712, lng: 101.4882 },
    { id: 'icity-chip', name: 'Central i-City Mall', short: 'i-City', lat: 3.0645, lng: 101.4847 },
    { id: 'sek13-chip', name: 'Lotus’s / MSU Seksyen 13', short: 'Seksyen 13', lat: 3.0811, lng: 101.5441 },
    { id: 'ktm-chip', name: 'KTM Komuter Shah Alam', short: 'KTM', lat: 3.0494, lng: 101.5218 },
    { id: 'aeon-chip', name: 'AEON Mall Shah Alam', short: 'AEON Mall', lat: 3.0772, lng: 101.5518 },
  ];
  
  export const SEARCH_SHORTCUTS = [
    ...QUICK_PRESETS,
    ...STUDENT_ZONES.filter((z) => ['uitm', 'sek2', 'sek6', 'sek9', 'sek14'].includes(z.id)),
    { id: 'unisel', name: 'Unisel Shah Alam Campus, Seksyen 7', short: 'Unisel Sek. 7', lat: 3.0766, lng: 101.4932 },
    { id: 'masjid', name: 'Masjid Sultan Salahuddin Abdul Aziz Shah', short: 'Masjid Negeri', lat: 3.0786, lng: 101.5206 },
    { id: 'term17', name: 'Terminal Bas Seksyen 17 Shah Alam', short: 'Terminal Sek. 17', lat: 3.0468, lng: 101.5034 },
    { id: 'setiacity', name: 'Setia City Mall, Setia Alam', short: 'Setia City Mall', lat: 3.1095, lng: 101.4602 },
  ];
  
  export function haversineKm(p1, p2) {
    if (!p1 || !p2) return 0;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(p2.lat - p1.lat);
    const dLng = toRad(p2.lng - p1.lng);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(p1.lat)) * Math.cos(toRad(p2.lat)) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  
  export function calculateFallbackRoadKm(p1, p2) {
    const straightKm = haversineKm(p1, p2);
    return Math.max(0.8, Number((straightKm * 1.32).toFixed(1)));
  }
  
  // Returns the closest matching student geofence zone for ANY coordinate
  export function findStudentZone(point, zones = STUDENT_ZONES) {
    if (!point || typeof point.lat !== 'number' || typeof point.lng !== 'number') return null;
    let matched = null;
    let bestRatio = Infinity;
    for (const z of zones) {
      if (!z.radiusKm) continue;
      const ratio = haversineKm(point, z) / z.radiusKm;
      if (ratio <= 1 && ratio < bestRatio) {
        matched = z;
        bestRatio = ratio;
      }
    }
    return matched;
  }
  
  function buildCircleRing(centerLng, centerLat, radiusKm, steps = 40) {
    const ring = [];
    const latFactor = 111.32;
    const lngFactor = 111.32 * Math.cos((centerLat * Math.PI) / 180);
    for (let i = 0; i <= steps; i++) {
      const angle = (i / steps) * 2 * Math.PI;
      ring.push([
        centerLng + (radiusKm / lngFactor) * Math.cos(angle),
        centerLat + (radiusKm / latFactor) * Math.sin(angle),
      ]);
    }
    return ring;
  }
  
  export function buildZonesGeoJson(zones = STUDENT_ZONES) {
    return {
      type: 'FeatureCollection',
      features: zones
        .filter((z) => z.radiusKm)
        .map((z) => ({
          type: 'Feature',
          properties: {
            id: z.id,
            short: z.short,
            isCampus: z.id === 'uitm',
            fixedFare: z.fixedFare,
          },
          geometry: {
            type: 'Polygon',
            coordinates: [buildCircleRing(z.lng, z.lat, z.radiusKm)],
          },
        })),
    };
  }
  
  // Waze Deep Link (opens Waze app on mobile, web fallback on desktop)
  export function buildWazeUrl(lat, lng) {
    return `https://waze.com/ul?ll=${Number(lat).toFixed(6)},${Number(lng).toFixed(6)}&navigate=yes&utm_source=uitm_smartride`;
  }
  
  export function formatDuration(seconds) {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }