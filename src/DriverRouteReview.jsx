import React, { lazy, Suspense, useEffect, useId, useRef, useState } from 'react';
import { ExternalLink, Route, X } from 'lucide-react';
import RoadLocation from './RoadLocation.jsx';
import { getRoadRoute, roadMessage, samePlace } from './road.js';
import { googleMapsJobUrl, jobPlaceQuery } from './driverNavigation.js';

const RoadMap = lazy(() => import('./RoadMap.jsx'));

export default function DriverRouteReview({ job, t, onClose, onAccept, acceptLabel = 'Accept demo ride', navigationMode, disabled }) {
  const dialog = useRef(null);
  const request = useRef(null);
  const heading = useId();
  const [pickup, setPickup] = useState(null);
  const [destination, setDestination] = useState(null);
  const [route, setRoute] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const el = dialog.current;
    const previous = document.activeElement;
    el.showModal();
    return () => {
      request.current?.abort();
      if (el.open) el.close();
      if (previous?.isConnected) previous.focus();
    };
  }, []);

  function select(setter, place) {
    setter(place);
    setRoute(null);
    setError('');
  }

  async function calculate() {
    if (!pickup || !destination || samePlace(pickup, destination) || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError('');
    setRoute(null);
    try {
      const result = await getRoadRoute(pickup, destination, { signal: controller.signal });
      if (!controller.signal.aborted) setRoute(result);
    } catch (err) {
      if (!controller.signal.aborted) setError(roadMessage(err));
    } finally {
      if (request.current === controller) request.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  const same = pickup && destination && samePlace(pickup, destination);
  const mapsUrl = googleMapsJobUrl(job.route, 'preview', { pickup, destination });

  return <dialog ref={dialog} className="journey-review" aria-labelledby={heading}
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="review-header">
      <div><h2 id={heading}>{t('Review job route')}</h2><p>{t('Check the pickup and destination before accepting.')}</p></div>
      <button type="button" className="icon-button" aria-label={t('Close')} onClick={onClose}><X size={20}/></button>
    </header>
    <div className="review-body">
      <div className="journey-endpoints review-endpoints">
        <div><span><small>{t('Pickup')}</small><strong>{job.route?.pickup}</strong></span></div>
        <div><span><small>{t('Destination')}</small><strong>{job.route?.destination}</strong></span></div>
      </div>
      <p className="fine-print">{t('Select matching public meeting points to preview the road route. Search terms and route coordinates are sent to the map service.')}</p>
      <RoadLocation label="Pickup" t={t} value={pickup} initialQuery={jobPlaceQuery(job.route, 'pickup').slice(0, 150)}
        disabled={busy} onChange={place => select(setPickup, place)}/>
      <RoadLocation label="Destination" t={t} value={destination} initialQuery={jobPlaceQuery(job.route, 'destination').slice(0, 150)}
        disabled={busy} onChange={place => select(setDestination, place)}/>
      {same && <p className="road-error">{t('Choose a different destination.')}</p>}
      <button type="button" className="secondary" disabled={!pickup || !destination || !!same || busy} onClick={calculate}>
        <Route size={18}/>{t(busy ? 'Calculating road route…' : 'Show route on map')}
      </button>
      {error && <p className="notice error" role="alert">{t(error)}</p>}
      {route && <Suspense fallback={<p>{t('Loading map…')}</p>}>
        <RoadMap route={route} pickup={pickup} destination={destination} t={t}/>
      </Suspense>}
      {navigationMode && <a className="secondary driver-map-link" href={googleMapsJobUrl(job.route, navigationMode, { pickup, destination })} target="_blank" rel="noopener noreferrer">
        <ExternalLink size={17}/>{t(navigationMode === 'pickup' ? 'Navigate to pickup' : 'Navigate to destination')}
      </a>}
      {mapsUrl && <a className="secondary driver-map-link" href={mapsUrl} target="_blank" rel="noopener noreferrer">
        <ExternalLink size={17}/>{t('View route in Google Maps')}
      </a>}
    </div>
    <footer className="review-actions">
      {onAccept && <button type="button" className="primary" disabled={disabled} onClick={onAccept}>{t(acceptLabel)}</button>}
      <button type="button" className="secondary" onClick={onClose}>{t('Back to jobs')}</button>
    </footer>
  </dialog>;
}
