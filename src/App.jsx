import React, { useEffect, useState } from 'react';
import { ArrowRight, ArrowLeftRight, Bookmark, CalendarDays, CarFront, CheckCircle2, ChevronRight, CircleHelp, Clock3, GraduationCap, House, LogOut, MapPin, Menu, Moon, ShieldCheck, Sun, UserRound, Users, Wallet, X } from 'lucide-react';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signOut, onAuthStateChanged, reload, getIdToken } from 'firebase/auth';
import { addDoc, collection, deleteDoc, doc, getDoc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, configured, studentDomain } from './firebase.js';
import { places } from './places.js';
import { computeTrip } from './fare.js';

const money = n => 'RM ' + n.toFixed(2);
const validEmail = value => value.trim().toLowerCase().endsWith('@' + studentDomain);
const placeName = id => places.find(p => p.id === id)?.name || 'Unknown location';
const nav = [{ id:'home', label:'Explore', icon:House }, { id:'plans',label:'My plans',icon:Bookmark }, { id:'profile',label:'Account',icon:UserRound }, { id:'help',label:'Help & safety',icon:ShieldCheck }];
const authMessage = error => ({
  'auth/invalid-credential':'Email or password is incorrect.',
  'auth/email-already-in-use':'That email already has an account. Sign in instead.',
  'auth/weak-password':'Choose a stronger password.',
  'auth/too-many-requests':'Please wait before trying again.',
  'auth/network-request-failed':'Check your connection and try again.',
  'permission-denied':'Access was denied. Check the account verification and database setup.',
})[error?.code] || 'Something went wrong. Please try again.';

function Brand(){ return <div className="brand"><span className="brand-icon"><CarFront size={25}/></span><div>Smart<span>Ride</span><small>UiTM campus mobility</small></div></div>; }
function Field({label,children}){return <label className="field"><span>{label}</span>{children}</label>}
function Notice({children,kind='info'}){return <div className={'notice '+kind} role="status">{children}</div>}

function AccountPanel({user,profile,onProfile,onRefresh,loading}){
  const [mode,setMode]=useState('signin'), [email,setEmail]=useState(''), [password,setPassword]=useState(''), [name,setName]=useState(''), [matric,setMatric]=useState('');
  const [busy,setBusy]=useState(false), [message,setMessage]=useState(''), [error,setError]=useState('');
  async function run(task){setBusy(true);setError('');setMessage('');try{await task()}catch(e){setError(authMessage(e))}finally{setBusy(false)}}
  async function submit(e){e.preventDefault(); const address=email.trim().toLowerCase();
    if(!validEmail(address)){setError('Use an approved university email address.');return}
    await run(async()=>{
      if(mode==='reset'){await sendPasswordResetEmail(auth,address);setMessage('If an account exists, check your inbox for a reset link.');return}
      if(mode==='register'){const result=await createUserWithEmailAndPassword(auth,address,password);setPassword('');await sendEmailVerification(result.user)}
      else {await signInWithEmailAndPassword(auth,address,password);setPassword('')}
    })
  }
  if(!configured) return <section className="panel account-panel"><GraduationCap className="accent" size={36}/><h1>Student accounts</h1><p>Registration and sign-in will open when the Firebase project is connected.</p><Notice>Account services are not configured. You can still explore the fare planner. No personal information is collected in this preview.</Notice></section>;
  if(loading) return <section className="panel"><p role="status">Loading account…</p></section>;
  return <section className="panel account-panel">
    <div className="section-icon"><GraduationCap/></div>
    {error&&<Notice kind="error">{error}</Notice>}{message&&<Notice>{message}</Notice>}
    {!user?<><h1>{mode==='register'?'Create your account':mode==='reset'?'Reset password':'Welcome back'}</h1><p>Use your approved university email. Never use your university portal password here.</p>
      <form onSubmit={submit} className="stack"><Field label="University email"><input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder={'you@'+studentDomain} autoComplete="email"/></Field>
      {mode!=='reset'&&<Field label="SmartRide password"><input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={mode==='register'?8:undefined} autoComplete={mode==='register'?'new-password':'current-password'}/></Field>}
      <button className="primary" disabled={busy}>{busy?'Please wait…':mode==='register'?'Create account':mode==='reset'?'Send reset email':'Sign in'}<ArrowRight size={18}/></button></form>
      <div className="account-links"><button onClick={()=>{setMode(mode==='register'?'signin':'register');setError('');setMessage('')}}>{mode==='register'?'Already registered? Sign in':'Create a student account'}</button><button onClick={()=>{setMode(mode==='reset'?'signin':'reset');setError('');setMessage('')}}>{mode==='reset'?'Back to sign in':'Forgot password?'}</button></div>
    </>:!validEmail(user.email||'')?<><h1>University email required</h1><p>This account does not use an approved email domain.</p><button className="secondary" onClick={()=>run(()=>signOut(auth))}>Sign out</button></>:!user.emailVerified?<><h1>Verify your email</h1><p>Open the verification link sent to {user.email}, then return here.</p><div className="stack"><button className="primary" disabled={busy} onClick={()=>run(async()=>{await reload(user);await getIdToken(user,true);onRefresh();if(!user.emailVerified)setMessage('Not verified yet. Please check your inbox.')})}>I have verified my email</button><button className="secondary" disabled={busy} onClick={()=>run(async()=>{await sendEmailVerification(user);setMessage('Verification email sent.')})}>Resend email</button><button className="text-button" onClick={()=>run(()=>signOut(auth))}>Sign out</button></div></>:!profile?<><h1>Complete your profile</h1><p>Your matric number is self-reported, not university-verified. Only enter your own details.</p><form className="stack" onSubmit={e=>{e.preventDefault();const n=name.trim(),m=matric.trim();if(n.length<2||!/^\d{6,12}$/.test(m)){setError('Enter a name and a 6–12 digit matric number.');return}run(async()=>{const data={name:n,matric:m};await setDoc(doc(db,'users',user.uid),data);onProfile(data)})}}><Field label="Full name"><input value={name} onChange={e=>setName(e.target.value)} required maxLength={80} autoComplete="name"/></Field><Field label="Matric number"><input value={matric} onChange={e=>setMatric(e.target.value)} required inputMode="numeric" maxLength={12} pattern="[0-9]{6,12}"/></Field><button className="primary" disabled={busy}>Save profile</button></form><button className="text-button" onClick={()=>run(()=>signOut(auth))}>Sign out</button></>:<><h1>{profile.name}</h1><p><CheckCircle2 size={16} className="inline-icon"/> Email verified</p><dl className="details"><dt>University email</dt><dd>{user.email}</dd><dt>Matric number (self-reported)</dt><dd>{profile.matric}</dd></dl><button className="secondary" onClick={()=>run(()=>signOut(auth))}><LogOut size={18}/>Sign out</button></>}
  </section>
}

function RouteMap({pickup,destination}){
  return <div className="map-card" aria-label="Schematic campus area, not a GPS map">
    <div className="map-grid"/><div className="map-neighborhood one">SEKSYEN 7</div><div className="map-neighborhood two">SEKSYEN 13</div><div className="map-neighborhood three">SHAH ALAM</div>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="map-route" aria-hidden="true"><path d={`M ${pickup.x} ${pickup.y} L ${pickup.x} ${destination?.y??pickup.y} L ${destination?.x??pickup.x} ${destination?.y??pickup.y}`} fill="none" stroke="#a78bfa" strokeWidth="1.5" strokeDasharray="2 1.5" vectorEffect="non-scaling-stroke"/></svg>
    <span className="map-pin origin" style={{left:pickup.x+'%',top:pickup.y+'%'}}><MapPin size={19}/></span>{destination&&<span className="map-pin destination" style={{left:destination.x+'%',top:destination.y+'%'}}><MapPin size={19}/></span>}
    <div className="map-label"><MapPin size={14}/> Schematic route · not navigation</div>
  </div>
}

export default function App(){
  const [tab,setTab]=useState('home'),[dark,setDark]=useState(()=>localStorage.getItem('smart-theme')==='dark'),[menu,setMenu]=useState(false);
  const [user,setUser]=useState(null),[loading,setLoading]=useState(configured),[profile,setProfile]=useState(null),[profileLoading,setProfileLoading]=useState(false),[plans,setPlans]=useState([]),[revision,refresh]=useState(0);
  const [pickupId,setPickup]=useState('uitm'),[destId,setDest]=useState(''),[shared,setShared]=useState(false),[pax,setPax]=useState(2),[when,setWhen]=useState(''),[status,setStatus]=useState(''),[saving,setSaving]=useState(false),[loadError,setLoadError]=useState('');
  useEffect(()=>{if(!configured)return;return onAuthStateChanged(auth,u=>{setUser(u);setProfile(null);setPlans([]);setLoading(false);refresh(v=>v+1)})},[]);
  const approved=!!user?.emailVerified&&validEmail(user?.email||'');
  useEffect(()=>{setProfile(null);setPlans([]);setLoadError('');if(!approved)return;let active=true;setProfileLoading(true);
    getDoc(doc(db,'users',user.uid)).then(s=>{if(active)setProfile(s.exists()?s.data():null)}).catch(()=>{if(active)setLoadError('Could not load your account. Check the database configuration.')}).finally(()=>{if(active)setProfileLoading(false)});
    const stop=onSnapshot(collection(db,'users',user.uid,'plans'),s=>{if(active)setPlans(s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0)))},()=>{if(active)setLoadError('Could not load saved plans. Check the database configuration.')});
    return()=>{active=false;stop()}
  },[user?.uid,approved,revision]);
  useEffect(()=>{localStorage.setItem('smart-theme',dark?'dark':'light')},[dark]);
  const pickup=places.find(p=>p.id===pickupId),destination=places.find(p=>p.id===destId),valid=!!destination&&pickupId!==destId;
  const quote=computeTrip({pickup,destination:valid?destination:null,zones:places,baseFare:3,ratePerKm:1,rideType:shared?'shared':'private',sharedPax:pax});
  const go=id=>{setTab(id);setMenu(false);setStatus('')};
  async function savePlan(){if(!approved||!profile){go('profile');return}if(!valid||saving)return;setSaving(true);setStatus('');try{await addDoc(collection(db,'users',user.uid,'plans'),{pickup:pickupId,destination:destId,rideType:shared?'shared':'private',passengers:shared?pax:1,estimate:quote.finalFare,departure:when,createdAt:serverTimestamp()});go('plans');setStatus('Journey plan saved. No ride has been booked.')}catch(e){setStatus(authMessage(e))}finally{setSaving(false)}}
  async function removePlan(id){try{await deleteDoc(doc(db,'users',user.uid,'plans',id));setStatus('Plan removed.')}catch(e){setStatus(authMessage(e))}}
  return <div className={'shell '+(dark?'dark':'')}><aside className={menu?'sidebar open':'sidebar'}><Brand/><nav>{nav.map(n=><button key={n.id} className={tab===n.id?'nav-item active':'nav-item'} onClick={()=>go(n.id)}><n.icon size={20}/>{n.label}{tab===n.id&&<ChevronRight size={15}/>}</button>)}</nav><div className="sidebar-bottom"><div className="campus-tag"><GraduationCap size={20}/> Campus pilot</div><button className="nav-item" onClick={()=>setDark(!dark)}>{dark?<Sun size={19}/>:<Moon size={19}/>} {dark?'Light mode':'Dark mode'}</button></div></aside>
    <main className="workspace"><header className="topbar"><button className="icon-button mobile-menu" onClick={()=>setMenu(!menu)} aria-label="Toggle menu">{menu?<X/>:<Menu/>}</button><div><span className="eyebrow">UiTM SHAH ALAM</span><span className="header-title">{nav.find(n=>n.id===tab)?.label}</span></div><div className="header-actions"><button className="icon-button" aria-label="Help and safety" onClick={()=>go('help')}><CircleHelp/></button><button className="account-button" onClick={()=>go('profile')}><UserRound size={19}/><span>{profile?.name?.split(' ')[0]||'Sign in'}</span></button></div></header>
      <div className="content">
      {loadError&&<Notice kind="error">{loadError}</Notice>}{status&&<Notice>{status}</Notice>}
      {tab==='home'&&<><section className="hero"><div><div className="hero-kicker"><GraduationCap size={17}/> Built around campus life</div><h1>Where are we<br/>going today?</h1><p>Plan university journeys, compare fares and keep your next trip organized.</p><a href="#planner" className="hero-action">Plan your journey <ArrowRight size={18}/></a></div><div className="hero-art" aria-hidden="true"><div className="orbit orbit-a"/><div className="orbit orbit-b"/><div className="art-pin"><MapPin size={46}/></div><div className="art-car"><CarFront size={66}/></div></div></section>
      <div className="section-head" id="planner"><div><h2>Your next journey</h2><p>Compare an illustrative fare before you travel.</p></div><span className="small-tag">Planner</span></div>
      <div className="planner-grid"><section className="panel planner"><div className="location-fields"><Field label="Pickup"><select value={pickupId} onChange={e=>setPickup(e.target.value)}>{places.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field><button className="swap" aria-label="Swap pickup and destination" disabled={!destId} onClick={()=>{setPickup(destId);setDest(pickupId)}}><ArrowLeftRight size={18}/></button><Field label="Destination"><select value={destId} onChange={e=>setDest(e.target.value)}><option value="">Choose destination</option>{places.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field></div>{destination&&!valid&&<Notice kind="error">Choose a different destination.</Notice>}
      <div className="ride-options"><button className={!shared?'ride-option selected':'ride-option'} onClick={()=>setShared(false)}><CarFront/><strong>Private</strong><small>Individual trip</small></button><button className={shared?'ride-option selected':'ride-option'} onClick={()=>setShared(true)}><Users/><strong>Shared</strong><small>Split estimate</small></button></div>
      {shared&&<Field label="Travellers sharing the cost"><select value={pax} onChange={e=>setPax(Number(e.target.value))}>{[2,3,4].map(n=><option key={n}>{n}</option>)}</select></Field>}
      <Field label="Departure (optional)"><input type="datetime-local" value={when} onChange={e=>setWhen(e.target.value)}/></Field>
      <div className="fare"><div><small>Estimated {shared?'per person':'trip fare'}</small><strong>{valid?money(quote.finalFare):'—'}</strong></div><Wallet size={25}/></div><button className="primary" disabled={!valid||saving} onClick={savePlan}>{saving?'Saving…':approved&&profile?'Save journey plan':'Sign in to save plan'}<ArrowRight size={18}/></button><p className="fine-print">Estimates use sample campus fare rates, not real quotes. No ride is dispatched or paid for.</p></section>
      <section className="panel map-panel"><div className="section-head"><h3>Campus route preview</h3><span className="small-tag">Shah Alam</span></div><RouteMap pickup={pickup} destination={valid?destination:null}/><div className="route-summary"><div><MapPin size={19}/><span>From<strong>{pickup.name}</strong></span></div><div><MapPin size={19}/><span>To<strong>{valid?destination.name:'Select destination'}</strong></span></div></div>{valid&&<p className="fine-print">Illustrative distance: {quote.distanceKm} km</p>}</section></div>
      <div className="section-head"><div><h2>Quick destinations</h2><p>Popular locations around campus.</p></div></div><div className="destinations">{places.slice(1,5).map(p=><button key={p.id} onClick={()=>{setDest(p.id);document.getElementById('planner')?.scrollIntoView({behavior:'smooth'})}}><span className="destination-icon"><MapPin size={20}/></span><span><strong>{p.name}</strong><small>{p.detail}</small></span><ChevronRight size={16}/></button>)}</div></>}
      {tab==='plans'&&<><div className="section-head"><div><h1>My journey plans</h1><p>Your saved plans are private. They are not confirmed bookings.</p></div><button className="secondary" onClick={()=>go('home')}>New plan</button></div>{!approved||!profile?<section className="panel empty"><Bookmark size={38}/><h2>Save your next journey</h2><p>Sign in and complete your profile to save plans across devices.</p><button className="primary" onClick={()=>go('profile')}>Go to account</button></section>:plans.length===0?<section className="panel empty"><CalendarDays size={40}/><h2>No journey plans yet</h2><p>Plan a route and save it here.</p><button className="primary" onClick={()=>go('home')}>Explore routes</button></section>:<div className="plan-list">{plans.map(p=><article className="panel plan" key={p.id}><div className="section-icon"><CarFront/></div><div><h3>{placeName(p.pickup)} → {placeName(p.destination)}</h3><p>{p.rideType} · {money(p.estimate)} illustrative estimate</p><p><Clock3 size={15} className="inline-icon"/> {p.departure?p.departure.replace('T',' '):'Flexible departure'}</p></div><button className="secondary" onClick={()=>removePlan(p.id)}>Remove</button></article>)}</div>}</>}
      {tab==='profile'&&<AccountPanel key={user?.uid||'guest'} user={user} profile={profile} onProfile={setProfile} onRefresh={()=>refresh(v=>v+1)} loading={loading||profileLoading}/>}
      {tab==='help'&&<><section className="panel help"><div className="section-icon"><ShieldCheck/></div><h1>Help & safety</h1><h2>Plan responsibly</h2><p>SmartRide is a journey-planning pilot, not an on-demand transport service. Use established campus transportation services for actual trips.</p><h2>Account privacy</h2><p>Use your own email and matric number. Saved journeys belong to the account that created them. You can remove individual journey plans from My plans.</p><h2>Need assistance?</h2><p>Contact the project team through your university project channel. Do not send passwords or personal documents.</p><h2>Emergency assistance</h2><p>For urgent safety concerns, contact the relevant local emergency services or campus security directly.</p></section></>}
      <footer>SmartRide · Campus mobility project <span>Journey-planning pilot</span></footer></div>
      <nav className="bottom-nav">{nav.map(n=><button key={n.id} className={tab===n.id?'active':''} onClick={()=>go(n.id)}><n.icon size={21}/><span>{n.label}</span></button>)}</nav>
    </main></div>
}
