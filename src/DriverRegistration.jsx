import React, { useEffect, useState } from 'react';
import { CarFront } from 'lucide-react';
import { supabase, unwrap } from './supabase.js';
import {
  vehicleTypes, DRIVER_REGISTRATION_KEY, readDriverRegistration, registrationSubmission,
} from './driverRegistration.js';

const empty = { displayName: '', vehicleType: 'Sedan', seats: 4 };

export default function DriverRegistration({ owner, t }) {
  const [saved, setSaved] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(empty);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadFailed(false);
    supabase.auth.getUser().then(result => {
      const { user } = unwrap(result);
      if (!user || user.id !== owner) throw new Error('Account changed');
      if (active) setSaved(readDriverRegistration(user));
    }).catch(() => { if (active) setLoadFailed(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [owner, revision]);

  function edit() {
    setForm(saved || empty);
    setMessage('');
    setConfirmRemove(false);
    setEditing(true);
  }

  async function updateRegistration(value) {
    const { user } = unwrap(await supabase.auth.updateUser({
      data: { [DRIVER_REGISTRATION_KEY]: value },
    }));
    if (!user || user.id !== owner) throw new Error('Account changed');
    return user;
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const registration = registrationSubmission(form);
    if (!registration) {
      setMessage('Enter a display name of 2–40 characters and select a vehicle and seat count.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const user = await updateRegistration(registration);
      setSaved(readDriverRegistration(user));
      setEditing(false);
      setMessage('Demo registration submitted. Status: pending.');
    } catch {
      setMessage('Could not submit the demo registration. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      await updateRegistration(null);
      setSaved(null);
      setConfirmRemove(false);
      setEditing(false);
      setMessage('Demo registration removed.');
    } catch {
      setMessage('Could not remove the demo registration. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return <section className="panel driver-registration">
    <div className="section-icon"><CarFront/></div>
    <h2>{t('Driver registration (demo)')}</h2>
    <p>{t('Submit a sample driver profile to your SmartRide account. Registration does not activate driver access.')}</p>
    {message && <p className="notice" role="status">{t(message)}</p>}
    {loading ? <p role="status">{t('Loading registration…')}</p> : loadFailed ? <>
      <p role="alert">{t('Could not load the demo registration.')}</p>
      <button className="secondary" type="button" onClick={() => setRevision(v => v + 1)}>{t('Retry')}</button>
    </> : editing ? <form className="stack" onSubmit={submit}>
      <label className="field"><span>{t('Driver display name')}</span>
        <input value={form.displayName} onChange={e => setForm({ ...form, displayName: e.target.value })}
          required minLength={2} maxLength={40} placeholder={t('Enter a demo name')} disabled={busy}/>
      </label>
      <label className="field"><span>{t('Vehicle type')}</span>
        <select value={form.vehicleType} onChange={e => setForm({ ...form, vehicleType: e.target.value })} disabled={busy}>
          {vehicleTypes.map(type => <option key={type} value={type}>{t(type)}</option>)}
        </select>
      </label>
      <label className="field"><span>{t('Passenger seats')}</span>
        <select value={form.seats} onChange={e => setForm({ ...form, seats: Number(e.target.value) })} disabled={busy}>
          {[1, 2, 3, 4].map(n => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <button className="primary" type="submit" disabled={busy}>{t(busy ? 'Submitting…' : 'Submit registration')}</button>
      <button className="secondary" type="button" disabled={busy} onClick={() => { setEditing(false); setMessage(''); }}>{t('Cancel')}</button>
    </form> : saved ? <>
      <p className="small-tag">{t('Registration pending')}</p>
      <dl className="details">
        <dt>{t('Driver display name')}</dt><dd>{saved.displayName}</dd>
        <dt>{t('Vehicle type')}</dt><dd>{t(saved.vehicleType)}</dd>
        <dt>{t('Passenger seats')}</dt><dd>{saved.seats}</dd>
      </dl>
      <button className="secondary" type="button" disabled={busy} onClick={edit}>{t('Edit demo registration')}</button>
      {confirmRemove
        ? <div className="remove-confirm"><p>{t('Remove this demo registration?')}</p>
          <button className="danger-button" type="button" disabled={busy} onClick={remove}>{t('Remove')}</button>
          <button className="secondary" type="button" disabled={busy} onClick={() => setConfirmRemove(false)}>{t('Cancel')}</button></div>
        : <button className="secondary" type="button" disabled={busy} onClick={() => setConfirmRemove(true)}>{t('Remove demo registration')}</button>}
    </> : <button className="primary" type="button" onClick={edit}>{t('Register as a demo driver')}</button>}
  </section>;
}
