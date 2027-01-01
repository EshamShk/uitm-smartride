import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowLeftRight, Bookmark, CalendarDays, CarFront, CheckCircle2, ChevronRight, CircleHelp, Clock3, GraduationCap, House, LogOut, MapPin, Menu, Moon, ShieldCheck, Car, Sun, UserRound, Users, Wallet, X, Star, PencilLine, Eye, EyeOff, Globe2, Trash2 } from 'lucide-react';
import { supabase, configured, studentDomain, validEmail, unwrap, redirectUrl } from './supabase.js';
import { campusPlaces, campusQuickPicks, isCampusStop, places } from './places.js';
import { computeTrip, getCampusFare } from './fare.js';
import LocationPicker from './LocationPicker.jsx';
import RoadPlanner, {RoadPlans} from './RoadPlanner.jsx';
import DemoRidePanel from './DemoRidePanel.jsx';
import AdvanceBooking from './AdvanceBooking.jsx';
import SavedPlaces from './SavedPlaces.jsx';
import DriverRegistration from './DriverRegistration.jsx';
import { demoRide, demoRideError, rideDemoEnabled } from './rideDemo.js';
import { getRideDemoRole, isRideDemoTab } from './rideDemoAccess.js';
import { favoriteIds, toggleFavorite, fieldsFromPlan } from './planner.js';
import { ms } from './i18n.js';

const Language = createContext(s=>s);
const readFavorites=()=>{try{return favoriteIds(JSON.parse(localStorage.getItem('smart-favorites')||'[]'))}catch{return []}};
const planColumns='id,pickup,destination,ride_type,passengers,estimate,departure,created_at';

const money = n => 'RM ' + Number(n).toFixed(2);
const placeName = id => campusPlaces.find(p => p.id === id)?.name || places.find(p => p.id === id)?.name || 'Unknown location';
const planningNav = [{ id:'home', label:'Explore', icon:House }, { id:'plans',label:'My plans',icon:Bookmark }];
const accountNav = [{ id:'profile',label:'Account',icon:UserRound }, { id:'help',label:'Help & safety',icon:ShieldCheck }];
const riderNav = { id:'advance', label:'Advance', icon:CalendarDays };
const driverNav = { id:'driver', label:'Driver', icon:Car };
const authMessage = error => ({
  invalid_credentials:'Email or password is incorrect.',
  email_not_confirmed:'Please verify your email using the link in your inbox, then sign in.',
  weak_password:'Choose a stronger password.',
  over_email_send_rate_limit:'Please wait before requesting another email.',
  over_request_rate_limit:'Please wait before trying again.',
  '42501':'Access denied. Check your email verification and database policies.',
})[error?.code] || 'Something went wrong. Please try again.';
async function signOut(){ unwrap(await supabase.auth.signOut({scope:'local'})); }

function SmartRideMark({className=''}){return <img className={'smartride-mark '+className} src={import.meta.env.BASE_URL+'smartride-mark.png'} alt="" width="46" height="46"/>;}
function Brand(){ const t=useContext(Language);return <div className="brand"><SmartRideMark className="brand-mark"/><div>Smart<span>Ride</span><small>{t('UiTM campus mobility')}</small></div></div>; }
function Field({label,children}){const t=useContext(Language);return <label className="field"><span>{t(label)}</span>{children}</label>}
function Notice({children,kind='info'}){const t=useContext(Language);return <div className={'notice '+kind} role="status">{typeof children==='string'?t(children):children}</div>}

function AccountPanel({user,profile,onProfile,onRefresh,loading,recovery,onRecoveryComplete}){
  const t=useContext(Language);const [reveal,setReveal]=useState(false);
  const [mode,setMode]=useState('signin'), [email,setEmail]=useState(''), [password,setPassword]=useState(''), [name,setName]=useState(''), [matric,setMatric]=useState('');
  const [busy,setBusy]=useState(false), [message,setMessage]=useState(''), [error,setError]=useState('');
  async function run(task){setBusy(true);setError('');setMessage('');try{await task()}catch(e){setError(authMessage(e))}finally{setBusy(false)}}
  async function submit(e){e.preventDefault(); const address=email.trim().toLowerCase();
    if(!validEmail(address)){setError('Use an approved university email address.');return}
    await run(async()=>{
      if(mode==='reset'){unwrap(await supabase.auth.resetPasswordForEmail(address,{redirectTo:redirectUrl()}));setMessage('If an account exists, check your inbox for a reset link.');return}
      if(mode==='register'){
        unwrap(await supabase.auth.signUp({email:address,password,options:{emailRedirectTo:redirectUrl()}}));
        setPassword('');setMode('signin');setMessage('Check your email for a verification link, then sign in.');
      } else {unwrap(await supabase.auth.signInWithPassword({email:address,password}));setPassword('')}
    })
  }
  async function resend(){
    const address=email.trim().toLowerCase();
    if(!validEmail(address)){setError('Use an approved university email address.');return}
    await run(async()=>{unwrap(await supabase.auth.resend({type:'signup',email:address,options:{emailRedirectTo:redirectUrl()}}));setMessage('If verification is pending, check your inbox.')})
  }
  if(!configured) return <section className="panel account-panel"><GraduationCap className="accent" size={36}/><h1>{t('Student accounts')}</h1><p>{t('Registration and sign-in will open when the Supabase project is connected.')}</p><Notice>{t('Account services are not configured. You can still explore the fare planner. No SmartRide account information is collected in this preview.')}</Notice></section>;
  if(loading) return <section className="panel"><p role="status">{t('Loading account…')}</p></section>;
  return <section className="panel account-panel">
    <div className="section-icon"><GraduationCap/></div>
    {error&&<Notice kind="error">{error}</Notice>}{message&&<Notice>{message}</Notice>}
    {recovery?<><h1>{t('Choose a new password')}</h1><p>{t('Enter a new SmartRide password.')}</p><form className="stack" onSubmit={e=>{e.preventDefault();run(async()=>{unwrap(await supabase.auth.updateUser({password}));setPassword('');await signOut();onRecoveryComplete();setMode('signin');setMessage('Password updated. Sign in with your new password.')})}}><Field label="New password"><input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={8} autoComplete="new-password"/></Field><button className="primary" disabled={busy}>{t('Update password')}</button></form><button className="text-button" onClick={()=>run(async()=>{await signOut();onRecoveryComplete()})}>{t('Cancel')}</button></>:!user?<><h1>{t(mode==='register'?'Create your account':mode==='reset'?'Reset password':'Welcome back')}</h1><p>{t('Use your approved university email. Never use your university portal password here.')}</p>
      <form onSubmit={submit} className="stack"><Field label="University email"><input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder={'you@'+studentDomain} autoComplete="email"/></Field>
      {mode!=='reset'&&<Field label="SmartRide password"><input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={mode==='register'?8:undefined} autoComplete={mode==='register'?'new-password':'current-password'}/></Field>}
      <button className="primary" disabled={busy}>{t(busy?'Please wait…':mode==='register'?'Create account':mode==='reset'?'Send reset email':'Sign in')}<ArrowRight size={18}/></button></form>
      <div className="account-links"><button onClick={()=>{setMode(mode==='register'?'signin':'register');setError('');setMessage('')}}>{t(mode==='register'?'Already registered? Sign in':'Create a student account')}</button><button onClick={()=>{setMode(mode==='reset'?'signin':'reset');setError('');setMessage('')}}>{t(mode==='reset'?'Back to sign in':'Forgot password?')}</button></div>
      {mode==='signin'&&<button className="text-button" disabled={busy} onClick={resend}>{t('Resend verification email')}</button>}
    </>:!validEmail(user.email||'')?<><h1>{t('University email required')}</h1><p>{t('This account does not use an approved email domain.')}</p><button className="secondary" onClick={()=>run(()=>signOut())}>{t('Sign out')}</button></>:!user.email_confirmed_at?<><h1>{t('Verify your email')}</h1><p>{t('Open your confirmation link, then return here and sign in again.')}</p><button className="secondary" onClick={()=>run(()=>signOut())}>{t('Sign out')}</button></>:!profile?<><h1>{t('Complete your profile')}</h1><p>{t('Your matric number is self-reported, not university-verified. Only enter your own details.')}</p><form className="stack" onSubmit={e=>{e.preventDefault();const n=name.trim(),m=matric.trim();if(n.length<2||!/^\d{6,12}$/.test(m)){setError('Enter a name and a 6–12 digit matric number.');return}run(async()=>{const data={name:n,matric:m};unwrap(await supabase.from('profiles').insert({id:user.id,...data}));onProfile(data)})}}><Field label="Full name"><input value={name} onChange={e=>setName(e.target.value)} required maxLength={80} autoComplete="name"/></Field><Field label="Matric number"><input value={matric} onChange={e=>setMatric(e.target.value)} required inputMode="numeric" maxLength={12} pattern="[0-9]{6,12}"/></Field><button className="primary" disabled={busy}>{t('Save profile')}</button></form><button className="text-button" onClick={()=>run(()=>signOut())}>{t('Sign out')}</button></>:<><div className="profile-heading"><div className="avatar-initial">{profile.name.trim().charAt(0).toUpperCase()}</div><div><p className="fine-print">{t('Private student profile')}</p><h1>{profile.name}</h1><p className="verified"><CheckCircle2 size={16}/> {t('Email verified')}</p></div></div>
    <div className="profile-private"><dl className="details"><dt>{t('University email')}</dt><dd>{reveal?user.email:'••••••@'+studentDomain}</dd><dt>{t('Matric number (self-reported)')}</dt><dd>{reveal?profile.matric:'••••••••••'}</dd></dl><button className="secondary" onClick={()=>setReveal(v=>!v)}>{reveal?<EyeOff size={17}/>:<Eye size={17}/>} {t(reveal?'Hide private details':'Show private details')}</button>{!reveal&&<p className="fine-print">{t('Details hidden for privacy.')}</p>}</div><button className="secondary" onClick={()=>run(()=>signOut())}><LogOut size={18}/>{t('Sign out')}</button></>}
  </section>
}

function RouteMap({pickup,destination,onDestination}){
  const t=useContext(Language);
  return <div className="map-card" aria-label={t("Schematic campus area, not a GPS map")}>
    <div className="map-grid"/><div className="map-neighborhood one">SEKSYEN 7</div><div className="map-neighborhood two">SEKSYEN 13</div><div className="map-neighborhood three">SHAH ALAM</div>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="map-route" aria-hidden="true"><path d={`M ${pickup.x} ${pickup.y} L ${pickup.x} ${destination?.y??pickup.y} L ${destination?.x??pickup.x} ${destination?.y??pickup.y}`} fill="none" stroke="#a78bfa" strokeWidth="1.5" strokeDasharray="2 1.5" vectorEffect="non-scaling-stroke"/></svg>
    {places.map(p=><button type="button" key={p.id} title={p.name} aria-label={t('Destination')+': '+p.name} className={'map-pin '+(p.id===pickup.id?'origin':p.id===destination?.id?'destination':'map-place')} style={{left:p.x+'%',top:p.y+'%'}} disabled={p.id===pickup.id} onClick={()=>onDestination(p.id)}><MapPin size={p.id===pickup.id||p.id===destination?.id?19:13}/></button>)}
    <div className="map-label"><MapPin size={14}/> {t("Schematic route · not navigation")}</div>
  </div>
}

function DestinationCard({p,favorites,onFavorite,onSelect}){
  const t=useContext(Language),starred=favorites.includes(p.id);
  return <div className="destination-card"><button type="button" className="destination-select" onClick={()=>onSelect(p.id)}><span className="destination-icon"><MapPin size={20}/></span><span><strong>{p.name}</strong><small>{p.detail}</small></span></button><button type="button" className={'mini-icon '+(starred?'starred':'')} title={t(starred?'Remove from favourites':'Add to favourites')} aria-label={t(starred?'Remove from favourites':'Add to favourites')+': '+p.name} aria-pressed={starred} onClick={()=>onFavorite(p.id)}><Star size={18} fill={starred?'currentColor':'none'}/></button></div>
}

export default function App(){
  const [lang,setLang]=useState(()=>localStorage.getItem('smart-language')==='ms'?'ms':'en');
  const t=s=>lang==='ms'?(ms[s]||s):s;
  const [favorites,setFavorites]=useState(readFavorites),[editingId,setEditingId]=useState(null),[confirmRemove,setConfirmRemove]=useState(null),[filter,setFilter]=useState('all');
  const [removing,setRemoving]=useState(false);
  const [plannerMode,setPlannerMode]=useState('road'),[roadEditing,setRoadEditing]=useState(null);
  const [campusOrder,setCampusOrder]=useState(null);
  const [campusOrdering,setCampusOrdering]=useState(false);
  const campusRequest=useRef(null);
  const [advanceIntent, setAdvanceIntent] = useState(false);
  const currentUser=useRef(null);
  const favorite=id=>setFavorites(old=>toggleFavorite(old,id));
  useEffect(()=>{localStorage.setItem('smart-language',lang);document.documentElement.lang=lang},[lang]);
  useEffect(()=>{localStorage.setItem('smart-favorites',JSON.stringify(favorites))},[favorites]);
  const [requestedTab,setTab]=useState('home'),[dark,setDark]=useState(()=>localStorage.getItem('smart-theme')==='dark'),[menu,setMenu]=useState(false);
  const [user,setUser]=useState(null),[recovery,setRecovery]=useState(false),[loading,setLoading]=useState(configured),[profile,setProfile]=useState(null),[profileLoading,setProfileLoading]=useState(false),[plans,setPlans]=useState([]),[revision,refresh]=useState(0);
  const [demoAccess, setDemoAccess] = useState(null);
  const [pickupId,setPickup]=useState(''),[destId,setDest]=useState(''),[shared,setShared]=useState(false),[pax,setPax]=useState(2),[when,setWhen]=useState(''),[status,setStatus]=useState(''),[saving,setSaving]=useState(false),[loadError,setLoadError]=useState('');
  useEffect(()=>{
    if(!configured)return;
    const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{
      const next=session?.user??null;
      const nextUserId=next?.id??null;
      if (currentUser.current!==nextUserId) {
        if(currentUser.current){setPickup('');setDest('');setShared(false);setPax(2);setWhen('');setPlannerMode('road')}
        setProfile(null);setPlans([]);setEditingId(null);setRoadEditing(null);setConfirmRemove(null);setFilter('all');setStatus('');
        campusRequest.current?.abort();
        setCampusOrdering(false);
        setDemoAccess(null);
        setAdvanceIntent(false);
        setTab(previous=>isRideDemoTab(previous)?'home':previous);
        currentUser.current=nextUserId;
      }
      setUser(next);setLoading(false);
      if(event==='PASSWORD_RECOVERY'){setRecovery(true);setTab('profile')}
      if(event==='SIGNED_OUT'){setRecovery(false);setProfile(null);setPlans([])}
    });
    return ()=>subscription.unsubscribe();
  },[]);
  const approved=!!user?.email_confirmed_at&&validEmail(user?.email||'')&&!recovery;
  const approvedUserId = approved ? user.id : null;
  useEffect(() => {
    if (!rideDemoEnabled || !approvedUserId) return;
    const controller = new AbortController();
    const isCurrentAccount = () => !controller.signal.aborted && currentUser.current === approvedUserId;
    demoRide('status', null, null, controller.signal).then(state => {
      if (isCurrentAccount()) setDemoAccess({ owner: approvedUserId, role: state?.role });
    }).catch(() => {
      if (isCurrentAccount()) setDemoAccess(null);
    });
    return () => controller.abort();
  }, [approvedUserId]);
  const demoRole = getRideDemoRole(rideDemoEnabled, approvedUserId, demoAccess);
  const demoRider = demoRole === 'rider';
  const demoNav = demoRider ? riderNav : demoRole === 'driver' ? driverNav : null;
  const nav = [...planningNav, ...(demoNav ? [demoNav] : []), ...accountNav];
  const tab = !demoNav && isRideDemoTab(requestedTab) ? 'home' : requestedTab;
  useEffect(()=>{
    setProfile(null);setPlans([]);setLoadError('');
    if(!approved){setProfileLoading(false);return}
    let active=true;setProfileLoading(true);
    Promise.all([
      supabase.from('profiles').select('name,matric').eq('id',user.id).maybeSingle(),
      supabase.from('journey_plans').select(planColumns).eq('owner_id',user.id).order('created_at',{ascending:false})
    ]).then(([p,j])=>{
      const profileData=unwrap(p),plansData=unwrap(j);
      if(active){setProfile(profileData);setPlans(plansData.map(x=>({...x,rideType:x.ride_type})))}
    }).catch(()=>{if(active)setLoadError('Could not load account or saved plans. Check the database configuration.')}).finally(()=>{if(active)setProfileLoading(false)});
    return()=>{active=false};
  },[user?.id,approved,revision]);
  useEffect(()=>{localStorage.setItem('smart-theme',dark?'dark':'light')},[dark]);
  const legacyPreset=plannerMode==='legacy'&&!!editingId;
  const locationOptions=legacyPreset?places:campusPlaces;
  const pickup=locationOptions.find(p=>p.id===pickupId),destination=locationOptions.find(p=>p.id===destId);
  const campusFare=getCampusFare(pickupId,destId);
  const valid=legacyPreset?!!(pickup&&destination&&pickupId!==destId):campusFare!==null;
  const legacyQuote=legacyPreset?computeTrip({pickup,destination:valid?destination:null,zones:places,baseFare:3,ratePerKm:1,rideType:shared?'shared':'private',sharedPax:pax}):null;
  const presetEstimate=legacyPreset?legacyQuote.finalFare:campusFare;
  const favouriteStops=locationOptions.filter(place=>favorites.includes(place.id));
  const destinationIsFavourite=destination&&favorites.includes(destination.id);
  const showPresetSaveFeedback=tab==='home'&&plannerMode!=='road';
  const go=id=>{if(id!=='home'||recovery)setAdvanceIntent(false);setTab(recovery?'profile':id);setMenu(false);setStatus('')};
  const activeNav = isRideDemoTab(tab) ? demoNav.id : tab;
  const openNav = id => { if (id === 'home') setAdvanceIntent(false); go(id === 'driver' ? 'demo' : id); };
  const selectDestination=id=>setDest(id);
  function resetPreset(){setPickup('');setDest('');setShared(false);setPax(2);setWhen('')}
  function openRoadPlanner(){
    setCampusOrder(null);
    if (legacyPreset) resetPreset();
    setPlannerMode('road');setEditingId(null);setStatus('');
  }
  function openCampusPresets(){
    setCampusOrder(null);
    if (legacyPreset) { resetPreset();setEditingId(null); }
    setPlannerMode('preset');setRoadEditing(null);setStatus('');
  }
  async function orderCampusRide(){
    if (!valid || !pickup || !destination || !demoRider || campusRequest.current) return;
    const owner=user?.id;
    const controller=new AbortController();
    campusRequest.current=controller;
    setCampusOrdering(true);setStatus('');
    try {
      const state=await demoRide('status',null,null,controller.signal);
      if (controller.signal.aborted) return;
      if (!['idle','completed','cancelled','expired'].includes(state.status)) {
        setStatus('You already have an active demo ride. Open Demo rides to check it.');
        return;
      }
      await demoRide('request',state.version,{
        kind:'campus',pickupId,destinationId:destId,travellers:shared?pax:1
      },controller.signal);
      if (!controller.signal.aborted && currentUser.current===owner) go('demo');
    } catch(error) {
      if (!controller.signal.aborted) setStatus(error?.code==='PT400'
        ? 'Campus ordering requires the latest demo database update. Contact the project setup person.'
        : demoRideError(error));
    } finally {
      if (campusRequest.current===controller) campusRequest.current=null;
      setCampusOrdering(false);
    }
  }
  function cancelPresetEditing(){
    resetPreset();setEditingId(null);setPlannerMode('preset');go('plans');
  }
  function startNew(mode){setCampusOrder(null);setPlannerMode('road');setRoadEditing(null);setEditingId(null);resetPreset();setAdvanceIntent(mode==='advance');go('home')}
  function editPlan(plan){setCampusOrder(null);setPlannerMode(isCampusStop(plan.pickup)?'preset':'legacy');setRoadEditing(null);const f=fieldsFromPlan(plan);setEditingId(plan.id);setPickup(f.pickup);setDest(f.destination);setShared(f.shared);setPax(f.shared?f.passengers:2);setWhen(f.departure);go('home')}
  function editRoad(plan){setCampusOrder(null);setEditingId(null);setRoadEditing(plan);setPlannerMode('road');go('home')}
  useEffect(()=>{if(tab==='home'&&(editingId||roadEditing||advanceIntent))document.getElementById('planner')?.scrollIntoView({behavior:'smooth'})},[tab,editingId,roadEditing,advanceIntent]);
  const visiblePlans=filter==='all'?plans:plans.filter(p=>p.rideType===filter);
  async function savePlan(){
    if(!approved||!profile){go('profile');return}if(!valid||saving)return;setSaving(true);setStatus('');
    const owner=user.id,editing=editingId;
    const fields={pickup:pickupId,destination:destId,ride_type:shared?'shared':'private',passengers:shared?pax:1,estimate:presetEstimate,departure:when};
    try{
      const query=editing?supabase.from('journey_plans').update(fields).eq('id',editing).eq('owner_id',owner):supabase.from('journey_plans').insert({owner_id:owner,...fields});
      const data=unwrap(await query.select(planColumns).single());
      if(currentUser.current!==owner)return;
      const entry={...data,rideType:data.ride_type};
      setPlans(old=>editing?old.map(p=>p.id===editing?entry:p):[entry,...old]);
      if (legacyPreset) { resetPreset();setPlannerMode('preset'); }
      setEditingId(null);setFilter('all');go('plans');setStatus(editing?'Journey plan updated. No ride has been booked.':'Journey plan saved. No ride has been booked.');
    }catch(e){
      if(currentUser.current!==owner)return;
      if (!legacyPreset&&e?.code==='23514'&&/journey_plans_(pickup|destination)_check/.test(e.message||'')) {
        setStatus('Apply migration 009 to save campus journeys.');
      } else {
        setStatus(editing&&(e?.code==='42501'||e?.code==='PGRST116')?'Editing is unavailable until the V2.2 database migration is applied.':authMessage(e));
      }
    }finally{setSaving(false)}
  }
  async function removePlan(id){
    if(!approved||removing)return;const owner=user.id;setRemoving(true);
    try{
      const data=unwrap(await supabase.from('journey_plans').delete().eq('id',id).eq('owner_id',owner).select('id'));
      if(currentUser.current!==owner)return;
      if(data.length!==1){setStatus('Plan was not removed. Refresh and retry.');return}
      setPlans(old=>old.filter(p=>p.id!==id));if(editingId===id)setEditingId(null);setConfirmRemove(null);setStatus('Plan removed.');
    }catch(e){if(currentUser.current===owner)setStatus(authMessage(e))}finally{setRemoving(false)}
  }
  return <Language.Provider value={t}><div className={'shell '+(dark?'dark':'')}>{menu&&<button className="menu-backdrop" aria-label={t('Cancel')} onClick={()=>setMenu(false)}/>}<aside className={menu?'sidebar open':'sidebar'}>
    <button className="icon-button close-menu" aria-label={t('Cancel')} onClick={()=>setMenu(false)}><X size={20}/></button><Brand/><nav>{nav.map(n=><button key={n.id} className={activeNav===n.id?'nav-item active':'nav-item'} aria-current={activeNav===n.id?'page':undefined} onClick={()=>openNav(n.id)}><n.icon size={20}/>{t(n.label)}{activeNav===n.id&&<ChevronRight size={15}/>}</button>)}</nav><div className="sidebar-bottom"><div className="campus-tag"><GraduationCap size={20}/> {t('Campus pilot')}</div><button className="nav-item" onClick={()=>setDark(!dark)}>{dark?<Sun size={19}/>:<Moon size={19}/>} {t(dark?'Light mode':'Dark mode')}</button></div></aside>
    <main className="workspace"><header className="topbar"><button className="icon-button mobile-menu" onClick={()=>setMenu(!menu)} aria-label={t('Toggle menu')}>{menu?<X/>:<Menu/>}</button><div className="header-location"><SmartRideMark className="header-mark"/><div><span className="eyebrow">UiTM SHAH ALAM</span><span className="header-title">{t(nav.find(n=>n.id===activeNav)?.label||'Explore')}</span></div></div><div className="header-actions"><button className="language-button" onClick={()=>setLang(v=>v==='ms'?'en':'ms')} aria-label={t('Language')} title={t('Language')}><Globe2 size={18}/>{lang==='ms'?'BM':'EN'}</button><button className="icon-button" aria-label={t('Help & safety')} onClick={()=>go('help')}><CircleHelp/></button><button className="account-button" onClick={()=>go('profile')}><UserRound size={19}/><span>{profile?.name?.split(' ')[0]||t('Sign in')}</span></button></div></header>
      <div className="content">
      {loadError&&<Notice kind="error">{loadError}</Notice>}{status&&!showPresetSaveFeedback&&<Notice>{status}</Notice>}
      {tab==='home'&&<>{!editingId&&!roadEditing&&<section className="hero">
        <div className="hero-copy">
          <div className="hero-kicker"><GraduationCap size={17}/> {t('Built around campus life')}</div>
          <h1>{t('Across campus? Let’s go.')}</h1>
          <p>{t('Plan a campus trip for RM3, or estimate your fare beyond campus.')}</p>
          <a href="#planner" className="hero-action">{t('Plan my trip')} <ArrowRight size={18}/></a>
        </div>
      </section>}
      <div className="section-head" id="planner"><div><h2>{t(editingId||roadEditing?'Edit journey plan':'Your next journey')}</h2>
        <p>{t(plannerMode==='road'?'Search public locations and estimate a road-based journey.':legacyPreset?'Edit your earlier saved journey.':'Pick your stops within UiTM Shah Alam’s main campus.')}</p>
      </div></div>
      <div className="planner-mode journey-mode" role="group" aria-label={t('Journey planner mode')}><button className={plannerMode==='road'?'selected':''} aria-pressed={plannerMode==='road'} onClick={openRoadPlanner}>{t('Road route')}</button><button className={plannerMode==='preset'?'selected':''} aria-pressed={plannerMode==='preset'} onClick={openCampusPresets}>{t('Campus presets')}</button></div>
      {plannerMode==='road'?<RoadPlanner key={(user?.id||'guest')+':'+(roadEditing?.id||'new')} t={t} user={user} approved={approved} profile={profile} editing={roadEditing} campusOrder={campusOrder} planAhead={advanceIntent&&demoRider} onAccount={()=>go('profile')} onDemoRequested={demoRider ? owner => { if (currentUser.current === owner) go('demo'); } : undefined} onAdvanceBooked={demoRider ? owner => { if (currentUser.current === owner) go('advance'); } : undefined} onSaved={owner=>{if(currentUser.current===owner){setRoadEditing(null);go('plans');setStatus('Journey plan saved. No ride has been booked.')}}} onCancel={()=>{setRoadEditing(null);go('plans')}}/>:<>
      <div className="planner-grid campus-grid">
        <section className="panel planner">
          <h2>{t(legacyPreset?'Earlier saved journey':'Campus trips for RM3')}</h2>
          <div className="location-fields">
            <LocationPicker label="Pickup" value={pickupId} onChange={setPickup} t={t} placeholder="Choose pickup" favorites={favorites} onFavorite={favorite} source={locationOptions} quickPicks={legacyPreset?[]:campusQuickPicks}/>
            <button className="swap" aria-label={t('Swap pickup and destination')} disabled={!pickup||!destination||saving} onClick={()=>{setPickup(destId);setDest(pickupId)}}><ArrowLeftRight size={18}/></button>
            <LocationPicker label="Destination" value={destId} onChange={selectDestination} t={t} placeholder="Choose destination" favorites={favorites} onFavorite={favorite} source={locationOptions} quickPicks={legacyPreset?[]:campusQuickPicks}/>
          </div>
          {pickup&&destination&&!valid&&<Notice kind="error">{t('Choose a different destination.')}</Notice>}
          <div className="ride-options">
            <button className={!shared?'ride-option selected':'ride-option'} aria-pressed={!shared} onClick={()=>setShared(false)}><CarFront/><strong>{t('Private')}</strong><small>{t('Individual trip')}</small></button>
            <button className={shared?'ride-option selected':'ride-option'} aria-pressed={shared} onClick={()=>setShared(true)}><Users/><strong>{t('Shared')}</strong><small>{t(legacyPreset?'Split estimate':'Travel together')}</small></button>
          </div>
          {shared&&<Field label={legacyPreset?'Travellers sharing the cost':'Travellers'}><select value={pax} onChange={e=>setPax(Number(e.target.value))}>{[2,3,4].map(n=><option key={n}>{n}</option>)}</select></Field>}
          <Field label="Departure (optional)"><input type="datetime-local" value={when} onChange={e=>setWhen(e.target.value)}/></Field>
          {editingId&&<button className="secondary" disabled={saving} onClick={cancelPresetEditing}>{t('Cancel editing')}</button>}
          {!legacyPreset&&<p className="fine-print">{t('Heading outside campus?')} <button type="button" className="text-button" onClick={openRoadPlanner}>{t('Use Road Route')}</button></p>}
        </section>
        <section className="panel planner campus-review">
          <h3>{t('Review your journey')}</h3>
          {legacyPreset&&pickup&&<RouteMap pickup={pickup} destination={valid?destination:null} onDestination={selectDestination}/>}
          <div className="route-summary">
            <div><MapPin size={19}/><span>{t('Pickup')}<strong>{pickup?.name||t('Choose pickup')}</strong></span></div>
            <div><MapPin size={19}/><span>{t('Destination')}<strong>{destination?.name||t('Choose destination')}</strong></span></div>
          </div>
          {destination&&<button type="button" className="secondary favorite-destination" onClick={()=>favorite(destination.id)}>
            <Star size={18} aria-hidden="true" fill={destinationIsFavourite?'currentColor':'none'}/>
            {t(destinationIsFavourite?'Remove destination from favourites':'Add destination to favourites')}
          </button>}
          {legacyPreset&&valid&&<p className="fine-print">{t('Illustrative distance:')} {legacyQuote.distanceKm} km</p>}
          <div className="fare"><div>
            <small>{t(legacyPreset?(shared?'Estimated per person':'Estimated trip fare'):'Fixed campus fare')}</small>
            <strong>{valid?money(presetEstimate):'—'}</strong>
          </div><Wallet size={25}/></div>
          {!legacyPreset&&<p className="fine-print">{t('RM3.00 total for any one-way campus journey.')}</p>}
          {!legacyPreset&&demoRider&&!editingId&&<><button type="button" className="primary" disabled={!valid||saving||campusOrdering} onClick={orderCampusRide}><CarFront size={18}/>{t(campusOrdering?'Requesting demo ride…':'Order now – RM3 (demo)')}</button><p className="fine-print">{t('Send these campus stops to your paired demo driver immediately.')}</p></>}
          <button className="primary" disabled={!valid||saving||campusOrdering} onClick={savePlan}>{t(saving?'Saving…':approved&&profile?(editingId?'Update journey plan':'Save to My plans'):'Sign in to save plan')}<ArrowRight size={18}/></button>
          {status&&<Notice kind="error">{status}</Notice>}
          <p className="fine-print">{t('Saving creates a private journey plan, not a booking or payment. No driver is requested.')}</p>
        </section>
      </div>
      <div className="section-head"><div><h2>{t('Favourite destinations')}</h2><p>{t('Favourites are stored on this browser only.')}</p></div></div>
      {favouriteStops.length===0?<div className="panel favorite-empty"><Star size={19} aria-hidden="true"/><p>{t('Choose a destination and use the star in Review your journey.')}</p></div>:<div className="destinations">{favouriteStops.map(p=><DestinationCard key={p.id} p={p} favorites={favorites} onFavorite={favorite} onSelect={id=>{setDest(id);document.getElementById('planner')?.scrollIntoView({behavior:'smooth'})}}/>)}</div>}
      </>}</>}
      {tab==='plans'&&<><div className="section-head plans-heading"><div><h1>{t('My journey plans')}</h1><p>{t('Your saved plans are private. They are not confirmed bookings.')}</p></div><div className="plan-actions">{approved&&profile&&<button className="secondary" onClick={()=>refresh(v=>v+1)}>{t('Refresh')}</button>}<button className="secondary" onClick={startNew}>{t('New plan')}</button></div></div>
      {loading||profileLoading?<section className="panel"><p role="status">{t('Loading saved plans…')}</p></section>:!approved||!profile?<section className="panel empty"><Bookmark size={38}/><h2>{t('Save your next journey')}</h2><p>{t('Sign in and complete your profile to save plans across devices.')}</p><button className="primary" onClick={()=>go('profile')}>{t('Go to account')}</button></section>:<>
      <RoadPlans key={user.id} t={t} user={user} revision={revision} onEdit={editRoad}/><div className="section-head"><h2>{t('Saved campus preset journeys')}</h2></div><div className="plan-stats">{[['Saved plans',plans.length],['Private plans',plans.filter(p=>p.rideType==='private').length],['Shared plans',plans.filter(p=>p.rideType==='shared').length]].map(([label,count])=><div className="panel stat-card" key={label}><span>{t(label)}</span><strong>{count}</strong></div>)}</div>
      {plans.length===0?<section className="panel empty"><CalendarDays size={40}/><h2>{t('Your next campus trip starts here.')}</h2><p>{t('Save a campus route to find it here later.')}</p><button className="primary" onClick={startNew}>{t('Explore routes')}</button></section>:<><div className="filter-row" aria-label={t('Filter plans')}>{[['all','All plans'],['private','Private'],['shared','Shared']].map(([value,label])=><button key={value} className={filter===value?'filter active':'filter'} aria-pressed={filter===value} onClick={()=>setFilter(value)}>{t(label)}</button>)}</div>
      {visiblePlans.length===0?<div className="panel"><p>{t('No plans match this filter.')}</p></div>:<div className="plan-list">{visiblePlans.map(p=><article className="panel plan" key={p.id}><div className="section-icon"><CarFront/></div><div><h3>{placeName(p.pickup)} → {placeName(p.destination)}</h3><p>{t(p.rideType==='shared'?'Shared':'Private')} · {money(p.estimate)} {t('illustrative estimate')}</p><p><Clock3 size={15} className="inline-icon"/> {p.departure?p.departure.replace('T',' '):t('Flexible departure')}</p></div>{confirmRemove===p.id?<div className="remove-confirm"><small>{t('Remove this saved plan?')}</small><div className="plan-actions"><button className="secondary" onClick={()=>setConfirmRemove(null)} disabled={removing}>{t('Cancel')}</button><button className="danger-button" disabled={removing} onClick={()=>removePlan(p.id)}>{t('Confirm remove')}</button></div></div>:<div className="plan-actions"><button className="secondary" onClick={()=>editPlan(p)}><PencilLine size={16}/>{t('Edit')}</button><button className="secondary" onClick={()=>setConfirmRemove(p.id)}><Trash2 size={16}/>{t('Remove')}</button></div>}</article>)}</div>}</>}
      </>}</>}
      {demoNav&&isRideDemoTab(tab)&&<div className="driver-workspace">
        <div className="planner-mode driver-mode" role="group" aria-label={t('Ride demo options')}>
          <button type="button" className={tab==='demo'?'selected':''} aria-pressed={tab==='demo'} onClick={()=>go('demo')}>{t('Demo rides')}</button>
          <button type="button" className={tab==='advance'?'selected':''} aria-pressed={tab==='advance'} onClick={()=>go('advance')}>{t('Advance')}</button>
        </div>
        {tab==='demo'
          ? <DemoRidePanel key={approvedUserId} t={t} user={approvedUserId} onExplore={()=>go('home')} onAccount={()=>go('profile')}/>
          : <AdvanceBooking key={approvedUserId} t={t} userId={approvedUserId} onPlan={()=>startNew('advance')} onAccount={()=>go('profile')}/>}
      </div>}
      {tab==='profile'&&<React.Fragment key={'account:'+(user?.id||'guest')}>
        <AccountPanel user={user} profile={profile} onProfile={data=>{if(currentUser.current===user?.id)setProfile(data)}} onRefresh={()=>refresh(v=>v+1)} recovery={recovery} onRecoveryComplete={()=>{setRecovery(false);setStatus('Password updated. Sign in again.')}} loading={loading||profileLoading}/>
        {approvedUserId&&profile&&!profileLoading&&<><DriverRegistration key={approvedUserId} owner={approvedUserId} t={t}/><SavedPlaces owner={approvedUserId} t={t}/></>}
      </React.Fragment>}
      {tab==='help'&&<><section className="panel help"><div className="section-icon"><ShieldCheck/></div><h1>{t('Help & safety')}</h1><h2>{t('Plan responsibly')}</h2><p>{t('SmartRide is a journey-planning pilot, not an on-demand transport service. Use established campus transportation services for actual trips.')}</p><h2>{t('Account privacy')}</h2><p>{t('Use your own email and matric number. Saved journeys belong to the account that created them. You can remove individual journey plans from My plans.')}</p><h2>{t('Need assistance?')}</h2><p>{t('Contact the project team through your university project channel. Do not send passwords or personal documents.')}</p><h2>{t('Emergency assistance')}</h2><p>{t('For urgent safety concerns, contact the relevant local emergency services or campus security directly.')}</p></section></>}
      <footer>{t('SmartRide · Campus mobility project')} <span>{t('Journey-planning pilot')}</span></footer></div>
      <nav className="bottom-nav">{nav.map(n=><button key={n.id} className={activeNav===n.id?'active':''} aria-current={activeNav===n.id?'page':undefined} onClick={()=>openNav(n.id)}><n.icon size={21}/><span>{t(n.label)}</span></button>)}</nav>
    </main></div></Language.Provider>
}
