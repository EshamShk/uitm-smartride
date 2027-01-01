import React, { useState } from 'react';
import { CarFront } from 'lucide-react';
import {
  vehicleTypes, validateDriverRegistration, readDriverRegistration,
  saveDriverRegistration, removeDriverRegistration,
} from './driverRegistration.js';

const empty = { displayName: '', vehicleType: 'Sedan', seats: 4 };

export default function DriverRegistration({ owner, t }) {
  const [saved, setSaved] = useState(() => {
    try { return readDriverRegistration(window.localStorage, owner); } catch { return null; }
  });
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(empty);
  const [message, setMessage] = useState('');
  const [confirmRemove, setConfirmRemove] = useState(false);

  function edit() {
    setForm(saved || empty);
    setMessage('');
    setConfirmRemove(false);
    setEditing(true);
  }

  function submit(event) {
    event.preventDefault();
    const registration = validateDriverRegistration(form);
    if (!registration) {
      setMessage('Enter a display name of 2–40 characters and select a vehicle and seat count.');
      return;
    }
    try {
      setSaved(saveDriverRegistration(window.localStorage, owner, registration));
      setEditing(false);
      setMessage('Demo registration saved in this browser.');
    } catch {
      setMessage('Could not save the demo registration in this browser.');
    }
  }

  function remove() {
    try {
      removeDriverRegistration(window.localStorage, owner);
      setSaved(null);
      setConfirmRemove(false);
      setEditing(false);
      setMessage('Demo registration removed from this browser.');
    } catch {
      setMessage('Could not remove the demo registration from this browser.');
    }
  }

  return <section className="panel driver-registration">
    <div className="section-icon"><CarFront/></div>
    <h2>{t('Driver registration (demo)')}</h2>
    <p>{t('Save a sample driver profile in this browser. This does not activate driver access or submit a real application.')}</p>
    {message && <p className="notice" role="status">{t(message)}</p>}
    {editing ? <form className="stack" onSubmit={submit}>
      <label className="field"><span>{t('Driver display name')}</span>
        <input value={form.displayName} onChange={e => setForm({ ...form, displayName: e.target.value })}
          required minLength={2} maxLength={40} placeholder={t('Enter a demo name')}/>
      </label>
      <label className="field"><span>{t('Vehicle type')}</span>
        <select value={form.vehicleType} onChange={e => setForm({ ...form, vehicleType: e.target.value })}>
          {vehicleTypes.map(type => <option key={type} value={type}>{t(type)}</option>)}
        </select>
      </label>
      <label className="field"><span>{t('Passenger seats')}</span>
        <select value={form.seats} onChange={e => setForm({ ...form, seats: Number(e.target.value) })}>
          {[1, 2, 3, 4].map(n => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <button className="primary" type="submit">{t('Save demo registration')}</button>
      <button className="secondary" type="button" onClick={() => { setEditing(false); setMessage(''); }}>{t('Cancel')}</button>
    </form> : saved ? <>
      <dl className="details">
        <dt>{t('Driver display name')}</dt><dd>{saved.displayName}</dd>
        <dt>{t('Vehicle type')}</dt><dd>{t(saved.vehicleType)}</dd>
        <dt>{t('Passenger seats')}</dt><dd>{saved.seats}</dd>
      </dl>
      <button className="secondary" type="button" onClick={edit}>{t('Edit demo registration')}</button>
      {confirmRemove
        ? <div className="remove-confirm"><p>{t('Remove this demo registration?')}</p>
          <button className="danger-button" type="button" onClick={remove}>{t('Remove')}</button>
          <button className="secondary" type="button" onClick={() => setConfirmRemove(false)}>{t('Cancel')}</button></div>
        : <button className="secondary" type="button" onClick={() => setConfirmRemove(true)}>{t('Remove demo registration')}</button>}
    </> : <button className="primary" type="button" onClick={edit}>{t('Register as a demo driver')}</button>}
  </section>;
}
