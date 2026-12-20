import React, { useEffect, useId, useRef } from 'react';
import { ArrowRight, Bookmark, CalendarDays, CarFront, Clock3, MapPin, Route, Users, Wallet, X } from 'lucide-react';
import { reviewRoadPlan } from './journeyReview.js';

const rm = number => `RM ${number.toFixed(2)}`;

export default function JourneyReview({ t, pickup, destination, route, shared, passengers, departure, planAhead, editing, canSave, saving, error, onBack, onSave, requesting, onRequestDemo }) {
  const headingId = useId();
  const dialog = useRef(null);
  const previousFocus = useRef(null);
  const review = reviewRoadPlan({ route, shared, passengers });
  const busy = saving || requesting;
  const scheduled = planAhead || !!departure;

  useEffect(() => {
    const el = dialog.current;
    previousFocus.current = document.activeElement;
    el.showModal();
    return () => {
      if (el.open) el.close();
      if (previousFocus.current?.isConnected) previousFocus.current.focus();
    };
  }, []);

  return <dialog ref={dialog} className="journey-review" aria-labelledby={headingId} onCancel={event => { event.preventDefault(); if (!busy) onBack(); }}>
    <header className="review-header">
      <div><h2 id={headingId}>{t('Review your journey')}</h2><p>{t('Check the route and estimated costs before saving.')}</p></div>
      <button type="button" className="icon-button" onClick={onBack} disabled={busy} aria-label={t('Back to planner')}><X size={20}/></button>
    </header>
    <div className="review-body">
      <div className="journey-endpoints review-endpoints">
        <div><span className="journey-stop start"><MapPin size={18}/></span><span><small>{t('Pickup')}</small><strong>{pickup.label}</strong></span></div>
        <div><span className="journey-stop end"><MapPin size={18}/></span><span><small>{t('Destination')}</small><strong>{destination.label}</strong></span></div>
      </div>
      <div className="review-metrics">
        <div><Route size={20}/><strong>{(review.distanceM / 1000).toFixed(2)} km</strong><small>{t('Road distance')}</small></div>
        <div><Clock3 size={20}/><strong>{review.durationMinutes} min</strong><small>{t('Estimated travel time')}</small></div>
        <div>{shared ? <Users size={20}/> : <CarFront size={20}/>}<strong>{t(shared ? 'Shared' : 'Private')}</strong><small>{review.travellers} {t('travellers')}</small></div>
      </div>
      <div className="review-departure"><CalendarDays size={19}/><span><small>{t(departure && onRequestDemo ? 'Departure (Malaysia time)' : 'Departure (optional)')}</small><strong>{departure ? departure.replace('T', ' ') : t('Flexible departure')}</strong></span></div>
      <section className="review-price" aria-label={t('Estimated fare breakdown')}>
        <h3><Wallet size={19}/>{t('Estimated fare breakdown')}</h3>
        <dl><div><dt>{t('Base estimate')}</dt><dd>{rm(review.baseFare)}</dd></div><div><dt>{t('Road distance estimate')}</dt><dd>{rm(review.distanceFare)}</dd></div><div><dt>{t('Total estimated trip fare')}</dt><dd>{rm(review.total)}</dd></div></dl>
      </section>
      <p className="fine-print">{t('Saving creates a private journey plan, not a booking or payment. No driver is requested.')}</p>
      {onRequestDemo && <p className="fine-print">{t(scheduled ? (departure ? 'The paired driver will be asked to confirm this departure time.' : 'Choose a departure time in the planner.') : 'The demo shares this sample journey with your paired test account.')}</p>}
      {error && <div className="notice error" role="alert">{t(error)}</div>}
    </div>
    <div className="review-actions">
      <div className="review-total"><span>{t('Estimated personal cost')}{shared && <small>{t('Split among travellers')}</small>}</span><strong>{rm(review.personalEstimate)}</strong></div>
      {onRequestDemo && <button type="button" className="primary" disabled={busy || (scheduled && !departure)} onClick={onRequestDemo}>{scheduled ? <CalendarDays size={18}/> : <CarFront size={18}/>}{t(scheduled ? (requesting ? 'Scheduling…' : 'Book later') : (requesting ? 'Requesting demo ride…' : 'Request demo ride'))}</button>}
      <div className="review-action-buttons">
        <button type="button" className="secondary" disabled={busy} onClick={onBack}>{t('Back to planner')}</button>
        <button type="button" className={onRequestDemo ? 'secondary' : 'primary'} disabled={busy} onClick={onSave}><Bookmark size={18}/>{t(saving ? 'Saving…' : !canSave ? 'Sign in to save plan' : editing ? 'Update journey plan' : 'Save to My plans')}<ArrowRight size={17}/></button>
      </div>
    </div>
  </dialog>;
}
