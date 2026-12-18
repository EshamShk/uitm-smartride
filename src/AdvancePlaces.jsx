import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, BriefcaseBusiness, History, House, MapPin, PencilLine, Plus, Star, Trash2, X } from 'lucide-react';
import { places } from './places.js';
import { supabase, unwrap } from './supabase.js';
import { publicPlaceQuery, recentDestinations, shortcutPlace, validShortcut } from './advancePlans.js';

const TABLE = 'saved_place_shortcuts';
const COLUMNS = 'id,kind,place_id,created_at';
const kindLabel = kind => kind === 'home' ? 'Home' : kind === 'work' ? 'Work / Campus' : 'Saved place';
const suggestedIds = ['uitm', 'icity', 'aeon', 'ktm'];
const messageFor = error => error?.code === '42P01' || error?.code === 'PGRST205'
  ? 'Saved places are not configured yet. Ask the project owner to review the saved-place migration.'
  : error?.code === '23505' ? 'That shortcut is already saved.' : 'Could not update saved places. Refresh and try again.';

function PlaceShortcut({ kind, row, t, busy, onOpen, onEdit, onRemove, removeId, onCancelRemove }) {
  const Icon = kind === 'home' ? House : kind === 'work' ? BriefcaseBusiness : Star;
  const place = shortcutPlace(row?.place_id);
  return <article className="advance-shortcut">
    <button type="button" className="advance-shortcut-link" disabled={busy} onClick={() => place ? onOpen(publicPlaceQuery(place)) : onEdit(kind,null)}>
      <span className="journey-stop start"><Icon size={20}/></span><span><strong>{t(kindLabel(kind))}</strong><small>{place ? place.name : t('Choose a public meeting point')}</small></span><ArrowRight size={16}/>
    </button>
    {row && (removeId === row.id
      ? <div className="advance-remove"><small>{t('Remove this shortcut?')}</small><button type="button" className="secondary" disabled={busy} onClick={onCancelRemove}>{t('Cancel')}</button><button type="button" className="danger-button" disabled={busy} onClick={() => onRemove(row.id)}>{t('Confirm remove')}</button></div>
      : <div className="advance-shortcut-actions"><button type="button" className="secondary" disabled={busy} onClick={() => onEdit(kind,row)}><PencilLine size={14}/>{t('Edit')}</button><button type="button" className="secondary" disabled={busy} onClick={() => onRemove(row.id,false)}><Trash2 size={14}/>{t('Remove')}</button></div>)}
  </article>;
}

export default function AdvancePlaces({ t, user, plans = [], plansLoading = false, revision = 0, onPlanAhead, onAccount }) {
  const [rows,setRows] = useState([]);
  const [loading,setLoading] = useState(!!user);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [editor,setEditor] = useState(null);
  const [removeId,setRemoveId] = useState(null);
  const [refreshKey,refresh] = useState(0);
  const active = useRef(true);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  useEffect(() => {
    let current = true;
    setRows([]);setEditor(null);setRemoveId(null);setError('');
    if (!user) { setLoading(false); return; }
    setLoading(true);
    supabase.from(TABLE).select(COLUMNS).eq('owner_id',user.id).order('created_at',{ascending:false})
      .then(response => { if(current) setRows(unwrap(response)); })
      .catch(e => { if(current) setError(messageFor(e)); })
      .finally(() => { if(current) setLoading(false); });
    return () => { current = false; };
  }, [user?.id,revision,refreshKey]);
  function openEditor(kind,row) {
    if (busy || loading) return;
    setError('');setRemoveId(null);setEditor({kind,id:row?.id||null,placeId:row?.place_id||''});
  }
  async function saveShortcut(event) {
    event.preventDefault();
    if (!user || !editor || busy || !validShortcut(editor.kind,editor.placeId)) return;
    setBusy(true);setError('');
    try {
      const fields = {place_id:editor.placeId};
      const query = editor.id ? supabase.from(TABLE).update(fields).eq('id',editor.id).eq('owner_id',user.id) :
        supabase.from(TABLE).insert({owner_id:user.id,kind:editor.kind,...fields});
      const row = unwrap(await query.select(COLUMNS).single());
      if (active.current) { setRows(old => editor.id ? old.map(x => x.id === row.id ? row : x) : [row,...old]);setEditor(null); }
    } catch(e) { if(active.current) setError(messageFor(e)); }
    finally { if(active.current) setBusy(false); }
  }
  async function removeShortcut(id, confirmed = true) {
    if (!confirmed) { setRemoveId(id);setEditor(null);return; }
    if (!user || busy) return;
    setBusy(true);setError('');
    try {
      const removed = unwrap(await supabase.from(TABLE).delete().eq('id',id).eq('owner_id',user.id).select('id'));
      if (removed.length !== 1) throw Error('not_removed');
      if(active.current) {setRows(old=>old.filter(x=>x.id!==id));setRemoveId(null);}
    } catch(e) { if(active.current) setError(messageFor(e)); }
    finally { if(active.current) setBusy(false); }
  }
  const recent = recentDestinations(plans);
  const saved = (kind,row) => <PlaceShortcut key={row?.id||kind} kind={kind} row={row} t={t} busy={busy||loading} onOpen={onPlanAhead} onEdit={openEditor} onRemove={removeShortcut} removeId={removeId} onCancelRemove={()=>setRemoveId(null)}/>;
  return <section className="panel advance-places">
    <div className="advance-section-heading"><div><h2>{t('Saved places')}</h2><p>{t('Choose public meeting points near home, work or campus. Never enter a private home address.')}</p></div>{user && <button className="secondary" type="button" disabled={busy||loading} onClick={()=>refresh(v=>v+1)}>{t('Refresh')}</button>}</div>
    {error && <div role="status" className="notice error">{t(error)}</div>}
    {!user ? <div className="advance-guest"><Star size={20}/><p>{t('Sign in to save your own place shortcuts.')}</p><button className="secondary" type="button" onClick={onAccount}>{t('Go to account')}</button></div>
      : loading ? <p role="status">{t('Loading saved places…')}</p> : <>
      <div className="advance-shortcut-grid">{saved('home',rows.find(r=>r.kind==='home'))}{saved('work',rows.find(r=>r.kind==='work'))}{rows.filter(r=>r.kind==='custom').map(row=>saved('custom',row))}
      <button className="advance-add" type="button" disabled={busy} onClick={()=>openEditor('custom',null)}><Plus size={24}/><strong>{t('Add new place')}</strong></button></div>
      {editor && <form className="advance-editor" onSubmit={saveShortcut}>
        <div className="advance-section-heading"><h3>{t(editor.id?'Edit saved place':'Add saved place')} · {t(kindLabel(editor.kind))}</h3><button className="icon-button" type="button" disabled={busy} aria-label={t('Cancel')} onClick={()=>setEditor(null)}><X size={17}/></button></div>
        <label className="field"><span>{t('Public campus-area location')}</span><select value={editor.placeId} required disabled={busy} onChange={event=>setEditor({...editor,placeId:event.target.value})}><option value="">{t('Choose a public meeting point')}</option>{places.map(place=><option key={place.id} value={place.id}>{place.name} — {place.detail}</option>)}</select></label>
        <p className="fine-print">{t('Only the selected public-area shortcut is saved. Choose its actual map result when planning a road journey.')}</p>
        <button type="submit" className="primary" disabled={busy||!validShortcut(editor.kind,editor.placeId)}>{t(busy?'Saving…':'Save place')}</button>
      </form>}
    </>}
    <div className="advance-section-heading"><h3>{t('Suggested places')}</h3></div>
    <div className="advance-place-list">{suggestedIds.map(id=>shortcutPlace(id)).filter(Boolean).map(place=><button key={place.id} type="button" onClick={()=>onPlanAhead(publicPlaceQuery(place))}><MapPin size={19}/><span><strong>{place.name}</strong><small>{place.detail}</small></span><ArrowRight size={16}/></button>)}</div>
    {user && <><div className="advance-section-heading"><div><h3>{t('Recent destinations')}</h3><p>{t('From your saved road plans only.')}</p></div></div>
    {plansLoading?<p role="status">{t('Loading saved plans…')}</p>:recent.length?<div className="advance-place-list">{recent.map(label=><button type="button" key={label} onClick={()=>onPlanAhead(label)}><History size={19}/><span><strong>{label}</strong></span><ArrowRight size={16}/></button>)}</div>:<p className="fine-print">{t('No recent saved destinations yet.')}</p>}</>}
  </section>;
}
