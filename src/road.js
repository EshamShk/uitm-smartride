// Public browser API key. Restrict it to approved origins/referrers at Geoapify.
export const mapKey=(import.meta.env?.VITE_GEOAPIFY_KEY||'').trim();
export const mapConfigured=!!mapKey;
export const ROAD_TABLE='road_journey_plans';
export const ROAD_COLUMNS='id,pickup_label,pickup_lat,pickup_lon,destination_label,destination_lat,destination_lon,distance_m,duration_s,ride_type,passengers,departure,created_at';
export const pilotBounds={south:2.85,north:3.35,west:101.25,east:101.90};
export function inPilot(lat,lon){
  return Number.isFinite(lat)&&Number.isFinite(lon)&&lat>=pilotBounds.south&&lat<=pilotBounds.north&&lon>=pilotBounds.west&&lon<=pilotBounds.east;
}
export function samePlace(a,b){
  return !!a&&!!b&&Math.abs(a.lat-b.lat)<0.00001&&Math.abs(a.lon-b.lon)<0.00001;
}
export function parseLocations(data){
  if(!Array.isArray(data?.features))throw new Error('invalid_response');
  const seen=new Set();
  return data.features.flatMap(f=>{
    const p=f?.properties, c=f?.geometry?.coordinates;
    if(!p||f.geometry?.type!=='Point'||!Array.isArray(c)||p.country_code?.toLowerCase()!=='my'||!inPilot(c[1],c[0]))return [];
    const label=typeof p.formatted==='string'?p.formatted.trim().slice(0,250):'';
    if(!label)return [];
    const key=c[0].toFixed(5)+','+c[1].toFixed(5);
    if(seen.has(key))return [];seen.add(key);
    return [{id:key,label,lat:c[1],lon:c[0]}];
  }).slice(0,6);
}
export function parseRoute(data){
  const f=data?.features?.[0],p=f?.properties,g=f?.geometry;
  const distance=p?.distance,time=p?.time;
  if(!Number.isFinite(distance)||distance<1||distance>100000||!Number.isFinite(time)||time<1||time>86400)throw new Error('no_route');
  const lines=g?.type==='MultiLineString'?g.coordinates:g?.type==='LineString'?[g.coordinates]:null;
  if(!Array.isArray(lines)||!lines.length||lines.some(line=>!Array.isArray(line)||line.length<2||line.some(c=>!Array.isArray(c)||!Number.isFinite(c[0])||!Number.isFinite(c[1])||Math.abs(c[0])>180||Math.abs(c[1])>90)))throw new Error('invalid_response');
  return {distanceM:Math.round(distance),durationS:Math.round(time),lines};
}
export function roadFare(distanceM,passengers=1){
  if(!Number.isInteger(distanceM)||distanceM<1||distanceM>100000||!Number.isInteger(passengers)||passengers<1||passengers>4)throw new Error('invalid_fare');
  const cents=300+Math.round(distanceM/10);
  return {total:cents/100,perPerson:Math.round(cents/passengers)/100};
}
async function request(path,parameters,{key=mapKey,signal,fetcher=fetch}={}){
  if(!key)throw new Error('not_configured');
  const url=new URL('https://api.geoapify.com/v1/'+path);
  for(const [k,v] of Object.entries({...parameters,apiKey:key}))url.searchParams.set(k,v);
  const controller=new AbortController();
  const abort=()=>controller.abort();
  if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
  const timer=setTimeout(abort,15000);
  try{
    const response=await fetcher(url,{signal:controller.signal});
    if(!response.ok)throw new Error(response.status===429?'rate_limit':response.status===401||response.status===403?'key_rejected':'service_error');
    return await response.json();
  }finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
}
export async function searchRoadPlaces(query,options={}){
  const text=query.trim();
  if(text.length<3||text.length>150)throw new Error('invalid_query');
  const data=await request('geocode/search',{text,filter:'countrycode:my',bias:'proximity:101.52,3.07',format:'geojson',limit:10},options);
  return parseLocations(data);
}
export async function getRoadRoute(pickup,destination,options={}){
  if(!pickup||!destination||!inPilot(pickup.lat,pickup.lon)||!inPilot(destination.lat,destination.lon)||samePlace(pickup,destination))throw new Error('invalid_endpoints');
  const data=await request('routing',{waypoints:pickup.lat+','+pickup.lon+'|'+destination.lat+','+destination.lon,mode:'drive',units:'metric',format:'geojson'},options);
  return parseRoute(data);
}
export function savedEndpoint(plan,side){
  return {label:plan[side+'_label'],lat:Number(plan[side+'_lat']),lon:Number(plan[side+'_lon'])};
}
export function roadMessage(error){
  return ({not_configured:'Road routing is not configured.',rate_limit:'Map service is temporarily rate limited. Try again later.',key_rejected:'Map service key was rejected. Check the project configuration.',invalid_query:'Enter at least 3 characters.',invalid_endpoints:'Select two different locations.',no_route:'No supported road route was returned.',invalid_response:'Map service returned an invalid result.'})[error?.message]||'Could not contact the map service. Try again.';
}
