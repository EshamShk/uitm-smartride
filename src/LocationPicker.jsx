import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, MapPin, Search, Star, X } from 'lucide-react';
import { places } from './places.js';
import { searchPlaces } from './planner.js';

export default function LocationPicker({label,value,onChange,t,placeholder,favorites,onFavorite,source=places,quickPicks=[]}){
  const [open,setOpen]=useState(false),[query,setQuery]=useState('');
  const root=useRef(null),input=useRef(null),trigger=useRef(null);
  const selected=source.find(p=>p.id===value);
  const matches=searchPlaces(query, source);
  const groups=new Map();
  for(const place of matches){
    const category=place.category||'';
    if(!groups.has(category))groups.set(category, []);
    groups.get(category).push(place);
  }
  const searchLabel=quickPicks.length?'Search campus stops':'Search locations';
  useEffect(()=>{
    if(!open)return;
    input.current?.focus();
    const close=e=>{if(!root.current?.contains(e.target))setOpen(false)};
    document.addEventListener('pointerdown',close);
    return()=>document.removeEventListener('pointerdown',close);
  },[open]);
  const dismiss=()=>{setOpen(false);trigger.current?.focus()};
  const choose=id=>{onChange(id);dismiss()};
  return <div className="location-picker" ref={root} onKeyDown={e=>{if(e.key==='Escape'&&open){e.preventDefault();dismiss()}}}>
    <span className="field-label">{t(label)}</span>
    <button type="button" className="location-trigger" ref={trigger} aria-label={t(label)+': '+(selected?.name||t(placeholder))} aria-expanded={open} onClick={()=>{setQuery('');setOpen(v=>!v)}}><MapPin size={17}/><span>{selected?.name||t(placeholder)}</span><ChevronDown size={17}/></button>
    {open&&<div className="location-popover">
      <div className="location-search"><Search size={17}/><input ref={input} value={query} onChange={e=>setQuery(e.target.value)} placeholder={t(searchLabel)} aria-label={t(searchLabel)}/><button type="button" className="mini-icon" aria-label={t('Cancel')} onClick={dismiss}><X size={16}/></button></div>
      {!!quickPicks.length&&!query.trim()&&<div className="campus-quick-picks">
        <span>{t('Quick picks')}</span>
        <div>{quickPicks.map(place=><button type="button" className="secondary" key={place.id} title={place.name} onClick={()=>choose(place.id)}>{t(place.shortName||place.name)}</button>)}</div>
      </div>}
      <div className="location-results">
        {!matches.length&&<p className="fine-print location-empty">{t('No matching locations')}</p>}
        {[...groups].map(([category, stops])=><div key={category}>
          {category&&<p className="campus-stop-category">{t(category)}</p>}
          {stops.map(place=>{
            const starred=favorites.includes(place.id);
            const favoriteLabel=t(starred?'Remove from favourites':'Add to favourites');
            return <div className="location-result" key={place.id}>
              <button type="button" className="location-choice" onClick={()=>choose(place.id)}><MapPin size={16}/><span><strong>{place.name}</strong>{place.detail&&<small>{place.detail}</small>}</span></button>
              <button type="button" className={'mini-icon '+(starred?'starred':'')} title={favoriteLabel} aria-label={favoriteLabel+': '+place.name} aria-pressed={starred} onClick={()=>onFavorite(place.id)}><Star size={18} fill={starred?'currentColor':'none'}/></button>
            </div>;
          })}
        </div>)}
      </div>
    </div>}
  </div>
}
