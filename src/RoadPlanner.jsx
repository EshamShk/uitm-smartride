import React,{useEffect,useRef,useState,Suspense,lazy} from 'react';
import {ArrowLeftRight,ArrowRight,CarFront,Clock3,MapPin,Search,Users,Wallet,Route} from 'lucide-react';
import {places} from './places.js';
import {supabase,unwrap} from './supabase.js';
import {mapConfigured,searchRoadPlaces,getRoadRoute,samePlace,roadFare,roadMessage,ROAD_TABLE,ROAD_COLUMNS,savedEndpoint} from './road.js';
import RoadJourneyLibrary from './RoadJourneyLibrary.jsx';
import JourneyReview from './JourneyReview.jsx';
import AdvancePlaces from './AdvancePlaces.jsx';
import { departureError, departureFilters, filterByDeparture, minimumDeparture } from './advancePlans.js';
const RoadMap=lazy(()=>import('./RoadMap.jsx'));
const rm=n=>'RM '+Number(n).toFixed(2);

function RoadLocation({label,value,onChange,t,disabled,initialQuery=''}){
  const [query,setQuery]=useState(value?.label||initialQuery),[results,setResults]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const request=useRef(null);
  useEffect(()=>{setQuery(value?.label||initialQuery);setResults([]);setError('')},[value?.label,value?.lat,value?.lon,initialQuery]);
  useEffect(()=>()=>request.current?.abort(),[]);
  async function search(e){
    e.preventDefault();if(busy||disabled)return;
    const controller=new AbortController();request.current?.abort();request.current=controller;
    setBusy(true);setError('');setResults([]);
    try{
      const found=await searchRoadPlaces(query,{signal:controller.signal});
      if(!controller.signal.aborted){setResults(found);if(!found.length)setError('No matching public locations in the pilot area.')}
    }catch(e){if(!controller.signal.aborted)setError(roadMessage(e))}
    finally{if(request.current===controller&&!controller.signal.aborted)setBusy(false)}
  }
  const change=text=>{setQuery(text);setResults([]);setError('');if(value)onChange(null)};
  return <div className="road-location">
    <label className="field-label">{t(label)}</label>
    {value?<div className="road-selected"><MapPin size={18}/><span>{value.label}</span><button className="secondary" type="button" disabled={disabled} onClick={()=>onChange(null)}>{t('Change')}</button></div>:<>
    <form className="road-search" onSubmit={search}><input aria-label={t(label)} placeholder={t('Search a public place or street')} value={query} onChange={e=>change(e.target.value)} maxLength={150} disabled={busy||disabled}/><button className="secondary" type="submit" disabled={busy||disabled||query.trim().length<3}><Search size={17}/>{t(busy?'Searching…':'Search')}</button></form>
    <select aria-label={t('Campus shortcuts')} value="" disabled={busy||disabled} onChange={e=>{const p=places.find(x=>x.id===e.target.value);if(p)change(p.name+' Shah Alam')}}><option value="">{t('Campus shortcuts')}</option>{places.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
    {error&&<p className="road-error" role="status">{t(error)}</p>}
    {results.length>0&&<div className="road-results" aria-label={t('Select a matching location')}>{results.map(p=><button type="button" key={p.id} disabled={disabled} onClick={()=>{onChange(p);setResults([])}}><MapPin size={16}/><span>{p.label}</span><ArrowRight size={15}/></button>)}</div>}
    </>}
  </div>
}

export default function RoadPlanner({t,user,approved,profile,editing,advance=false,initialDestination='',onAccount,onSaved,onCancel}){

  const [pickup,setPickup]=useState(()=>editing?savedEndpoint(editing,'pickup'):null),[destination,setDestination]=useState(()=>editing?savedEndpoint(editing,'destination'):null);
  const [route,setRoute]=useState(null),[busy,setBusy]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState(''),[reviewOpen,setReviewOpen]=useState(false);
  const [shared,setShared]=useState(editing?.ride_type==='shared'),[pax,setPax]=useState(editing?.ride_type==='shared'?editing.passengers:2),[departure,setDeparture]=useState(editing?.departure||'');
  const request=useRef(null),active=useRef(true);
  useEffect(()=>{active.current=true;return()=>{active.current=false;request.current?.abort()}},[]);
  const select=(setter,value)=>{setter(value);setRoute(null);setError('');setReviewOpen(false)};
  const valid=pickup&&destination&&!samePlace(pickup,destination);
  const quote=route?roadFare(route.distanceM,shared?pax:1):null;
  const dateError=departureError(departure,{required:advance});
  async function calculate(){
    if(!valid||busy||saving)return;setRoute(null);setError('');setBusy(true);setReviewOpen(false);
    const controller=new AbortController();request.current?.abort();request.current=controller;
    try{const result=await getRoadRoute(pickup,destination,{signal:controller.signal});if(active.current&&!controller.signal.aborted)setRoute(result)}
    catch(e){if(active.current&&!controller.signal.aborted)setError(roadMessage(e))}
    finally{if(active.current&&!controller.signal.aborted)setBusy(false)}
  }
  async function save(){
    if(!route||!valid||saving||busy)return;
    const invalidDate=departureError(departure,{required:advance});if(invalidDate){setError(invalidDate);return}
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
  if(!mapConfigured)return <section className="panel road-unconfigured"><Route size={34}/><h2>{t('Road routing is not configured.')}</h2><p>{t('Road routing is unavailable. Campus presets are still available.')}</p></section>;
  return <><div className="road-privacy">{t('Search public meeting points only. Search terms are sent to Photon, selected route coordinates to OSRM, and map tile requests to OpenFreeMap. SmartRide does not use your live location.')}</div><div className="planner-grid road-grid">
    <section className="panel planner road-panel">
      <h2>{t(editing?'Edit road journey':advance?'Plan an advance journey':'Plan a road journey')}</h2>
      <RoadLocation label="Pickup" value={pickup} onChange={v=>select(setPickup,v)} t={t} disabled={busy||saving}/>
      <button type="button" className="secondary road-swap" disabled={!pickup||!destination||busy||saving} onClick={()=>{setPickup(destination);setDestination(pickup);setRoute(null);setError('');setReviewOpen(false)}}><ArrowLeftRight size={17}/>{t('Swap pickup and destination')}</button>
      <RoadLocation label="Destination" initialQuery={initialDestination} value={destination} onChange={v=>select(setDestination,v)} t={t} disabled={busy||saving}/>
      {pickup&&destination&&!valid&&<p className="road-error">{t('Choose a different destination.')}</p>}
      <button type="button" className="primary" disabled={!valid||busy||saving} onClick={calculate}><Route size={18}/>{t(busy?'Calculating road route…':'Calculate road route')}</button>
      <div className="ride-options"><button type="button" className={!shared?'ride-option selected':'ride-option'} onClick={()=>setShared(false)} disabled={saving}><CarFront/><strong>{t('Private')}</strong><small>{t('Individual trip')}</small></button><button type="button" className={shared?'ride-option selected':'ride-option'} onClick={()=>setShared(true)} disabled={saving}><Users/><strong>{t('Shared')}</strong><small>{t('Split estimate')}</small></button></div>
      {shared&&<label className="field"><span>{t('Travellers sharing the cost')}</span><select value={pax} onChange={e=>setPax(Number(e.target.value))} disabled={saving}>{[2,3,4].map(n=><option key={n}>{n}</option>)}</select></label>}
      <label className="field"><span>{t(advance?'Departure (Malaysia time)':'Departure (optional, Malaysia time)')}</span><input type="datetime-local" value={departure} min={minimumDeparture()} required={advance} disabled={saving} onChange={e=>setDeparture(e.target.value)}/></label>
      {dateError&&<p className="fine-print">{t(dateError)}</p>}
      {error&&<div className="notice error" role="status">{t(error)}</div>}
      <div className="fare"><div><small>{t(shared?'Estimated per person':'Estimated trip fare')}</small><strong>{quote?rm(quote.perPerson):'—'}</strong></div><Wallet size={25}/></div>
      {quote&&shared&&<p className="fine-print">{t('Total estimated trip fare')}: {rm(quote.total)}</p>}
      <button className="primary" type="button" disabled={!route||!valid||saving||busy||!!dateError} onClick={()=>{const invalidDate=departureError(departure,{required:advance});if(invalidDate){setError(invalidDate);return}setError('');setReviewOpen(true)}}>{t('Review journey')}<ArrowRight size={18}/></button>
      {reviewOpen&&route&&valid&&<JourneyReview t={t} pickup={pickup} destination={destination} route={route} shared={shared} passengers={pax} departure={departure} editing={!!editing} canSave={!!(approved&&profile)} saving={saving} error={error} onBack={()=>setReviewOpen(false)} onSave={save}/>}
      {editing&&<button type="button" className="secondary" disabled={saving} onClick={onCancel}>{t('Cancel editing')}</button>}
      <p className="fine-print">{t('Estimate: RM3 base + RM1 per road km. No live traffic guarantee, actual quote, booking or payment.')}</p>
    </section>
    <section className="panel map-panel">
      <div className="section-head"><h3>{t('Road route preview')}</h3></div>
      {route?<><Suspense fallback={<p>{t('Loading map…')}</p>}><RoadMap route={route} pickup={pickup} destination={destination} t={t}/></Suspense><div className="road-metrics"><div><Route size={20}/><span>{t('Road distance')}</span><strong>{(route.distanceM/1000).toFixed(2)} km</strong></div><div><Clock3 size={20}/><span>{t('Estimated travel time')}</span><strong>{Math.max(1,Math.round(route.durationS/60))} min</strong></div></div><div className="route-summary"><div><MapPin size={19}/><span>{t('From')}<strong>{pickup.label}</strong></span></div><div><MapPin size={19}/><span>{t('To')}<strong>{destination.label}</strong></span></div></div></>:<div className="road-map-placeholder"><Route size={44}/><strong>{t('Your road route will appear here')}</strong><p>{t('Search and select two places, then calculate a route.')}</p></div>}
    </section>
  </div></>
}

export function RoadPlans({t,user,revision,onEdit,dateFilter='all',onDateFilter,onPlanAhead}){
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
  const shown=filterByDeparture(plans,dateFilter);
  return <><AdvancePlaces t={t} user={user} plans={plans} plansLoading={loading} revision={revision} onPlanAhead={onPlanAhead}/><section className="road-plans"><div className="section-head"><div><h2>{t('Scheduled and saved journeys')}</h2><p>{t('Filter all saved plans by departure date. Past plans are not completed rides.')}</p></div></div><div className="filter-row advance-date-filters" aria-label={t('Filter by departure date')}>{departureFilters.map(([value,label])=><button type="button" key={value} className={dateFilter===value?'filter active':'filter'} aria-pressed={dateFilter===value} onClick={()=>{onDateFilter(value);setConfirm(null)}}>{t(label)}</button>)}</div><div className="section-head"><div><h2>{t('Saved road journeys')}</h2><p>{t('Road-distance estimates saved to your account.')}</p></div><button className="secondary" onClick={()=>refresh(n=>n+1)} disabled={loading||busy}>{t('Refresh')}</button></div>
    {error&&<div className="notice" role="status">{t(error)}</div>}
    {loading?<p role="status">{t('Loading saved plans…')}</p>:!shown.length?<div className="panel"><p>{t(plans.length?'No plans match this filter.':'No road journeys saved yet.')}</p></div>:<RoadJourneyLibrary key={dateFilter} initialSort={dateFilter==='upcoming'?'departure':'newest'} plans={shown} t={t} busy={busy} confirm={confirm} canEdit={mapConfigured} onEdit={onEdit} onConfirm={setConfirm} onRemove={remove}/>}
  </section></>
}
