import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CarFront, Navigation, X } from 'lucide-react';
import { supabase, configured } from './supabase.js';
import { validPos, distanceM, etaMin, mapsDirectionsUrl } from './road.js';

// Live rides use public, temporary realtime channels. This is a demo only, never use real rider data.
export const DEMO = import.meta.env.VITE_LIVE_DEMO === 'true';
export const canLive = configured && DEMO && import.meta.env.VITE_LIVE_RIDES_ENABLED === 'true';
const LOBBY = 'smartride-lobby';
const SEND_EVERY_MS = 2000;
const live = (s) => ['waiting', 'otw', 'arrived', 'in_trip'].includes(s);
const km = (m) => (m < 1000 ? m + ' m' : (m / 1000).toFixed(1) + ' km');

const broken = (s) => s === 'CHANNEL_ERROR' || s === 'TIMED_OUT';
export const isLive = (ride) => !!ride && live(ride.status);

function startGps(onFix, onError) {
  if (!navigator.geolocation) { onError('This browser has no location support.'); return () => {}; }
  let lock;
  const hold = () => navigator.wakeLock?.request('screen').then((l) => { lock = l; }, () => {});
  const onVisible = () => document.visibilityState === 'visible' && hold();
  hold();
  document.addEventListener('visibilitychange', onVisible);
  const id = navigator.geolocation.watchPosition(
    (p) => onFix({ lat: p.coords.latitude, lon: p.coords.longitude }),
    (e) => onError(e.code === 1 ? 'Location permission was denied. Allow it in the browser settings.' : 'Could not read the GPS position.'),
    { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
  );
  return () => {
    navigator.geolocation.clearWatch(id);
    document.removeEventListener('visibilitychange', onVisible);
    lock?.release();
  };
}

// ---------- rider side ----------
export function useRide() {
  const [ride, setRide] = useState(null);
  const chans = useRef([]);
  const driverUid = useRef(null);
  const patch = (p) => setRide((r) => r && { ...r, ...p });

  const end = useCallback(() => {
    chans.current.forEach((c) => supabase.removeChannel(c));
    chans.current = [];
    driverUid.current = null;
  }, []);
  useEffect(() => end, [end]);

  function fail(message) { end(); patch({ status: 'failed', error: message }); }

  function request({ name, pickup, destination }) {
    end();
    const id = crypto.randomUUID();
    setRide({ id, status: 'waiting', pickup, destination, driver: '', pos: null, error: '' });

    const job = supabase.channel('ride-' + id);
    const lobby = supabase.channel(LOBBY, { config: { presence: { key: id } } });
    chans.current = [job, lobby];

    job.on('broadcast', { event: 'driver' }, ({ payload: m }) => {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'accepted' && !driverUid.current) {
        driverUid.current = String(m.uid); // first driver wins
        patch({ status: 'otw', driver: String(m.name || 'Driver').slice(0, 40) });
        job.send({ type: 'broadcast', event: 'rider', payload: { t: 'locked', uid: driverUid.current } });
        supabase.removeChannel(lobby); // request disappears for other drivers
        chans.current = [job];
        return;
      }
      if (String(m.uid) !== driverUid.current) return;
      if (m.t === 'pos' && validPos(m)) patch({ pos: { lat: m.lat, lon: m.lon, ts: Date.now() } });
      if (m.t === 'arrived') patch({ status: 'arrived' });
      if (m.t === 'started') patch({ status: 'in_trip' });
      if (m.t === 'completed') { patch({ status: 'completed' }); end(); }
      if (m.t === 'cancel') { patch({ status: 'failed', error: 'The driver cancelled the ride.' }); end(); }
    });
    job.subscribe((s) => broken(s) && fail('Could not reach the live service.'));
    lobby.subscribe(async (s) => {
      if (s === 'SUBSCRIBED') await lobby.track({ id, name, pickup, destination });
      else if (broken(s)) fail('Could not reach the live service.');
    });
  }

  async function cancel() {
    await chans.current[0]?.send({ type: 'broadcast', event: 'rider', payload: { t: 'cancel' } });
    end();
    setRide(null);
  }
  const dismiss = () => { end(); setRide(null); };
  return { ride, request, cancel, dismiss, end };
}

export function RideStatus({ t, api }) {
  const { ride } = api;
  const [, tick] = useState(0);
  useEffect(() => { const i = setInterval(() => tick((n) => n + 1), 5000); return () => clearInterval(i); }, []);
  if (!ride) return null;
  const meters = ride.pos ? distanceM(ride.pos, ride.pickup) : null;
  const age = ride.pos ? Math.round((Date.now() - ride.pos.ts) / 1000) : null;
  return <section className={'notice' + (ride.status === 'failed' ? ' error' : '')} role="status" aria-live="polite">
    {ride.status === 'waiting' && <><strong>{t('Looking for a driver…')}</strong><p className="fine-print">{t('Keep this app open. A driver nearby can accept your request.')}</p></>}
    {ride.status === 'otw' && <><strong><CarFront size={16} className="inline-icon" /> {ride.driver} {t('is on the way to your pickup')}</strong>
      <p>{meters === null ? t("Waiting for the driver's location…") : km(meters) + ' · ~' + etaMin(meters) + ' min (' + t('approximate') + ')'}</p>
      {age !== null && age > 20 && <p className="fine-print">{t("Driver's location is delayed")} ({age} s)</p>}</>}
    {ride.status === 'arrived' && <><strong>{t('Your driver has arrived.')}</strong><p className="fine-print">{t('Check the driver and vehicle before getting in.')}</p></>}
    {ride.status === 'in_trip' && <><strong>{t('Demo trip in progress')}</strong><p className="fine-print">{t('The driver is sharing demo location updates.')}</p></>}
    {ride.status === 'completed' && <strong>{t('Demo trip complete.')}</strong>}
    {ride.status === 'failed' && <strong>{t(ride.error)}</strong>}
    <div className="plan-actions">
      {['waiting', 'otw', 'arrived', 'in_trip'].includes(ride.status)
        ? <button className="secondary" onClick={api.cancel}><X size={16} />{t('End demo')}</button>
        : <button className="secondary" onClick={api.dismiss}>{t('Done')}</button>}
    </div>
  </section>;
}

// ---------- driver side ----------
export function DriverDesk({ t, user, approved, profile, onAccount, active = true }) {
  const guestId = useRef(crypto.randomUUID()), [guestName, setGuestName] = useState('');
  const uid = user?.id || guestId.current;
  const driverName = (profile?.name || guestName || 'Driver').trim().split(/\s+/)[0];
  const [requests, setRequests] = useState([]), [job, setJob] = useState(null), [pos, setPos] = useState(null), [error, setError] = useState('');
  const [online, setOnline] = useState(false);
  const jobCh = useRef(null), stopGps = useRef(null);
  const ready = canLive;
  const idle = !job;

  useEffect(() => { if (!active && !job) setOnline(false); }, [active, job]);

  const leave = useCallback(() => {
    stopGps.current?.(); stopGps.current = null;
    if (jobCh.current) supabase.removeChannel(jobCh.current);
    jobCh.current = null; setPos(null);
  }, []);
  useEffect(() => leave, [leave]);

  // Open requests = riders currently present in the lobby.
  useEffect(() => {
    if (!active || !ready || !idle || !online) return;
    const lobby = supabase.channel(LOBBY);
    lobby.on('presence', { event: 'sync' }, () => setRequests(
      Object.values(lobby.presenceState()).flat()
        .filter((m) => typeof m.id === 'string' && validPos(m.pickup))
        .map((m) => ({ id: m.id, name: String(m.name || 'Rider').slice(0, 40),
          destination: { label: String(m.destination?.label || 'Destination').slice(0, 120), lat: m.destination?.lat, lon: m.destination?.lon },
          pickup: { label: String(m.pickup.label || '').slice(0, 120), lat: m.pickup.lat, lon: m.pickup.lon } }))
    )).subscribe((s) => broken(s) && setError('Could not reach the live service.'));
    return () => { supabase.removeChannel(lobby); setRequests([]); };
  }, [active, ready, idle, online]);

  function finish(message = '') { leave(); setJob(null); setOnline(false); setError(message); }

  function shareLocation(send) {
    let last = 0;
    stopGps.current = startGps((p) => {
      setPos(p);
      if (Date.now() - last >= SEND_EVERY_MS) {
        last = Date.now();
        send({ t: 'pos', lat: p.lat, lon: p.lon });
      }
    }, setError);
  }

  function accept(req) {
    if (!online) return;
    setOnline(false);
    setError('');
    const ch = supabase.channel('ride-' + req.id);
    jobCh.current = ch;
    const send = (payload) => ch.send({ type: 'broadcast', event: 'driver', payload: { uid, ...payload } });
    ch.on('broadcast', { event: 'rider' }, ({ payload: m }) => {
      if (m?.t === 'cancel') finish('The rider cancelled the request.');
      if (m?.t === 'locked' && m.uid !== uid) finish('Another driver took this ride.');
    });
    ch.subscribe((s) => {
      if (s === 'SUBSCRIBED') {
        send({ t: 'accepted', name: driverName });
        shareLocation(send);
      } else if (broken(s)) finish('Could not reach the live service.');
    });
    setJob({ ...req, status: 'otw' });
  }
  async function arrived() {
    await jobCh.current?.send({ type: 'broadcast', event: 'driver', payload: { uid, t: 'arrived' } });
    stopGps.current?.(); stopGps.current = null; setPos(null);
    setJob((j) => j && { ...j, status: 'arrived' });
  }
  async function startTrip() {
    const ch = jobCh.current;
    await ch?.send({ type: 'broadcast', event: 'driver', payload: { uid, t: 'started' } });
    setJob((j) => j && { ...j, status: 'in_trip' });
    shareLocation((payload) => ch?.send({ type: 'broadcast', event: 'driver', payload: { uid, ...payload } }));
  }
  async function completeTrip() {
    await jobCh.current?.send({ type: 'broadcast', event: 'driver', payload: { uid, t: 'completed' } });
    finish();
  }
  async function cancel() { await jobCh.current?.send({ type: 'broadcast', event: 'driver', payload: { uid, t: 'cancel' } }); finish(); }

  if (!canLive) return <section className="panel empty"><Navigation size={38} /><h2>{t('Live ride demo is off')}</h2><p>{t('Live rides are disabled by default. Enable both demo settings only for a private test with fictional data.')}</p></section>;
  if (!ready) return null;
  const meters = job && pos ? distanceM(pos, job.pickup) : null;
  return <>
    <div className="section-head"><div><h1>{t('Driver demo')}</h1><p>{t('Use only fictional details. This public-channel demonstration is not a real ride service.')}</p></div></div>
    {error && <div className="notice error" role="status">{t(error)}</div>}
    {DEMO && !profile && !job && <label className="field"><span>{t('Your first name (shown to the rider)')}</span><input value={guestName} maxLength={30} onChange={(e) => setGuestName(e.target.value)} /></label>}
    {!job && <div className="plan-actions"><strong>{online ? t('Online for demo requests') : t('Offline')}</strong><button className="secondary" onClick={() => { setError(''); setOnline((v) => !v); }}>{t(online ? 'Go offline' : 'Go online (demo)')}</button></div>}
    {job ? <section className="panel">
      <h2>{job.name} · {job.pickup.label}</h2>
      <p>{t('Destination')}: {job.destination.label}</p>
      {job.status === 'otw' && <><p><strong>{meters === null ? t('Getting your GPS position…') : km(meters) + ' · ~' + etaMin(meters) + ' min (' + t('approximate') + ')'}</strong></p>
        <p className="fine-print">{t('Your demo location is shared while travelling to the pickup. Keep this screen open.')}</p>
        <div className="plan-actions">{mapsDirectionsUrl(job.pickup) && <a className="secondary" href={mapsDirectionsUrl(job.pickup)} target="_blank" rel="noopener noreferrer">{t('Open pickup directions')}</a>}<button className="primary" onClick={arrived}>{t("I've arrived at pickup")}</button><button className="secondary" onClick={cancel}>{t('Cancel demo')}</button></div></>}
      {job.status === 'arrived' && <><p><strong>{t('The rider has been told you arrived.')}</strong></p><p className="fine-print">{t('Confirm the rider and vehicle before starting this demo trip.')}</p><div className="plan-actions"><button className="primary" onClick={startTrip}>{t('Start demo trip')}</button><button className="secondary" onClick={cancel}>{t('Cancel demo')}</button></div></>}
      {job.status === 'in_trip' && <><p><strong>{t('Demo trip in progress')}</strong></p><p className="fine-print">{t('Location sharing is active during this demo trip.')}</p><div className="plan-actions">{mapsDirectionsUrl(job.destination) && <a className="secondary" href={mapsDirectionsUrl(job.destination)} target="_blank" rel="noopener noreferrer">{t('Open destination directions')}</a>}<button className="primary" onClick={completeTrip}>{t('Complete demo trip')}</button><button className="secondary" onClick={cancel}>{t('End demo')}</button></div></>}
    </section>
    : !online ? <section className="panel empty"><CarFront size={38} /><h2>{t('You are offline')}</h2><p>{t('Go online when you are ready to see fictional demo requests.')}</p></section>
    : requests.length === 0 ? <section className="panel empty"><CarFront size={38} /><h2>{t('No requests right now')}</h2><p>{t('New demo requests appear here automatically.')}</p></section>
    : <div className="plan-list">{requests.map((r) => <article className="panel plan" key={r.id}><div className="section-icon"><CarFront /></div><div><h3>{r.name} · {r.pickup.label}</h3><p>{t('To')}: {r.destination.label}</p></div><button className="primary" onClick={() => accept(r)}>{t('Accept demo')}</button></article>)}</div>}
  </>;
}
