import React,{useEffect,useRef,useState,Suspense,lazy} from 'react';
import {ArrowLeftRight,ArrowRight,CarFront,Clock3,MapPin,Users,Wallet,Route} from 'lucide-react';
import {supabase,unwrap} from './supabase.js';
import {mapConfigured,mapKey,getRoadRoute,samePlace,compactRoadLabel,roadFare,roadMessage,ROAD_TABLE,ROAD_COLUMNS,savedEndpoint} from './road.js';
import RoadLocation from './RoadLocation.jsx';
import useSavedRoadPlaces from './useSavedRoadPlaces.js';
import { withRecentPlaces } from './savedPlaces.js';
import RoadJourneyLibrary from './RoadJourneyLibrary.jsx';
import JourneyReview from './JourneyReview.jsx';
import { demoRide, demoRideError, advanceDemo, advanceDemoError } from './rideDemo.js';
import { parseAdvanceDeparture } from './advanceTime.js';
const RoadMap=lazy(()=>import('./RoadMap.jsx'));
const rm=n=>'RM '+Number(n).toFixed(2);

function loadRecentPlaces(key) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) || '[]');
    return Array.isArray(saved) ? withRecentPlaces(saved) : [];
  } catch {
    return [];
  }
}

export default function RoadPlanner({t,user,approved,profile,editing,campusOrder,planAhead,onAccount,onSaved,onCancel,onDemoRequested,onAdvanceBooked}){
  const owner = approved && profile && mapConfigured ? user.id : null;
  const { places: savedPlaces } = useSavedRoadPlaces(owner);
  const recentKey = 'smartride-recent-road-places:' + (user?.id || 'guest');
  const [recent, setRecent] = useState(() => loadRecentPlaces(recentKey));
  useEffect(() => {
    try { sessionStorage.setItem(recentKey, JSON.stringify(recent)); } catch { /* Storage can be disabled. */ }
  }, [recentKey, recent]);
  const [pickup,setPickup]=useState(()=>editing?savedEndpoint(editing,'pickup'):null),[destination,setDestination]=useState(()=>editing?savedEndpoint(editing,'destination'):null);
  const [route,setRoute]=useState(null),[busy,setBusy]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState(''),[reviewOpen,setReviewOpen]=useState(false);
  const [shared,setShared]=useState(editing?.ride_type==='shared'),[pax,setPax]=useState(editing?.ride_type==='shared'?editing.passengers:2),[departure,setDeparture]=useState(editing?.departure||'');
  const request=useRef(null),active=useRef(true);
  const [requesting, setRequesting] = useState(false);
  const demoRequest = useRef(null);
  useEffect(()=>{active.current=true;return()=>{active.current=false;request.current?.abort();demoRequest.current?.abort()}},[]);
  const select=(setter,value)=>{setter(value);setRoute(null);setError('');setReviewOpen(false)};
  const valid=pickup&&destination&&!samePlace(pickup,destination);
  const quote=route?roadFare(route.distanceM,shared?pax:1):null;
  async function calculate(){
    if(!valid||busy||saving)return;setRoute(null);setError('');setBusy(true);setReviewOpen(false);
    const controller=new AbortController();request.current?.abort();request.current=controller;
    try {
      const result = await getRoadRoute(pickup, destination, { signal: controller.signal });
      if (active.current && !controller.signal.aborted) {
        setRoute(result);
        setRecent(previous => withRecentPlaces(previous, pickup, destination));
      }
    }
    catch(e){if(active.current&&!controller.signal.aborted)setError(roadMessage(e))}
    finally{if(active.current&&!controller.signal.aborted)setBusy(false)}
  }
  async function save(){
    if(!route||!valid||saving||busy)return;
    if(!approved||!profile){onAccount();return}
    const owner=user.id;
    setSaving(true);setError('');
    const fields={pickup_label:pickup.label,pickup_lat:pickup.lat,pickup_lon:pickup.lon,destination_label:destination.label,destination_lat:destination.lat,destination_lon:destination.lon,distance_m:route.distanceM,duration_s:route.durationS,ride_type:shared?'shared':'private',passengers:shared?pax:1,departure};
    try{
      const query=editing?supabase.from(ROAD_TABLE).update(fields).eq('id',editing.id).eq('owner_id',owner):supabase.from(ROAD_TABLE).insert({owner_id:owner,...fields});
      unwrap(await query.select('id').single());
      if(active.current)onSaved(owner);
    }catch(e){if(active.current)setError(e?.code==='PGRST205'||e?.code==='42P01'?'Run the V2.3 database migration before saving road plans.':'Could not save the road plan. Check database configuration.')}
    finally{if(active.current)setSaving(false)}
  }
  async function requestDemoRide() {
    const scheduled = planAhead || !!departure;
    const onSuccess = scheduled ? onAdvanceBooked : onDemoRequested;
    if (!onSuccess || !route || !valid || editing || demoRequest.current || saving) return;
    const departureAt = scheduled ? parseAdvanceDeparture(departure) : null;
    if (scheduled && !departureAt) {
      setError('Choose a time 30 minutes to 30 days ahead (Malaysia time).');
      return;
    }
    const controller = new AbortController();
    demoRequest.current = controller;
    setRequesting(true);
    setError('');
    try {
      const details = {
        pickup: pickup.label, destination: destination.label, distanceM: route.distanceM,
        durationS: route.durationS, travellers: shared ? pax : 1,
      };
      const state = scheduled
        ? await advanceDemo('status', null, null, null, controller.signal)
        : await demoRide('status', null, null, controller.signal);
      if (controller.signal.aborted) return;
      if (scheduled) {
        await advanceDemo('schedule', state.version, departureAt, details, controller.signal);
      } else if (['idle', 'completed', 'cancelled', 'expired'].includes(state.status)) {
        await demoRide('request', state.version, details, controller.signal);
      }
      if (!controller.signal.aborted) onSuccess(user.id);
    } catch (error) {
      if (!controller.signal.aborted) setError(scheduled ? advanceDemoError(error) : demoRideError(error));
    } finally {
      demoRequest.current = null;
      if (!controller.signal.aborted) setRequesting(false);
    }
  }
  if(!mapConfigured)return <section className="panel road-unconfigured"><Route size={34}/><h2>{t('Road routing is not configured.')}</h2><p>{t('Connect an approved map service key to search custom locations and calculate road distance. Campus presets are still available.')}</p><code>VITE_GEOAPIFY_KEY</code></section>;
  return <><div className="road-privacy">{mapKey
    ? <>{t('Search public meeting points only. Your submitted search terms and route coordinates are sent to Geoapify. SmartRide does not use your live location.')} <a href="https://www.geoapify.com/privacy-policy/" target="_blank" rel="noopener noreferrer">{t('Map service privacy')}</a></>
    : t('Search public meeting points only. Search terms go to Photon and route coordinates go to OSRM. SmartRide does not use your live location.')}</div><div className="planner-grid road-grid">
    <section className="panel planner road-panel">
      <h2>{t(editing?'Edit road journey':planAhead?'Plan an advance journey':'Plan a road journey')}</h2>
      {campusOrder&&<p className="notice" role="status">{t('Select matching public meeting points to order. The road fare estimate applies to this demo request.')}</p>}
      <RoadLocation initialQuery={campusOrder?.pickup} label="Pickup" value={pickup} onChange={v=>select(setPickup,v)} t={t} disabled={busy||saving} showShortcuts saved={savedPlaces} recent={recent}/>
      <button type="button" className="secondary road-swap" disabled={!pickup||!destination||busy||saving} onClick={()=>{setPickup(destination);setDestination(pickup);setRoute(null);setError('');setReviewOpen(false)}}><ArrowLeftRight size={17}/>{t('Swap pickup and destination')}</button>
      <RoadLocation initialQuery={campusOrder?.destination} label="Destination" value={destination} onChange={v=>select(setDestination,v)} t={t} disabled={busy||saving} showShortcuts saved={savedPlaces} recent={recent}/>
      {pickup&&destination&&!valid&&<p className="road-error">{t('Choose a different destination.')}</p>}
      <button type="button" className="primary" disabled={!valid||busy||saving} onClick={calculate}><Route size={18}/>{t(busy?'Calculating road route…':'Calculate road route')}</button>
      <div className="ride-options"><button type="button" className={!shared?'ride-option selected':'ride-option'} onClick={()=>setShared(false)} disabled={saving}><CarFront/><strong>{t('Private')}</strong><small>{t('Individual trip')}</small></button><button type="button" className={shared?'ride-option selected':'ride-option'} onClick={()=>setShared(true)} disabled={saving}><Users/><strong>{t('Shared')}</strong><small>{t('Split estimate')}</small></button></div>
      {shared&&<label className="field"><span>{t('Travellers sharing the cost')}</span><select value={pax} onChange={e=>setPax(Number(e.target.value))} disabled={saving}>{[2,3,4].map(n=><option key={n}>{n}</option>)}</select></label>}
      <label className="field"><span>{t(onAdvanceBooked ? 'Departure (Malaysia time)' : 'Departure (optional)')}</span><input type="datetime-local" value={departure} disabled={saving} onChange={e=>setDeparture(e.target.value)}/></label>
      {planAhead && <p className="fine-print">{t('Choose a time 30 minutes to 30 days ahead (Malaysia time).')}</p>}
      {error&&<div className="notice error" role="status">{t(error)}</div>}
      <div className="fare"><div><small>{t(shared?'Estimated per person':'Estimated trip fare')}</small><strong>{quote?rm(quote.perPerson):'—'}</strong></div><Wallet size={25}/></div>
      {quote&&shared&&<p className="fine-print">{t('Total estimated trip fare')}: {rm(quote.total)}</p>}
      <button className="primary" type="button" disabled={!route||!valid||saving||busy} onClick={()=>{setError('');setReviewOpen(true)}}>{t('Review journey')}<ArrowRight size={18}/></button>
      {reviewOpen&&route&&valid&&<JourneyReview t={t} pickup={pickup} destination={destination} route={route} shared={shared} passengers={pax} departure={departure} planAhead={planAhead} editing={!!editing} canSave={!!(approved&&profile)} saving={saving} error={error} onBack={()=>setReviewOpen(false)} onSave={save} requesting={requesting} onRequestDemo={onDemoRequested&&!editing ? requestDemoRide : undefined}/>}
      {editing&&<button type="button" className="secondary" disabled={saving} onClick={onCancel}>{t('Cancel editing')}</button>}
      <p className="fine-print">{t('Estimate: RM3 base + RM1 per road km. No live traffic guarantee, actual quote, booking or payment.')}</p>
    </section>
    <section className="panel map-panel">
      <div className="section-head"><h3>{t('Road route preview')}</h3></div>
      {route?<><Suspense fallback={<p>{t('Loading map…')}</p>}><RoadMap route={route} pickup={pickup} destination={destination} t={t}/></Suspense><div className="road-metrics"><div><Route size={20}/><span>{t('Road distance')}</span><strong>{(route.distanceM/1000).toFixed(2)} km</strong></div><div><Clock3 size={20}/><span>{t('Estimated travel time')}</span><strong>{Math.max(1,Math.round(route.durationS/60))} min</strong></div></div><div className="route-summary"><div><MapPin size={19}/><span>{t('From')}<strong title={pickup.label}>{compactRoadLabel(pickup.label)}</strong></span></div><div><MapPin size={19}/><span>{t('To')}<strong title={destination.label}>{compactRoadLabel(destination.label)}</strong></span></div></div></>:<div className="road-map-placeholder"><Route size={44}/><strong>{t('Your road route will appear here')}</strong><p>{t('Search and select two places, then calculate a route.')}</p></div>}
    </section>
  </div></>
}

export function RoadPlans({t,user,revision,onEdit}){
  const [plans,setPlans]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[confirm,setConfirm]=useState(null),[busy,setBusy]=useState(false),[localRevision,refresh]=useState(0);
  const live=useRef(true);
  useEffect(()=>{live.current=true;return()=>{live.current=false}},[]);
  useEffect(()=>{
    let active=true;setLoading(true);setPlans([]);setError('');
    supabase.from(ROAD_TABLE).select(ROAD_COLUMNS).eq('owner_id',user.id).order('created_at',{ascending:false}).then(r=>{
      if(!active)return;const rows=unwrap(r);setPlans(rows);
    }).catch(()=>{if(active)setError('Road plans are unavailable. Run the V2.3 database migration.')}).finally(()=>{if(active)setLoading(false)});
    return()=>{active=false};
  },[user.id,revision,localRevision]);
  async function remove(id){
    if(busy)return;setBusy(true);setError('');
    try{const rows=unwrap(await supabase.from(ROAD_TABLE).delete().eq('id',id).eq('owner_id',user.id).select('id'));if(!live.current)return;if(rows.length!==1)throw Error('not_removed');setPlans(p=>p.filter(x=>x.id!==id));setConfirm(null)}
    catch{if(live.current)setError('Plan was not removed. Refresh and retry.')}
    finally{if(live.current)setBusy(false)}
  }
  return <section className="road-plans"><div className="section-head"><div><h2>{t('Saved road journeys')}</h2><p>{t('Road-distance estimates saved to your account.')}</p></div><button className="secondary" onClick={()=>refresh(n=>n+1)} disabled={loading||busy}>{t('Refresh')}</button></div>
    {error&&<div className="notice" role="status">{t(error)}</div>}
    {loading?<p role="status">{t('Loading saved plans…')}</p>:!plans.length?<div className="panel"><p>{t('No road journeys saved yet.')}</p></div>:<RoadJourneyLibrary plans={plans} t={t} busy={busy} confirm={confirm} canEdit={mapConfigured} onEdit={onEdit} onConfirm={setConfirm} onRemove={remove}/>}
  </section>
}
