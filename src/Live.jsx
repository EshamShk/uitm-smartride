import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CarFront, Navigation, X } from 'lucide-react';
import { supabase, configured } from './supabase.js';
import { validPos, distanceM, etaMin } from './road.js';

// Live pickup tracking over Supabase Realtime Broadcast + Presence. No tables, no SQL, nothing is stored.
// shortcut: channels are public and the ride channel is named by a random id. Before a real student pilot
// make them private (channel option private:true plus RLS on realtime.messages) and add a driver role.
// Demo mode: no sign-in needed, people just type a first name. Only the Supabase URL and publishable key are used.
// shortcut: anyone with the link can request or accept. Turn it off (and add a driver role) before a real pilot.
export const DEMO = import.meta.env.VITE_LIVE_DEMO === 'true';
export const canLive = configured; // false when the Supabase env values are missing
const LOBBY = 'smartride-lobby';
const SEND_EVERY_MS = 2000;
const live = (s) => s === 'waiting' || s === 'otw' || s === 'arrived';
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
    setRide({ id, status: 'waiting', pickup, driver: '', pos: null, error: '' });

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
      if (m.t === 'arrived') { patch({ status: 'arrived' }); end(); }
      if (m.t === 'cancel') { patch({ status: 'failed', error: 'The driver cancelled the ride.' }); end(); }
    });
    job.subscribe((s) => broken(s) && fail('Could not reach the live service.'));
    lobby.subscribe(async (s) => {
      if (s === 'SUBSCRIBED') await lobby.track({ id, name, pickup, destination: destination.label });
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
    {ride.status === 'arrived' && <strong>{t('Your driver has arrived.')}</strong>}
    {ride.status === 'failed' && <strong>{t(ride.error)}</strong>}
    <div className="plan-actions">
      {ride.status === 'waiting' || ride.status === 'otw'
        ? <button className="secondary" onClick={api.cancel}><X size={16} />{t('Cancel ride')}</button>
        : <button className="secondary" onClick={api.dismiss}>{t('Done')}</button>}
    </div>
  </section>;
}

// ---------- driver side ----------
export function DriverDesk({ t, user, approved, profile, onAccount }) {
  const guestId = useRef(crypto.randomUUID()), [guestName, setGuestName] = useState('');
  const uid = user?.id || guestId.current;
  const driverName = (profile?.name || guestName || 'Driver').trim().split(/\s+/)[0];
  const [requests, setRequests] = useState([]), [job, setJob] = useState(null), [pos, setPos] = useState(null), [error, setError] = useState('');
  const jobCh = useRef(null), stopGps = useRef(null);
  const ready = canLive && (DEMO || !!(approved && profile));
  const idle = !job;

  const leave = useCallback(() => {
    stopGps.current?.(); stopGps.current = null;
    if (jobCh.current) supabase.removeChannel(jobCh.current);
    jobCh.current = null; setPos(null);
  }, []);
  useEffect(() => leave, [leave]);

  // Open requests = riders currently present in the lobby.
  useEffect(() => {
    if (!ready || !idle) return;
    const lobby = supabase.channel(LOBBY);
    lobby.on('presence', { event: 'sync' }, () => setRequests(
      Object.values(lobby.presenceState()).flat()
        .filter((m) => typeof m.id === 'string' && validPos(m.pickup))
        .map((m) => ({ id: m.id, name: String(m.name || 'Rider').slice(0, 40), destination: String(m.destination || '').slice(0, 120),
          pickup: { label: String(m.pickup.label || '').slice(0, 120), lat: m.pickup.lat, lon: m.pickup.lon } }))
    )).subscribe((s) => broken(s) && setError('Could not reach the live service.'));
    return () => { supabase.removeChannel(lobby); setRequests([]); };
  }, [ready, idle]);

  function finish(message = '') { leave(); setJob(null); setError(message); }

  function accept(req) {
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
        let last = 0;
        stopGps.current = startGps((p) => {
          setPos(p);
          if (Date.now() - last >= SEND_EVERY_MS) { last = Date.now(); send({ t: 'pos', lat: p.lat, lon: p.lon }); }
        }, setError);
      } else if (broken(s)) finish('Could not reach the live service.');
    });
    setJob({ ...req, status: 'otw' });
  }
  async function arrived() { await jobCh.current?.send({ type: 'broadcast', event: 'driver', payload: { uid, t: 'arrived' } }); leave(); setJob((j) => j && { ...j, status: 'arrived' }); }
  async function cancel() { await jobCh.current?.send({ type: 'broadcast', event: 'driver', payload: { uid, t: 'cancel' } }); finish(); }

  if (!canLive) return <section className="panel empty"><Navigation size={38} /><h2>{t('Driver mode')}</h2><p>{t('Live tracking needs VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local.')}</p></section>;
  if (!ready) return <section className="panel empty"><Navigation size={38} /><h2>{t('Driver mode')}</h2><p>{t('Sign in and complete your profile to accept ride requests.')}</p><button className="primary" onClick={onAccount}>{t('Go to account')}</button></section>;
  const meters = job && pos ? distanceM(pos, job.pickup) : null;
  return <>
    <div className="section-head"><div><h1>{t('Driver')}</h1><p>{t('Accept a request, then drive to the pickup. Your live location is shared with that rider only while the ride is active.')}</p></div></div>
    {error && <div className="notice error" role="status">{t(error)}</div>}
    {DEMO && !profile && !job && <label className="field"><span>{t('Your first name (shown to the rider)')}</span><input value={guestName} maxLength={30} onChange={(e) => setGuestName(e.target.value)} /></label>}
    {job ? <section className="panel">
      <h2>{job.name} · {job.pickup.label}</h2>
      <p>{t('Destination')}: {job.destination}</p>
      {job.status === 'otw' && <><p><strong>{meters === null ? t('Getting your GPS position…') : km(meters) + ' · ~' + etaMin(meters) + ' min (' + t('approximate') + ')'}</strong></p>
        <p className="fine-print">{t('Keep this screen open and unlocked so the rider keeps seeing you.')}</p>
        <div className="plan-actions"><button className="primary" onClick={arrived}>{t("I've arrived at pickup")}</button><button className="secondary" onClick={cancel}>{t('Cancel ride')}</button></div></>}
      {job.status === 'arrived' && <><p><strong>{t('The rider has been told you arrived.')}</strong></p><button className="secondary" onClick={() => setJob(null)}>{t('Done')}</button></>}
    </section>
    : requests.length === 0 ? <section className="panel empty"><CarFront size={38} /><h2>{t('No requests right now')}</h2><p>{t('New requests appear here automatically.')}</p></section>
    : <div className="plan-list">{requests.map((r) => <article className="panel plan" key={r.id}><div className="section-icon"><CarFront /></div><div><h3>{r.name} · {r.pickup.label}</h3><p>{t('To')}: {r.destination}</p></div><button className="primary" onClick={() => accept(r)}>{t('Accept')}</button></article>)}</div>}
  </>;
}
