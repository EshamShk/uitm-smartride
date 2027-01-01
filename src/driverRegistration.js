export const vehicleTypes = ['Sedan', 'Hatchback', 'MPV'];

export function validateDriverRegistration(input) {
  const displayName = typeof input?.displayName === 'string' ? input.displayName.trim() : '';
  const seats = Number(input?.seats);
  if (displayName.length < 2 || displayName.length > 40 ||
      !vehicleTypes.includes(input?.vehicleType) || ![1, 2, 3, 4].includes(seats)) {
    return null;
  }
  return { displayName, vehicleType: input.vehicleType, seats };
}

export function driverRegistrationKey(owner) {
  return `smartride-demo-driver-registration:${owner}`;
}

export function readDriverRegistration(storage, owner) {
  if (!owner) return null;
  try {
    return validateDriverRegistration(JSON.parse(storage.getItem(driverRegistrationKey(owner)) || 'null'));
  } catch {
    return null;
  }
}

export function saveDriverRegistration(storage, owner, input) {
  const registration = validateDriverRegistration(input);
  if (!owner || !registration) throw new Error('Invalid driver registration');
  storage.setItem(driverRegistrationKey(owner), JSON.stringify(registration));
  return registration;
}

export function removeDriverRegistration(storage, owner) {
  if (!owner) throw new Error('Missing account');
  storage.removeItem(driverRegistrationKey(owner));
}
