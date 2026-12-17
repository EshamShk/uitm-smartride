import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowLeftRight,
  Bookmark,
  CalendarDays,
  CarFront,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  Clock3,
  Crosshair,
  GraduationCap,
  House,
  LocateFixed,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Navigation,
  Search,
  ShieldCheck,
  Sun,
  UserRound,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  supabase,
  configured,
  studentDomain,
  validEmail,
  unwrap,
  redirectUrl,
} from './supabase.js';
import { places } from './places.js';
import SmartRideMap from './components/SmartRideMap.jsx';
import {
  STUDENT_ZONES,
  QUICK_PRESETS,
  SEARCH_SHORTCUTS,
  calculateFallbackRoadKm,
  findStudentZone,
  buildWazeUrl,
} from './lib/zones.js';

const money = (n) => 'RM ' + Number(n).toFixed(2);
const placeName = (id) =>
  places.find((p) => p.id === id)?.name ||
  STUDENT_ZONES.find((z) => z.id === id)?.name ||
  'Unknown location';

const DB_ZONE_IDS = new Set([
  'uitm',
  'sek2',
  'sek7',
  'icity',
  'sek6',
  'sek13',
  'sek9',
  'sek14',
  'aeon',
  'ktm',
]);

const nav = [
  { id: 'home', label: 'Explore', icon: House },
  { id: 'plans', label: 'My plans', icon: Bookmark },
  { id: 'profile', label: 'Account', icon: UserRound },
  { id: 'help', label: 'Help & safety', icon: ShieldCheck },
];

const authMessage = (error) =>
  ({
    invalid_credentials: 'Email or password is incorrect.',
    email_not_confirmed:
      'Please verify your email using the link in your inbox, then sign in.',
    weak_password: 'Choose a stronger password.',
    over_email_send_rate_limit: 'Please wait before requesting another email.',
    over_request_rate_limit: 'Please wait before trying again.',
    '42501': 'Access denied. Check your email verification and database policies.',
  })[error?.code] || 'Something went wrong. Please try again.';

async function signOut() {
  unwrap(await supabase.auth.signOut({ scope: 'local' }));
}

function parsePhotonFeature(feature) {
  const [lng, lat] = feature.geometry.coordinates;
  const p = feature.properties || {};
  const primary =
    p.name ||
    [p.housenumber, p.street].filter(Boolean).join(' ') ||
    p.district ||
    p.city ||
    'Pinned Location';
  const context = [p.street !== primary ? p.street : null, p.district, p.city]
    .filter(Boolean)
    .slice(0, 2)
    .join(', ');
  return {
    id: `ph-${p.osm_id || `${lat}-${lng}`}`,
    name: context ? `${primary}, ${context}` : primary,
    short: primary.slice(0, 24),
    lat,
    lng,
  };
}

function Brand() {
  return (
    <div className="brand">
      <span className="brand-icon">
        <CarFront size={25} />
      </span>
      <div>
        Smart<span>Ride</span>
        <small>UiTM campus mobility</small>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function Notice({ children, kind = 'info' }) {
  return (
    <div className={'notice ' + kind} role="status">
      {children}
    </div>
  );
}

function LocationSearchInput({
  label,
  value,
  placeholder,
  onSelect,
  zoneTag,
  dark,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [remoteResults, setRemoteResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('pointerdown', handleOutside);
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (!open || q.length < 2) {
      setRemoteResults([]);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      setSearching(true);
      const url = `https://photon.komoot.io/api?q=${encodeURIComponent(q)}&lat=3.0715&lon=101.5055&zoom=13&limit=6&lang=en&bbox=101.35,2.95,101.72,3.22`;
      fetch(url, { signal: controller.signal })
        .then((res) => res.json())
        .then((data) => {
          const features = Array.isArray(data?.features) ? data.features : [];
          setRemoteResults(features.map(parsePhotonFeature));
        })
        .catch(() => {})
        .finally(() => {
          if (!controller.signal.aborted) setSearching(false);
        });
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  const filteredShortcuts = SEARCH_SHORTCUTS.filter((p) => {
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return (
      p.name.toLowerCase().includes(needle) ||
      p.short.toLowerCase().includes(needle)
    );
  }).slice(0, 6);

  const surfaceBg = dark ? '#1f1635' : '#ffffff';
  const surfaceText = dark ? '#f8fafc' : '#0f172a';
  const borderColor = dark ? '#3b2d5c' : '#cbd5e1';
  const mutedText = dark ? '#a78bfa' : '#64748b';

  const pick = (place) => {
    onSelect(place);
    setQuery('');
    setRemoteResults([]);
    setOpen(false);
  };

  return (
    <div ref={boxRef} className="field" style={{ position: 'relative' }}>
      <span
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '6px',
        }}
      >
        <span>{label}</span>
        {zoneTag && (
          <span
            style={{
              fontSize: '10px',
              fontWeight: 700,
              padding: '1px 7px',
              borderRadius: '999px',
              background: zoneTag.fixedFare ? '#fef08a' : '#d1fae5',
              color: zoneTag.fixedFare ? '#3b0764' : '#065f46',
            }}
          >
            {zoneTag.short}
          </span>
        )}
      </span>

      <div style={{ position: 'relative' }}>
        <input
          type="text"
          value={open ? query : value?.name || ''}
          onFocus={() => {
            setOpen(true);
            setQuery('');
          }}
          onChange={(e) => {
            setOpen(true);
            setQuery(e.target.value);
          }}
          placeholder={open ? 'Type building, condo, cafe, or road…' : placeholder}
          style={{ paddingRight: '34px' }}
        />
        <Search
          size={15}
          style={{
            position: 'absolute',
            right: '11px',
            top: '50%',
            transform: 'translateY(-50%)',
            opacity: 0.55,
            pointerEvents: 'none',
          }}
        />
      </div>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            zIndex: 40,
            marginTop: '4px',
            maxHeight: '260px',
            overflowY: 'auto',
            borderRadius: '12px',
            border: `1px solid ${borderColor}`,
            background: surfaceBg,
            color: surfaceText,
            boxShadow: '0 10px 25px rgba(0,0,0,0.18)',
            padding: '6px',
          }}
        >
          {searching && (
            <div style={{ fontSize: '11px', color: mutedText, padding: '6px 8px' }}>
              Searching Shah Alam map…
            </div>
          )}

          {remoteResults.length > 0 && (
            <div style={{ marginBottom: '4px' }}>
              <div
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: mutedText,
                  padding: '4px 8px',
                }}
              >
                Map results
              </div>
              {remoteResults.map((place) => {
                const z = findStudentZone(place, STUDENT_ZONES);
                return (
                  <button
                    key={place.id}
                    type="button"
                    onClick={() => pick(place)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      textAlign: 'left',
                      padding: '8px',
                      borderRadius: '8px',
                      border: 'none',
                      background: 'transparent',
                      color: surfaceText,
                      cursor: 'pointer',
                    }}
                  >
                    <span style={{ minWidth: 0 }}>
                      <span
                        style={{
                          display: 'block',
                          fontSize: '12px',
                          fontWeight: 700,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {place.short}
                      </span>
                      <span
                        style={{
                          display: 'block',
                          fontSize: '10px',
                          color: mutedText,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {place.name}
                      </span>
                    </span>
                    {z?.fixedFare ? (
                      <span
                        style={{
                          fontSize: '9px',
                          fontWeight: 800,
                          background: '#fef08a',
                          color: '#3b0764',
                          padding: '2px 6px',
                          borderRadius: '999px',
                          flexShrink: 0,
                        }}
                      >
                        RM{z.fixedFare.toFixed(0)} Zone
                      </span>
                    ) : z?.id === 'uitm' ? (
                      <span
                        style={{
                          fontSize: '9px',
                          fontWeight: 700,
                          background: '#d1fae5',
                          color: '#065f46',
                          padding: '2px 6px',
                          borderRadius: '999px',
                          flexShrink: 0,
                        }}
                      >
                        Campus
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}

          <div
            style={{
              fontSize: '10px',
              fontWeight: 700,
              textTransform: 'uppercase',
              color: mutedText,
              padding: '4px 8px',
            }}
          >
            Campus &amp; zone shortcuts
          </div>
          {filteredShortcuts.map((place) => {
            const z = findStudentZone(place, STUDENT_ZONES);
            return (
              <button
                key={place.id}
                type="button"
                onClick={() => pick(place)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  textAlign: 'left',
                  padding: '8px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'transparent',
                  color: surfaceText,
                  cursor: 'pointer',
                }}
              >
                <span style={{ minWidth: 0 }}>
                  <span
                    style={{
                      display: 'block',
                      fontSize: '12px',
                      fontWeight: 600,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {place.name}
                  </span>
                  <span style={{ fontSize: '10px', color: mutedText }}>
                    {z?.fixedFare
                      ? `${z.short} flat rate · RM${z.fixedFare.toFixed(2)}`
                      : z?.id === 'uitm'
                        ? 'UiTM Campus'
                        : 'Road distance fare'}
                  </span>
                </span>
                <ChevronRight size={14} style={{ flexShrink: 0, opacity: 0.45 }} />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function AccountPanel({
  user,
  profile,
  onProfile,
  onRefresh,
  loading,
  recovery,
  onRecoveryComplete,
}) {
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [matric, setMatric] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function run(task) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await task();
    } catch (e) {
      setError(authMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    const address = email.trim().toLowerCase();
    if (!validEmail(address)) {
      setError('Use an approved university email address.');
      return;
    }
    await run(async () => {
      if (mode === 'reset') {
        unwrap(
          await supabase.auth.resetPasswordForEmail(address, {
            redirectTo: redirectUrl(),
          })
        );
        setMessage('If an account exists, check your inbox for a reset link.');
        return;
      }
      if (mode === 'register') {
        unwrap(
          await supabase.auth.signUp({
            email: address,
            password,
            options: { emailRedirectTo: redirectUrl() },
          })
        );
        setPassword('');
        setMode('signin');
        setMessage('Check your email for a verification link, then sign in.');
      } else {
        unwrap(
          await supabase.auth.signInWithPassword({ email: address, password })
        );
        setPassword('');
      }
    });
  }

  async function resend() {
    const address = email.trim().toLowerCase();
    if (!validEmail(address)) {
      setError('Use an approved university email address.');
      return;
    }
    await run(async () => {
      unwrap(
        await supabase.auth.resend({
          type: 'signup',
          email: address,
          options: { emailRedirectTo: redirectUrl() },
        })
      );
      setMessage('If verification is pending, check your inbox.');
    });
  }

  if (!configured)
    return (
      <section className="panel account-panel">
        <GraduationCap className="accent" size={36} />
        <h1>Student accounts</h1>
        <p>
          Registration and sign-in will open when the Supabase project is
          connected.
        </p>
        <Notice>
          Account services are not configured. You can still explore the fare
          planner. No personal information is collected in this preview.
        </Notice>
      </section>
    );

  if (loading)
    return (
      <section className="panel">
        <p role="status">Loading account…</p>
      </section>
    );

  return (
    <section className="panel account-panel">
      <div className="section-icon">
        <GraduationCap />
      </div>
      {error && <Notice kind="error">{error}</Notice>}
      {message && <Notice>{message}</Notice>}
      {recovery ? (
        <>
          <h1>Choose a new password</h1>
          <p>Enter a new SmartRide password.</p>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                unwrap(await supabase.auth.updateUser({ password }));
                setPassword('');
                await signOut();
                onRecoveryComplete();
                setMode('signin');
                setMessage('Password updated. Sign in with your new password.');
              });
            }}
          >
            <Field label="New password">
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                autoComplete="new-password"
              />
            </Field>
            <button className="primary" disabled={busy}>
              Update password
            </button>
          </form>
          <button
            className="text-button"
            onClick={() =>
              run(async () => {
                await signOut();
                onRecoveryComplete();
              })
            }
          >
            Cancel
          </button>
        </>
      ) : !user ? (
        <>
          <h1>
            {mode === 'register'
              ? 'Create your account'
              : mode === 'reset'
                ? 'Reset password'
                : 'Welcome back'}
          </h1>
          <p>
            Use your approved university email. Never use your university portal
            password here.
          </p>
          <form onSubmit={submit} className="stack">
            <Field label="University email">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder={'you@' + studentDomain}
                autoComplete="email"
              />
            </Field>
            {mode !== 'reset' && (
              <Field label="SmartRide password">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={mode === 'register' ? 8 : undefined}
                  autoComplete={
                    mode === 'register' ? 'new-password' : 'current-password'
                  }
                />
              </Field>
            )}
            <button className="primary" disabled={busy}>
              {busy
                ? 'Please wait…'
                : mode === 'register'
                  ? 'Create account'
                  : mode === 'reset'
                    ? 'Send reset email'
                    : 'Sign in'}
              <ArrowRight size={18} />
            </button>
          </form>
          <div className="account-links">
            <button
              onClick={() => {
                setMode(mode === 'register' ? 'signin' : 'register');
                setError('');
                setMessage('');
              }}
            >
              {mode === 'register'
                ? 'Already registered? Sign in'
                : 'Create a student account'}
            </button>
            <button
              onClick={() => {
                setMode(mode === 'reset' ? 'signin' : 'reset');
                setError('');
                setMessage('');
              }}
            >
              {mode === 'reset' ? 'Back to sign in' : 'Forgot password?'}
            </button>
          </div>
          {mode === 'signin' && (
            <button className="text-button" disabled={busy} onClick={resend}>
              Resend verification email
            </button>
          )}
        </>
      ) : !validEmail(user.email || '') ? (
        <>
          <h1>University email required</h1>
          <p>This account does not use an approved email domain.</p>
          <button className="secondary" onClick={() => run(() => signOut())}>
            Sign out
          </button>
        </>
      ) : !user.email_confirmed_at ? (
        <>
          <h1>Verify your email</h1>
          <p>Open your confirmation link, then return here and sign in again.</p>
          <button className="secondary" onClick={() => run(() => signOut())}>
            Sign out
          </button>
        </>
      ) : !profile ? (
        <>
          <h1>Complete your profile</h1>
          <p>
            Your matric number is self-reported, not university-verified. Only
            enter your own details.
          </p>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              const n = name.trim();
              const m = matric.trim();
              if (n.length < 2 || !/^\d{6,12}$/.test(m)) {
                setError('Enter a name and a 6–12 digit matric number.');
                return;
              }
              run(async () => {
                const data = { name: n, matric: m };
                unwrap(
                  await supabase.from('profiles').insert({ id: user.id, ...data })
                );
                onProfile(data);
              });
            }}
          >
            <Field label="Full name">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                maxLength={80}
                autoComplete="name"
              />
            </Field>
            <Field label="Matric number">
              <input
                value={matric}
                onChange={(e) => setMatric(e.target.value)}
                required
                inputMode="numeric"
                maxLength={12}
                pattern="[0-9]{6,12}"
              />
            </Field>
            <button className="primary" disabled={busy}>
              Save profile
            </button>
          </form>
          <button className="text-button" onClick={() => run(() => signOut())}>
            Sign out
          </button>
        </>
      ) : (
        <>
          <h1>{profile.name}</h1>
          <p>
            <CheckCircle2 size={16} className="inline-icon" /> Email verified
          </p>
          <dl className="details">
            <dt>University email</dt>
            <dd>{user.email}</dd>
            <dt>Matric number (self-reported)</dt>
            <dd>{profile.matric}</dd>
          </dl>
          <button className="secondary" onClick={() => run(() => signOut())}>
            <LogOut size={18} />
            Sign out
          </button>
        </>
      )}
    </section>
  );
}

export default function App() {
  const [tab, setTab] = useState('home');
  const [dark, setDark] = useState(() => localStorage.getItem('smart-theme') === 'dark');
  const [menu, setMenu] = useState(false);
  const [user, setUser] = useState(null);
  const [recovery, setRecovery] = useState(false);
  const [loading, setLoading] = useState(configured);
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [plans, setPlans] = useState([]);
  const [revision, refresh] = useState(0);

  // Live map, pin-drop, and geofenced routing state
  const [pickup, setPickup] = useState(STUDENT_ZONES[0]); // UiTM Main Gate
  const [destination, setDestination] = useState(null);
  const [routeGeoJson, setRouteGeoJson] = useState(null);
  const [roadKm, setRoadKm] = useState(null);
  const [roadMin, setRoadMin] = useState(null);
  const [isRouting, setIsRouting] = useState(false);

  const [pinMode, setPinMode] = useState(null); // 'pickup' | 'destination' | null
  const [pinDraft, setPinDraft] = useState(null);
  const [isResolvingPin, setIsResolvingPin] = useState(false);
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const pinReqRef = useRef(0);

  const [shared, setShared] = useState(false);
  const [pax, setPax] = useState(2);
  const [when, setWhen] = useState('');
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (!configured) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
      if (event === 'PASSWORD_RECOVERY') {
        setRecovery(true);
        setTab('profile');
      }
      if (event === 'SIGNED_OUT') {
        setRecovery(false);
        setProfile(null);
        setPlans([]);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const approved =
    !!user?.email_confirmed_at && validEmail(user?.email || '') && !recovery;

  useEffect(() => {
    setProfile(null);
    setPlans([]);
    setLoadError('');
    if (!approved) {
      setProfileLoading(false);
      return;
    }
    let active = true;
    setProfileLoading(true);
    Promise.all([
      supabase.from('profiles').select('name,matric').eq('id', user.id).maybeSingle(),
      supabase
        .from('journey_plans')
        .select('id,pickup,destination,ride_type,passengers,estimate,departure,created_at')
        .eq('owner_id', user.id)
        .order('created_at', { ascending: false }),
    ])
      .then(([p, j]) => {
        const profileData = unwrap(p);
        const plansData = unwrap(j);
        if (active) {
          setProfile(profileData);
          setPlans(plansData.map((x) => ({ ...x, rideType: x.ride_type })));
        }
      })
      .catch(() => {
        if (active)
          setLoadError(
            'Could not load account or saved plans. Check the database configuration.'
          );
      })
      .finally(() => {
        if (active) setProfileLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.id, approved, revision]);

  useEffect(() => {
    localStorage.setItem('smart-theme', dark ? 'dark' : 'light');
  }, [dark]);

  const valid =
    !!pickup &&
    !!destination &&
    (pickup.id !== destination.id ||
      Math.hypot(pickup.lat - destination.lat, pickup.lng - destination.lng) > 0.0005);

  // OSRM live road route
  useEffect(() => {
    if (!valid) {
      setRouteGeoJson(null);
      setRoadKm(null);
      setRoadMin(null);
      setIsRouting(false);
      return;
    }

    const controller = new AbortController();
    setIsRouting(true);

    fetch(
      `https://router.project-osrm.org/route/v1/driving/${pickup.lng},${pickup.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson`,
      { signal: controller.signal }
    )
      .then((res) => res.json())
      .then((data) => {
        if (data.code === 'Ok' && data.routes?.[0]) {
          const r = data.routes[0];
          setRouteGeoJson(r.geometry);
          setRoadKm(Math.max(0.8, Number((r.distance / 1000).toFixed(1))));
          setRoadMin(Math.max(2, Math.round(r.duration / 60)));
        } else {
          throw new Error('No route found');
        }
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        const fallbackKm = calculateFallbackRoadKm(pickup, destination);
        setRouteGeoJson({
          type: 'LineString',
          coordinates: [
            [pickup.lng, pickup.lat],
            [destination.lng, destination.lat],
          ],
        });
        setRoadKm(fallbackKm);
        setRoadMin(Math.max(3, Math.round(fallbackKm * 2.2)));
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsRouting(false);
      });

    return () => controller.abort();
  }, [valid, pickup?.lat, pickup?.lng, destination?.lat, destination?.lng]);

  // Reverse-geocode dragged center pin via Photon
  const handlePinCenterChange = useCallback(async (lat, lng) => {
    const reqId = ++pinReqRef.current;
    setIsResolvingPin(true);
    const fallback = {
      id: `pin-${Date.now()}`,
      name: `Pinned (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      short: 'Pinned Spot',
      lat,
      lng,
    };
    setPinDraft(fallback);
    try {
      const res = await fetch(
        `https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&lang=en`
      );
      const data = await res.json();
      if (reqId === pinReqRef.current && data?.features?.length) {
        setPinDraft(parsePhotonFeature(data.features[0]));
      }
    } catch {
      // Keep coordinate label if offline
    } finally {
      if (reqId === pinReqRef.current) setIsResolvingPin(false);
    }
  }, []);

  const enterPinMode = (mode) => {
    setPinMode(mode);
    setPinDraft(mode === 'pickup' ? pickup : destination || pickup);
  };

  const confirmCenterPin = () => {
    if (pinMode && pinDraft) {
      if (pinMode === 'pickup') setPickup(pinDraft);
      else setDestination(pinDraft);
    }
    setPinMode(null);
    setPinDraft(null);
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setStatus('GPS is unavailable on this browser.');
      return;
    }
    setIsLocatingGps(true);
    setStatus('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const gpsLoc = {
          id: `gps-${Date.now()}`,
          name: `My GPS (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`,
          short: 'My GPS',
          lat: latitude,
          lng: longitude,
        };
        setPickup(gpsLoc);
        setIsLocatingGps(false);
        try {
          const res = await fetch(
            `https://photon.komoot.io/reverse?lat=${latitude}&lon=${longitude}&lang=en`
          );
          const data = await res.json();
          if (data?.features?.length) {
            setPickup(parsePhotonFeature(data.features[0]));
          }
        } catch {
          // Keep coordinate label
        }
      },
      () => {
        setIsLocatingGps(false);
        setStatus('Enable Location permission to use your GPS pickup.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // Geofenced student-zone pricing + road distance fallback
  const pickupZone = findStudentZone(pickup, STUDENT_ZONES);
  const destZone = findStudentZone(destination, STUDENT_ZONES);
  const baseFare = 3;
  const ratePerKm = 1;

  const quote = (() => {
    if (!valid) {
      return {
        distanceKm: 0,
        durationMin: 0,
        baseTotal: 0,
        finalFare: 0,
        isFixed: false,
        zoneLabel: null,
      };
    }
    const dist = roadKm ?? calculateFallbackRoadKm(pickup, destination);
    const dur = roadMin ?? Math.max(3, Math.round(dist * 2.2));
    let baseTotal;
    let isFixed;
    let zoneLabel;

    if (pickupZone?.id === 'uitm' && destZone?.id === 'uitm') {
      baseTotal = baseFare;
      isFixed = true;
      zoneLabel = 'Intra-Campus Flat Rate';
    } else if (pickupZone?.id === 'uitm' && destZone?.fixedFare !== null) {
      baseTotal = destZone.fixedFare;
      isFixed = true;
      zoneLabel = `${destZone.short} Student Zone`;
    } else if (destZone?.id === 'uitm' && pickupZone?.fixedFare !== null) {
      baseTotal = pickupZone.fixedFare;
      isFixed = true;
      zoneLabel = `${pickupZone.short} Student Zone`;
    } else {
      baseTotal = Number((baseFare + dist * ratePerKm).toFixed(2));
      isFixed = false;
      zoneLabel = `Road route · ${dist} km`;
    }

    const finalFare = shared
      ? Number((baseTotal / pax).toFixed(2))
      : baseTotal;

    return { distanceKm: dist, durationMin: dur, baseTotal, finalFare, isFixed, zoneLabel };
  })();

  const go = (id) => {
    setTab(recovery ? 'profile' : id);
    setMenu(false);
    setStatus('');
  };

  async function savePlan() {
    if (!approved || !profile) {
      go('profile');
      return;
    }
    if (!valid || saving) return;

    if (!DB_ZONE_IDS.has(pickup.id) || !DB_ZONE_IDS.has(destination.id)) {
      setStatus(
        'Custom pinned spots can be routed and priced live here, while saving to Supabase currently accepts preset zone IDs only until schema.sql is updated.'
      );
      return;
    }

    setSaving(true);
    setStatus('');
    try {
      const data = unwrap(
        await supabase
          .from('journey_plans')
          .insert({
            owner_id: user.id,
            pickup: pickup.id,
            destination: destination.id,
            ride_type: shared ? 'shared' : 'private',
            passengers: shared ? pax : 1,
            estimate: quote.finalFare,
            departure: when,
          })
          .select(
            'id,pickup,destination,ride_type,passengers,estimate,departure,created_at'
          )
          .single()
      );
      setPlans((old) => [{ ...data, rideType: data.ride_type }, ...old]);
      go('plans');
      setStatus('Journey plan saved. No ride has been booked.');
    } catch (e) {
      setStatus(authMessage(e));
    } finally {
      setSaving(false);
    }
  }

  async function removePlan(id) {
    try {
      const data = unwrap(
        await supabase
          .from('journey_plans')
          .delete()
          .eq('id', id)
          .eq('owner_id', user.id)
          .select('id')
      );
      if (data.length !== 1) {
        setStatus('Plan was not removed. Refresh and retry.');
        return;
      }
      setPlans((old) => old.filter((p) => p.id !== id));
      setStatus('Plan removed.');
    } catch (e) {
      setStatus(authMessage(e));
    }
  }

  const quickStops = places
    .slice(1, 5)
    .map((p) => {
      const zoneMatch = STUDENT_ZONES.find((z) => z.id === p.id);
      return zoneMatch ? { ...zoneMatch, detail: p.detail } : null;
    })
    .filter(Boolean);

  return (
    <div className={'shell ' + (dark ? 'dark' : '')}>
      <aside className={menu ? 'sidebar open' : 'sidebar'}>
        <Brand />
        <nav>
          {nav.map((n) => (
            <button
              key={n.id}
              className={tab === n.id ? 'nav-item active' : 'nav-item'}
              onClick={() => go(n.id)}
            >
              <n.icon size={20} />
              {n.label}
              {tab === n.id && <ChevronRight size={15} />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="campus-tag">
            <GraduationCap size={20} /> Campus pilot
          </div>
          <button className="nav-item" onClick={() => setDark(!dark)}>
            {dark ? <Sun size={19} /> : <Moon size={19} />}{' '}
            {dark ? 'Light mode' : 'Dark mode'}
          </button>
        </div>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <button
            className="icon-button mobile-menu"
            onClick={() => setMenu(!menu)}
            aria-label="Toggle menu"
          >
            {menu ? <X /> : <Menu />}
          </button>
          <div>
            <span className="eyebrow">UiTM SHAH ALAM</span>
            <span className="header-title">
              {nav.find((n) => n.id === tab)?.label}
            </span>
          </div>
          <div className="header-actions">
            <button
              className="icon-button"
              aria-label="Help and safety"
              onClick={() => go('help')}
            >
              <CircleHelp />
            </button>
            <button className="account-button" onClick={() => go('profile')}>
              <UserRound size={19} />
              <span>{profile?.name?.split(' ')[0] || 'Sign in'}</span>
            </button>
          </div>
        </header>

        <div className="content">
          {loadError && <Notice kind="error">{loadError}</Notice>}
          {status && <Notice>{status}</Notice>}

          {tab === 'home' && (
            <>
              <section className="hero">
                <div>
                  <div className="hero-kicker">
                    <GraduationCap size={17} /> Built around campus life
                  </div>
                  <h1>
                    Where are we
                    <br />
                    going today?
                  </h1>
                  <p>
                    Search or pin anywhere in Shah Alam—student flat rates apply
                    automatically inside campus zones.
                  </p>
                  <a href="#planner" className="hero-action">
                    Plan your journey <ArrowRight size={18} />
                  </a>
                </div>
                <div className="hero-art" aria-hidden="true">
                  <div className="orbit orbit-a" />
                  <div className="orbit orbit-b" />
                  <div className="art-pin">
                    <MapPin size={46} />
                  </div>
                  <div className="art-car">
                    <CarFront size={66} />
                  </div>
                </div>
              </section>

              <div className="section-head" id="planner">
                <div>
                  <h2>Your next journey</h2>
                  <p>Live road routing with UiTM student zone pricing.</p>
                </div>
                <span className="small-tag">Live map</span>
              </div>

              <div className="planner-grid">
                <section className="panel planner">
                  <div className="location-fields">
                    <LocationSearchInput
                      label="Pickup"
                      value={pickup}
                      placeholder="Set pickup location"
                      onSelect={setPickup}
                      zoneTag={pickupZone}
                      dark={dark}
                    />
                    <button
                      type="button"
                      className="swap"
                      aria-label="Swap pickup and destination"
                      disabled={!destination}
                      onClick={() => {
                        const prevPickup = pickup;
                        setPickup(destination);
                        setDestination(prevPickup);
                      }}
                    >
                      <ArrowLeftRight size={18} />
                    </button>
                    <LocationSearchInput
                      label="Destination"
                      value={destination}
                      placeholder="Search any building, condo, or mall"
                      onSelect={setDestination}
                      zoneTag={destZone}
                      dark={dark}
                    />
                  </div>

                  {/* GPS & Pin Controls */}
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                    <button
                      type="button"
                      className="secondary"
                      onClick={handleUseGps}
                      style={{ flex: '1 1 auto', justifyContent: 'center', fontSize: '12px', padding: '8px 10px' }}
                    >
                      <LocateFixed size={14} />
                      {isLocatingGps ? 'Locating…' : 'Use GPS'}
                    </button>
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => enterPinMode('pickup')}
                      style={{ flex: '1 1 auto', justifyContent: 'center', fontSize: '12px', padding: '8px 10px' }}
                    >
                      <Crosshair size={14} />
                      Pin pickup
                    </button>
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => enterPinMode('destination')}
                      style={{ flex: '1 1 auto', justifyContent: 'center', fontSize: '12px', padding: '8px 10px' }}
                    >
                      <MapPin size={14} />
                      Pin drop-off
                    </button>
                  </div>

                  {/* Quick-tap campus shortcuts */}
                  <div
                    style={{
                      display: 'flex',
                      gap: '6px',
                      overflowX: 'auto',
                      paddingBottom: '6px',
                      marginBottom: '6px',
                    }}
                  >
                    {QUICK_PRESETS.map((chip) => {
                      const z = findStudentZone(chip, STUDENT_ZONES);
                      const active = destination?.id === chip.id;
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          onClick={() => setDestination(chip)}
                          style={{
                            padding: '5px 10px',
                            borderRadius: '999px',
                            fontSize: '11px',
                            fontWeight: 700,
                            whiteSpace: 'nowrap',
                            flexShrink: 0,
                            cursor: 'pointer',
                            border: active
                              ? '1px solid #3B0764'
                              : dark
                                ? '1px solid #3b2d5c'
                                : '1px solid #cbd5e1',
                            background: active
                              ? '#3B0764'
                              : dark
                                ? '#1f1635'
                                : '#ffffff',
                            color: active
                              ? '#FACC15'
                              : dark
                                ? '#e2e8f0'
                                : '#334155',
                          }}
                        >
                          {chip.short}
                          {z?.fixedFare ? ` · RM${z.fixedFare.toFixed(0)}` : ''}
                        </button>
                      );
                    })}
                  </div>

                  {destination && !valid && (
                    <Notice kind="error">Choose a different destination.</Notice>
                  )}

                  <div className="ride-options">
                    <button
                      type="button"
                      className={!shared ? 'ride-option selected' : 'ride-option'}
                      onClick={() => setShared(false)}
                    >
                      <CarFront />
                      <strong>Private</strong>
                      <small>Individual trip</small>
                    </button>
                    <button
                      type="button"
                      className={shared ? 'ride-option selected' : 'ride-option'}
                      onClick={() => setShared(true)}
                    >
                      <Users />
                      <strong>Shared</strong>
                      <small>Split estimate</small>
                    </button>
                  </div>

                  {shared && (
                    <Field label="Travellers sharing the cost">
                      <select
                        value={pax}
                        onChange={(e) => setPax(Number(e.target.value))}
                      >
                        {[2, 3, 4].map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                      </select>
                    </Field>
                  )}

                  <Field label="Departure (optional)">
                    <input
                      type="datetime-local"
                      value={when}
                      onChange={(e) => setWhen(e.target.value)}
                    />
                  </Field>

                  <div className="fare">
                    <div>
                      <small>
                        Estimated {shared ? 'per person' : 'trip fare'}
                        {valid && quote.zoneLabel
                          ? ` · ${quote.zoneLabel}`
                          : ''}
                      </small>
                      <strong>{valid ? money(quote.finalFare) : '—'}</strong>
                    </div>
                    <Wallet size={25} />
                  </div>

                  <button
                    type="button"
                    className="primary"
                    disabled={!valid || saving}
                    onClick={savePlan}
                  >
                    {saving
                      ? 'Saving…'
                      : approved && profile
                        ? 'Save journey plan'
                        : 'Sign in to save plan'}
                    <ArrowRight size={18} />
                  </button>
                  <p className="fine-print">
                    Flat student rates apply inside UiTM campus &amp; Shah Alam
                    student zones; outside trips use RM 3.00 + RM 1.00/km.
                  </p>
                </section>

                <section className="panel map-panel">
                  <div className="section-head">
                    <h3>Campus route preview</h3>
                    <span className="small-tag">
                      {isRouting
                        ? 'Routing…'
                        : valid
                          ? `${quote.distanceKm} km · ~${quote.durationMin} min`
                          : 'Shah Alam'}
                    </span>
                  </div>

                  <SmartRideMap
                    zones={STUDENT_ZONES}
                    pickup={pickup}
                    destination={valid ? destination : null}
                    routeGeoJson={valid ? routeGeoJson : null}
                    pinMode={pinMode}
                    onPinCenterChange={handlePinCenterChange}
                  />

                  {pinMode && (
                    <div
                      style={{
                        marginTop: '10px',
                        padding: '10px 12px',
                        borderRadius: '12px',
                        border: dark ? '1px solid #3b2d5c' : '1px solid #cbd5e1',
                        background: dark ? '#1f1635' : '#f8fafc',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                      }}
                    >
                      <div style={{ fontSize: '12px', fontWeight: 700 }}>
                        {isResolvingPin
                          ? 'Resolving street name…'
                          : pinDraft?.name || 'Drag map under pin'}
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => {
                            setPinMode(null);
                            setPinDraft(null);
                          }}
                          style={{ flex: 1, justifyContent: 'center' }}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="primary"
                          onClick={confirmCenterPin}
                          style={{ flex: 2, justifyContent: 'center' }}
                        >
                          Confirm {pinMode === 'pickup' ? 'pickup' : 'drop-off'}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="route-summary">
                    <div>
                      <MapPin size={19} />
                      <span>
                        From<strong>{pickup.name}</strong>
                      </span>
                    </div>
                    <div>
                      <MapPin size={19} />
                      <span>
                        To
                        <strong>
                          {valid ? destination.name : 'Select destination'}
                        </strong>
                      </span>
                    </div>
                  </div>

                  {valid && (
                    <a
                      href={buildWazeUrl(destination.lat, destination.lng)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="secondary"
                      style={{
                        marginTop: '10px',
                        width: '100%',
                        justifyContent: 'center',
                        textDecoration: 'none',
                        background: '#0ea5e9',
                        color: '#ffffff',
                        border: 'none',
                      }}
                    >
                      <Navigation size={15} />
                      Navigate destination in Waze
                    </a>
                  )}
                </section>
              </div>

              <div className="section-head">
                <div>
                  <h2>Quick destinations</h2>
                  <p>Popular locations around campus.</p>
                </div>
              </div>
              <div className="destinations">
                {quickStops.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setDestination(p);
                      document
                        .getElementById('planner')
                        ?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    <span className="destination-icon">
                      <MapPin size={20} />
                    </span>
                    <span>
                      <strong>{p.name}</strong>
                      <small>{p.detail}</small>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                ))}
              </div>
            </>
          )}

          {tab === 'plans' && (
            <>
              <div className="section-head">
                <div>
                  <h1>My journey plans</h1>
                  <p>Your saved plans are private. They are not confirmed bookings.</p>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {approved && profile && (
                    <button
                      className="secondary"
                      onClick={() => refresh((v) => v + 1)}
                    >
                      Refresh
                    </button>
                  )}
                  <button className="secondary" onClick={() => go('home')}>
                    New plan
                  </button>
                </div>
              </div>
              {!approved || !profile ? (
                <section className="panel empty">
                  <Bookmark size={38} />
                  <h2>Save your next journey</h2>
                  <p>
                    Sign in and complete your profile to save plans across
                    devices.
                  </p>
                  <button className="primary" onClick={() => go('profile')}>
                    Go to account
                  </button>
                </section>
              ) : plans.length === 0 ? (
                <section className="panel empty">
                  <CalendarDays size={40} />
                  <h2>No journey plans yet</h2>
                  <p>Plan a route and save it here.</p>
                  <button className="primary" onClick={() => go('home')}>
                    Explore routes
                  </button>
                </section>
              ) : (
                <div className="plan-list">
                  {plans.map((p) => (
                    <article className="panel plan" key={p.id}>
                      <div className="section-icon">
                        <CarFront />
                      </div>
                      <div>
                        <h3>
                          {placeName(p.pickup)} → {placeName(p.destination)}
                        </h3>
                        <p>
                          {p.rideType} · {money(p.estimate)} illustrative estimate
                        </p>
                        <p>
                          <Clock3 size={15} className="inline-icon" />{' '}
                          {p.departure
                            ? p.departure.replace('T', ' ')
                            : 'Flexible departure'}
                        </p>
                      </div>
                      <button
                        className="secondary"
                        onClick={() => removePlan(p.id)}
                      >
                        Remove
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'profile' && (
            <AccountPanel
              key={user?.id || 'guest'}
              user={user}
              profile={profile}
              onProfile={setProfile}
              onRefresh={() => refresh((v) => v + 1)}
              recovery={recovery}
              onRecoveryComplete={() => {
                setRecovery(false);
                setStatus('Password updated. Sign in again.');
              }}
              loading={loading || profileLoading}
            />
          )}

          {tab === 'help' && (
            <section className="panel help">
              <div className="section-icon">
                <ShieldCheck />
              </div>
              <h1>Help &amp; safety</h1>
              <h2>Plan responsibly</h2>
              <p>
                SmartRide is a journey-planning pilot, not an on-demand
                transport service. Use established campus transportation
                services for actual trips.
              </p>
              <h2>Account privacy</h2>
              <p>
                Use your own email and matric number. Saved journeys belong to
                the account that created them. You can remove individual journey
                plans from My plans.
              </p>
              <h2>Need assistance?</h2>
              <p>
                Contact the project team through your university project
                channel. Do not send passwords or personal documents.
              </p>
              <h2>Emergency assistance</h2>
              <p>
                For urgent safety concerns, contact the relevant local emergency
                services or campus security directly.
              </p>
            </section>
          )}

          <footer>
            SmartRide · Campus mobility project{' '}
            <span>Journey-planning pilot</span>
          </footer>
        </div>

        <nav className="bottom-nav">
          {nav.map((n) => (
            <button
              key={n.id}
              className={tab === n.id ? 'active' : ''}
              onClick={() => go(n.id)}
            >
              <n.icon size={21} />
              <span>{n.label}</span>
            </button>
          ))}
        </nav>
      </main>
    </div>
  );
}