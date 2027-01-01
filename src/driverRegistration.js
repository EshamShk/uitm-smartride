export const vehicleTypes = ['Sedan', 'Hatchback', 'MPV'];
export const DRIVER_REGISTRATION_KEY = 'smartride_driver_registration';

export function validateDriverRegistration(input) {
  const displayName = typeof input?.displayName === 'string' ? input.displayName.trim() : '';
  const seats = Number(input?.seats);
  if (displayName.length < 2 || displayName.length > 40 ||
      !vehicleTypes.includes(input?.vehicleType) || ![1, 2, 3, 4].includes(seats)) {
    return null;
  }
  return { displayName, vehicleType: input.vehicleType, seats };
}

// This is a self-reported demo status and never enables driver access.
export function registrationSubmission(input) {
  const details = validateDriverRegistration(input);
  return details ? { ...details, status: 'pending' } : null;
}

export function readDriverRegistration(user) {
  return registrationSubmission(user?.user_metadata?.[DRIVER_REGISTRATION_KEY]);
}
