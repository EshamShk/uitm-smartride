import React, { useState, useEffect, useRef } from 'react';
import {
  MapPin, Navigation, Car, Users, ShieldCheck, Clock, CreditCard, Wallet,
  Building2, Star, Phone, Share2, AlertTriangle, CheckCircle2, XCircle,
  Search, ChevronRight, ArrowLeft, User, History, Home, LayoutDashboard,
  DollarSign, Sliders, Plus, Edit3, Power, Sparkles, Lock, LogOut,
  Crosshair, Map as MapIcon, Compass, Play, Square, CheckSquare, FileText,
  ChevronDown, Eye, EyeOff, Bell
} from 'lucide-react';

// --- INITIAL SAMPLE DATA & SHAH ALAM LOCATIONS ---
const INITIAL_ZONES = [
  { id: 'uitm', name: 'UiTM Shah Alam (Main Gate / Kolej Perindu)', short: 'UiTM Campus', type: 'campus', x: 38, y: 52, fixedFare: null, distanceKm: 0 },
  { id: 'sek2', name: 'Seksyen 2 (Medan Selera / Kolej Melati)', short: 'Seksyen 2', type: 'fixed', x: 54, y: 40, fixedFare: 4.00, distanceKm: 2.1 },
  { id: 'sek7', name: 'Seksyen 7 (Komersial / Jakel / Hospital)', short: 'Seksyen 7', type: 'fixed', x: 24, y: 42, fixedFare: 5.00, distanceKm: 3.4 },
  { id: 'icity', name: 'i-City Central Mall & Theme Park', short: 'i-City', type: 'fixed', x: 14, y: 30, fixedFare: 6.00, distanceKm: 4.5 },
  { id: 'sek6', name: 'Seksyen 6 (Pasar Moden / Residential)', short: 'Seksyen 6', type: 'fixed', x: 48, y: 28, fixedFare: 4.00, distanceKm: 2.4 },
  { id: 'sek13', name: 'Seksyen 13 (Stadium / MSU / Giant)', short: 'Seksyen 13', type: 'fixed', x: 82, y: 36, fixedFare: 7.00, distanceKm: 6.2 },
  { id: 'sek9', name: 'Seksyen 9 (Plaza Masalam / Concorde)', short: 'Seksyen 9', type: 'fixed', x: 66, y: 44, fixedFare: 6.00, distanceKm: 4.8 },
  { id: 'sek14', name: 'Seksyen 14 (SACC Mall / PKNS / Avisena)', short: 'Seksyen 14', type: 'fixed', x: 64, y: 60, fixedFare: 8.00, distanceKm: 5.5 },
  { id: 'aeon', name: 'AEON Mall Shah Alam', short: 'AEON Mall', type: 'distance', x: 86, y: 48, fixedFare: null, distanceKm: 7.4 },
  { id: 'ktm', name: 'KTM Komuter Shah Alam (Seksyen 19)', short: 'KTM Shah Alam', type: 'distance', x: 74, y: 82, fixedFare: null, distanceKm: 8.2 },
];

const EXTRA_SHAH_ALAM_PLACES = [
  { id: 'p1', name: 'Kolej Mawar, UiTM Shah Alam', short: 'Kolej Mawar', type: 'custom', x: 33, y: 58 },
  { id: 'p2', name: 'Fakulti Sains Komputer & Matematik (FSKM)', short: 'FSKM UiTM', type: 'custom', x: 42, y: 47 },
  { id: 'p3', name: 'Perpustakaan Tun Abdul Razak (PTAR)', short: 'PTAR Library', type: 'custom', x: 37, y: 49 },
  { id: 'p4', name: 'Unisel Shah Alam Campus, Seksyen 7', short: 'Unisel Sek. 7', type: 'custom', x: 20, y: 50 },
  { id: 'p5', name: 'Lotus’s Extra Shah Alam, Seksyen 13', short: 'Lotus’s Sek. 13', type: 'custom', x: 84, y: 41 },
  { id: 'p6', name: 'Masjid Sultan Salahuddin Abdul Aziz Shah', short: 'Masjid Negeri', type: 'custom', x: 60, y: 36 },
  { id: 'p7', name: 'Terminal Bas Seksyen 17 Shah Alam', short: 'Terminal Sek. 17', type: 'custom', x: 54, y: 76 },
  { id: 'p8', name: 'Setia City Mall, Setia Alam', short: 'Setia City Mall', type: 'custom', x: 12, y: 14 },
];

const ALL_SEARCHABLE_PLACES = [...INITIAL_ZONES, ...EXTRA_SHAH_ALAM_PLACES];

const DEMO_STUDENT = {
  id: '2023481920',
  name: 'Nurul Aina binti Zulkifli',
  faculty: 'Faculty of Computer & Mathematical Sciences (FSKM)',
  semester: 'Semester 5',
  phone: '+60 11-2345 6789',
  verified: true,
};

const DEMO_DRIVER = {
  studentId: '2022849102',
  password: 'uitm2026',
  name: 'Ahmad bin Razak',
  faculty: 'College of Engineering',
  vehicle: 'Perodua Myvi 1.5 AV (White)',
  plate: 'WXY 4821',
  rating: 4.9,
  totalTrips: 148,
  verified: true,
};

const INITIAL_HISTORY = [
  {
    id: 'SR-8841',
    date: 'Yesterday, 4:15 PM',
    pickup: 'UiTM Shah Alam (Main Gate)',
    destination: 'Seksyen 7 (Komersial)',
    fare: 5.00,
    rideType: 'Private Ride',
    driver: 'Ahmad bin Razak',
    vehicle: 'Perodua Myvi (WXY 4821)',
    payment: 'E-Wallet (Touch n Go)',
    status: 'Completed',
  },
  {
    id: 'SR-8790',
    date: '2 days ago, 10:30 AM',
    pickup: 'Seksyen 2 (Medan Selera)',
    destination: 'KTM Komuter Shah Alam',
    fare: 4.10,
    rideType: 'Shared Ride (2 Pax)',
    driver: 'Muhammad Hafiz',
    vehicle: 'Proton Saga (VKA 9102)',
    payment: 'Online Banking (FPX)',
    status: 'Completed',
  },
];

// --- HELPER: DISTANCE & HYBRID FARE CALCULATOR ---
function calculateDistanceKm(p1, p2) {
  if (!p1 || !p2) return 0;
  const dx = (p2.x - p1.x) * 0.14;
  const dy = (p2.y - p1.y) * 0.14;
  const raw = Math.sqrt(dx * dx + dy * dy);
  return Math.max(1.2, Number(raw.toFixed(1)));
}

function formatDuration(seconds) {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

// --- INTERACTIVE SHAH ALAM MAP COMPONENT ---
const ShahAlamInteractiveMap = ({
  zones,
  pickup,
  destination,
  pinMode,
  onMapClick,
  driverPos,
  rideStatus,
  showAllZones = true,
}) => {
  const svgRef = useRef(null);

  const handleSvgClick = (e) => {
    if (!onMapClick || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = Math.min(94, Math.max(6, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const y = Math.min(92, Math.max(8, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
    onMapClick(x, y);
  };

  return (
    <div
      onClick={handleSvgClick}
      className={`relative w-full h-full bg-[#EEF2F6] overflow-hidden select-none ${
        pinMode ? 'cursor-crosshair' : ''
      }`}
    >
      <svg
        ref={svgRef}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="w-full h-full"
      >
        <rect x="0" y="0" width="100" height="100" fill="#F1F5F9" />
        {/* Green Parks & Campus Grounds */}
        <path d="M 26 42 Q 38 38 46 48 Q 44 62 30 60 Z" fill="#DCFCE7" stroke="#86EFAC" strokeWidth="0.4" />
        <path d="M 55 52 Q 66 50 68 62 Q 56 65 55 52 Z" fill="#DBEAFE" opacity="0.7" />
        <circle cx="82" cy="36" r="8" fill="#E2E8F0" opacity="0.6" />

        {/* Major Highways (Federal Highway & NKVE) */}
        <path d="M 0 36 Q 35 45 65 48 T 100 54" fill="none" stroke="#FDE047" strokeWidth="2.4" />
        <path d="M 0 36 Q 35 45 65 48 T 100 54" fill="none" stroke="#EAB308" strokeWidth="0.4" strokeDasharray="2 1" />
        <path d="M 20 0 Q 45 35 74 100" fill="none" stroke="#CBD5E1" strokeWidth="2" />
        <path d="M 10 70 Q 48 62 95 72" fill="none" stroke="#CBD5E1" strokeWidth="1.5" />

        {/* Campus & Seksyen Grid Roads */}
        <path d="M 38 52 L 54 40 L 66 44 L 82 36" fill="none" stroke="#FFFFFF" strokeWidth="1.4" />
        <path d="M 38 52 L 24 42 L 14 30" fill="none" stroke="#FFFFFF" strokeWidth="1.4" />
        <path d="M 38 52 L 48 28" fill="none" stroke="#FFFFFF" strokeWidth="1.2" />
        <path d="M 54 40 L 64 60 L 74 82" fill="none" stroke="#FFFFFF" strokeWidth="1.4" />

        {/* Active Route Line */}
        {pickup && destination && (
          <>
            <path
              d={`M ${pickup.x} ${pickup.y} Q ${(pickup.x + destination.x) / 2} ${
                Math.min(pickup.y, destination.y) - 9
              } ${destination.x} ${destination.y}`}
              fill="none"
              stroke="#3B0764"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d={`M ${pickup.x} ${pickup.y} Q ${(pickup.x + destination.x) / 2} ${
                Math.min(pickup.y, destination.y) - 9
              } ${destination.x} ${destination.y}`}
              fill="none"
              stroke="#FACC15"
              strokeWidth="0.9"
              strokeDasharray="2.5 2"
              strokeLinecap="round"
            />
          </>
        )}
      </svg>

      {/* Road & Area Watermark Labels */}
      <div className="absolute top-[33%] left-[44%] text-[8px] font-bold text-amber-800/70 tracking-wider uppercase pointer-events-none rotate-6">
        Lebuhraya Persekutuan
      </div>
      <div className="absolute top-[55%] left-[29%] text-[9px] font-extrabold text-emerald-800/70 pointer-events-none">
        UiTM SHAH ALAM
      </div>

      {/* Campus & Popular Zone Subtle Dots */}
      {showAllZones &&
        zones.map((z) => {
          const isSelected = pickup?.id === z.id || destination?.id === z.id;
          if (isSelected) return null;
          return (
            <div
              key={z.id}
              style={{ left: `${z.x}%`, top: `${z.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center"
            >
              <div
                className={`w-2 h-2 rounded-full border border-white shadow-sm ${
                  z.id === 'uitm' ? 'bg-purple-800 w-2.5 h-2.5' : 'bg-slate-400'
                }`}
              />
              <span className="mt-0.5 text-[8px] font-semibold text-slate-600 bg-white/80 px-1 rounded shadow-2xs whitespace-nowrap">
                {z.short}
              </span>
            </div>
          );
        })}

      {/* Pickup Pin */}
      {pickup && (
        <div
          style={{ left: `${pickup.x}%`, top: `${pickup.y}%` }}
          className="absolute -translate-x-1/2 -translate-y-full pointer-events-none z-10 flex flex-col items-center"
        >
          <div className="bg-emerald-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-full shadow-md whitespace-nowrap mb-0.5 border border-white">
            Pickup: {pickup.short}
          </div>
          <div className="w-4 h-4 rounded-full bg-emerald-500 border-2 border-white shadow-lg flex items-center justify-center">
            <div className="w-1.5 h-1.5 rounded-full bg-white" />
          </div>
        </div>
      )}

      {/* Destination Pin */}
      {destination && (
        <div
          style={{ left: `${destination.x}%`, top: `${destination.y}%` }}
          className="absolute -translate-x-1/2 -translate-y-full pointer-events-none z-10 flex flex-col items-center"
        >
          <div className="bg-[#3B0764] text-[#FACC15] text-[9px] font-bold px-2 py-0.5 rounded-full shadow-md whitespace-nowrap mb-0.5 border border-yellow-300">
            Drop-off: {destination.short}
          </div>
          <div className="w-4 h-4 rounded-full bg-[#3B0764] border-2 border-[#FACC15] shadow-lg flex items-center justify-center">
            <MapPin className="w-2.5 h-2.5 text-[#FACC15]" />
          </div>
        </div>
      )}

      {/* Live Simulated Driver Car */}
      {driverPos && rideStatus && rideStatus !== 'Searching for Driver' && (
        <div
          style={{ left: `${driverPos.x}%`, top: `${driverPos.y}%` }}
          className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-700 ease-linear z-20"
        >
          <div className="relative flex flex-col items-center">
            <span className="bg-slate-900 text-white text-[8px] font-bold px-1.5 py-0.5 rounded shadow mb-0.5 whitespace-nowrap">
              Myvi • WXY 4821
            </span>
            <div className="w-7 h-7 rounded-full bg-[#FACC15] border-2 border-[#3B0764] shadow-lg flex items-center justify-center">
              <Car className="w-4 h-4 text-[#3B0764]" />
            </div>
          </div>
        </div>
      )}

      {/* Interactive Pin-Drop Instruction Banner */}
      {pinMode && (
        <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-30 bg-[#3B0764] text-white text-[11px] font-semibold px-3 py-1.5 rounded-full shadow-lg flex items-center gap-1.5 border border-yellow-400 animate-pulse whitespace-nowrap">
          <Crosshair className="w-3.5 h-3.5 text-[#FACC15]" />
          Tap anywhere on map to set {pinMode === 'pickup' ? 'Pickup' : 'Destination'}
        </div>
      )}
    </div>
  );
};

// --- MAIN APPLICATION ---
export default function App() {
  // Top-level App Mode: 'portal' | 'passenger' | 'driver-login' | 'driver-app'
  const [appInterface, setAppInterface] = useState('portal');

  // Shared Pricing Config
  const [zones, setZones] = useState(INITIAL_ZONES);
  const [baseFare, setBaseFare] = useState(3.00);
  const [ratePerKm, setRatePerKm] = useState(1.00);

  // --- PASSENGER STATE ---
  const [passengerTab, setPassengerTab] = useState('home'); // 'home' | 'activity' | 'bookings' | 'profile'
  const [pickup, setPickup] = useState(INITIAL_ZONES[0]); // Default: UiTM Campus
  const [destination, setDestination] = useState(null);
  const [activeSearchField, setActiveSearchField] = useState(null); // 'pickup' | 'destination' | null
  const [searchText, setSearchText] = useState('');
  const [pinMode, setPinMode] = useState(null); // 'pickup' | 'destination' | null
  const [showPopularDrawer, setShowPopularDrawer] = useState(false);

  // Booking Flow State
  const [bookingStep, setBookingStep] = useState('select'); // 'select' | 'options' | 'tracking' | 'receipt'
  const [rideType, setRideType] = useState('private'); // 'private' | 'shared'
  const [sharedPax, setSharedPax] = useState(2);
  const [paymentMethod, setPaymentMethod] = useState('E-Wallet (Touch n Go)');
  const [rideStatus, setRideStatus] = useState(null);
  const [driverPos, setDriverPos] = useState({ x: 30, y: 62 });
  const [etaMinutes, setEtaMinutes] = useState(4);
  const [latestReceipt, setLatestReceipt] = useState(null);
  const [rideHistory, setRideHistory] = useState(INITIAL_HISTORY);
  const [safetyToast, setSafetyToast] = useState(null);

  // --- DRIVER AUTH & SHIFT STATE ---
  const [driverIdInput, setDriverIdInput] = useState('');
  const [driverPassInput, setDriverPassInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [driverTab, setDriverTab] = useState('dashboard'); // 'dashboard' | 'requests' | 'earnings' | 'profile'

  // Driver Shift Clock-In / Clock-Out State
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [shiftStartTime, setShiftStartTime] = useState(null);
  const [shiftElapsedSeconds, setShiftElapsedSeconds] = useState(0);
  const [shiftLogs, setShiftLogs] = useState([
    {
      id: 'SH-104',
      date: 'Yesterday',
      clockIn: '08:00 AM',
      clockOut: '12:30 PM',
      duration: '04h 30m',
      trips: 6,
      earnings: 34.50,
    },
  ]);
  const [preShiftChecks, setPreShiftChecks] = useState({
    matric: true,
    fuel: true,
    clean: true,
  });

  // Driver Active Job State (Grab-style step progression)
  const [incomingRequests, setIncomingRequests] = useState([
    {
      id: 'REQ-901',
      passengerName: 'Siti Sarah (FBM)',
      pickup: INITIAL_ZONES[0],
      destination: INITIAL_ZONES[2], // Seksyen 7
      fare: 5.00,
      rideType: 'Private Ride',
      distance: '3.4 km',
      payment: 'E-Wallet',
    },
    {
      id: 'REQ-902',
      passengerName: 'Amirul Hakim (FSKM)',
      pickup: INITIAL_ZONES[1], // Seksyen 2
      destination: INITIAL_ZONES[5], // Seksyen 13
      fare: 7.00,
      rideType: 'Shared Ride (2 Pax)',
      distance: '6.2 km',
      payment: 'Cash',
    },
  ]);
  const [activeDriverJob, setActiveDriverJob] = useState(null);
  const [driverJobStage, setDriverJobStage] = useState(null); // 'heading_pickup' | 'arrived_pickup' | 'in_transit'
  const [driverCompletedTrips, setDriverCompletedTrips] = useState(148);
  const [driverShiftEarnings, setDriverShiftEarnings] = useState(0);
  const [driverTotalEarnings, setDriverTotalEarnings] = useState(412.50);

  // Live Shift Timer Effect
  useEffect(() => {
    if (!isClockedIn) return;
    const interval = setInterval(() => {
      setShiftElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isClockedIn]);

  // --- FARE CALCULATION ENGINE ---
  const computeTripDetails = () => {
    if (!pickup || !destination) {
      return { distanceKm: 0, baseTotal: 0, finalFare: 0, isFixed: false };
    }
    const isFromCampus = pickup.id === 'uitm';
    const matchedFixedZone = zones.find((z) => z.id === destination.id && z.fixedFare !== null);

    let baseTotal = 0;
    let isFixed = false;
    const dist = destination.distanceKm && isFromCampus
      ? destination.distanceKm
      : calculateDistanceKm(pickup, destination);

    if (isFromCampus && matchedFixedZone) {
      baseTotal = matchedFixedZone.fixedFare;
      isFixed = true;
    } else {
      baseTotal = Number((baseFare + dist * ratePerKm).toFixed(2));
      isFixed = false;
    }

    const finalFare =
      rideType === 'shared' ? Number((baseTotal / sharedPax).toFixed(2)) : baseTotal;

    return { distanceKm: dist, baseTotal, finalFare, isFixed };
  };

  const tripInfo = computeTripDetails();

  // --- MAP PIN-DROP HANDLER ---
  const handleMapPinDrop = (x, y) => {
    if (!pinMode) return;
    // Check if tapped very close to a known zone
    const nearby = ALL_SEARCHABLE_PLACES.find(
      (p) => Math.hypot(p.x - x, p.y - y) < 5
    );
    const locationObj = nearby || {
      id: `pin-${Date.now()}`,
      name: `Pinned Location (${x}°N, ${y}°E), Shah Alam`,
      short: `Map Pin (${x}, ${y})`,
      type: 'custom',
      x,
      y,
    };

    if (pinMode === 'pickup') {
      setPickup(locationObj);
    } else {
      setDestination(locationObj);
    }
    setPinMode(null);
  };

  // --- CUSTOM TEXT LOCATION SELECTION ---
  const handleSelectPlaceFromSearch = (place) => {
    if (activeSearchField === 'pickup') {
      setPickup(place);
    } else if (activeSearchField === 'destination') {
      setDestination(place);
    }
    setActiveSearchField(null);
    setSearchText('');
  };

  const handleUseTypedCustomAddress = () => {
    if (!searchText.trim()) return;
    // Generate deterministic coordinates within Shah Alam bounds based on text
    const hash = searchText.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const x = 16 + (hash % 70);
    const y = 18 + ((hash * 7) % 66);
    const customLoc = {
      id: `custom-${Date.now()}`,
      name: searchText.trim(),
      short: searchText.trim().slice(0, 22),
      type: 'custom',
      x,
      y,
    };
    handleSelectPlaceFromSearch(customLoc);
  };

  // --- PASSENGER RIDE SIMULATION ---
  const startPassengerBooking = () => {
    if (!pickup || !destination) return;
    setBookingStep('tracking');
    setRideStatus('Searching for Driver');
    setEtaMinutes(4);
    setDriverPos({
      x: Math.max(10, pickup.x - 8),
      y: Math.min(88, pickup.y + 10),
    });

    const timeline = [
      { delay: 1800, status: 'Driver Accepted', eta: 3, pos: { x: (pickup.x + Math.max(10, pickup.x - 8)) / 2, y: (pickup.y + Math.min(88, pickup.y + 10)) / 2 } },
      { delay: 3600, status: 'Driver Arriving', eta: 1, pos: { x: pickup.x - 1, y: pickup.y + 1 } },
      { delay: 5400, status: 'Passenger Picked Up', eta: 6, pos: { x: pickup.x, y: pickup.y } },
      { delay: 7400, status: 'On the Way', eta: 3, pos: { x: (pickup.x + destination.x) / 2, y: (pickup.y + destination.y) / 2 - 4 } },
      { delay: 9800, status: 'Trip Completed', eta: 0, pos: { x: destination.x, y: destination.y } },
    ];

    timeline.forEach((step) => {
      setTimeout(() => {
        setRideStatus(step.status);
        setEtaMinutes(step.eta);
        setDriverPos(step.pos);

        if (step.status === 'Trip Completed') {
          const receipt = {
            id: `SR-${Math.floor(1000 + Math.random() * 9000)}`,
            date: new Date().toLocaleString('en-MY', { dateStyle: 'medium', timeStyle: 'short' }),
            pickup: pickup.name,
            destination: destination.name,
            fare: tripInfo.finalFare,
            rideType: rideType === 'shared' ? `Shared Ride (${sharedPax} Pax)` : 'Private Ride',
            driver: DEMO_DRIVER.name,
            vehicle: `${DEMO_DRIVER.vehicle} (${DEMO_DRIVER.plate})`,
            payment: paymentMethod,
            status: 'Paid (Demo)',
          };
          setLatestReceipt(receipt);
          setRideHistory((prev) => [receipt, ...prev]);
          setTimeout(() => setBookingStep('receipt'), 900);
        }
      }, step.delay);
    });
  };

  // --- DRIVER LOGIN & SHIFT HANDLERS ---
  const handleDriverLogin = (e) => {
    e.preventDefault();
    if (
      driverIdInput.trim() === DEMO_DRIVER.studentId &&
      driverPassInput.trim() === DEMO_DRIVER.password
    ) {
      setLoginError('');
      setAppInterface('driver-app');
      setDriverTab('dashboard');
    } else {
      setLoginError('Invalid Student Driver ID or Password. Use Demo Fill below.');
    }
  };

  const handleClockIn = () => {
    const nowStr = new Date().toLocaleTimeString('en-MY', { hour: '2-digit', minute: '2-digit' });
    setIsClockedIn(true);
    setShiftStartTime(nowStr);
    setShiftElapsedSeconds(0);
    setDriverShiftEarnings(0);
  };

  const handleClockOut = () => {
    if (activeDriverJob) return;
    const nowStr = new Date().toLocaleTimeString('en-MY', { hour: '2-digit', minute: '2-digit' });
    const mins = Math.max(1, Math.floor(shiftElapsedSeconds / 60));
    const newLog = {
      id: `SH-${Math.floor(200 + Math.random() * 800)}`,
      date: 'Today',
      clockIn: shiftStartTime || 'Just now',
      clockOut: nowStr,
      duration: `${mins}m (${formatDuration(shiftElapsedSeconds)})`,
      trips: driverCompletedTrips - 148,
      earnings: driverShiftEarnings,
    };
    setShiftLogs((prev) => [newLog, ...prev]);
    setIsClockedIn(false);
    setShiftStartTime(null);
    setShiftElapsedSeconds(0);
  };

  const handleAcceptRequest = (req) => {
    setActiveDriverJob(req);
    setDriverJobStage('heading_pickup');
    setIncomingRequests((prev) => prev.filter((r) => r.id !== req.id));
    setDriverTab('dashboard');
  };

  const handleAdvanceDriverJob = () => {
    if (driverJobStage === 'heading_pickup') {
      setDriverJobStage('arrived_pickup');
    } else if (driverJobStage === 'arrived_pickup') {
      setDriverJobStage('in_transit');
    } else if (driverJobStage === 'in_transit') {
      const earned = activeDriverJob.fare;
      setDriverShiftEarnings((prev) => Number((prev + earned).toFixed(2)));
      setDriverTotalEarnings((prev) => Number((prev + earned).toFixed(2)));
      setDriverCompletedTrips((prev) => prev + 1);
      setActiveDriverJob(null);
      setDriverJobStage(null);
    }
  };

  const triggerSafetyDemo = (label) => {
    setSafetyToast(`${label} triggered (Prototype Demo Mode)`);
    setTimeout(() => setSafetyToast(null), 3000);
  };

  // ============================================================================
  // RENDER: MOBILE DEVICE FRAME WRAPPER
  // ============================================================================
  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-2 sm:p-4 font-sans text-slate-900">
      {/* Mobile Phone Shell */}
      <div className="w-full max-w-[410px] h-[820px] max-h-[94vh] bg-white rounded-[38px] shadow-2xl border-[7px] border-slate-800 overflow-hidden flex flex-col relative">
        {/* Top Mobile Status Bar */}
        <div className="bg-[#3B0764] text-white px-5 pt-2.5 pb-1.5 flex items-center justify-between text-[11px] font-semibold shrink-0">
          <span>9:41 AM</span>
          <div className="w-20 h-4 bg-black rounded-full" />
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-yellow-300">5G</span>
            <div className="w-5 h-2.5 border border-white/80 rounded-xs p-0.5">
              <div className="w-full h-full bg-[#FACC15] rounded-2xs" />
            </div>
          </div>
        </div>

        {/* Safety Toast Banner */}
        {safetyToast && (
          <div className="absolute top-12 left-4 right-4 z-50 bg-red-600 text-white text-xs font-semibold px-3.5 py-2.5 rounded-xl shadow-xl flex items-center justify-between">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {safetyToast}
            </span>
          </div>
        )}

        {/* ====================================================================
            1. WELCOME & ROLE SELECTION PORTAL
           ==================================================================== */}
        {appInterface === 'portal' && (
          <div className="flex-1 flex flex-col bg-gradient-to-b from-[#3B0764] via-[#4C1D95] to-[#2E1065] text-white p-6 justify-between overflow-y-auto">
            <div className="pt-4">
              <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-xs px-3 py-1 rounded-full text-xs font-semibold text-[#FACC15] mb-5 border border-white/10">
                <Sparkles className="w-3.5 h-3.5" />
                UiTM Shah Alam Campus Mobility
              </div>

              <div className="w-16 h-16 rounded-2xl bg-[#FACC15] flex items-center justify-center shadow-lg mb-4">
                <Car className="w-9 h-9 text-[#3B0764]" />
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight">
                UiTM <span className="text-[#FACC15]">SmartRide</span>
              </h1>
              <p className="text-purple-200 text-sm mt-1 font-medium">
                "Your Campus, Your Ride."
              </p>
              <p className="text-purple-200/80 text-xs mt-3 leading-relaxed">
                Verified student-to-student ride-hailing connecting UiTM Shah Alam colleges, faculties, Seksyen 2–14, i-City, and KTM stations.
              </p>
            </div>

            {/* Separate App Interface Launchers */}
            <div className="space-y-3 my-4">
              <p className="text-[11px] uppercase tracking-wider font-bold text-purple-300">
                Choose Your Application
              </p>

              {/* Passenger App Card */}
              <button
                onClick={() => {
                  setAppInterface('passenger');
                  setPassengerTab('home');
                  setBookingStep('select');
                }}
                className="w-full bg-white text-slate-900 p-4 rounded-2xl shadow-xl flex items-center justify-between text-left hover:scale-[1.01] active:scale-[0.99] transition cursor-pointer group"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-purple-100 text-[#3B0764] flex items-center justify-center shrink-0 group-hover:bg-[#FACC15] transition">
                    <User className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-extrabold text-base text-[#3B0764]">
                        Student Passenger App
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Set custom location, book private/shared rides & live track
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-[#3B0764]" />
              </button>

              {/* Driver Partner App Card */}
              <button
                onClick={() => {
                  setLoginError('');
                  setAppInterface('driver-login');
                }}
                className="w-full bg-[#3B0764]/80 border-2 border-[#FACC15] text-white p-4 rounded-2xl shadow-xl flex items-center justify-between text-left hover:bg-[#3B0764] active:scale-[0.99] transition cursor-pointer group"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-[#FACC15] text-[#3B0764] flex items-center justify-center shrink-0">
                    <Car className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-extrabold text-base text-white">
                        Driver Partner App
                      </span>
                      <Lock className="w-3.5 h-3.5 text-[#FACC15]" />
                    </div>
                    <p className="text-xs text-purple-200 mt-0.5">
                      Driver login, shift clock-in/out & accept student rides
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-[#FACC15]" />
              </button>
            </div>

            <div className="text-center text-[11px] text-purple-300/80 pb-2">
              Prototype Demo Mode • Verified UiTM Student IDs Only
            </div>
          </div>
        )}

        {/* ====================================================================
            2. DRIVER PARTNER LOGIN SCREEN (MANDATORY BEFORE DRIVER INTERFACE)
           ==================================================================== */}
        {appInterface === 'driver-login' && (
          <div className="flex-1 flex flex-col bg-slate-50 overflow-y-auto">
            <div className="bg-[#3B0764] text-white p-5 pb-8 rounded-b-3xl shadow-md">
              <button
                onClick={() => setAppInterface('portal')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-200 hover:text-white mb-4 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to App Portal
              </button>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#FACC15] text-[#3B0764] flex items-center justify-center font-bold shadow">
                  <Car className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-xl font-extrabold">SmartRide Driver</h2>
                  <p className="text-xs text-purple-200">
                    Authorized Student Driver Partner Portal
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleDriverLogin} className="p-5 space-y-4 flex-1 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start justify-between gap-2">
                  <div className="text-[11px] text-amber-900">
                    <p className="font-bold">Demo Driver Credentials:</p>
                    <p>ID: <span className="font-mono font-bold">2022849102</span> • Pass: <span className="font-mono font-bold">uitm2026</span></p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDriverIdInput(DEMO_DRIVER.studentId);
                      setDriverPassInput(DEMO_DRIVER.password);
                      setLoginError('');
                    }}
                    className="bg-[#3B0764] text-[#FACC15] text-[10px] font-bold px-2.5 py-1.5 rounded-lg shrink-0 cursor-pointer"
                  >
                    1-Tap Fill
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    UiTM Student Matric ID
                  </label>
                  <input
                    type="text"
                    value={driverIdInput}
                    onChange={(e) => setDriverIdInput(e.target.value)}
                    placeholder="e.g. 2022849102"
                    className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#3B0764] bg-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Driver Portal Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={driverPassInput}
                      onChange={(e) => setDriverPassInput(e.target.value)}
                      placeholder="Enter password"
                      className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#3B0764] bg-white pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {loginError && (
                  <p className="text-xs text-red-600 font-semibold bg-red-50 p-2.5 rounded-lg border border-red-200">
                    {loginError}
                  </p>
                )}

                <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center gap-2 font-bold text-slate-800">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    Shift Compliance Notice
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    Drivers must complete the vehicle safety checklist and <strong>Clock In</strong> to start their active shift before receiving campus ride requests.
                  </p>
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-[#3B0764] hover:bg-purple-900 text-[#FACC15] font-extrabold py-3.5 rounded-2xl shadow-lg flex items-center justify-center gap-2 text-sm cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                Sign In to Driver Console
              </button>
            </form>
          </div>
        )}

        {/* ====================================================================
            3. STUDENT PASSENGER INTERFACE (GRAB-STYLE)
           ==================================================================== */}
        {appInterface === 'passenger' && (
          <div className="flex-1 flex flex-col overflow-hidden bg-slate-50">
            {/* Top Header */}
            <div className="bg-[#3B0764] text-white px-4 py-3 flex items-center justify-between shrink-0">
              <div>
                <p className="text-[10px] text-purple-200 font-medium">
                  UiTM SmartRide • Passenger
                </p>
                <h2 className="text-sm font-extrabold">
                  Where would you like to go today?
                </h2>
              </div>
              <button
                onClick={() => setAppInterface('portal')}
                title="Switch App"
                className="text-[11px] bg-white/15 hover:bg-white/25 px-2.5 py-1 rounded-lg font-semibold text-[#FACC15] flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3 h-3" />
                Exit
              </button>
            </div>

            {/* TAB 1: HOME & GRAB-STYLE CUSTOM LOCATION BOOKING */}
            {passengerTab === 'home' && (
              <div className="flex-1 flex flex-col overflow-hidden relative">
                {/* Interactive Shah Alam Map (Top Half) */}
                <div className="relative h-[44%] w-full shrink-0 border-b border-slate-200">
                  <ShahAlamInteractiveMap
                    zones={zones}
                    pickup={pickup}
                    destination={destination}
                    pinMode={pinMode}
                    onMapClick={handleMapPinDrop}
                    driverPos={driverPos}
                    rideStatus={bookingStep === 'tracking' ? rideStatus : null}
                  />

                  {/* Map Pin-Drop Action Pills */}
                  {bookingStep === 'select' && (
                    <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5 z-20">
                      <button
                        onClick={() => setPinMode(pinMode === 'pickup' ? null : 'pickup')}
                        className={`flex-1 py-1.5 px-2 rounded-xl text-[10px] font-bold shadow-md flex items-center justify-center gap-1 border transition cursor-pointer ${
                          pinMode === 'pickup'
                            ? 'bg-emerald-600 text-white border-white'
                            : 'bg-white/95 text-slate-800 border-slate-200'
                        }`}
                      >
                        <Crosshair className="w-3 h-3 text-emerald-600" />
                        {pinMode === 'pickup' ? 'Tap Map Now...' : 'Pin Pickup'}
                      </button>
                      <button
                        onClick={() => setPinMode(pinMode === 'destination' ? null : 'destination')}
                        className={`flex-1 py-1.5 px-2 rounded-xl text-[10px] font-bold shadow-md flex items-center justify-center gap-1 border transition cursor-pointer ${
                          pinMode === 'destination'
                            ? 'bg-[#3B0764] text-[#FACC15] border-yellow-400'
                            : 'bg-white/95 text-slate-800 border-slate-200'
                        }`}
                      >
                        <MapPin className="w-3 h-3 text-[#3B0764]" />
                        {pinMode === 'destination' ? 'Tap Map Now...' : 'Pin Drop-off'}
                      </button>
                    </div>
                  )}
                </div>

                {/* Bottom Grab-Style Action Sheet */}
                <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-white rounded-t-2xl -mt-2 relative z-10 shadow-inner">
                  {/* STEP A: DETERMINE PICKUP & DESTINATION */}
                  {bookingStep === 'select' && (
                    <>
                      {/* Grab Dual Location Input Card */}
                      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-2 shadow-2xs">
                        {/* Pickup Input Trigger */}
                        <div
                          onClick={() => {
                            setActiveSearchField('pickup');
                            setSearchText('');
                          }}
                          className="flex items-center gap-2.5 cursor-pointer group"
                        >
                          <div className="w-3 h-3 rounded-full bg-emerald-500 ring-4 ring-emerald-100 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">
                              Pickup Location
                            </p>
                            <p className="text-xs font-bold text-slate-800 truncate group-hover:text-[#3B0764]">
                              {pickup ? pickup.name : 'Determine pickup location...'}
                            </p>
                          </div>
                          <Edit3 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        </div>

                        <div className="border-t border-slate-200 ml-5" />

                        {/* Destination Input Trigger */}
                        <div
                          onClick={() => {
                            setActiveSearchField('destination');
                            setSearchText('');
                          }}
                          className="flex items-center gap-2.5 cursor-pointer group"
                        >
                          <div className="w-3 h-3 rounded-full bg-[#3B0764] ring-4 ring-purple-100 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">
                              Where to? (Custom Address or Zone)
                            </p>
                            <p
                              className={`text-xs font-bold truncate ${
                                destination ? 'text-[#3B0764]' : 'text-slate-400'
                              }`}
                            >
                              {destination
                                ? destination.name
                                : 'Search any Shah Alam address or drop pin...'}
                            </p>
                          </div>
                          <Search className="w-3.5 h-3.5 text-[#3B0764] shrink-0" />
                        </div>
                      </div>

                      {/* Optional Collapsible Popular Campus Zones */}
                      <div>
                        <button
                          onClick={() => setShowPopularDrawer(!showPopularDrawer)}
                          className="w-full flex items-center justify-between text-[11px] font-bold text-slate-600 py-1 px-1 cursor-pointer"
                        >
                          <span>Quick-Select UiTM Fixed-Fare Zones (Optional)</span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform ${
                              showPopularDrawer ? 'rotate-180' : ''
                            }`}
                          />
                        </button>

                        {showPopularDrawer && (
                          <div className="grid grid-cols-2 gap-1.5 mt-1.5">
                            {zones
                              .filter((z) => z.id !== 'uitm')
                              .map((zone) => (
                                <button
                                  key={zone.id}
                                  onClick={() => setDestination(zone)}
                                  className={`p-2 rounded-xl border text-left transition cursor-pointer flex items-center justify-between ${
                                    destination?.id === zone.id
                                      ? 'bg-purple-50 border-[#3B0764]'
                                      : 'bg-white border-slate-200 hover:bg-slate-50'
                                  }`}
                                >
                                  <span className="text-[11px] font-bold text-slate-800 truncate">
                                    {zone.short}
                                  </span>
                                  <span className="text-[10px] font-extrabold text-[#3B0764] bg-yellow-200/80 px-1.5 py-0.5 rounded">
                                    {zone.fixedFare
                                      ? `RM${zone.fixedFare.toFixed(2)}`
                                      : `~RM${(baseFare + zone.distanceKm * ratePerKm).toFixed(2)}`}
                                  </span>
                                </button>
                              ))}
                          </div>
                        )}
                      </div>

                      {/* Live Fare Preview Card when both locations determined */}
                      {pickup && destination ? (
                        <div className="bg-purple-50 border border-purple-200 rounded-2xl p-3 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <div>
                              <span
                                className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                                  tripInfo.isFixed
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {tripInfo.isFixed
                                  ? 'UiTM Fixed Zone Fare'
                                  : `Distance Fare (${tripInfo.distanceKm} km)`}
                              </span>
                              <p className="text-[11px] text-slate-600 mt-1">
                                Est. travel time: ~{Math.max(4, Math.round(tripInfo.distanceKm * 2.2))} mins
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-[10px] text-slate-500 font-semibold">Estimated Fare</p>
                              <p className="text-xl font-black text-[#3B0764]">
                                RM {tripInfo.baseTotal.toFixed(2)}
                              </p>
                            </div>
                          </div>

                          <button
                            onClick={() => setBookingStep('options')}
                            className="w-full bg-[#3B0764] hover:bg-purple-900 text-[#FACC15] font-extrabold py-3 rounded-xl shadow-md text-xs flex items-center justify-center gap-2 cursor-pointer"
                          >
                            Choose Ride Option
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="text-center py-4 px-3 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
                          <Compass className="w-6 h-6 text-purple-400 mx-auto mb-1" />
                          <p className="text-xs font-bold text-slate-700">
                            Determine Your Pickup & Destination
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Tap the search bars above to type any address or use <strong>Pin Pickup / Pin Drop-off</strong> on the map.
                          </p>
                        </div>
                      )}
                    </>
                  )}

                  {/* STEP B: RIDE OPTIONS (PRIVATE VS SHARED) & PAYMENT */}
                  {bookingStep === 'options' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <button
                          onClick={() => setBookingStep('select')}
                          className="text-xs font-bold text-slate-500 flex items-center gap-1 cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" /> Edit Route
                        </button>
                        <span className="text-[11px] font-bold text-[#3B0764]">
                          {tripInfo.distanceKm} km • {tripInfo.isFixed ? 'Fixed Fare' : 'Metered Estimate'}
                        </span>
                      </div>

                      {/* Private Ride Option */}
                      <div
                        onClick={() => setRideType('private')}
                        className={`p-3 rounded-2xl border-2 cursor-pointer transition flex items-center justify-between ${
                          rideType === 'private'
                            ? 'border-[#3B0764] bg-purple-50/70'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-[#3B0764] text-[#FACC15] flex items-center justify-center">
                            <Car className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-xs font-extrabold text-slate-900">
                              SmartRide Private
                            </p>
                            <p className="text-[10px] text-slate-500">
                              Direct campus ride • Up to 4 seats
                            </p>
                          </div>
                        </div>
                        <p className="text-sm font-black text-[#3B0764]">
                          RM {tripInfo.baseTotal.toFixed(2)}
                        </p>
                      </div>

                      {/* Shared Ride Option */}
                      <div
                        onClick={() => setRideType('shared')}
                        className={`p-3 rounded-2xl border-2 cursor-pointer transition space-y-2 ${
                          rideType === 'shared'
                            ? 'border-[#3B0764] bg-purple-50/70'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-[#FACC15] text-[#3B0764] flex items-center justify-center">
                              <Users className="w-5 h-5" />
                            </div>
                            <div>
                              <p className="text-xs font-extrabold text-slate-900">
                                SmartRide Share (Split Fare)
                              </p>
                              <p className="text-[10px] text-slate-500">
                                Share with UiTM peers heading same way
                              </p>
                            </div>
                          </div>
                          <p className="text-sm font-black text-emerald-700">
                            RM {(tripInfo.baseTotal / sharedPax).toFixed(2)}
                            <span className="text-[9px] font-normal text-slate-500">/pax</span>
                          </p>
                        </div>

                        {rideType === 'shared' && (
                          <div className="flex items-center justify-between pt-2 border-t border-purple-200/70 text-[11px]">
                            <span className="font-semibold text-slate-700">Split between:</span>
                            <div className="flex gap-1.5">
                              {[2, 3].map((n) => (
                                <button
                                  key={n}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSharedPax(n);
                                  }}
                                  className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                                    sharedPax === n
                                      ? 'bg-[#3B0764] text-[#FACC15]'
                                      : 'bg-white border border-slate-300 text-slate-700'
                                  }`}
                                >
                                  {n} Students (RM {(tripInfo.baseTotal / n).toFixed(2)})
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Payment Selector */}
                      <div className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
                        <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1.5">
                          <Wallet className="w-3.5 h-3.5 text-[#3B0764]" />
                          Payment (Demo)
                        </span>
                        <select
                          value={paymentMethod}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                          className="text-xs font-bold text-[#3B0764] bg-transparent focus:outline-none cursor-pointer"
                        >
                          <option value="E-Wallet (Touch n Go)">E-Wallet (TnG)</option>
                          <option value="Online Banking (FPX)">Online Banking (FPX)</option>
                          <option value="Cash">Cash to Driver</option>
                        </select>
                      </div>

                      <button
                        onClick={startPassengerBooking}
                        className="w-full bg-[#3B0764] hover:bg-purple-900 text-[#FACC15] font-extrabold py-3.5 rounded-2xl shadow-lg text-xs flex items-center justify-center gap-2 cursor-pointer"
                      >
                        Book SmartRide • RM {tripInfo.finalFare.toFixed(2)}
                      </button>
                    </div>
                  )}

                  {/* STEP C: LIVE TRACKING SCREEN */}
                  {bookingStep === 'tracking' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between bg-purple-950 text-white p-3 rounded-2xl">
                        <div>
                          <p className="text-[10px] text-yellow-300 font-bold uppercase tracking-wider">
                            Live Trip Status
                          </p>
                          <p className="text-sm font-extrabold">{rideStatus}</p>
                        </div>
                        <div className="bg-[#FACC15] text-[#3B0764] px-2.5 py-1 rounded-xl text-xs font-black">
                          {etaMinutes > 0 ? `${etaMinutes} min` : 'Arrived'}
                        </div>
                      </div>

                      {/* Assigned Student Driver Card */}
                      {rideStatus !== 'Searching for Driver' ? (
                        <div className="bg-white border border-slate-200 rounded-2xl p-3 flex items-center justify-between shadow-2xs">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-full bg-purple-100 text-[#3B0764] font-black flex items-center justify-center text-sm border-2 border-[#3B0764]">
                              AR
                            </div>
                            <div>
                              <div className="flex items-center gap-1">
                                <p className="text-xs font-extrabold text-slate-900">
                                  {DEMO_DRIVER.name}
                                </p>
                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                              </div>
                              <p className="text-[11px] text-slate-600 font-semibold">
                                {DEMO_DRIVER.vehicle}
                              </p>
                              <span className="inline-block mt-0.5 bg-slate-900 text-[#FACC15] text-[10px] font-mono font-bold px-1.5 py-0.2 rounded">
                                {DEMO_DRIVER.plate}
                              </span>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="flex items-center justify-end gap-0.5 text-xs font-extrabold text-amber-500">
                              <Star className="w-3.5 h-3.5 fill-amber-400" />
                              {DEMO_DRIVER.rating}
                            </div>
                            <p className="text-xs font-black text-[#3B0764] mt-1">
                              RM {tripInfo.finalFare.toFixed(2)}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="p-4 text-center bg-purple-50 rounded-2xl border border-purple-100">
                          <div className="w-7 h-7 border-3 border-[#3B0764] border-t-[#FACC15] rounded-full animate-spin mx-auto mb-2" />
                          <p className="text-xs font-bold text-[#3B0764]">
                            Matching with nearby verified UiTM drivers...
                          </p>
                        </div>
                      )}

                      {/* Student Safety Controls */}
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => triggerSafetyDemo('Share Live Trip')}
                          className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5 text-[#3B0764]" />
                          Share Trip (Demo)
                        </button>
                        <button
                          onClick={() => triggerSafetyDemo('UiTM Polis Bantuan SOS')}
                          className="py-2 px-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold flex items-center justify-center gap-1.5 border border-red-200 cursor-pointer"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          SOS Alert (Demo)
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP D: DIGITAL RECEIPT */}
                  {bookingStep === 'receipt' && latestReceipt && (
                    <div className="bg-white border-2 border-[#3B0764] rounded-2xl p-3.5 space-y-2.5 shadow-md">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                          <div>
                            <p className="text-xs font-extrabold text-slate-900">
                              Trip Completed • Receipt
                            </p>
                            <p className="text-[10px] text-slate-500">
                              Booking ID: {latestReceipt.id}
                            </p>
                          </div>
                        </div>
                        <span className="text-sm font-black text-[#3B0764]">
                          RM {latestReceipt.fare.toFixed(2)}
                        </span>
                      </div>

                      <div className="text-[11px] space-y-1 text-slate-600">
                        <p><strong className="text-slate-800">From:</strong> {latestReceipt.pickup}</p>
                        <p><strong className="text-slate-800">To:</strong> {latestReceipt.destination}</p>
                        <p><strong className="text-slate-800">Driver:</strong> {latestReceipt.driver}</p>
                        <p><strong className="text-slate-800">Payment:</strong> {latestReceipt.payment} ({latestReceipt.status})</p>
                      </div>

                      <button
                        onClick={() => {
                          setBookingStep('select');
                          setDestination(null);
                          setRideStatus(null);
                        }}
                        className="w-full bg-[#3B0764] text-[#FACC15] font-bold py-2.5 rounded-xl text-xs cursor-pointer"
                      >
                        Book Another Ride
                      </button>
                    </div>
                  )}
                </div>

                {/* FULL-SCREEN LOCATION SEARCH OVERLAY (GRAB-STYLE) */}
                {activeSearchField && (
                  <div className="absolute inset-0 bg-white z-40 flex flex-col">
                    <div className="bg-[#3B0764] text-white p-3.5 flex items-center gap-2.5">
                      <button
                        onClick={() => setActiveSearchField(null)}
                        className="p-1 hover:bg-white/10 rounded-lg cursor-pointer"
                      >
                        <ArrowLeft className="w-5 h-5" />
                      </button>
                      <div className="flex-1">
                        <p className="text-[10px] text-yellow-300 font-bold uppercase">
                          {activeSearchField === 'pickup' ? 'Set Pickup Point' : 'Set Destination'}
                        </p>
                        <input
                          type="text"
                          autoFocus
                          value={searchText}
                          onChange={(e) => setSearchText(e.target.value)}
                          placeholder="Type college, street, mall, or hostel..."
                          className="w-full bg-white text-slate-900 text-xs font-semibold px-3 py-2 rounded-xl mt-1 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-3 space-y-2">
                      {/* Pin on Map Shortcut */}
                      <button
                        onClick={() => {
                          const target = activeSearchField;
                          setActiveSearchField(null);
                          setPinMode(target);
                        }}
                        className="w-full p-3 rounded-xl bg-purple-50 border border-purple-200 flex items-center gap-3 text-left cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-full bg-[#3B0764] text-[#FACC15] flex items-center justify-center shrink-0">
                          <Crosshair className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-extrabold text-[#3B0764]">
                            Choose on Interactive Map
                          </p>
                          <p className="text-[10px] text-slate-500">
                            Tap directly anywhere on Shah Alam map to pin exact spot
                          </p>
                        </div>
                      </button>

                      {/* Use Custom Typed Address Option */}
                      {searchText.trim().length > 1 && (
                        <button
                          onClick={handleUseTypedCustomAddress}
                          className="w-full p-3 rounded-xl bg-amber-50 border border-amber-300 flex items-center gap-3 text-left cursor-pointer"
                        >
                          <div className="w-8 h-8 rounded-full bg-[#FACC15] text-[#3B0764] flex items-center justify-center shrink-0">
                            <MapPin className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-extrabold text-slate-900 truncate">
                              Use "{searchText.trim()}"
                            </p>
                            <p className="text-[10px] text-slate-600">
                              Calculate custom distance-based route
                            </p>
                          </div>
                        </button>
                      )}

                      <p className="text-[10px] font-bold uppercase text-slate-400 pt-1 px-1">
                        Shah Alam & UiTM Locations
                      </p>

                      {ALL_SEARCHABLE_PLACES.filter(
                        (p) =>
                          p.name.toLowerCase().includes(searchText.toLowerCase()) ||
                          p.short.toLowerCase().includes(searchText.toLowerCase())
                      ).map((place) => (
                        <button
                          key={place.id}
                          onClick={() => handleSelectPlaceFromSearch(place)}
                          className="w-full p-2.5 rounded-xl hover:bg-slate-50 border border-slate-100 flex items-center justify-between text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <MapPin className="w-4 h-4 text-[#3B0764] shrink-0" />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-800 truncate">
                                {place.name}
                              </p>
                              <p className="text-[10px] text-slate-400">
                                {place.fixedFare
                                  ? `Fixed Campus Zone • RM${place.fixedFare.toFixed(2)}`
                                  : 'Shah Alam Area'}
                              </p>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: ACTIVITY / RIDE HISTORY */}
            {passengerTab === 'activity' && (
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                <h3 className="text-sm font-extrabold text-[#3B0764]">Your Campus Ride History</h3>
                {rideHistory.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold bg-purple-100 text-[#3B0764] px-2 py-0.5 rounded-full">
                        {item.id} • {item.rideType}
                      </span>
                      <span className="text-xs font-black text-[#3B0764]">
                        RM {item.fare.toFixed(2)}
                      </span>
                    </div>
                    <div className="text-xs space-y-1">
                      <p className="font-semibold text-slate-700 truncate">From: {item.pickup}</p>
                      <p className="font-bold text-slate-900 truncate">To: {item.destination}</p>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                      <span>{item.date}</span>
                      <span className="text-emerald-600 font-bold">{item.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 3: FARE RATES & CAMPUS INFO */}
            {passengerTab === 'bookings' && (
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                <h3 className="text-sm font-extrabold text-[#3B0764]">
                  UiTM Hybrid Fare Guide
                </h3>
                <div className="bg-purple-50 border border-purple-200 p-3 rounded-2xl text-xs space-y-1">
                  <p className="font-extrabold text-[#3B0764]">Distance-Based Formula</p>
                  <p className="text-slate-700">
                    Base Fare <strong>RM {baseFare.toFixed(2)}</strong> +{' '}
                    <strong>RM {ratePerKm.toFixed(2)} / km</strong> for custom pins & outside zones.
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
                  {zones
                    .filter((z) => z.fixedFare !== null)
                    .map((z) => (
                      <div key={z.id} className="p-3 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-bold text-slate-800">{z.short}</p>
                          <p className="text-[10px] text-slate-400">From UiTM Shah Alam</p>
                        </div>
                        <span className="font-black text-[#3B0764] bg-yellow-200 px-2.5 py-1 rounded-lg">
                          RM {z.fixedFare.toFixed(2)}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* TAB 4: STUDENT PROFILE & SAFETY */}
            {passengerTab === 'profile' && (
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                <div className="bg-[#3B0764] text-white p-4 rounded-2xl flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-[#FACC15] text-[#3B0764] font-black flex items-center justify-center text-base">
                    NA
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-sm font-extrabold">{DEMO_STUDENT.name}</h3>
                      <ShieldCheck className="w-4 h-4 text-[#FACC15]" />
                    </div>
                    <p className="text-[11px] text-purple-200">Matric ID: {DEMO_STUDENT.id}</p>
                    <p className="text-[10px] text-purple-300">{DEMO_STUDENT.faculty}</p>
                  </div>
                </div>

                <div className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-2.5">
                  <p className="text-xs font-extrabold text-slate-800">Campus Safety Toolkit</p>
                  <button
                    onClick={() => triggerSafetyDemo('Emergency Polis Bantuan UiTM')}
                    className="w-full py-2.5 px-3 rounded-xl bg-red-50 text-red-700 font-bold text-xs flex items-center justify-between border border-red-200 cursor-pointer"
                  >
                    <span>Emergency Assistance (Demo)</span>
                    <Phone className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => triggerSafetyDemo('Report Driver Form')}
                    className="w-full py-2.5 px-3 rounded-xl bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-between border border-slate-200 cursor-pointer"
                  >
                    <span>Report Driver Issue (Demo)</span>
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                  </button>
                </div>
              </div>
            )}

            {/* Passenger Bottom Navigation */}
            <div className="bg-white border-t border-slate-200 px-3 py-2 flex items-center justify-around shrink-0">
              {[
                { id: 'home', label: 'Home', icon: Home },
                { id: 'activity', label: 'Activity', icon: History },
                { id: 'bookings', label: 'Fares', icon: FileText },
                { id: 'profile', label: 'Profile', icon: User },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = passengerTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setPassengerTab(tab.id)}
                    className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl cursor-pointer ${
                      active ? 'text-[#3B0764] font-extrabold' : 'text-slate-400 font-medium'
                    }`}
                  >
                    <Icon className={`w-5 h-5 ${active ? 'text-[#3B0764]' : ''}`} />
                    <span className="text-[10px]">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ====================================================================
            4. DRIVER PARTNER INTERFACE (SHIFT CLOCK-IN / CLOCK-OUT & GRAB FLOW)
           ==================================================================== */}
        {appInterface === 'driver-app' && (
          <div className="flex-1 flex flex-col overflow-hidden bg-slate-100">
            {/* Driver Header */}
            <div className="bg-[#3B0764] text-white px-4 py-3 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FACC15] text-[#3B0764] font-black flex items-center justify-center text-xs">
                  AR
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-xs font-extrabold">{DEMO_DRIVER.name}</h2>
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isClockedIn ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'
                      }`}
                    />
                  </div>
                  <p className="text-[10px] text-purple-200">
                    {DEMO_DRIVER.vehicle} • {DEMO_DRIVER.plate}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setAppInterface('portal');
                }}
                className="text-[10px] bg-white/15 hover:bg-white/25 px-2.5 py-1.5 rounded-lg font-bold text-[#FACC15] flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3 h-3" />
                Sign Out
              </button>
            </div>

            {/* DRIVER TAB 1: DASHBOARD & SHIFT CLOCK-IN / CLOCK-OUT */}
            {driverTab === 'dashboard' && (
              <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
                {/* SHIFT CLOCK-IN / CLOCK-OUT CONSOLE */}
                <div
                  className={`rounded-2xl p-4 shadow-md border-2 transition ${
                    isClockedIn
                      ? 'bg-emerald-950 text-white border-emerald-500'
                      : 'bg-white text-slate-900 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                        isClockedIn
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {isClockedIn ? '● Shift Active (On Duty)' : '○ Off Duty (Clocked Out)'}
                    </span>
                    {isClockedIn && (
                      <span className="text-[11px] font-mono text-emerald-300">
                        Started {shiftStartTime}
                      </span>
                    )}
                  </div>

                  {isClockedIn ? (
                    <div className="space-y-3">
                      <div className="flex items-end justify-between">
                        <div>
                          <p className="text-[10px] text-emerald-300 uppercase font-semibold">
                            Active Shift Duration
                          </p>
                          <p className="text-2xl font-mono font-black tracking-wider text-white">
                            {formatDuration(shiftElapsedSeconds)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-emerald-300 uppercase font-semibold">
                            Shift Earnings
                          </p>
                          <p className="text-xl font-black text-[#FACC15]">
                            RM {driverShiftEarnings.toFixed(2)}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={handleClockOut}
                        disabled={!!activeDriverJob}
                        className={`w-full py-2.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 transition cursor-pointer ${
                          activeDriverJob
                            ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                            : 'bg-red-600 hover:bg-red-700 text-white shadow'
                        }`}
                      >
                        <Square className="w-3.5 h-3.5 fill-current" />
                        {activeDriverJob ? 'Complete Current Trip to Clock Out' : 'Clock Out & End Shift'}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-xs text-slate-600">
                        Verify your pre-shift checklist and <strong>Clock In</strong> to go online for UiTM Shah Alam student rides.
                      </p>

                      {/* Pre-Shift Checklist */}
                      <div className="space-y-1.5 bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-[11px]">
                        {[
                          { key: 'matric', label: 'UiTM Student Matric & Driving License valid' },
                          { key: 'fuel', label: 'Vehicle fuel & tyres checked for campus routes' },
                          { key: 'clean', label: 'Interior clean & passenger seatbelts ready' },
                        ].map((chk) => (
                          <label
                            key={chk.key}
                            onClick={() =>
                              setPreShiftChecks((prev) => ({
                                ...prev,
                                [chk.key]: !prev[chk.key],
                              }))
                            }
                            className="flex items-center gap-2 cursor-pointer text-slate-700 font-medium"
                          >
                            <input
                              type="checkbox"
                              checked={preShiftChecks[chk.key]}
                              onChange={() => {}}
                              className="accent-[#3B0764] w-3.5 h-3.5"
                            />
                            <span>{chk.label}</span>
                          </label>
                        ))}
                      </div>

                      <button
                        onClick={handleClockIn}
                        disabled={!preShiftChecks.matric || !preShiftChecks.fuel || !preShiftChecks.clean}
                        className="w-full bg-[#3B0764] disabled:bg-slate-300 hover:bg-purple-900 text-[#FACC15] disabled:text-slate-500 font-extrabold py-3 rounded-xl shadow-md text-xs flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        Clock In & Start Shift
                      </button>
                    </div>
                  )}
                </div>

                {/* ACTIVE GRAB-STYLE JOB WORKFLOW CARD */}
                {isClockedIn && activeDriverJob && (
                  <div className="bg-white border-2 border-[#3B0764] rounded-2xl p-3.5 shadow-lg space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="bg-[#FACC15] text-[#3B0764] text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase">
                        Active Job • {activeDriverJob.id}
                      </span>
                      <span className="text-sm font-black text-[#3B0764]">
                        RM {activeDriverJob.fare.toFixed(2)}
                      </span>
                    </div>

                    {/* Mini Map for Driver Navigation */}
                    <div className="h-32 rounded-xl overflow-hidden border border-slate-200">
                      <ShahAlamInteractiveMap
                        zones={zones}
                        pickup={activeDriverJob.pickup}
                        destination={activeDriverJob.destination}
                        showAllZones={false}
                      />
                    </div>

                    <div className="text-xs space-y-1 bg-slate-50 p-2.5 rounded-xl">
                      <p className="font-bold text-slate-900">
                        Passenger: {activeDriverJob.passengerName}
                      </p>
                      <p className="text-slate-600">
                        <strong className="text-emerald-700">Pickup:</strong> {activeDriverJob.pickup.name}
                      </p>
                      <p className="text-slate-600">
                        <strong className="text-[#3B0764]">Drop-off:</strong> {activeDriverJob.destination.name}
                      </p>
                    </div>

                    <button
                      onClick={handleAdvanceDriverJob}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-3 rounded-xl text-xs shadow flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {driverJobStage === 'heading_pickup' && 'Arrived at Pickup Point'}
                      {driverJobStage === 'arrived_pickup' && 'Confirm Passenger Picked Up'}
                      {driverJobStage === 'in_transit' &&
                        `Complete Drop-Off (+RM ${activeDriverJob.fare.toFixed(2)})`}
                    </button>
                  </div>
                )}

                {/* INCOMING RIDE REQUESTS WHEN CLOCKED IN */}
                {isClockedIn && !activeDriverJob && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                        Incoming Student Requests ({incomingRequests.length})
                      </h3>
                      <span className="text-[10px] font-bold text-emerald-700">Auto-Matching ON</span>
                    </div>

                    {incomingRequests.length === 0 ? (
                      <div className="bg-white p-5 rounded-2xl border border-slate-200 text-center space-y-2">
                        <p className="text-xs font-bold text-slate-700">No pending requests right now</p>
                        <button
                          onClick={() =>
                            setIncomingRequests([
                              {
                                id: `REQ-${Math.floor(910 + Math.random() * 80)}`,
                                passengerName: 'Aiman Zaki (UiTM)',
                                pickup: INITIAL_ZONES[0],
                                destination: INITIAL_ZONES[4], // Seksyen 6
                                fare: 4.00,
                                rideType: 'Private Ride',
                                distance: '2.4 km',
                                payment: 'E-Wallet',
                              },
                            ])
                          }
                          className="text-[11px] font-bold text-[#3B0764] underline cursor-pointer"
                        >
                          + Simulate New Student Ping
                        </button>
                      </div>
                    ) : (
                      incomingRequests.map((req) => (
                        <div
                          key={req.id}
                          className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-2.5"
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="text-[10px] font-bold bg-purple-100 text-[#3B0764] px-2 py-0.5 rounded-full">
                                {req.rideType} • {req.distance}
                              </span>
                              <p className="text-xs font-extrabold text-slate-900 mt-1">
                                {req.passengerName}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-base font-black text-emerald-700">
                                RM {req.fare.toFixed(2)}
                              </p>
                              <p className="text-[10px] text-slate-400">{req.payment}</p>
                            </div>
                          </div>

                          <div className="text-[11px] space-y-1 border-t border-slate-100 pt-2">
                            <p className="text-slate-700 truncate">
                              <strong className="text-emerald-600">Pickup:</strong> {req.pickup.name}
                            </p>
                            <p className="text-slate-700 truncate">
                              <strong className="text-[#3B0764]">Drop-off:</strong> {req.destination.name}
                            </p>
                          </div>

                          <div className="grid grid-cols-2 gap-2 pt-1">
                            <button
                              onClick={() =>
                                setIncomingRequests((prev) => prev.filter((r) => r.id !== req.id))
                              }
                              className="py-2 rounded-xl border border-slate-300 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                            >
                              Decline
                            </button>
                            <button
                              onClick={() => handleAcceptRequest(req)}
                              className="py-2 rounded-xl bg-[#3B0764] text-[#FACC15] text-xs font-extrabold shadow cursor-pointer"
                            >
                              Accept Job
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* Quick KPI Summary */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-white p-3 rounded-2xl border border-slate-200">
                    <p className="text-[10px] text-slate-500 font-bold">Total Completed Trips</p>
                    <p className="text-lg font-black text-[#3B0764]">{driverCompletedTrips}</p>
                  </div>
                  <div className="bg-white p-3 rounded-2xl border border-slate-200">
                    <p className="text-[10px] text-slate-500 font-bold">Driver Rating</p>
                    <p className="text-lg font-black text-amber-500 flex items-center gap-1">
                      {DEMO_DRIVER.rating} <Star className="w-4 h-4 fill-amber-400" />
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* DRIVER TAB 2: SHIFT HISTORY LOGS */}
            {driverTab === 'requests' && (
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                <h3 className="text-sm font-extrabold text-[#3B0764]">
                  Shift Clock-In / Clock-Out History
                </h3>
                {shiftLogs.map((log) => (
                  <div
                    key={log.id}
                    className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-slate-900">
                        {log.date} ({log.id})
                      </span>
                      <span className="font-black text-emerald-700">
                        +RM {log.earnings.toFixed(2)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      Clock In: <strong>{log.clockIn}</strong> • Clock Out: <strong>{log.clockOut}</strong>
                    </p>
                    <p className="text-[10px] text-slate-500">
                      Duration: {log.duration} • {log.trips} trips completed
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* DRIVER TAB 3: EARNINGS & ADMIN FARE EDITOR */}
            {driverTab === 'earnings' && (
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                <div className="bg-[#3B0764] text-white p-4 rounded-2xl">
                  <p className="text-[10px] text-purple-200 uppercase font-bold">
                    Cumulative Semester Earnings (Demo)
                  </p>
                  <p className="text-2xl font-black text-[#FACC15] mt-0.5">
                    RM {driverTotalEarnings.toFixed(2)}
                  </p>
                  <p className="text-[11px] text-purple-200 mt-1">
                    Current Shift: RM {driverShiftEarnings.toFixed(2)}
                  </p>
                </div>

                {/* Live Fare Configurator (Prototype Controls) */}
                <div className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-2.5">
                  <p className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-[#3B0764]" />
                    Campus Tariff Settings (Live Sync)
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500">Base Fare (RM)</label>
                      <input
                        type="number"
                        step="0.5"
                        value={baseFare}
                        onChange={(e) => setBaseFare(Math.max(0, Number(e.target.value)))}
                        className="w-full mt-0.5 px-2.5 py-1.5 border border-slate-300 rounded-lg font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500">Rate / KM (RM)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={ratePerKm}
                        onChange={(e) => setRatePerKm(Math.max(0, Number(e.target.value)))}
                        className="w-full mt-0.5 px-2.5 py-1.5 border border-slate-300 rounded-lg font-bold"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* DRIVER TAB 4: DRIVER PROFILE */}
            {driverTab === 'profile' && (
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2 text-xs">
                  <div className="flex items-center gap-3 pb-2 border-b border-slate-100">
                    <div className="w-12 h-12 rounded-full bg-[#3B0764] text-[#FACC15] font-black flex items-center justify-center text-base">
                      AR
                    </div>
                    <div>
                      <p className="font-extrabold text-sm text-slate-900">{DEMO_DRIVER.name}</p>
                      <p className="text-slate-500">Student ID: {DEMO_DRIVER.studentId}</p>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full mt-0.5">
                        <ShieldCheck className="w-3 h-3" /> Verified UiTM Driver
                      </span>
                    </div>
                  </div>
                  <p><strong>Vehicle:</strong> {DEMO_DRIVER.vehicle}</p>
                  <p><strong>Plate Number:</strong> {DEMO_DRIVER.plate}</p>
                  <p><strong>Faculty:</strong> {DEMO_DRIVER.faculty}</p>
                </div>
              </div>
            )}

            {/* Driver Bottom Navigation */}
            <div className="bg-white border-t border-slate-200 px-3 py-2 flex items-center justify-around shrink-0">
              {[
                { id: 'dashboard', label: 'Shift & Jobs', icon: LayoutDashboard },
                { id: 'requests', label: 'Shift Logs', icon: Clock },
                { id: 'earnings', label: 'Earnings', icon: DollarSign },
                { id: 'profile', label: 'Profile', icon: User },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = driverTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setDriverTab(tab.id)}
                    className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl cursor-pointer ${
                      active ? 'text-[#3B0764] font-extrabold' : 'text-slate-400 font-medium'
                    }`}
                  >
                    <Icon className={`w-5 h-5 ${active ? 'text-[#3B0764]' : ''}`} />
                    <span className="text-[10px]">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}