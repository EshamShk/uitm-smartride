import React, { useEffect, useRef, useState } from 'react';
import { Bell, CarFront, MapPin } from 'lucide-react';
import { demoRide, demoRideError } from './rideDemo.js';
import { roadFare } from './road.js';
import { alertPermission, enableRideAlerts, notifyDriver } from './rideAlerts.js';

const statusLabels = {
  idle: 'Ready', searching: 'Searching for a demo driver', accepted: 'Accepted',
  arrived: 'Driver arrived', in_progress: 'Trip in progress', completed: 'Completed',
  cancelled: 'Cancelled', expired: 'No demo driver accepted in time',
};
const driverActions = {
  searching: ['accept', 'Accept demo ride'],
  accepted: ['arrive', 'Mark arrived'],
  arrived: ['start', 'Start demo trip'],
  in_progress: ['complete', 'Complete demo trip'],
};
const retryStatuses = ['idle', 'cancelled', 'completed', 'expired'];
const riderCanCancel = ['searching', 'accepted', 'arrived'];

export default function DemoRidePanel({ t, user, onExplore, onAccount }) {
  const [ride, setRide] = useState(null);
  const [connectionError, setConnectionError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const request = useRef(null);
  const lastAlert = useRef(null);
  const [permission, setPermission] = useState(alertPermission);
  const [alertMessage, setAlertMessage] = useState('');

  useEffect(() => {
    lastAlert.current = null;
    if (!user) return;
    const controller = new AbortController();
    async function poll() {
      if (inFlight.current) return;
      inFlight.current = true;
      try {
        const state = await demoRide('status', null, null, controller.signal);
        if (controller.signal.aborted) return;
        setRide(current => current && current.version > state.version ? current : state);
        setConnectionError('');
      } catch (error) {
        if (!controller.signal.aborted) {
          setConnectionError(demoRideError(error));
          if (error?.code === 'PT403') setRide(null);
        }
      } finally {
        inFlight.current = false;
      }
    }
    poll();
    const timer = window.setInterval(poll, 2500);
    return () => {
      controller.abort();
      request.current?.abort();
      window.clearInterval(timer);
    };
  }, [user]);

  useEffect(() => {
    if (ride?.role !== 'driver' || ride.status !== 'searching' || permission !== 'granted') return;
    const key = String(ride.version);
    if (lastAlert.current === key) return;
    lastAlert.current = key;
    notifyDriver().catch(() => setAlertMessage('Phone alert could not be shown. Keep this screen open for incoming requests.'));
  }, [ride, permission]);

  async function turnOnAlerts() {
    try {
      const result = await enableRideAlerts();
      setPermission(result);
      setAlertMessage(result === 'granted'
        ? 'Alerts are enabled while this screen is open.'
        : 'Notifications are unavailable or permission was not granted. In-app alerts still work.');
    } catch {
      setAlertMessage('Notifications are unavailable. In-app alerts still work.');
    }
  }

  async function change(action) {
    if (busy || !ride) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setActionError('');
    try {
      const state = await demoRide(action, ride.version, null, controller.signal);
      if (!controller.signal.aborted) {
        setRide(current => current && current.version > state.version ? current : state);
        setConnectionError('');
      }
    } catch (error) {
      if (!controller.signal.aborted) setActionError(demoRideError(error));
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  const rider = ride?.role === 'rider';
  const driverAction = ride?.role === 'driver' ? driverActions[ride.status] : null;
  const campus = ride?.route?.kind === 'campus';
  const estimate = ride?.route ? (campus ? 3 : roadFare(ride.route.distanceM, ride.route.travellers).total) : null;

  return <section className="panel demo-ride">
    <div className="section-icon"><CarFront/></div>
    <h1>{t('Demo rides')}</h1>
    <p>{t('Simulation for paired test accounts. Use sample journeys between public locations.')}</p>
    {!user && <button className="secondary" onClick={onAccount}>{t('Sign in')}</button>}
    {connectionError && <p className="notice error" role="alert">{t(connectionError)}</p>}
    {actionError && <p className="notice error" role="alert">{t(actionError)}</p>}
    {user && !ride && !connectionError && <p role="status">{t('Loading demo ride…')}</p>}
    {ride?.role === 'driver' && <div className="driver-alert-controls">
      {permission !== 'granted' && <button type="button" className="secondary" onClick={turnOnAlerts}><Bell size={18}/>{t('Enable phone alerts')}</button>}
      <p className="fine-print">{t('Keep Demo rides open to receive incoming requests. Phone alerts require browser permission.')}</p>
      {alertMessage && <p role="status" className="fine-print">{t(alertMessage)}</p>}
      {ride.status === 'searching' && <div className="notice" role="alert"><Bell size={18}/> {t('New ride request. Review the trip and accept when ready.')}</div>}
    </div>}
    {ride && <>
      <div className="demo-ride-status" role="status">
        <span>{t(rider ? 'Passenger simulation' : 'Driver simulation')}</span>
        <strong>{t(statusLabels[ride.status])}</strong>
      </div>
      {ride.route && <div className="journey-endpoints">
        <div><span className="journey-stop start"><MapPin size={18}/></span><span><small>{t('Pickup')}</small><strong>{ride.route.pickup}</strong></span></div>
        <div><span className="journey-stop end"><MapPin size={18}/></span><span><small>{t('Destination')}</small><strong>{ride.route.destination}</strong></span></div>
        <div className="demo-ride-estimate">
          {campus ? <>{t('Campus fare')} · RM {estimate.toFixed(2)}</> : <>{(ride.route.distanceM / 1000).toFixed(2)} km · {Math.max(1, Math.round(ride.route.durationS / 60))} min · RM {estimate.toFixed(2)} {t('illustrative estimate')}</>}
        </div>
      </div>}
      {rider && retryStatuses.includes(ride.status) && <button className="primary" onClick={onExplore}>{t('Plan your journey')}</button>}
      {rider && riderCanCancel.includes(ride.status) && <button className="secondary" disabled={busy || !!connectionError} onClick={() => change('cancel')}>{t('Cancel demo ride')}</button>}
      {driverAction && <button className="primary" disabled={busy || !!connectionError} onClick={() => change(driverAction[0])}>{t(driverAction[1])}</button>}
      {!rider && retryStatuses.includes(ride.status) && <p>{t('Waiting for a request from your paired passenger.')}</p>}
    </>}
  </section>;
}
