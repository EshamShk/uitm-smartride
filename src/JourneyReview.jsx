import React, { useEffect, useId, useRef } from 'react';
import { ArrowRight, Bookmark, CalendarDays, CarFront, Clock3, MapPin, Route, Users, Wallet, X } from 'lucide-react';
import { reviewRoadPlan } from './journeyReview.js';

const rm = number => `RM ${number.toFixed(2)}`;

export default function JourneyReview({ t, pickup, destination, route, shared, passengers, departure, editing, canSave, saving, error, onBack, onSave }) {
  const headingId = useId();
  const dialog = useRef(null);
  const previousFocus = useRef(null);
  const review = reviewRoadPlan({ route, shared, passengers });

  useEffect(() => {
    const el = dialog.current;
    previousFocus.current = document.activeElement;
    el.showModal();
    return () => {
      if (el.open) el.close();
      if (previousFocus.current?.isConnected) previousFocus.current.focus();
    };
  }, []);

  return <dialog ref={dialog} className="journey-review" aria-labelledby={headingId} onCancel={event => { event.preventDefault(); if (!saving) onBack(); }}>
    <header className="review-header">
      <div><h2 id={headingId}>{t('Review your journey')}</h2><p>{t('Check the route and estimated costs before saving.')}</p></div>
      <button type="button" className="icon-button" onClick={onBack} disabled={saving} aria-label={t('Back to planner')}><X size={20}/></button>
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
      <div className="review-departure"><CalendarDays size={19}/><span><small>{t('Departure (Malaysia time)')}</small><strong>{departure ? departure.replace('T', ' ')+' MYT' : t('Flexible departure')}</strong></span></div>
      <section className="review-price" aria-label={t('Estimated fare breakdown')}>
        <h3><Wallet size={19}/>{t('Estimated fare breakdown')}</h3>
        <dl><div><dt>{t('Base estimate')}</dt><dd>{rm(review.baseFare)}</dd></div><div><dt>{t('Road distance estimate')}</dt><dd>{rm(review.distanceFare)}</dd></div><div><dt>{t('Total estimated trip fare')}</dt><dd>{rm(review.total)}</dd></div></dl>
      </section>
      <p className="fine-print">{t('Saving creates a private journey plan, not a booking or payment. No driver is requested.')}</p>
      {error && <div className="notice error" role="alert">{t(error)}</div>}
    </div>
    <div className="review-actions">
      <div className="review-total"><span>{t('Estimated personal cost')}{shared && <small>{t('Split among travellers')}</small>}</span><strong>{rm(review.personalEstimate)}</strong></div>
      <div className="review-action-buttons">
        <button type="button" className="secondary" disabled={saving} onClick={onBack}>{t('Back to planner')}</button>
        <button type="button" className="primary" disabled={saving} onClick={onSave}><Bookmark size={18}/>{t(saving ? 'Saving…' : !canSave ? 'Sign in to save plan' : editing ? 'Update journey plan' : 'Save to Advance Plans')}<ArrowRight size={17}/></button>
      </div>
    </div>
  </dialog>;
}
