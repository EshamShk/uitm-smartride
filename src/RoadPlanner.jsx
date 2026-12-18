import React,{useEffect,useRef,useState,Suspense,lazy} from 'react';
import {ArrowLeftRight,ArrowRight,CarFront,Clock3,MapPin,Search,Users,Wallet,Route,Trash2,PencilLine} from 'lucide-react';
import {places} from './places.js';
import {supabase,unwrap} from './supabase.js';
import {isLive,DEMO,canLive} from './Live.jsx';
import {mapConfigured,searchRoadPlaces,getRoadRoute,samePlace,roadFare,roadMessage,ROAD_TABLE,ROAD_COLUMNS,savedEndpoint} from './road.js';
const RoadMap=lazy(()=>import('./RoadMap.jsx'));
const rm=n=>'RM '+Number(n).toFixed(2);

function RoadLocation({label,value,onChange,t,disabled}){
  const [query,setQuery]=useState(value?.label||''),[results,setResults]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const request=useRef(null);
  useEffect(()=>{setQuery(value?.label||'');setResults([]);setError('')},[value?.label,value?.lat,value?.lon]);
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

export default function RoadPlanner({t,user,approved,profile,editing,ride,onRequest,onAccount,onSaved,onCancel}){
  const live=isLive(ride),[guestName,setGuestName]=useState('');
  const [pickup,setPickup]=useState(()=>editing?savedEndpoint(editing,'pickup'):null),[destination,setDestination]=useState(()=>editing?savedEndpoint(editing,'destination'):null);
  const [route,setRoute]=useState(null),[busy,setBusy]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState('');
  const [shared,setShared]=useState(editing?.ride_type==='shared'),[pax,setPax]=useState(editing?.ride_type==='shared'?editing.passengers:2),[departure,setDeparture]=useState(editing?.departure||'');
  const request=useRef(null),active=useRef(true);
  useEffect(()=>{active.current=true;return()=>{active.current=false;request.current?.abort()}},[]);
  const select=(setter,value)=>{setter(value);setRoute(null);setError('')};
  const valid=pickup&&destination&&!samePlace(pickup,destination);
  const quote=route?roadFare(route.distanceM,shared?pax:1):null;
  async function calculate(){
    if(!valid||busy||saving)return;setRoute(null);setError('');setBusy(true);
    const controller=new AbortController();request.current?.abort();request.current=controller;
    try{const result=await getRoadRoute(pickup,destination,{signal:controller.signal});if(active.current&&!controller.signal.aborted)setRoute(result)}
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
  if(!mapConfigured)return <section className="panel road-unconfigured"><Route size={34}/><h2>{t('Road routing is not configured.')}</h2><p>{t('Connect an approved map service key to search custom locations and calculate road distance. Campus presets are still available.')}</p><code>VITE_GEOAPIFY_KEY</code></section>;
  return <><div className="road-privacy">{t('Search public meeting points only. Your submitted search terms and route coordinates are sent to Geoapify. SmartRide does not use your live location.')} <a href="https://www.geoapify.com/privacy-policy/" target="_blank" rel="noopener noreferrer">{t('Map service privacy')}</a></div><div className="planner-grid road-grid">
    <section className="panel planner road-panel">
      <h2>{t(editing?'Edit road journey':'Plan a road journey')}</h2>
      <RoadLocation label="Pickup" value={pickup} onChange={v=>select(setPickup,v)} t={t} disabled={busy||saving||live}/>
      <button type="button" className="secondary road-swap" disabled={!pickup||!destination||busy||saving||live} onClick={()=>{setPickup(destination);setDestination(pickup);setRoute(null);setError('')}}><ArrowLeftRight size={17}/>{t('Swap pickup and destination')}</button>
      <RoadLocation label="Destination" value={destination} onChange={v=>select(setDestination,v)} t={t} disabled={busy||saving||live}/>
      {pickup&&destination&&!valid&&<p className="road-error">{t('Choose a different destination.')}</p>}
      <button type="button" className="primary" disabled={!valid||busy||saving||live} onClick={calculate}><Route size={18}/>{t(busy?'Calculating road route…':'Calculate road route')}</button>
      <div className="ride-options"><button type="button" className={!shared?'ride-option selected':'ride-option'} onClick={()=>setShared(false)} disabled={saving}><CarFront/><strong>{t('Private')}</strong><small>{t('Individual trip')}</small></button><button type="button" className={shared?'ride-option selected':'ride-option'} onClick={()=>setShared(true)} disabled={saving}><Users/><strong>{t('Shared')}</strong><small>{t('Split estimate')}</small></button></div>
      {shared&&<label className="field"><span>{t('Travellers sharing the cost')}</span><select value={pax} onChange={e=>setPax(Number(e.target.value))} disabled={saving}>{[2,3,4].map(n=><option key={n}>{n}</option>)}</select></label>}
      <label className="field"><span>{t('Departure (optional)')}</span><input type="datetime-local" value={departure} disabled={saving} onChange={e=>setDeparture(e.target.value)}/></label>
      {error&&<div className="notice error" role="status">{t(error)}</div>}
      <div className="fare"><div><small>{t(shared?'Estimated per person':'Estimated trip fare')}</small><strong>{quote?rm(quote.perPerson):'—'}</strong></div><Wallet size={25}/></div>
      {quote&&shared&&<p className="fine-print">{t('Total estimated trip fare')}: {rm(quote.total)}</p>}
      <button className="primary" type="button" disabled={!route||saving||busy} onClick={save}>{t(saving?'Saving…':approved&&profile?(editing?'Update journey plan':'Save journey plan'):'Sign in to save plan')}<ArrowRight size={18}/></button>
      {valid&&canLive&&(DEMO||(approved&&profile))&&!editing&&!live&&<>{DEMO&&!profile&&<label className="field"><span>{t('Your first name (shown to the driver)')}</span><input value={guestName} maxLength={30} onChange={e=>setGuestName(e.target.value)}/></label>}<button type="button" className="primary" disabled={saving} onClick={()=>onRequest({name:(profile?.name||guestName||'Rider').trim().split(/\s+/)[0],pickup:{label:pickup.label,lat:pickup.lat,lon:pickup.lon},destination:{label:destination.label,lat:destination.lat,lon:destination.lon}})}><CarFront size={18}/>{t('Request demo driver')}</button><p className="fine-print">{t('Public demo only: names and pickup and destination coordinates may be visible to others connected to the demo. Use fictional details and places only. Nothing is stored. Select both places to request now; calculate the route first only if you want its estimated fare and travel time.')}</p></>}
      {editing&&<button type="button" className="secondary" disabled={saving} onClick={onCancel}>{t('Cancel editing')}</button>}
      <p className="fine-print">{t('Estimate: RM3 base + RM1 per road km. No live traffic guarantee, actual quote, booking or payment.')}</p>
    </section>
    <section className="panel map-panel">
      <div className="section-head"><h3>{t('Road route preview')}</h3></div>
      {route?<><Suspense fallback={<p>{t('Loading map…')}</p>}><RoadMap route={route} pickup={pickup} destination={destination} driver={live?ride.pos:null} t={t}/></Suspense><div className="road-metrics"><div><Route size={20}/><span>{t('Road distance')}</span><strong>{(route.distanceM/1000).toFixed(2)} km</strong></div><div><Clock3 size={20}/><span>{t('Estimated travel time')}</span><strong>{Math.max(1,Math.round(route.durationS/60))} min</strong></div></div><div className="route-summary"><div><MapPin size={19}/><span>{t('From')}<strong>{pickup.label}</strong></span></div><div><MapPin size={19}/><span>{t('To')}<strong>{destination.label}</strong></span></div></div></>:<div className="road-map-placeholder"><Route size={44}/><strong>{t('Your road route will appear here')}</strong><p>{t('Search and select two places, then calculate a route.')}</p></div>}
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
    {loading?<p role="status">{t('Loading saved plans…')}</p>:!plans.length?<div className="panel"><p>{t('No road journeys saved yet.')}</p></div>:<div className="plan-list">{plans.map(p=>{const fare=roadFare(p.distance_m,p.passengers);return <article key={p.id} className="panel plan road-saved"><div className="section-icon"><Route/></div><div><h3>{p.pickup_label} → {p.destination_label}</h3><p>{(p.distance_m/1000).toFixed(2)} km · {Math.max(1,Math.round(p.duration_s/60))} min · {rm(fare.perPerson)}{p.ride_type==='shared'?' / '+t('person'):''}</p><p>{p.departure?p.departure.replace('T',' '):t('Flexible departure')}</p></div>{confirm===p.id?<div className="remove-confirm"><small>{t('Remove this saved plan?')}</small><div className="plan-actions"><button className="secondary" disabled={busy} onClick={()=>setConfirm(null)}>{t('Cancel')}</button><button className="danger-button" disabled={busy} onClick={()=>remove(p.id)}>{t('Confirm remove')}</button></div></div>:<div className="plan-actions"><button className="secondary" disabled={busy||!mapConfigured} onClick={()=>onEdit(p)}><PencilLine size={16}/>{t('Edit')}</button><button className="secondary" disabled={busy} onClick={()=>setConfirm(p.id)}><Trash2 size={16}/>{t('Remove')}</button></div>}</article>})}</div>}
  </section>
}
