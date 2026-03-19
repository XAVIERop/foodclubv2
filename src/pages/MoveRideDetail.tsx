import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { moveDb as supabase } from '@/lib/moveSupabase';
import { ArrowLeft, Star, Shield, Car, Users, ChevronRight, Share2, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import BookingDialog from '@/components/move/booking/BookingDialog';

interface RideDetail {
  id: string;
  route_from: string;
  route_to: string;
  departure_time: string;
  total_seats: number;
  available_seats: number;
  price_per_seat: number;
  status: string;
  driver_id: string | null;
  created_by: string;
  driver?: { name: string; rating: number; photo?: string; vehicle_model?: string; vehicle_type?: string; vehicle_number?: string; total_rides?: number };
  passengers: { name: string; photo?: string; from: string; to: string; seats: number }[];
}

export default function MoveRideDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [ride, setRide] = useState<RideDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [alreadyBooked, setAlreadyBooked] = useState(false);
  const [bookingDialog, setBookingDialog] = useState<{
    isOpen: boolean;
    sharedRideId?: string;
    availableSeats?: number;
  }>({ isOpen: false });

  useEffect(() => {
    if (id) fetchRide(id);

    // Realtime: refresh on ride/booking changes
    const channel = supabase
      .channel(`ride-detail-${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'cab_rides', filter: `id=eq.${id}` }, () => {
        if (id) fetchRide(id);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'cab_bookings' }, (payload: any) => {
        if (id && payload.new?.ride_id === id) fetchRide(id);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [id]);

  const fetchRide = async (rideId: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('cab_rides')
        .select('*')
        .eq('id', rideId)
        .single();

      if (error || !data) {
        toast.error('Ride not found');
        navigate('/move');
        return;
      }

      let driver = null;
      if (data.driver_id) {
        const { data: dp } = await supabase
          .from('driver_profiles')
          .select('user_id, vehicle_model, vehicle_type, vehicle_number, rating, total_rides')
          .eq('user_id', data.driver_id)
          .single();

        const { data: profile } = await supabase
          .from('profiles')
          .select('name')
          .eq('id', data.driver_id)
          .single();

        if (dp) {
          driver = {
            name: profile?.name || 'Driver',
            rating: dp.rating,
            vehicle_model: dp.vehicle_model,
            vehicle_type: dp.vehicle_type,
            vehicle_number: dp.vehicle_number,
            total_rides: dp.total_rides,
          };
        }
      }

      const { data: bookings } = await supabase
        .from('cab_bookings')
        .select('student_id, seats_booked, pickup_location, dropoff_location')
        .eq('ride_id', rideId);

      // Check if current user already has a booking
      if (user && bookings) {
        setAlreadyBooked(bookings.some((b: any) => b.student_id === user.id));
      }

      const passengers: RideDetail['passengers'] = [];
      const studentIds = (bookings || []).map((b: any) => b.student_id);
      let nameMap: Record<string, string> = {};
      if (studentIds.length > 0) {
        const { data: profiles } = await supabase.from('profiles').select('id, name').in('id', studentIds);
        if (profiles) profiles.forEach((p: any) => { nameMap[p.id] = p.name; });
      }
      for (const b of bookings || []) {
        passengers.push({
          name: nameMap[b.student_id] || 'Passenger',
          from: b.pickup_location || data.route_from,
          to: b.dropoff_location || data.route_to,
          seats: b.seats_booked,
        });
      }

      // Calculate accurate available seats
      const totalBooked = (bookings || []).reduce((sum: number, b: any) => sum + (b.seats_booked || 0), 0);
      const available = Math.max(0, (data.total_seats || 4) - totalBooked);

      setRide({ ...data, available_seats: available, driver, passengers });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenBooking = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    if (!ride) return;

    if (alreadyBooked) {
      toast.error('You have already booked this ride');
      return;
    }

    setBookingDialog({
      isOpen: true,
      sharedRideId: ride.id,
      availableSeats: ride.available_seats,
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white md:bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#0f53fa] border-t-transparent" />
      </div>
    );
  }

  if (!ride) return null;

  const departure = new Date(ride.departure_time);
  const isPast = departure < new Date();
  const bookedSeats = ride.total_seats - ride.available_seats;
  const canBook = !isPast && ride.available_seats > 0 && user && ride.created_by !== user.id && !alreadyBooked;

  const ContentBlock = () => (
    <div className="space-y-5">
      <div>
        {isPast && (
          <div className="flex items-center gap-2 mb-2 text-amber-600 md:text-amber-600 text-sm">
            <AlertTriangle className="h-4 w-4" />
            <span>This ride has already departed</span>
          </div>
        )}
        {alreadyBooked && (
          <div className="flex items-center gap-2 mb-2 text-green-600 text-sm bg-green-50 md:bg-green-50 px-3 py-2 rounded-lg">
            <Shield className="h-4 w-4" />
            <span>You have a booking for this ride</span>
          </div>
        )}
        <h1 className="text-xl font-bold text-gray-900">Ride plan</h1>
        <p className="text-gray-500 text-sm mt-1">{format(departure, 'EEEE, d MMMM')}</p>
      </div>

      {/* Route Timeline */}
      <div className="bg-gray-50 md:bg-white border border-gray-200 rounded-xl p-4">
        <div className="flex gap-3">
          <div className="flex flex-col items-center pt-1">
            <div className="w-3 h-3 rounded-full border-2 border-gray-800" />
            <div className="w-0.5 flex-1 bg-gray-200 my-1 min-h-[40px]" />
            <div className="w-3 h-3 rounded-full bg-gray-800" />
          </div>
          <div className="flex-1 space-y-6">
            <div>
              <p className="text-gray-900 font-medium">{ride.route_from}</p>
              <p className="text-gray-500 text-xs mt-0.5">{format(departure, 'HH:mm')}</p>
            </div>
            <div>
              <p className="text-gray-900 font-medium">{ride.route_to}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Price */}
      <div className="bg-gray-50 md:bg-white border border-gray-200 rounded-xl p-4 flex items-center justify-between">
        <span className="text-gray-500 text-sm">Pay in cash</span>
        <div className="text-right">
          <span className="text-gray-900 font-bold text-lg">₹{ride.price_per_seat.toFixed(2)}</span>
          <p className="text-gray-500 text-xs">{ride.available_seats} seat{ride.available_seats !== 1 ? 's' : ''} left</p>
        </div>
      </div>

      {/* Driver */}
      {ride.driver && (
        <div className="bg-gray-50 md:bg-white border border-gray-200 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-lg font-bold">
              {ride.driver.name[0]?.toUpperCase()}
            </div>
            <div className="flex-1">
              <p className="text-gray-900 font-medium">{ride.driver.name}</p>
              <div className="flex items-center gap-1 mt-0.5">
                <Star className="h-3.5 w-3.5 text-gray-700 fill-gray-700" />
                <span className="text-gray-500 text-xs">{ride.driver.rating}/5 · {ride.driver.total_rides} rides</span>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-gray-400" />
          </div>

          {ride.driver.vehicle_model && (
            <div className="mt-3 pt-3 border-t border-gray-200 flex items-center gap-2">
              <Car className="h-4 w-4 text-gray-400" />
              <span className="text-gray-500 text-sm">
                {ride.driver.vehicle_model} · {ride.driver.vehicle_number}
              </span>
            </div>
          )}

          <div className="mt-2 flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#0f53fa]" />
            <span className="text-[#0f53fa] text-sm">Verified Profile</span>
          </div>
        </div>
      )}

      {/* Passengers */}
      {ride.passengers.length > 0 && (
        <div className="bg-gray-50 md:bg-white border border-gray-200 rounded-xl p-4">
          <h3 className="text-gray-900 font-medium mb-3">Passengers ({bookedSeats})</h3>
          <div className="space-y-3">
            {ride.passengers.map((p, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-400 to-gray-500 flex items-center justify-center text-white text-sm font-bold">
                  {p.name[0]?.toUpperCase()}
                </div>
                <div className="flex-1">
                  <p className="text-gray-900 text-sm font-medium">{p.name} {p.seats > 1 ? `(+${p.seats - 1})` : ''}</p>
                  <p className="text-gray-500 text-xs">{p.from} → {p.to}</p>
                </div>
                <ChevronRight className="h-4 w-4 text-gray-400" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="space-y-1">
        <button className="w-full flex items-center gap-3 py-3 text-left">
          <AlertTriangle className="h-5 w-5 text-gray-400" />
          <span className="text-[#0f53fa] text-sm font-medium">Report ride</span>
        </button>
        <button className="w-full flex items-center gap-3 py-3 text-left">
          <Share2 className="h-5 w-5 text-gray-400" />
          <span className="text-[#0f53fa] text-sm font-medium">Share ride</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-white md:bg-gray-50">
      {/* Desktop */}
      <div className="hidden md:block">
        <div className="max-w-2xl mx-auto py-8 px-6">
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-500 hover:text-gray-700 mb-6 text-sm">
            <ArrowLeft className="h-4 w-4" />
            Back to results
          </button>
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8">
            <ContentBlock />
          </div>
          {canBook && (
            <div className="mt-6">
              <button
                onClick={handleOpenBooking}
                className="w-full bg-[#0f53fa] hover:bg-[#0040e0] text-white font-semibold py-4 rounded-xl transition-colors text-base"
              >
                Book for ₹{ride.price_per_seat}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile */}
      <div className="md:hidden min-h-screen bg-[#1a1a2e]">
        <div className="sticky top-0 z-40 bg-[#1a1a2e]/95 backdrop-blur-lg border-b border-white/10">
          <div className="flex items-center justify-between px-4 py-3">
            <button onClick={() => navigate(-1)} className="p-1">
              <ArrowLeft className="h-6 w-6 text-white" />
            </button>
            <span className="text-[#3b82f6] text-sm font-medium">Get support</span>
          </div>
        </div>

        <div className="px-5 py-4 space-y-5">
          <div>
            {isPast && (
              <div className="flex items-center gap-2 mb-2 text-gray-400 text-sm">
                <AlertTriangle className="h-4 w-4" />
                <span>This ride has already departed</span>
              </div>
            )}
            {alreadyBooked && (
              <div className="flex items-center gap-2 mb-2 text-green-400 text-sm bg-green-900/30 px-3 py-2 rounded-lg">
                <Shield className="h-4 w-4" />
                <span>You have a booking for this ride</span>
              </div>
            )}
            <h1 className="text-xl font-bold text-white">Ride plan</h1>
            <p className="text-gray-400 text-sm mt-1">{format(departure, 'EEEE, d MMMM')}</p>
          </div>

          {/* Route Timeline */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-4">
            <div className="flex gap-3">
              <div className="flex flex-col items-center pt-1">
                <div className="w-3 h-3 rounded-full border-2 border-white/60" />
                <div className="w-0.5 flex-1 bg-white/20 my-1 min-h-[40px]" />
                <div className="w-3 h-3 rounded-full bg-white/60" />
              </div>
              <div className="flex-1 space-y-6">
                <div>
                  <p className="text-white font-medium">{ride.route_from}</p>
                  <p className="text-gray-400 text-xs mt-0.5">{format(departure, 'HH:mm')}</p>
                </div>
                <div>
                  <p className="text-white font-medium">{ride.route_to}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Price */}
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex items-center justify-between">
            <span className="text-gray-400 text-sm">Pay in cash</span>
            <div className="text-right">
              <span className="text-white font-bold text-lg">₹{ride.price_per_seat.toFixed(2)}</span>
              <p className="text-gray-400 text-xs">{ride.available_seats} seat{ride.available_seats !== 1 ? 's' : ''} left</p>
            </div>
          </div>

          {/* Driver */}
          {ride.driver && (
            <div className="bg-white/5 border border-white/10 rounded-xl p-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gray-600 flex items-center justify-center text-white text-lg font-bold">
                  {ride.driver.name[0]?.toUpperCase()}
                </div>
                <div className="flex-1">
                  <p className="text-white font-medium">{ride.driver.name}</p>
                  <div className="flex items-center gap-1 mt-0.5">
                    <Star className="h-3.5 w-3.5 text-yellow-400 fill-yellow-400" />
                    <span className="text-gray-400 text-xs">{ride.driver.rating}/5 · {ride.driver.total_rides} rides</span>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-gray-500" />
              </div>

              {ride.driver.vehicle_model && (
                <div className="mt-3 pt-3 border-t border-white/10 flex items-center gap-2">
                  <Car className="h-4 w-4 text-gray-400" />
                  <span className="text-gray-400 text-sm">{ride.driver.vehicle_model} · {ride.driver.vehicle_number}</span>
                </div>
              )}

              <div className="mt-2 flex items-center gap-2">
                <Shield className="h-4 w-4 text-[#3b82f6]" />
                <span className="text-[#3b82f6] text-sm">Verified Profile</span>
              </div>
            </div>
          )}

          {/* Passengers */}
          {ride.passengers.length > 0 && (
            <div className="bg-white/5 border border-white/10 rounded-xl p-4">
              <h3 className="text-white font-medium mb-3">Passengers ({bookedSeats})</h3>
              <div className="space-y-3">
                {ride.passengers.map((p, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gray-600 flex items-center justify-center text-white text-sm font-bold">
                      {p.name[0]?.toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <p className="text-white text-sm font-medium">{p.name} {p.seats > 1 ? `(+${p.seats - 1})` : ''}</p>
                      <p className="text-gray-400 text-xs">{p.from} → {p.to}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-gray-500" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="space-y-2">
            <button className="w-full flex items-center gap-3 py-3 text-left">
              <AlertTriangle className="h-5 w-5 text-gray-400" />
              <span className="text-[#3b82f6] text-sm font-medium">Report ride</span>
            </button>
            <button className="w-full flex items-center gap-3 py-3 text-left">
              <Share2 className="h-5 w-5 text-gray-400" />
              <span className="text-[#3b82f6] text-sm font-medium">Share ride</span>
            </button>
          </div>
        </div>

        {canBook && (
          <div className="sticky bottom-20 px-5 pb-4">
            <button
              onClick={handleOpenBooking}
              className="w-full bg-[#3b82f6] hover:bg-[#2563eb] text-white font-semibold py-4 rounded-xl transition-colors text-base"
            >
              Book for ₹{ride.price_per_seat}
            </button>
          </div>
        )}
      </div>

      {/* BookingDialog — multi-seat atomic booking */}
      <BookingDialog
        isOpen={bookingDialog.isOpen}
        onClose={() => setBookingDialog({ isOpen: false })}
        bookingType="shared_ride"
        sharedRideId={bookingDialog.sharedRideId}
        sharedRideAvailableSeats={bookingDialog.availableSeats}
        basePrice={ride?.price_per_seat || 0}
        onSuccess={() => {
          setBookingDialog({ isOpen: false });
          if (id) fetchRide(id);
        }}
      />
    </div>
  );
}
