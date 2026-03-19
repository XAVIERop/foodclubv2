import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { motion, AnimatePresence } from 'framer-motion';
import { usePlacesAutocomplete } from '@/hooks/usePlacesAutocomplete';
import { GoogleMap, useJsApiLoader, Marker } from '@react-google-maps/api';
import { 
  Menu, UserCircle, Search, Clock, MapPin, 
  Car, Users, ArrowRight, X, ChevronLeft, Map as MapIcon, Key
} from 'lucide-react';
import { format } from 'date-fns';

interface LocationData {
  address: string;
  lat?: number;
  lng?: number;
}

type RideMode = 'solo' | 'share' | 'rent';

export default function MoveSearch() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  
  // Search State
  const [from, setFrom] = useState<LocationData>({ address: 'MUJ Campus' });
  const [to, setTo] = useState<LocationData>({ address: '' });
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [passengers, setPassengers] = useState(1);
  const [mode, setMode] = useState<RideMode>('solo');
  
  // UI State
  const [isExpanding, setIsExpanding] = useState(false);
  const [activeInput, setActiveInput] = useState<'from' | 'to' | null>(null);

  // Map Setup
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '',
    libraries: ['places'],
  });

  const defaultCenter = { lat: 26.8439, lng: 75.5652 }; // MUJ Campus as default
  const mapCenter = to.lat && to.lng ? { lat: to.lat, lng: to.lng } : from.lat && from.lng ? { lat: from.lat, lng: from.lng } : defaultCenter;

  const { inputRef: fromRef } = usePlacesAutocomplete({
    onSelect: (result) => setFrom(result),
  });
  const { inputRef: toRef } = usePlacesAutocomplete({
    onSelect: (result) => setTo(result),
  });

  const recentSearches = [
    { name: 'Jaipur Railway Station', address: 'Hasanpura, Jaipur', icon: <MapPin className="w-5 h-5" /> },
    { name: 'Terminal 2, Jaipur Airport', address: 'Sanganer, Jaipur', icon: <MapPin className="w-5 h-5" /> },
    { name: 'World Trade Park', address: 'Malviya Nagar, Jaipur', icon: <MapPin className="w-5 h-5" /> },
    { name: 'Sindhi Camp Bus Stand', address: 'Station Road, Jaipur', icon: <MapPin className="w-5 h-5" /> },
  ];

  const handleLaunch = () => {
    const params = new URLSearchParams();
    if (from.address) params.set('from', from.address);
    if (to.address) params.set('to', to.address);
    params.set('date', date);
    params.set('passengers', passengers.toString());

    if (mode === 'solo') {
      navigate('/move/dashboard'); // Existing Uber flow for solo
    } else if (mode === 'share') {
      navigate(`/move/results?${params.toString()}`); // Existing BlaBlaCar flow
    } else if (mode === 'rent') {
      navigate('/move/rentals'); // Existing Rental flow
    }
  };

  return (
    <div className="relative h-[100dvh] w-full bg-gray-100 font-bnb tracking-[Trim] overflow-hidden flex flex-col">
      
      {/* --- LAYER 1: THE MAP BACKGROUND --- */}
      <div className="absolute inset-0 z-0 bg-gray-300">
        {isLoaded ? (
          <GoogleMap
            mapContainerStyle={{ width: '100%', height: '65dvh' }}
            center={mapCenter}
            zoom={to.address ? 14 : 12}
            options={{
              disableDefaultUI: true,
              zoomControl: false,
              mapTypeControl: false,
              scaleControl: false,
              streetViewControl: false,
              rotateControl: false,
              fullscreenControl: false,
              styles: [
                {
                  featureType: "poi",
                  elementType: "labels",
                  stylers: [{ visibility: "off" }]
                }
              ]
            }}
          >
            {from.lat && from.lng && (
              <Marker position={{ lat: from.lat, lng: from.lng }} icon={{ url: 'http://maps.google.com/mapfiles/ms/icons/green-dot.png' }} />
            )}
            {to.lat && to.lng && (
              <Marker position={{ lat: to.lat, lng: to.lng }} icon={{ url: 'http://maps.google.com/mapfiles/ms/icons/red-dot.png' }} />
            )}
           </GoogleMap>
        ) : (
          <div className="w-full h-[65dvh] flex items-center justify-center bg-gray-200">
             <div className="w-6 h-6 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
          </div>
        )}
        
        {/* Subtle map gradient fade */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-gray-100 pointer-events-none" />
      </div>

      {/* --- LAYER 2: TOP NAVIGATION (Floating) --- */}
      <div className="absolute top-0 left-0 right-0 z-20 px-5 pt-12 pb-4 flex justify-between items-center bg-gradient-to-b from-black/50 to-transparent pointer-events-none">
        <button 
          onClick={() => navigate('/')}
          className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-lg pointer-events-auto"
        >
          <Menu className="w-5 h-5 text-gray-900" />
        </button>
        <button 
          onClick={() => navigate('/profile')}
          className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-lg pointer-events-auto overflow-hidden p-0.5"
        >
          {profile?.avatar_url || user?.user_metadata?.avatar_url ? (
            <img src={profile?.avatar_url || user?.user_metadata?.avatar_url} alt="Profile" className="w-full h-full rounded-full object-cover" />
          ) : (
            <UserCircle className="w-10 h-10 text-gray-400" />
          )}
        </button>
      </div>

      {/* --- LAYER 3: UBER-STYLE BOTTOM SHEET --- */}
      <motion.div 
        layout
        className="absolute bottom-0 left-0 right-0 z-30 bg-white rounded-t-3xl shadow-[0_-10px_40px_rgba(0,0,0,0.15)] flex flex-col"
        animate={{ height: isExpanding ? '92dvh' : 'auto' }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
      >
        <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mt-3 mb-1 shrink-0" />

        {/* --- STATE 1: COLLAPSED (DEFAULT) --- */}
        {!isExpanding && !to.address && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="px-5 pb-8 pt-4">
            
            <h1 className="text-2xl font-bold text-gray-900 mb-5 tracking-tight">Where to?</h1>
            
            {/* The Big Search Pill */}
            <div 
              onClick={() => setIsExpanding(true)}
              className="bg-gray-100 rounded-2xl p-4 flex items-center gap-3 w-full shadow-inner cursor-pointer hover:bg-gray-200 transition-colors"
            >
              <Search className="w-5 h-5 text-gray-900 shrink-0 stroke-[2.5]" />
              <span className="text-gray-500 font-semibold text-lg">Enter destination</span>
            </div>

            {/* Quick Modes Row */}
            <div className="flex justify-between mt-6 gap-3">
              {[
                { id: 'solo', icon: Car, label: 'Solo Ride' },
                { id: 'share', icon: Users, label: 'Carpool' },
                { id: 'rent', icon: Key, label: 'Rentals' },
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => { setMode(m.id as RideMode); if (m.id === 'rent') handleLaunch(); else setIsExpanding(true); }}
                  className="flex-1 flex items-center justify-center gap-2 bg-gray-50 border border-gray-100 rounded-xl py-3 shadow-sm"
                >
                  <m.icon className="w-4 h-4 text-gray-600" />
                  <span className="text-sm font-semibold text-gray-800">{m.label}</span>
                </button>
              ))}
            </div>

            {/* Recent Places List */}
            <div className="mt-8 space-y-0 relative">
              <div className="absolute left-[20px] top-6 bottom-6 w-px border-l-2 border-dashed border-gray-200" />
              {recentSearches.slice(0, 3).map((place, i) => (
                <div 
                  key={i} 
                  onClick={() => { setTo({ address: place.name }); setIsExpanding(true); setActiveInput('to'); }}
                  className="flex items-center gap-4 py-4 cursor-pointer relative z-10 bg-white"
                >
                  <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5 text-gray-600" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-gray-900">{place.name}</h3>
                    <p className="text-xs text-gray-500">{place.address}</p>
                  </div>
                </div>
              ))}
            </div>
            
          </motion.div>
        )}

        {/* --- STATE 2: EXPANDED (SEARCHING OR CONFIRMING) --- */}
        {(isExpanding || to.address) && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col h-full bg-white">
            
            {/* Header / Editor */}
            <div className="px-5 pt-2 pb-5 border-b border-gray-100 shrink-0 bg-white shadow-sm z-10">
              <div className="flex items-start gap-4">
                {/* Back Button */}
                <button 
                  onClick={() => { setIsExpanding(false); setTo({ address: '' }); }}
                  className="mt-3 w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center shrink-0"
                >
                  <ChevronLeft className="w-5 h-5 text-gray-900 pr-0.5" />
                </button>
                
                {/* Inputs Container */}
                <div className="flex-1 space-y-2 relative">
                  {/* Visual Route Line */}
                  <div className="absolute left-[13px] top-[24px] bottom-[24px] w-0.5 bg-gray-900" />
                  
                  {/* From Input */}
                  <div className="relative flex items-center bg-gray-100 rounded-xl h-12 px-3">
                    <div className="w-2.5 h-2.5 rounded-full bg-gray-400 shrink-0 mr-3" />
                    <input
                      ref={fromRef}
                      type="text"
                      placeholder="Current location"
                      value={from.address}
                      onChange={(e) => { setFrom({ address: e.target.value }); setActiveInput('from'); }}
                      onFocus={() => setActiveInput('from')}
                      className="w-full bg-transparent outline-none text-gray-900 font-medium text-base truncate pr-8"
                    />
                    {from.address && (
                      <button onClick={() => setFrom({address: ''})} className="absolute right-3 p-1">
                         <X className="w-4 h-4 text-gray-400" />
                      </button>
                    )}
                  </div>
                  
                  {/* To Input */}
                  <div className="relative flex items-center bg-gray-100 rounded-xl h-12 px-3 border-2 border-transparent focus-within:border-gray-900 transition-colors">
                    <div className="w-2.5 h-2.5 shrink-0 mr-3 bg-gray-900 shadow-[0_0_0_2px_#f3f4f6]" />
                    <input
                      ref={toRef}
                      type="text"
                      placeholder="Where to?"
                      value={to.address}
                      onChange={(e) => { setTo({ address: e.target.value }); setActiveInput('to'); }}
                      onFocus={() => setActiveInput('to')}
                      autoFocus={!to.address}
                      className="w-full bg-transparent outline-none text-gray-900 font-medium text-base truncate pr-8"
                    />
                     {to.address && (
                      <button onClick={() => setTo({address: ''})} className="absolute right-3 p-1">
                         <X className="w-4 h-4 text-gray-400" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Content Area (Scrollable) */}
            <div className="flex-1 overflow-y-auto px-5 py-2 pb-32">
              
              {/* If entering destination (show recent searches) */}
              {isExpanding && !to.address && (
                <div className="mt-4">
                  {recentSearches.map((place, i) => (
                    <div 
                      key={i} 
                      onClick={() => { setTo({ address: place.name }); setIsExpanding(false); }}
                      className="flex items-center gap-4 py-4 border-b border-gray-50 cursor-pointer"
                    >
                      <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                        {place.icon}
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-gray-900">{place.name}</h3>
                        <p className="text-xs text-gray-500">{place.address}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* If destination is set (show vehicle selection) */}
              {!isExpanding && to.address && (
                <div className="mt-6 space-y-6">
                  <h3 className="text-lg font-bold text-gray-900">Choose a ride</h3>
                  
                  {/* Mode Tabs */}
                  <div className="flex bg-gray-100 rounded-xl p-1 relative">
                    <motion.div 
                      layoutId="modeHighlight"
                      className="absolute inset-y-1 bg-white rounded-lg shadow-sm"
                      style={{
                        width: 'calc(100% / 3 - 4px)',
                        left: mode === 'solo' ? '4px' : mode === 'share' ? 'calc(50% - (100% / 6) + 2px)' : 'calc(100% - (100% / 3) )'
                      }}
                      transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                    />
                    {[
                      { id: 'solo', label: 'Cab (Solo)' },
                      { id: 'share', label: 'Carpool' },
                      { id: 'rent', label: 'Rent' },
                    ].map((m) => (
                      <button
                        key={m.id}
                        onClick={() => setMode(m.id as RideMode)}
                        className={`flex-1 py-2.5 text-sm font-semibold relative z-10 transition-colors ${mode === m.id ? 'text-gray-900' : 'text-gray-500'}`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {/* Pricing/Info Cards based on Mode */}
                  <div className="space-y-3">
                    {mode === 'solo' && (
                      <div className="flex items-center justify-between p-4 rounded-2xl border-2 border-gray-900 bg-gray-50 cursor-pointer">
                        <div className="flex items-center gap-4">
                          <img src="https://ik.imagekit.io/foodclub/Circl/car.png" className="w-16 object-contain" alt="Car" />
                          <div>
                            <h4 className="font-bold text-gray-900 text-lg">Circl Go</h4>
                            <div className="flex items-center gap-1 text-xs text-gray-500">
                              <UserCircle className="w-3 h-3" /> 4 <div className="w-1 h-1 rounded-full bg-gray-300 mx-1" /> 2 mins away
                            </div>
                          </div>
                        </div>
                        <span className="font-bold text-lg">₹250 - ₹300</span>
                      </div>
                    )}

                    {mode === 'share' && (
                      <div className="flex items-center justify-between p-4 rounded-2xl border-2 border-gray-900 bg-gray-50 cursor-pointer">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 rounded-full bg-[#e8f0fe] flex items-center justify-center shrink-0">
                            <Users className="w-7 h-7 text-[#0f53fa]" />
                          </div>
                          <div>
                            <h4 className="font-bold text-gray-900 text-lg">Circl Share</h4>
                            <div className="flex items-center gap-1 text-xs text-gray-500">
                              Shared ride <div className="w-1 h-1 rounded-full bg-gray-300 mx-1" /> Student Drivers
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-lg text-emerald-600 border-b border-emerald-600/30 border-dashed">₹50 - ₹120</span>
                          <p className="text-[10px] text-gray-500 font-medium">Est. shared fare</p>
                        </div>
                      </div>
                    )}
                    
                     {mode === 'rent' && (
                      <div className="flex items-center justify-between p-4 rounded-2xl border-2 border-gray-900 bg-gray-50 cursor-pointer">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
                            <Key className="w-6 h-6 text-orange-600" />
                          </div>
                          <div>
                            <h4 className="font-bold text-gray-900 text-lg">Self-Drive Rent</h4>
                            <div className="flex items-center gap-1 text-xs text-gray-500">
                              Bikes & Cars <div className="w-1 h-1 rounded-full bg-gray-300 mx-1" /> Drive yourself
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-base">View Map</span>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {/* Preferences for Carpool (Visible only on share) */}
                  {mode === 'share' && (
                    <div className="flex items-center justify-between bg-gray-50 border border-gray-100 rounded-xl p-3">
                       <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="bg-transparent font-medium text-sm text-gray-900 outline-none w-[110px]"
                        min={format(new Date(), 'yyyy-MM-dd')}
                      />
                      <div className="w-px h-6 bg-gray-200" />
                      <div className="flex items-center gap-3">
                        <button
                          className="w-7 h-7 rounded-sm border border-gray-200 flex items-center justify-center text-gray-600 bg-white"
                          onClick={() => setPassengers(Math.max(1, passengers - 1))}
                        >−</button>
                        <span className="font-semibold text-sm w-16 text-center">{passengers} Seat{passengers > 1 ? 's' : ''}</span>
                        <button
                          className="w-7 h-7 rounded-sm border border-gray-200 flex items-center justify-center text-gray-600 bg-white"
                          onClick={() => setPassengers(Math.min(8, passengers + 1))}
                        >+</button>
                      </div>
                    </div>
                  )}

                </div>
              )}
            </div>

            {/* Launch Button Pin-to-bottom */}
            {!isExpanding && to.address && (
              <div className="absolute bottom-0 left-0 right-0 p-5 bg-gradient-to-t from-white via-white to-transparent pt-10">
                <button
                  onClick={handleLaunch}
                  className="w-full bg-gray-900 hover:bg-black text-white font-bold text-lg py-4 rounded-2xl shadow-xl flex items-center justify-center gap-2 group transition-all active:scale-95"
                >
                  Confirm {mode === 'solo' ? 'Circl Go' : mode === 'share' ? 'Circl Share' : 'Circl Rent'}
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            )}
            
          </motion.div>
        )}
      </motion.div>

    </div>
  );
}
