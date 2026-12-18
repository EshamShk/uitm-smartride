import test from 'node:test';
import assert from 'node:assert/strict';
import { applicationPayload, futureDate, normaliseLicence, normalisePlate, validPhone, validateDriverApplication } from './driver.js';

const valid = {
  ageConfirmed:true,citizenshipConfirmed:true,cdlConfirmed:true,safetyAgreed:true,
  phone:'012-345 6789',psvNumber:'psv-123',psvExpiry:'2027-01-01',
  vehicleRegistration:'bcd 1234',vehicleModel:'Perodua Myvi',vehicleColour:'Silver',passengerCapacity:'4',
  evpNumber:'evp-456',evpExpiry:'2027-02-01',insuranceExpiry:'2027-03-01'
};

test('driver application accepts eligible well-formed test data',()=>{
  assert.deepEqual(validateDriverApplication(valid,new Date('2026-12-18T00:00:00')),{});
});
test('driver application rejects unconfirmed eligibility and expired credentials',()=>{
  const errors=validateDriverApplication({...valid,ageConfirmed:false,citizenshipConfirmed:false,cdlConfirmed:false,safetyAgreed:false,psvExpiry:'2026-12-17',evpExpiry:'bad',insuranceExpiry:''},new Date('2026-12-18T00:00:00'));
  assert.deepEqual(Object.keys(errors).sort(),['ageConfirmed','cdlConfirmed','citizenshipConfirmed','evpExpiry','insuranceExpiry','psvExpiry','safetyAgreed'].sort());
});
test('phone, plate and licence values are normalised without weakening validation',()=>{
  assert.equal(validPhone('+60 12-345 6789'),true);
  assert.equal(validPhone('123'),false);
  assert.equal(normalisePlate(' bcd   1234 '),'BCD 1234');
  assert.equal(normaliseLicence(' psv - 123 '),'PSV-123');
  assert.equal(futureDate('2026-12-18',new Date('2026-12-18T20:00:00')),true);
  assert.deepEqual(applicationPayload(valid),{
    phone:'0123456789',psv_number:'PSV-123',psv_expiry:'2027-01-01',vehicle_registration:'BCD 1234',vehicle_model:'Perodua Myvi',vehicle_colour:'Silver',passenger_capacity:4,evp_number:'EVP-456',evp_expiry:'2027-02-01',insurance_expiry:'2027-03-01',age_confirmed:true,citizenship_confirmed:true,cdl_confirmed:true,safety_agreed:true
  });
});
