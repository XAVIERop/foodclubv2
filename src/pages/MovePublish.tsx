import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { moveDb as supabase } from '@/lib/moveSupabase';
import { usePlacesAutocomplete } from '@/hooks/usePlacesAutocomplete';
import { calculateDistance, calculatePrice } from '@/utils/distanceCalculator';
import { bookSharedRideSeatAtomically } from '@/utils/atomicBooking';
import { Calendar, Users, ArrowRight, Star, Loader2, Car, ArrowLeft, ChevronRight, MapPin } from 'lucide-react';
import { toast } from 'sonner';

interface LocationData {
  address: string;
  lat?: number;
  lng?: number;
}

interface AvailableDriver {
  user_id: string;
  name: string;
  vehicle_type: string;
  vehicle_model: string;
  vehicle_number: string;
  rating: number;
  price_per_km: number;
  base_fare: number;
  shared_ride_seats: number;
  distance_km?: number;
  driver_photo_url?: string;
}

type Step = 'details' | 'drivers' | 'confirm';

export default function MovePublish() {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Step state
  const [step, setStep] = useState<Step>('details');

  // Form
  const [from, setFrom] = useState<LocationData>({ address: '' });
  const [to, setTo] = useState<LocationData>({ address: '' });
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [seats, setSeats] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  // Driver selection
  const [drivers, setDrivers] = useState<AvailableDriver[]>([]);
  const [loadingDrivers, setLoadingDrivers] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<AvailableDriver | null>(null);

  // Pricing
  const [distance, setDistance] = useState(0);
  const [pricePerSeat, setPricePerSeat] = useState(0);
  const [totalPrice, setTotalPrice] = useState(0);

  const { inputRef: fromDesktopRef } = usePlacesAutocomplete({ onSelect: (r) => setFrom(r) });
  const { inputRef: toDesktopRef } = usePlacesAutocomplete({ onSelect: (r) => setTo(r) });
  const { inputRef: fromMobileRef } = usePlacesAutocomplete({ onSelect: (r) => setFrom(r) });
  const { inputRef: toMobileRef } = usePlacesAutocomplete({ onSelect: (r) => setTo(r) });

  const fetchDrivers = useCallback(async () => {
    if (!from.address || !to.address) return;
    setLoadingDrivers(true);
    try {
      // Fetch online drivers
      const { data: driverProfiles, error } = await supabase
        .from('driver_profiles')
        .select('user_id, vehicle_type, vehicle_model, vehicle_number, rating, price_per_km, base_fare, shared_ride_seats, driver_photo_url, current_latitude, current_longitude, is_online')
        .eq('is_online', true);

      if (error) throw error;
      if (!driverProfiles || driverProfiles.length === 0) {
        setDrivers([]);
        return;
      }

      const userIds = driverProfiles.map((d: any) => d.user_id);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, name')
        .in('id', userIds);

      const nameMap: Record<string, string> = {};
      if (profiles) profiles.forEach((p: any) => { nameMap[p.id] = p.name; });

      // Filter out busy drivers (with active rides)
      const { data: activeRides } = await supabase
        .from('on_demand_cabs')
        .select('driver_id')
        .not('driver_id', 'is', null)
        .in('status', ['accepted', 'on_the_way', 'in_progress']);

      const { data: activeShared } = await supabase
        .from('cab_rides')
        .select('driver_id')
        .not('driver_id', 'is', null)
        .in('status', ['accepted', 'on_the_way', 'in_progress']);

      const busyIds = new Set<string>();
      (activeRides || []).forEach((r: any) => { if (r.driver_id) busyIds.add(r.driver_id); });
      (activeShared || []).forEach((r: any) => { if (r.driver_id) busyIds.add(r.driver_id); });

      // Calculate distance
      const dist = await calculateDistance(
        { address: from.address, lat: from.lat, lng: from.lng },
        { address: to.address, lat: to.lat, lng: to.lng }
      );
      setDistance(dist);

      const formatted: AvailableDriver[] = driverProfiles
        .filter((d: any) => !busyIds.has(d.user_id))
        .map((d: any) => ({
          user_id: d.user_id,
          name: nameMap[d.user_id] || 'Driver',
          vehicle_type: d.vehicle_type || 'Car',
          vehicle_model: d.vehicle_model || '',
          vehicle_number: d.vehicle_number || '',
          rating: d.rating || 4.5,
          price_per_km: d.price_per_km || 15,
          base_fare: d.base_fare || 0,
          shared_ride_seats: d.shared_ride_seats || 4,
          driver_photo_url: d.driver_photo_url,
        }));

      setDrivers(formatted);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load drivers');
    } finally {
      setLoadingDrivers(false);
    }
  }, [from.address, to.address, from.lat, from.lng, to.lat, to.lng]);

  // Recalculate price when driver or distance changes
  useEffect(() => {
    if (selectedDriver && distance > 0) {
      const total = calculatePrice(distance, selectedDriver.price_per_km) + selectedDriver.base_fare;
      const perSeat = total / Math.max(seats, 1);
      setTotalPrice(Math.round(total * 100) / 100);
      setPricePerSeat(Math.round(perSeat * 100) / 100);
    }
  }, [selectedDriver, distance, seats]);

  const handleContinueToDrivers = () => {
    if (!from.address || !to.address || !date || !time) {
      toast.error('Please fill all fields');
      return;
    }
    setStep('drivers');
    fetchDrivers();
  };

  const handleSelectDriver = (driver: AvailableDriver) => {
    setSelectedDriver(driver);
    setStep('confirm');
  };

  const handlePublish = async () => {
    if (!user || !selectedDriver || !from.address || !to.address) return;

    setSubmitting(true);
    try {
      const departureTime = new Date(`${date}T${time}`);

      // Get driver capacity
      const driverCapacity = selectedDriver.shared_ride_seats || 4;

      const rideData: any = {
        driver_id: selectedDriver.user_id,
        route_from: from.address,
        route_to: to.address,
        departure_time: departureTime.toISOString(),
        total_seats: driverCapacity,
        available_seats: driverCapacity,
        price_per_seat: pricePerSeat,
        status: 'requested',
      };

      if (distance > 0) rideData.distance_km = distance;

      const { data: ride, error: rideError } = await supabase
        .from('cab_rides')
        .insert(rideData)
        .select()
        .single();

      if (rideError) throw rideError;

      // Atomic seat booking for the creator
      const result = await bookSharedRideSeatAtomically(
        ride.id,
        user.id,
        seats,
        from.address,
        to.address,
        from.lat,
        from.lng,
        to.lat,
        to.lng
      );

      if (!result.success) {
        toast.error(result.error || 'Failed to book seats');
        return;
      }

      toast.success('Ride published! Waiting for driver to accept.');
      navigate('/move/your-rides');
    } catch (err: any) {
      toast.error(err.message || 'Failed to publish ride');
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-white md:bg-gray-50 flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-gray-500 mb-4">Sign in to publish a ride</p>
          <button onClick={() => navigate('/auth')} className="bg-gray-900 hover:bg-black text-white px-6 py-3 rounded-xl font-medium">
            Sign In
          </button>
        </div>
      </div>
    );
  }

  // ============ Step: Details ============
  const DetailsStep = ({ mobile }: { mobile?: boolean }) => {
    const bgCard = mobile ? 'bg-white border border-gray-100 shadow-sm' : 'border border-gray-200';
    const textPrimary = 'text-gray-900';
    const textMuted = 'text-gray-500';
    const inputClass = mobile
      ? 'flex-1 bg-transparent text-gray-900 placeholder-gray-400 outline-none text-base font-medium'
      : 'flex-1 text-gray-900 placeholder-gray-400 outline-none text-base border-b border-gray-200 pb-3 focus:border-gray-900 transition-colors';

    return (
      <div className="space-y-3 md:space-y-6">
        {mobile ? (
          <>
            <div className={`${bgCard} rounded-2xl overflow-hidden`}>
              <div className="flex items-center gap-3 px-4 py-4">
                <div className="w-2.5 h-2.5 rounded-full border-2 border-gray-900 flex-shrink-0" />
                <input ref={fromMobileRef} type="text" placeholder="Leaving from" value={from.address} onChange={(e) => setFrom({ address: e.target.value })} className={inputClass} />
              </div>
            </div>
            <div className={`${bgCard} rounded-2xl overflow-hidden`}>
              <div className="flex items-center gap-3 px-4 py-4">
                <div className="w-2.5 h-2.5 rounded-full bg-gray-900 flex-shrink-0" />
                <input ref={toMobileRef} type="text" placeholder="Going to" value={to.address} onChange={(e) => setTo({ address: e.target.value })} className={inputClass} />
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full border-2 border-gray-800 flex-shrink-0" />
              <input ref={fromDesktopRef} type="text" placeholder="Leaving from" value={from.address} onChange={(e) => setFrom({ address: e.target.value })} className={inputClass} />
            </div>
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-gray-800 flex-shrink-0" />
              <input ref={toDesktopRef} type="text" placeholder="Going to" value={to.address} onChange={(e) => setTo({ address: e.target.value })} className={inputClass} />
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className={`${bgCard} rounded-2xl overflow-hidden`}>
            <div className="flex items-center gap-2 px-4 py-4">
              <Calendar className={`h-5 w-5 ${textMuted}`} />
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`flex-1 bg-transparent ${textPrimary} font-medium outline-none text-sm`} />
            </div>
          </div>
          <div className={`${bgCard} rounded-2xl overflow-hidden`}>
            <div className="flex items-center gap-2 px-4 py-4">
              <svg viewBox="0 0 24 24" className={`h-5 w-5 ${textMuted}`} fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>
              <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={`flex-1 bg-transparent ${textPrimary} font-medium outline-none text-sm`} />
            </div>
          </div>
        </div>

        <div className={`${bgCard} rounded-2xl overflow-hidden`}>
          <div className="flex items-center justify-between px-4 py-4">
            <div className="flex items-center gap-3">
              <Users className={`h-5 w-5 ${textMuted}`} />
              <span className={`${textPrimary} font-medium text-sm`}>Seats you need</span>
            </div>
            <div className="flex items-center gap-3">
              <button className={`w-8 h-8 rounded-full border border-gray-300 text-gray-600 hover:border-gray-900 bg-white shadow-sm flex items-center justify-center disabled:opacity-30`} onClick={() => setSeats(Math.max(1, seats - 1))} disabled={seats <= 1}>−</button>
              <span className={`${textPrimary} font-bold w-4 text-center`}>{seats}</span>
              <button className={`w-8 h-8 rounded-full border border-gray-300 text-gray-600 hover:border-gray-900 bg-white shadow-sm flex items-center justify-center disabled:opacity-30`} onClick={() => setSeats(Math.min(6, seats + 1))} disabled={seats >= 6}>+</button>
            </div>
          </div>
        </div>

        <button
          onClick={handleContinueToDrivers}
          className={`w-full bg-gray-900 hover:bg-black text-white font-bold py-4 rounded-2xl transition-all shadow-md active:scale-95 text-lg mt-4 flex items-center justify-center gap-2`}
        >
          Find available drivers
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  };

  // ============ Step: Driver Selection ============
  const DriversStep = ({ mobile }: { mobile?: boolean }) => {
    const bgCard = mobile ? 'bg-white border border-gray-100 shadow-sm' : 'bg-white border border-gray-200';
    const textPrimary = 'text-gray-900';
    const textMuted = 'text-gray-500';

    return (
      <div className="space-y-4">
        <button onClick={() => setStep('details')} className={`flex items-center gap-2 ${textMuted} font-medium text-sm mb-2 hover:text-gray-900`}>
          <ArrowLeft className="h-4 w-4" /> Back to details
        </button>

        <div className={`bg-gray-50 border-gray-200 border rounded-2xl p-4`}>
          <div className="flex items-center gap-2 text-xs">
            <MapPin className={`h-3 w-3 ${textMuted}`} />
            <span className={textMuted}>{from.address} → {to.address}</span>
            {distance > 0 && <span className={textMuted}>· {distance.toFixed(1)} km</span>}
          </div>
        </div>

        <h3 className={`${textPrimary} font-bold text-base`}>Select a driver</h3>
        <p className={`${textMuted} text-sm`}>Choose a driver for your shared ride. They'll be notified to accept or decline.</p>

        {loadingDrivers ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className={`h-8 w-8 animate-spin text-gray-900`} />
          </div>
        ) : drivers.length === 0 ? (
          <div className={`${bgCard} rounded-2xl p-8 text-center`}>
            <Car className={`h-12 w-12 mx-auto mb-3 ${textMuted}`} />
            <p className={`${textPrimary} font-bold mb-1`}>No drivers available</p>
            <p className={`${textMuted} text-sm font-medium`}>Try again later or check back soon</p>
          </div>
        ) : (
          <div className="space-y-3">
            {drivers.map((driver) => {
              const estTotal = distance > 0
                ? calculatePrice(distance, driver.price_per_km) + driver.base_fare
                : 0;
              const estPerSeat = estTotal / Math.max(seats, 1);

              return (
                <button
                  key={driver.user_id}
                  onClick={() => handleSelectDriver(driver)}
                  className={`w-full ${bgCard} rounded-2xl p-4 text-left hover:shadow-md hover:bg-gray-50 transition-all`}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-900 text-lg font-bold flex-shrink-0">
                      {driver.name[0]?.toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`${textPrimary} font-medium text-sm`}>{driver.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Star className="h-3 w-3 text-yellow-400 fill-yellow-400" />
                        <span className={`${textMuted} text-xs`}>{Number(driver.rating).toFixed(1)}</span>
                        <span className={textMuted}>·</span>
                        <span className={`${textMuted} text-xs`}>{driver.vehicle_model}</span>
                        <span className={textMuted}>·</span>
                        <span className={`${textMuted} text-xs`}>{driver.shared_ride_seats} seats</span>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      {estPerSeat > 0 && (
                        <p className={`${textPrimary} font-bold`}>₹{estPerSeat.toFixed(0)}</p>
                      )}
                      <p className={`${textMuted} text-xs`}>per seat</p>
                    </div>
                    <ChevronRight className={`h-4 w-4 ${textMuted} flex-shrink-0`} />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  // ============ Step: Confirm ============
  const ConfirmStep = ({ mobile }: { mobile?: boolean }) => {
    const bgCard = mobile ? 'bg-white border border-gray-100 shadow-sm' : 'bg-gray-50 border border-gray-200';
    const textPrimary = 'text-gray-900';
    const textMuted = 'text-gray-500';

    if (!selectedDriver) return null;

    return (
      <div className="space-y-4">
        <button onClick={() => { setSelectedDriver(null); setStep('drivers'); }} className={`flex items-center gap-2 ${textMuted} font-medium text-sm mb-2 hover:text-gray-900`}>
          <ArrowLeft className="h-4 w-4" /> Change driver
        </button>

        <h3 className={`${textPrimary} font-bold text-lg`}>Confirm your ride</h3>

        {/* Route */}
        <div className={`${bgCard} rounded-2xl p-4`}>
          <div className="flex gap-3">
            <div className="flex flex-col items-center pt-1.5">
              <div className={`w-2.5 h-2.5 rounded-full border-2 border-gray-900`} />
              <div className={`w-0.5 flex-1 bg-gray-200 my-1 min-h-[32px]`} />
              <div className={`w-2.5 h-2.5 rounded-full bg-gray-900`} />
            </div>
            <div className="flex-1 space-y-5">
              <div>
                <p className={`${textPrimary} font-bold text-sm`}>{from.address}</p>
                <p className={`${textMuted} font-medium text-xs mt-0.5`}>{date} at {time}</p>
              </div>
              <p className={`${textPrimary} font-bold text-sm`}>{to.address}</p>
            </div>
          </div>
        </div>

        {/* Driver */}
        <div className={`${bgCard} rounded-2xl p-4`}>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-900 font-bold text-lg">
              {selectedDriver.name[0]?.toUpperCase()}
            </div>
            <div className="flex-1">
              <p className={`${textPrimary} font-bold`}>{selectedDriver.name}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <Star className="h-3 w-3 text-yellow-400 fill-yellow-400" />
                <span className={`${textMuted} text-xs`}>{Number(selectedDriver.rating).toFixed(1)}</span>
                <span className={textMuted}>·</span>
                <span className={`${textMuted} text-xs`}>{selectedDriver.vehicle_model} · {selectedDriver.vehicle_number}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Price breakdown */}
        <div className={`${bgCard} rounded-2xl p-4 space-y-3`}>
          {distance > 0 && (
            <div className="flex justify-between text-sm font-medium">
              <span className={textMuted}>Distance</span>
              <span className={textPrimary}>{distance.toFixed(1)} km</span>
            </div>
          )}
          <div className="flex justify-between text-sm font-medium">
            <span className={textMuted}>Seats</span>
            <span className={textPrimary}>{seats}</span>
          </div>
          {distance > 0 && (
            <div className="flex justify-between text-sm font-medium">
              <span className={textMuted}>Rate</span>
              <span className={textPrimary}>₹{selectedDriver.price_per_km}/km</span>
            </div>
          )}
          <div className={`pt-3 border-t border-gray-200 flex justify-between`}>
            <span className={`${textPrimary} font-bold`}>Price per seat</span>
            <span className={`${textPrimary} font-bold text-lg`}>₹{pricePerSeat.toFixed(2)}</span>
          </div>
        </div>

        <p className={`${textMuted} text-xs font-medium text-center`}>
          The driver will be notified and can accept or decline your ride request.
        </p>

        <button
          onClick={handlePublish}
          disabled={submitting}
          className={`w-full bg-gray-900 hover:bg-black text-white font-bold py-4 rounded-2xl transition-all shadow-md active:scale-95 text-lg disabled:opacity-50 flex items-center justify-center gap-2`}
        >
          {submitting ? (
            <><Loader2 className="h-5 w-5 animate-spin" /> Publishing...</>
          ) : (
            <>Publish ride · ₹{pricePerSeat.toFixed(0)}/seat</>
          )}
        </button>
      </div>
    );
  };

  const StepContent = ({ mobile }: { mobile?: boolean }) => {
    switch (step) {
      case 'details': return <DetailsStep mobile={mobile} />;
      case 'drivers': return <DriversStep mobile={mobile} />;
      case 'confirm': return <ConfirmStep mobile={mobile} />;
    }
  };

  const stepTitle = step === 'details' ? 'Publish a ride' : step === 'drivers' ? 'Choose a driver' : 'Confirm ride';
  const stepSubtitle = step === 'details' ? 'Share your trip and split costs with fellow students' : step === 'drivers' ? 'Select a driver for your shared ride' : 'Review and publish your ride';

  return (
    <div className="min-h-screen bg-white md:bg-gray-50">
      {/* Desktop */}
      <div className="hidden md:block">
        <div className="max-w-2xl mx-auto py-10 px-6">
          <h1 className="text-3xl font-extrabold text-gray-900 mb-2 tracking-tight">{stepTitle}</h1>
          <p className="text-gray-500 font-medium mb-8">{stepSubtitle}</p>
          <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-8">
            <StepContent />
          </div>
        </div>
      </div>

      {/* Mobile */}
      <div className="md:hidden min-h-[100dvh] bg-gray-50 pb-24">
        <div className="px-5 pt-12 pb-6 bg-white shadow-sm rounded-b-3xl relative z-10 mb-4">
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">{stepTitle}</h1>
          <p className="text-gray-500 font-medium mt-1">{stepSubtitle}</p>
        </div>
        <div className="px-5">
          <StepContent mobile />
        </div>
      </div>
    </div>
  );
}
