import React,{useEffect,useRef,useState} from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {mapKey} from './road.js';

export default function BasicRoadMap({route,pickup,destination,t}){
  const host=useRef(null);
  const [tileError,setTileError]=useState(false);
  useEffect(()=>{
    if(!host.current||!route)return;
    setTileError(false);
    const map=L.map(host.current,{scrollWheelZoom:false,zoomControl:true});
    if(mapKey){
      const tile=L.tileLayer('https://maps.geoapify.com/v1/tile/osm-carto/{z}/{x}/{y}.png?apiKey='+encodeURIComponent(mapKey),{
        maxZoom:19,attribution:'<a href="https://www.geoapify.com/" target="_blank" rel="noopener noreferrer">Powered by Geoapify</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>'
      }).addTo(map);
      tile.on('tileerror',()=>setTileError(true));
    }else{
      setTileError(true);
    }
    const line=L.polyline(route.lines.map(segment=>segment.map(([lon,lat])=>[lat,lon])),{color:'#6d3ed2',weight:6,opacity:.9}).addTo(map);
    const start=L.circleMarker([pickup.lat,pickup.lon],{radius:8,color:'#fff',fillColor:'#15803d',fillOpacity:1,weight:3}).addTo(map);
    const end=L.circleMarker([destination.lat,destination.lon],{radius:8,color:'#fff',fillColor:'#c2410c',fillOpacity:1,weight:3}).addTo(map);
    const bounds=L.featureGroup([line,start,end]).getBounds();
    map.fitBounds(bounds,{padding:[28,28],maxZoom:16});
    const resize=new ResizeObserver(()=>map.invalidateSize());resize.observe(host.current);
    return()=>{resize.disconnect();map.remove()};
  },[route,pickup,destination]);
  return <><div className="road-map" ref={host} aria-label={t('Road route map')}/>{tileError&&<p className="fine-print" role="status">{t('Street map tiles could not load. Route estimates are still shown.')}</p>}<div className="road-map-legend"><span><i className="road-dot start"/>{t('Pickup')}</span><span><i className="road-dot end"/>{t('Destination')}</span></div></>;
}
