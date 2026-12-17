import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, MapPin, Search, Star, X } from 'lucide-react';
import { places } from './places.js';
import { searchPlaces } from './planner.js';

export default function LocationPicker({label,value,onChange,t,placeholder,favorites,onFavorite}){
  const [open,setOpen]=useState(false),[query,setQuery]=useState('');
  const root=useRef(null),input=useRef(null),trigger=useRef(null);
  const selected=places.find(p=>p.id===value),matches=searchPlaces(query);
  useEffect(()=>{
    if(!open)return;
    input.current?.focus();
    const close=e=>{if(!root.current?.contains(e.target))setOpen(false)};
    document.addEventListener('pointerdown',close);
    return()=>document.removeEventListener('pointerdown',close);
  },[open]);
  const dismiss=()=>{setOpen(false);trigger.current?.focus()};
  return <div className="location-picker" ref={root} onKeyDown={e=>{if(e.key==='Escape'&&open){e.preventDefault();dismiss()}}}>
    <span className="field-label">{t(label)}</span>
    <button type="button" className="location-trigger" ref={trigger} aria-label={t(label)+': '+(selected?.name||t(placeholder))} aria-expanded={open} onClick={()=>{setQuery('');setOpen(v=>!v)}}><MapPin size={17}/><span>{selected?.name||t(placeholder)}</span><ChevronDown size={17}/></button>
    {open&&<div className="location-popover">
      <div className="location-search"><Search size={17}/><input ref={input} value={query} onChange={e=>setQuery(e.target.value)} placeholder={t('Search locations')} aria-label={t('Search locations')}/><button type="button" className="mini-icon" aria-label={t('Cancel')} onClick={dismiss}><X size={16}/></button></div>
      <div className="location-results">{matches.length?matches.map(p=><div className="location-result" key={p.id}><button type="button" className="location-choice" onClick={()=>{onChange(p.id);dismiss()}}><MapPin size={16}/><span><strong>{p.name}</strong><small>{p.detail}</small></span></button><button type="button" className={'mini-icon '+(favorites.includes(p.id)?'starred':'')} title={t(favorites.includes(p.id)?'Remove from favourites':'Add to favourites')} aria-label={t(favorites.includes(p.id)?'Remove from favourites':'Add to favourites')+': '+p.name} aria-pressed={favorites.includes(p.id)} onClick={()=>onFavorite(p.id)}><Star size={18} fill={favorites.includes(p.id)?'currentColor':'none'}/></button></div>):<p className="fine-print location-empty">{t('No matching locations')}</p>}</div>
    </div>}
  </div>
}
