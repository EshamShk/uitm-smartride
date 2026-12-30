import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, MapPin, Search } from 'lucide-react';
import { compactRoadLabel, roadMessage, searchRoadPlaces } from './road.js';
import { placeName } from './savedPlaces.js';

const suggestions = ['UiTM Shah Alam', 'Central i-City Shah Alam', 'KTM Shah Alam'];

export default function RoadLocation({ label, value, onChange, t, disabled, initialQuery = '', showShortcuts = false, saved = [], recent = [] }) {
  const [query, setQuery] = useState(value?.label || initialQuery);
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const request = useRef(null);
  useEffect(() => { setQuery(value?.label || initialQuery); setResults([]); setError(''); }, [value?.label, value?.lat, value?.lon, initialQuery]);
  useEffect(() => () => request.current?.abort(), []);

  async function search(text) {
    if (busy || disabled || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setQuery(text);
    setError('');
    setResults([]);
    try {
      const found = await searchRoadPlaces(text, { signal: controller.signal });
      if (!controller.signal.aborted) {
        setResults(found);
        if (!found.length) setError('No matching public locations in the pilot area.');
      }
    } catch (err) {
      if (!controller.signal.aborted) setError(roadMessage(err));
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  function choose(place) {
    onChange(place);
    setResults([]);
  }

  return <div className="road-location">
    <span className="field-label">{t(label)}</span>
    {value ? <div className="road-selected">
      <MapPin size={18}/><span title={value.label}>{compactRoadLabel(value.label)}</span>
      <button className="secondary" type="button" disabled={disabled} onClick={() => onChange(null)}>{t('Change')}</button>
    </div> : <>
      <form className="road-search" onSubmit={event => { event.preventDefault(); search(query); }}>
        <input aria-label={t(label)} placeholder={t('Search a public place or street')} value={query} onChange={event => {
          setQuery(event.target.value); setResults([]); setError('');
        }} maxLength={150} disabled={busy || disabled}/>
        <button className="secondary" type="submit" disabled={busy || disabled || query.trim().length < 3}><Search size={17}/>{t(busy ? 'Searching…' : 'Search')}</button>
      </form>
      {error && <p className="road-error" role="status">{t(error)}</p>}
      {results.length > 0 && <div className="road-results" aria-label={t('Select a matching location')}>
        {results.map(place => <button type="button" key={place.id} disabled={disabled} onClick={() => choose(place)}>
          <MapPin size={16}/><span>{place.label}</span><ArrowRight size={15}/>
        </button>)}
      </div>}
      {showShortcuts && !busy && !results.length && !query.trim() && <div className="location-shortcuts">
        {[[t('Saved places'), saved], [t('Recent'), recent]].map(([title, list]) => list.length > 0 && <div key={title}>
          <small>{title}</small>
          <div className="location-buttons">{list.map(place => <button type="button" className="secondary" key={place.id} disabled={disabled} title={place.label} onClick={() => choose(place)}>
            {place.kind ? placeName(place, t) : compactRoadLabel(place.label)}
          </button>)}</div>
        </div>)}
        <div><small>{t('Suggested')}</small>
          <div className="location-buttons">{suggestions.map(name => <button key={name} type="button" className="secondary" disabled={disabled} onClick={() => search(name)}>{name}</button>)}</div>
        </div>
      </div>}
    </>}
  </div>;
}
