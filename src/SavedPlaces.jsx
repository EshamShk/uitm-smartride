import React, { useRef, useState } from 'react';
import { Bookmark, Plus } from 'lucide-react';
import RoadLocation from './RoadLocation.jsx';
import useSavedRoadPlaces, { savedPlaceError } from './useSavedRoadPlaces.js';
import { compactRoadLabel, mapConfigured } from './road.js';
import { placeName, placePayload, SAVED_PLACE_TABLE } from './savedPlaces.js';
import { supabase, unwrap } from './supabase.js';

export default function SavedPlaces({ t, owner }) {
  const { places, loading, error, reload } = useSavedRoadPlaces(owner);
  const [draft, setDraft] = useState(null);
  const [remove, setRemove] = useState(null);
  const [message, setMessage] = useState('');
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  function start(place) {
    const nextKind = ['home', 'work'].find(kind => !places.some(item => item.kind === kind)) || 'custom';
    setDraft(place ? { id: place.id, kind: place.kind, nickname: place.nickname || '', location: place } :
      { id: null, kind: nextKind, nickname: '', location: null });
    setFailure('');
    setMessage('');
  }

  async function change(deleting = false) {
    if (inFlight.current) return;
    const payload = deleting ? null : placePayload(draft.kind, draft.nickname, draft.location);
    if (!deleting && !payload) {
      setFailure('Choose a public location and enter a valid name.');
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setFailure('');
    setMessage('');
    try {
      const table = supabase.from(SAVED_PLACE_TABLE);
      const query = deleting ? table.delete().eq('id', remove).eq('owner_id', owner) :
        draft.id ? table.update(payload).eq('id', draft.id).eq('owner_id', owner) :
          table.insert({ ...payload, owner_id: owner });
      unwrap(await query.select('id').single());
      setDraft(null);
      setRemove(null);
      setMessage(deleting ? 'Saved place removed.' : 'Place saved.');
      reload();
    } catch (err) {
      setFailure(savedPlaceError(err));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return <section className="panel saved-places">
    <div className="section-head saved-places-heading">
      <h2><Bookmark size={21}/> {t('Saved places')}</h2>
      {!draft && <button type="button" className="secondary" disabled={loading || !!error || !!remove || !mapConfigured} onClick={() => start(null)}><Plus size={17}/>{t('Add place')}</button>}
    </div>
    <p>{t('Save public meeting points as Home, Work or a custom place.')}</p>
    {loading && <p role="status">{t('Loading saved places…')}</p>}
    {error && <p role="alert" className="notice error">{t(error)}</p>}
    {failure && <p role="alert" className="notice error">{t(failure)}</p>}
    {message && <p role="status" className="notice">{t(message)}</p>}
    {!mapConfigured && <p className="fine-print">{t('Road routing is not configured.')}</p>}
    {!loading && !error && !places.length && !draft && <p>{t('No saved places yet.')}</p>}
    {draft && <div className="saved-place-editor">
      <h3>{t(draft.id ? 'Edit saved place' : 'Add place')}</h3>
      <label className="field"><span>{t('Place type')}</span><select value={draft.kind} disabled={busy} onChange={event => setDraft({ ...draft, kind: event.target.value })}>
        <option value="home" disabled={places.some(place => place.kind === 'home' && place.id !== draft.id)}>{t('Home')}</option>
        <option value="work" disabled={places.some(place => place.kind === 'work' && place.id !== draft.id)}>{t('Work')}</option>
        <option value="custom">{t('Custom')}</option>
      </select></label>
      {draft.kind === 'custom' && <label className="field"><span>{t('Place name')}</span><input maxLength={40} value={draft.nickname} disabled={busy} onChange={event => setDraft({ ...draft, nickname: event.target.value })}/></label>}
      <RoadLocation label="Public meeting point" value={draft.location} onChange={location => setDraft(current => current ? { ...current, location } : current)} t={t} disabled={busy}/>
      <div className="plan-actions">
        <button type="button" className="primary" disabled={busy || !draft.location || (draft.kind === 'custom' && !draft.nickname.trim())} onClick={() => change()}>{t('Save place')}</button>
        <button type="button" className="secondary" disabled={busy} onClick={() => { setDraft(null); setFailure(''); }}>{t('Cancel')}</button>
      </div>
    </div>}
    {places.map(place => <article className="saved-place-row" key={place.id}>
      <div><h3>{placeName(place, t)}</h3><p title={place.label}>{compactRoadLabel(place.label)}</p></div>
      {remove === place.id ? <div className="plan-actions">
        <button type="button" className="secondary" disabled={busy} onClick={() => { setRemove(null); setFailure(''); }}>{t('Cancel')}</button>
        <button type="button" className="danger-button" disabled={busy} onClick={() => change(true)}>{t('Confirm remove')}</button>
      </div> : <div className="plan-actions">
        <button type="button" className="secondary" disabled={busy || !!draft || !!remove || !mapConfigured} onClick={() => start(place)}>{t('Edit')}</button>
        <button type="button" className="secondary" disabled={busy || !!draft || !!remove} onClick={() => { setRemove(place.id); setMessage(''); setFailure(''); }}>{t('Remove')}</button>
      </div>}
    </article>)}
  </section>;
}
