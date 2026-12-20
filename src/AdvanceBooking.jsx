import React, { useEffect, useRef, useState } from 'react';
import { CalendarDays, MapPin } from 'lucide-react';
import { advanceDemo, advanceDemoError } from './rideDemo.js';
import { malaysiaDepartureInput, parseAdvanceDeparture } from './advanceTime.js';
import { roadFare } from './road.js';

const labels = {
  idle: 'No advance booking yet', pending: 'Waiting for driver confirmation',
  confirmed: 'Confirmed demo booking', cancelled: 'Cancelled', past: 'Departure time passed',
};
const formatDate = new Intl.DateTimeFormat('en-MY', {
  timeZone: 'Asia/Kuala_Lumpur', dateStyle: 'medium', timeStyle: 'short',
});
const departureHelp = 'Choose a time 30 minutes to 30 days ahead (Malaysia time).';

export default function AdvanceBooking({ t, userId, onPlan, onAccount }) {
  const [booking, setBooking] = useState(null);
  const [connectionError, setConnectionError] = useState('');
  const [actionError, setActionError] = useState('');
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const action = useRef(null);

  function update(result) {
    setBooking(current => current && current.version > result.version ? current : result);
  }

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    let timer;
    async function poll() {
      try {
        const result = await advanceDemo('status', null, null, null, controller.signal);
        if (!controller.signal.aborted) {
          update(result);
          setConnectionError('');
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setConnectionError(advanceDemoError(error));
          if (error?.code === 'PT403') setBooking(null);
        }
      } finally {
        if (!controller.signal.aborted) timer = window.setTimeout(poll, 2500);
      }
    }
    poll();
    return () => { controller.abort(); action.current?.abort(); window.clearTimeout(timer); };
  }, [userId]);

  async function change(kind, departure = null, version = booking?.version) {
    if (!booking || action.current) return;
    const controller = new AbortController();
    action.current = controller;
    setActionError('');
    setBusy(true);
    try {
      const result = await advanceDemo(kind, version, departure, null, controller.signal);
      if (!controller.signal.aborted) {
        update(result);
        setDraft(null);
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setActionError(advanceDemoError(error));
        if (error?.code === 'PT409') setDraft(null);
      }
    } finally {
      action.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  const rider = booking?.role === 'rider';
  const upcoming = ['pending', 'confirmed'].includes(booking?.status);
  const disabled = busy || !!connectionError;

  return <section className="panel demo-ride">
    <div className="section-icon"><CalendarDays/></div>
    <h1>{t('Advance Booking')}</h1>
    <p>{t('Schedule a demo journey with your paired test account.')}</p>
    {!userId && <button className="secondary" onClick={onAccount}>{t('Sign in')}</button>}
    {connectionError && <p className="notice error" role="alert">{t(connectionError)}</p>}
    {actionError && <p className="notice error" role="alert">{t(actionError)}</p>}
    {userId && !booking && !connectionError && <p role="status">{t('Loading demo booking…')}</p>}
    {booking && <>
      <div className="demo-ride-status" role="status">
        <span>{t(rider ? 'Passenger simulation' : 'Driver simulation')}</span>
        <strong>{t(labels[booking.status])}</strong>
      </div>
      {booking.route && <div className="journey-endpoints">
        <div><span className="journey-stop start"><MapPin size={18}/></span><span><small>{t('Pickup')}</small><strong>{booking.route.pickup}</strong></span></div>
        <div><span className="journey-stop end"><MapPin size={18}/></span><span><small>{t('Destination')}</small><strong>{booking.route.destination}</strong></span></div>
        <div><span className="journey-stop"><CalendarDays size={18}/></span><span><small>{t('Departure (Malaysia time)')}</small><strong>{formatDate.format(new Date(booking.departureAt))} MYT</strong></span></div>
        <div className="demo-ride-estimate">{t('Estimated trip fare')} · RM {roadFare(booking.route.distanceM, booking.route.travellers).total.toFixed(2)}</div>
      </div>}
      {rider && !upcoming && <button className="primary" onClick={onPlan}>{t('Plan ahead')}</button>}
      {rider && upcoming && draft === null && <div className="plan-actions">
        <button className="secondary" disabled={disabled} onClick={() => { setActionError(''); setDraft({ value: malaysiaDepartureInput(booking.departureAt), version: booking.version }); }}>{t('Reschedule')}</button>
        <button className="secondary" disabled={disabled} onClick={() => change('cancel')}>{t('Cancel demo booking')}</button>
      </div>}
      {rider && upcoming && draft && <form className="stack" onSubmit={event => {
        event.preventDefault();
        const departure = parseAdvanceDeparture(draft.value);
        if (!departure) { setActionError(departureHelp); return; }
        change('reschedule', departure, draft.version);
      }}>
        <label className="field"><span>{t('Departure (Malaysia time)')}</span><input type="datetime-local" required value={draft.value} disabled={busy} onChange={event => setDraft({ ...draft, value: event.target.value })}/></label>
        <p className="fine-print">{t('The driver must confirm the new departure time.')}</p>
        <div className="plan-actions">
          <button className="primary" type="submit" disabled={disabled}>{t('Save new time')}</button>
          <button className="secondary" type="button" disabled={busy} onClick={() => { setDraft(null); setActionError(''); }}>{t('Back')}</button>
        </div>
      </form>}
      {!rider && booking.status === 'pending' && <button className="primary" disabled={disabled} onClick={() => change('confirm')}>{t('Confirm scheduled ride')}</button>}
    </>}
  </section>;
}
