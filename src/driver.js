export const DRIVER_TABLE = 'driver_applications';
export const DRIVER_COLUMNS = 'owner_id,phone,psv_number,psv_expiry,vehicle_registration,vehicle_model,vehicle_colour,passenger_capacity,evp_number,evp_expiry,insurance_expiry,status,rejection_reason,created_at,updated_at';

const clean = value => String(value || '').trim();
export const normalisePlate = value => clean(value).toUpperCase().replace(/\s+/g, ' ');
export const normaliseLicence = value => clean(value).toUpperCase().replace(/\s+/g, '');
export const validPhone = value => /^(?:\+?60|0)1\d{8,9}$/.test(clean(value).replace(/[\s-]/g, ''));
export const futureDate = (value, today = new Date()) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const selected = new Date(value + 'T00:00:00');
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Number.isFinite(selected.getTime()) && selected >= start;
};

export function validateDriverApplication(form, today = new Date()) {
  const errors = {};
  if (!form.ageConfirmed) errors.ageConfirmed = 'You must confirm that you are at least 21 years old.';
  if (!form.citizenshipConfirmed) errors.citizenshipConfirmed = 'You must confirm Malaysian citizenship.';
  if (!form.cdlConfirmed) errors.cdlConfirmed = 'You must confirm that you hold an eligible Competent Driving Licence.';
  if (!form.safetyAgreed) errors.safetyAgreed = 'You must agree to the driver safety declaration.';
  if (!validPhone(form.phone)) errors.phone = 'Enter a valid Malaysian mobile number.';
  if (!/^[A-Z0-9-]{3,30}$/.test(normaliseLicence(form.psvNumber))) errors.psvNumber = 'Enter a valid PSV reference.';
  if (!futureDate(form.psvExpiry, today)) errors.psvExpiry = 'PSV expiry must be today or later.';
  if (!/^[A-Z0-9 ]{2,15}$/.test(normalisePlate(form.vehicleRegistration))) errors.vehicleRegistration = 'Enter a valid vehicle registration number.';
  if (clean(form.vehicleModel).length < 2 || clean(form.vehicleModel).length > 80) errors.vehicleModel = 'Enter the vehicle make and model.';
  if (clean(form.vehicleColour).length < 2 || clean(form.vehicleColour).length > 40) errors.vehicleColour = 'Enter the vehicle colour.';
  if (!Number.isInteger(Number(form.passengerCapacity)) || Number(form.passengerCapacity) < 1 || Number(form.passengerCapacity) > 6) errors.passengerCapacity = 'Passenger capacity must be between 1 and 6.';
  if (!/^[A-Z0-9-]{3,40}$/.test(normaliseLicence(form.evpNumber))) errors.evpNumber = 'Enter a valid eVP reference.';
  if (!futureDate(form.evpExpiry, today)) errors.evpExpiry = 'eVP expiry must be today or later.';
  if (!futureDate(form.insuranceExpiry, today)) errors.insuranceExpiry = 'Insurance expiry must be today or later.';
  return errors;
}

export function applicationPayload(form) {
  return {
    phone: clean(form.phone).replace(/[\s-]/g, ''),
    psv_number: normaliseLicence(form.psvNumber),
    psv_expiry: form.psvExpiry,
    vehicle_registration: normalisePlate(form.vehicleRegistration),
    vehicle_model: clean(form.vehicleModel),
    vehicle_colour: clean(form.vehicleColour),
    passenger_capacity: Number(form.passengerCapacity),
    evp_number: normaliseLicence(form.evpNumber),
    evp_expiry: form.evpExpiry,
    insurance_expiry: form.insuranceExpiry,
    age_confirmed: true,
    citizenship_confirmed: true,
    cdl_confirmed: true,
    safety_agreed: true,
  };
}

export const statusLabel = status => ({
  submitted: 'Submitted',
  under_review: 'Under review',
  approved: 'Approved',
  rejected: 'Rejected',
  suspended: 'Suspended',
  expired: 'Expired',
})[status] || 'Unknown';
