import React,{useEffect,useState} from 'react';
import {CarFront,CheckCircle2,FileCheck2,ShieldCheck} from 'lucide-react';
import {supabase,unwrap} from './supabase.js';
import {applicationPayload,DRIVER_COLUMNS,DRIVER_TABLE,statusLabel,validateDriverApplication} from './driver.js';

const initial={phone:'',psvNumber:'',psvExpiry:'',vehicleRegistration:'',vehicleModel:'',vehicleColour:'',passengerCapacity:'4',evpNumber:'',evpExpiry:'',insuranceExpiry:'',ageConfirmed:false,citizenshipConfirmed:false,cdlConfirmed:false,safetyAgreed:false};

function Input({label,error,...props}){return <label className="field"><span>{label}</span><input {...props}/>{error&&<small className="driver-error">{error}</small>}</label>}

export default function DriverApplication({t,user,approved,profile,onAccount}){
  const [application,setApplication]=useState(null),[form,setForm]=useState(initial),[errors,setErrors]=useState({});
  const [loading,setLoading]=useState(approved),[saving,setSaving]=useState(false),[message,setMessage]=useState('');
  useEffect(()=>{
    if(!approved||!profile){setLoading(false);setApplication(null);return}
    let active=true;setLoading(true);setMessage('');
    supabase.from(DRIVER_TABLE).select(DRIVER_COLUMNS).eq('owner_id',user.id).maybeSingle().then(r=>{if(active)setApplication(unwrap(r))}).catch(e=>{if(active)setMessage(e?.code==='PGRST205'||e?.code==='42P01'?'Run the V2.4 driver application database migration first.':'Could not load the driver application.')}).finally(()=>{if(active)setLoading(false)});
    return()=>{active=false};
  },[approved,profile,user?.id]);
  const set=(key,value)=>{setForm(old=>({...old,[key]:value}));setErrors(old=>({...old,[key]:undefined}));setMessage('')};
  async function submit(e){
    e.preventDefault();const next=validateDriverApplication(form);setErrors(next);setMessage('');
    if(Object.keys(next).length||saving)return;
    setSaving(true);
    try{
      const data=unwrap(await supabase.from(DRIVER_TABLE).insert({owner_id:user.id,...applicationPayload(form)}).select(DRIVER_COLUMNS).single());
      setApplication(data);setForm(initial);setMessage('Driver application submitted for review. This does not approve driver access.');
    }catch(e){setMessage(e?.code==='23505'?'You already have a driver application.':e?.code==='PGRST205'||e?.code==='42P01'?'Run the V2.4 driver application database migration first.':'Could not submit the application. Check the database configuration.')}
    finally{setSaving(false)}
  }
  if(!approved||!profile)return <section className="panel empty driver-gate"><CarFront size={42}/><h1>{t('Become a driver')}</h1><p>{t('Sign in, verify your university email and complete your student profile before applying.')}</p><button className="primary" onClick={onAccount}>{t('Go to account')}</button></section>;
  if(loading)return <section className="panel"><p role="status">{t('Loading driver application…')}</p></section>;
  if(application)return <section className="panel driver-status"><div className="section-icon"><FileCheck2/></div><p className="eyebrow">{t('DRIVER APPLICATION')}</p><h1>{t(statusLabel(application.status))}</h1><p>{t('Submitting an application does not authorize you to carry passengers. Only an authorized reviewer can approve driver access.')}</p><div className={'driver-status-badge '+application.status}>{t(statusLabel(application.status))}</div>{application.rejection_reason&&<div className="notice error"><strong>{t('Review note')}:</strong> {application.rejection_reason}</div>}<dl className="driver-summary"><dt>{t('Vehicle')}</dt><dd>{application.vehicle_model} · {application.vehicle_colour}</dd><dt>{t('Registration')}</dt><dd>{application.vehicle_registration}</dd><dt>{t('Passenger capacity')}</dt><dd>{application.passenger_capacity}</dd><dt>{t('Submitted')}</dt><dd>{new Date(application.created_at).toLocaleString()}</dd></dl>{message&&<div className="notice">{t(message)}</div>}</section>;
  return <section className="panel driver-application"><div className="driver-intro"><div className="section-icon"><CarFront/></div><div><h1>{t('Become a driver')}</h1><p>{t('Apply for review. Driver mode remains locked until an authorized administrator verifies eligibility and credentials.')}</p></div></div>
    <div className="notice driver-warning"><ShieldCheck size={19}/><span>{t('Prototype only. Do not upload identity documents. Enter test information unless the university has approved collection of real driver data.')}</span></div>
    {message&&<div className="notice error" role="status">{t(message)}</div>}
    <form className="driver-form" onSubmit={submit} noValidate>
      <h2>{t('Eligibility declaration')}</h2>
      <div className="driver-checks">
        <label><input type="checkbox" checked={form.ageConfirmed} onChange={e=>set('ageConfirmed',e.target.checked)}/><span>{t('I confirm that I am at least 21 years old.')}</span></label>{errors.ageConfirmed&&<small className="driver-error">{t(errors.ageConfirmed)}</small>}
        <label><input type="checkbox" checked={form.citizenshipConfirmed} onChange={e=>set('citizenshipConfirmed',e.target.checked)}/><span>{t('I confirm that I am a Malaysian citizen.')}</span></label>{errors.citizenshipConfirmed&&<small className="driver-error">{t(errors.citizenshipConfirmed)}</small>}
        <label><input type="checkbox" checked={form.cdlConfirmed} onChange={e=>set('cdlConfirmed',e.target.checked)}/><span>{t('I confirm that I hold an eligible Competent Driving Licence.')}</span></label>{errors.cdlConfirmed&&<small className="driver-error">{t(errors.cdlConfirmed)}</small>}
      </div>
      <h2>{t('Contact and credentials')}</h2>
      <div className="driver-fields"><Input label={t('Malaysian mobile number')} value={form.phone} onChange={e=>set('phone',e.target.value)} error={t(errors.phone||'')} inputMode="tel" maxLength={18}/><Input label={t('PSV reference')} value={form.psvNumber} onChange={e=>set('psvNumber',e.target.value)} error={t(errors.psvNumber||'')} maxLength={30}/><Input label={t('PSV expiry')} type="date" value={form.psvExpiry} onChange={e=>set('psvExpiry',e.target.value)} error={t(errors.psvExpiry||'')}/></div>
      <h2>{t('Vehicle information')}</h2>
      <div className="driver-fields"><Input label={t('Vehicle registration')} value={form.vehicleRegistration} onChange={e=>set('vehicleRegistration',e.target.value)} error={t(errors.vehicleRegistration||'')} maxLength={15}/><Input label={t('Vehicle make and model')} value={form.vehicleModel} onChange={e=>set('vehicleModel',e.target.value)} error={t(errors.vehicleModel||'')} maxLength={80}/><Input label={t('Vehicle colour')} value={form.vehicleColour} onChange={e=>set('vehicleColour',e.target.value)} error={t(errors.vehicleColour||'')} maxLength={40}/><label className="field"><span>{t('Passenger capacity')}</span><select value={form.passengerCapacity} onChange={e=>set('passengerCapacity',e.target.value)}>{[1,2,3,4,5,6].map(n=><option key={n}>{n}</option>)}</select>{errors.passengerCapacity&&<small className="driver-error">{t(errors.passengerCapacity)}</small>}</label><Input label={t('eVP reference')} value={form.evpNumber} onChange={e=>set('evpNumber',e.target.value)} error={t(errors.evpNumber||'')} maxLength={40}/><Input label={t('eVP expiry')} type="date" value={form.evpExpiry} onChange={e=>set('evpExpiry',e.target.value)} error={t(errors.evpExpiry||'')}/><Input label={t('Insurance expiry')} type="date" value={form.insuranceExpiry} onChange={e=>set('insuranceExpiry',e.target.value)} error={t(errors.insuranceExpiry||'')}/></div>
      <div className="driver-checks"><label><input type="checkbox" checked={form.safetyAgreed} onChange={e=>set('safetyAgreed',e.target.checked)}/><span>{t('I understand that submission is not approval and that all information requires independent verification.')}</span></label>{errors.safetyAgreed&&<small className="driver-error">{t(errors.safetyAgreed)}</small>}</div>
      <button className="primary" disabled={saving}>{saving?t('Submitting…'):t('Submit driver application')}<CheckCircle2 size={18}/></button>
    </form>
  </section>
}
