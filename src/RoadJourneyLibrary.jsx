import React, { useMemo, useState } from 'react';
import { Bookmark, Clock3, MapPin, PencilLine, Route, Search, Trash2, Wallet, X } from 'lucide-react';
import { planEstimate, selectRoadPlans, summarizeRoadPlans } from './journeyLibrary.js';

const rm = amount => amount === null ? '—' : `RM ${amount.toFixed(2)}`;
const km = metres => Number.isFinite(metres) ? `${(metres / 1000).toFixed(2)} km` : '—';

function JourneyCard({ plan, t, busy, confirming, canEdit, onEdit, onConfirm, onRemove }) {
  const shared = plan.ride_type === 'shared';
  const estimate = planEstimate(plan);
  return <article className="panel journey-card">
    <div className="journey-card-head">
      <span className="journey-type"><Route size={15}/>{t(shared ? 'Shared' : 'Private')}{shared && ` · ${plan.passengers} ${t('travellers')}`}</span>
      <strong className="journey-card-estimate">{rm(estimate)}<small>{t('Estimated personal cost')}</small></strong>
    </div>
    <div className="journey-endpoints">
      <div><span className="journey-stop start"><MapPin size={17}/></span><span><small>{t('From')}</small><strong>{plan.pickup_label}</strong></span></div>
      <div><span className="journey-stop end"><MapPin size={17}/></span><span><small>{t('To')}</small><strong>{plan.destination_label}</strong></span></div>
    </div>
    <div className="journey-card-metrics">
      <span><Route size={16}/>{km(plan.distance_m)}</span>
      <span><Clock3 size={16}/>{Math.max(1, Math.round(plan.duration_s / 60))} min</span>
      <span>{plan.departure ? plan.departure.replace('T', ' ')+' MYT' : t('Flexible departure')}</span>
    </div>
    {confirming ? <div className="remove-confirm journey-actions"><small>{t('Remove this saved plan?')}</small><div className="plan-actions"><button type="button" className="secondary" disabled={busy} onClick={() => onConfirm(null)}>{t('Cancel')}</button><button type="button" className="danger-button" disabled={busy} onClick={() => onRemove(plan.id)}>{t('Confirm remove')}</button></div></div>
      : <div className="plan-actions journey-actions"><button type="button" className="secondary" disabled={busy || !canEdit} onClick={() => onEdit(plan)}><PencilLine size={16}/>{t(plan.departure?'Reschedule / edit':'Edit')}</button><button type="button" className="secondary" disabled={busy} onClick={() => onConfirm(plan.id)}><Trash2 size={16}/>{t('Remove')}</button></div>}
  </article>;
}

export default function RoadJourneyLibrary({ plans, t, busy, confirm, canEdit, onEdit, onConfirm, onRemove, initialSort = 'newest' }) {
  const [query, setQuery] = useState('');
  const [type, setType] = useState('all');
  const [sort, setSort] = useState(initialSort);
  const shown = useMemo(() => selectRoadPlans(plans, { query, type, sort }), [plans, query, type, sort]);
  const summary = useMemo(() => summarizeRoadPlans(shown), [shown]);
  const clear = () => { setQuery(''); setType('all'); setSort(initialSort); onConfirm(null); };

  return <>
    <div className="journey-library-stats" aria-label={t('Summary of shown plans')}>
      <div className="panel journey-stat"><Bookmark size={22}/><span>{t('Matching plans')}</span><strong>{summary.count}</strong></div>
      <div className="panel journey-stat"><Route size={22}/><span>{t('Planned distance')}</span><strong>{km(summary.distanceM)}</strong></div>
      <div className="panel journey-stat budget"><Wallet size={22}/><span>{t('Estimated personal cost')}</span><strong>{rm(summary.estimatedPersonalCost)}</strong></div>
    </div>
    <p className="fine-print journey-estimate-note">{t('Totals are for the shown saved plans, not actual spending or confirmed bookings.')}</p>
    <div className="panel journey-library-controls">
      <label className="field"><span>{t('Search saved road journeys')}</span><div className="journey-search"><Search size={18}/><input type="search" value={query} placeholder={t('Search pickup or destination')} onChange={e => { setQuery(e.target.value); onConfirm(null); }}/></div></label>
      <label className="field"><span>{t('Ride type')}</span><select value={type} onChange={e => { setType(e.target.value); onConfirm(null); }}><option value="all">{t('All plans')}</option><option value="private">{t('Private')}</option><option value="shared">{t('Shared')}</option></select></label>
      <label className="field"><span>{t('Sort by')}</span><select value={sort} onChange={e => setSort(e.target.value)}><option value="newest">{t('Newest saved')}</option><option value="departure">{t('Soonest departure')}</option><option value="shortest">{t('Shortest distance')}</option><option value="lowest">{t('Lowest personal estimate')}</option></select></label>
      <button type="button" className="secondary journey-clear" onClick={clear} disabled={!query && type === 'all' && sort === initialSort}><X size={16}/>{t('Clear filters')}</button>
    </div>
    <p className="journey-count" role="status"><strong>{shown.length}</strong> / {plans.length} {t('saved road journeys')}</p>
    {shown.length ? <div className="journey-card-list">{shown.map(plan => <JourneyCard key={plan.id} plan={plan} t={t} busy={busy} confirming={confirm === plan.id} canEdit={canEdit} onEdit={onEdit} onConfirm={onConfirm} onRemove={onRemove}/>)}</div> : <div className="panel empty"><Search size={34}/><h3>{t('No plans match your search.')}</h3><button type="button" className="secondary" onClick={clear}>{t('Clear filters')}</button></div>}
  </>;
}
