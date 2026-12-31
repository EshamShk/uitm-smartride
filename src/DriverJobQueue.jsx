import React, { useState } from 'react';
import { MapPin, Navigation, Route } from 'lucide-react';
import DriverRouteReview from './DriverRouteReview.jsx';
import { googleMapsJobUrl } from './driverNavigation.js';
import { driverJobQueue } from './rideJobQueue.js';
import { roadFare } from './road.js';

const actions = {
  accepted: ['arrive', 'Mark arrived'],
  arrived: ['start', 'Start demo trip'],
  in_progress: ['complete', 'Complete demo trip'],
};
const labels = {
  requested: 'Incoming request', accepted: 'Accepted', arrived: 'Driver arrived',
  in_progress: 'Trip in progress',
};

function JobDetails({ route, t }) {
  if (!route) return null;
  const fare = route.kind === 'campus' ? 3 : roadFare(route.distanceM, route.travellers).total;
  return <div className="journey-endpoints">
    <div><span className="journey-stop start"><MapPin size={18}/></span><span><small>{t('Pickup')}</small><strong>{route.pickup}</strong></span></div>
    <div><span className="journey-stop end"><MapPin size={18}/></span><span><small>{t('Destination')}</small><strong>{route.destination}</strong></span></div>
    <div className="demo-ride-estimate">RM {fare.toFixed(2)} {t('illustrative estimate')}</div>
  </div>;
}

function JobCard({ job, t, onAction, action, disabled, onReview, current = false, incoming = false }) {
  const leg = current && job.status === 'accepted' ? 'pickup'
    : current && job.status === 'in_progress' ? 'destination' : null;
  const navigation = leg ? googleMapsJobUrl(job.route, leg) : '';
  return <article className="panel driver-job-card">
    <p className="fine-print">{t(labels[job.status])}</p>
    <JobDetails route={job.route} t={t}/>
    <div className="driver-job-actions">
      <button type="button" className={incoming ? 'primary' : 'secondary'} onClick={() => onReview(job.id)}>
        <Route size={18}/>{t('Review route')}
      </button>
      {navigation && <a className="secondary driver-map-link" href={navigation} target="_blank" rel="noopener noreferrer">
        <Navigation size={17}/>{t(leg === 'pickup' ? 'Navigate to pickup' : 'Navigate to destination')}
      </a>}
      {action && <button type="button" className="primary" disabled={disabled}
        onClick={() => onAction(action[0], job)}>{t(action[1])}</button>}
    </div>
  </article>;
}

export default function DriverJobQueue({ jobs, t, onAction, disabled }) {
  const [reviewId, setReviewId] = useState(null);
  const normalized = jobs.map(job => ({
    ...job, status: job.status === 'searching' ? 'requested' : job.status,
  }));
  const { incoming, current, next } = driverJobQueue(normalized);
  const reviewed = normalized.find(job => job.id === reviewId);
  const acceptReviewed = reviewed?.status === 'requested' ? () => {
    setReviewId(null);
    onAction('accept', reviewed);
  } : null;
  return <div className="driver-job-queue">
    <section>
      <h2>{t('Current ride')}</h2>
      {current ? <JobCard job={current} t={t} onAction={onAction} action={actions[current.status]} disabled={disabled} onReview={setReviewId} current/>
        : <p>{t('No current ride.')}</p>}
    </section>
    {next.length > 0 && <section>
      <h2>{t('Next accepted jobs')}</h2>
      {next.map(job => <JobCard key={job.id} job={job} t={t} onReview={setReviewId}/>)}
      <p className="fine-print">{t('Complete the current ride before picking up the next passenger.')}</p>
    </section>}
    <section>
      <h2>{t('Incoming requests')}</h2>
      {incoming.length ? incoming.map(job => <JobCard key={job.id} job={job} t={t}
        onAction={onAction} disabled={disabled} onReview={setReviewId} incoming/>)
        : <p>{t('Waiting for a request from your paired passenger.')}</p>}
    </section>
    {reviewed && <DriverRouteReview key={reviewed.id} job={reviewed} t={t}
      onClose={() => setReviewId(null)} onAccept={acceptReviewed}
      acceptLabel={current ? 'Accept next job' : 'Accept demo ride'}
      navigationMode={reviewed.id === current?.id
        ? reviewed.status === 'accepted' ? 'pickup' : reviewed.status === 'in_progress' ? 'destination' : null
        : null} disabled={disabled}/>}
  </div>;
}
