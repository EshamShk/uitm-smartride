import React from 'react';
import { MapPin } from 'lucide-react';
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

function JobCard({ job, t, onAction, action, disabled }) {
  return <article className="panel driver-job-card">
    <p className="fine-print">{t(labels[job.status])}</p>
    <JobDetails route={job.route} t={t}/>
    {action && <button type="button" className="primary" disabled={disabled}
      onClick={() => onAction(action[0], job)}>{t(action[1])}</button>}
  </article>;
}

export default function DriverJobQueue({ jobs, t, onAction, disabled }) {
  const normalized = jobs.map(job => ({
    ...job, status: job.status === 'searching' ? 'requested' : job.status,
  }));
  const { incoming, current, next } = driverJobQueue(normalized);
  return <div className="driver-job-queue">
    <section>
      <h2>{t('Current ride')}</h2>
      {current ? <JobCard job={current} t={t} onAction={onAction} action={actions[current.status]} disabled={disabled}/>
        : <p>{t('No current ride.')}</p>}
    </section>
    {next.length > 0 && <section>
      <h2>{t('Next accepted jobs')}</h2>
      {next.map(job => <JobCard key={job.id} job={job} t={t}/>)}
      <p className="fine-print">{t('Complete the current ride before picking up the next passenger.')}</p>
    </section>}
    <section>
      <h2>{t('Incoming requests')}</h2>
      {incoming.length ? incoming.map(job => <JobCard key={job.id} job={job} t={t}
        onAction={onAction} disabled={disabled}
        action={['accept', current ? 'Accept next job' : 'Accept demo ride']}/>)
        : <p>{t('Waiting for a request from your paired passenger.')}</p>}
    </section>
  </div>;
}
