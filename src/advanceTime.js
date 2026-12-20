const offset = 8 * 60 * 60 * 1000;
const minute = 60 * 1000;
const day = 24 * 60 * minute;

export function malaysiaDepartureInput(iso) {
  return new Date(Date.parse(iso) + offset).toISOString().slice(0, 16);
}

export function parseAdvanceDeparture(input, now = Date.now()) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(input)) return null;
  const timestamp = Date.parse(input + '+08:00');
  if (!Number.isFinite(timestamp) || timestamp < now + 30 * minute || timestamp > now + 30 * day) return null;
  const iso = new Date(timestamp).toISOString();
  return malaysiaDepartureInput(iso) === input ? iso : null;
}
