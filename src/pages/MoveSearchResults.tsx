import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { moveDb as supabase } from '@/lib/moveSupabase';
import { ArrowLeft, Star, Car, Users, Shield, Clock, ArrowUpDown } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import BookingDialog from '@/components/move/booking/BookingDialog';

interface RideResult {
  id: string;
  driver_id: string | null;
  route_from: string;
  route_to: string;
  departure_time: string;
  total_seats: number;
  available_seats: number;
  price_per_seat: number;
  status: string;
  created_by?: string;
  driver_name?: string;
  driver_rating?: number;
  driver_vehicle?: string;
  driver_photo_url?: string;
  vehicle_model?: string;
  vehicle_number?: string;
}

type SortBy = 'earliest' | 'cheapest' | 'seats' | 'price_high';

export default function MoveSearchResults() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const from = searchParams.get('from') || '';
  const to = searchParams.get('to') || '';
  const searchDate = searchParams.get('date') || '';
  const minPassengers = parseInt(searchParams.get('passengers') || '1', 10);
  const [rides, setRides] = useState<RideResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<SortBy>('earliest');
  const [bookingDialog, setBookingDialog] = useState<{
    isOpen: boolean;
    sharedRideId?: string;
    availableSeats?: number;
  }>({ isOpen: false });

  useEffect(() => {
    fetchRides();

    // Realtime subscriptions for live updates
    const channel = supabase
      .channel('search-results-updates')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'cab_rides' },
        (payload: any) => {
          if (
            payload.eventType === 'INSERT' ||
            (payload.eventType === 'UPDATE' &&
              (payload.old?.driver_id !== payload.new?.driver_id ||
                payload.old?.status !== payload.new?.status ||
                payload.old?.available_seats !== payload.new?.available_seats))
          ) {
            fetchRides();
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'cab_bookings' },
        () => fetchRides()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [from, to, searchDate, minPassengers]);

  const fetchRides = async () => {
    setLoading(true);
    try {
      let dayStart: string;
      let dayEnd: string;

      if (searchDate) {
        dayStart = new Date(`${searchDate}T00:00:00`).toISOString();
        dayEnd = new Date(`${searchDate}T23:59:59`).toISOString();
      } else {
        dayStart = new Date().toISOString();
        dayEnd = '';
      }

      // Fetch rides with proper status filtering:
      // 'open' = published and available, 'accepted' = driver assigned, 'full' = all seats taken
      let query = supabase
        .from('cab_rides')
        .select('*')
        .in('status', ['open', 'accepted', 'full'])
        .gte('departure_time', dayStart)
        .order('departure_time', { ascending: true });

      if (dayEnd) query = query.lte('departure_time', dayEnd);
      if (from) query = query.ilike('route_from', `%${from}%`);
      if (to) query = query.ilike('route_to', `%${to}%`);

      const { data: ridesData, error } = await query;
      if (error) throw error;

      if (!ridesData || ridesData.length === 0) {
        setRides([]);
        setLoading(false);
        return;
      }

      // Batch fetch driver profiles (no N+1)
      const driverIds = ridesData
        .map((r: any) => r.driver_id)
        .filter((id: string | null): id is string => id !== null);

      let driverMap: Record<string, any> = {};
      if (driverIds.length > 0) {
        const uniqueDriverIds = [...new Set(driverIds)];
        const { data: profiles } = await supabase
          .from('driver_profiles')
          .select('user_id, vehicle_model, vehicle_number, vehicle_type, driver_photo_url, rating')
          .in('user_id', uniqueDriverIds);

        const { data: names } = await supabase
          .from('profiles')
          .select('id, name')
          .in('id', uniqueDriverIds);

        if (profiles) {
          profiles.forEach((p: any) => {
            const nameRow = names?.find((n: any) => n.id === p.user_id);
            driverMap[p.user_id] = { ...p, name: nameRow?.name };
          });
        }
      }

      // Batch fetch bookings for accurate seat counts
      const rideIds = ridesData.map((r: any) => r.id);
      const { data: allBookings } = rideIds.length > 0
        ? await supabase.from('cab_bookings').select('ride_id, seats_booked, student_id').in('ride_id', rideIds)
        : { data: [] };

      const bookedSeatsMap: Record<string, number> = {};
      if (allBookings) {
        allBookings.forEach((b: any) => {
          bookedSeatsMap[b.ride_id] = (bookedSeatsMap[b.ride_id] || 0) + (b.seats_booked || 0);
        });
      }

      // Visibility filtering (from MoveSharedRides.tsx):
      // - 'accepted' with driver_id set: visible to everyone
      // - 'open' (driverless published rides): visible to everyone
      // - 'requested'/'pending' without driver: only visible to creator
      const filtered = ridesData.filter((ride: any) => {
        if (ride.status === 'open' || ride.status === 'full') return true;
        if (ride.driver_id && ride.status === 'accepted') return true;
        if (!ride.driver_id || ride.status === 'requested' || ride.status === 'pending') {
          if (!user) return false;
          const userBooking = allBookings?.find(
            (b: any) => b.ride_id === ride.id && b.student_id === user.id
          );
          return !!userBooking || ride.created_by === user.id;
        }
        return false;
      });

      // Filter by minimum available seats
      const results: RideResult[] = filtered
        .map((ride: any) => {
          const dp = ride.driver_id ? driverMap[ride.driver_id] : null;
          const bookedSeats = bookedSeatsMap[ride.id] || 0;
          const calculatedAvailable = Math.max(0, (ride.total_seats || 4) - bookedSeats);

          return {
            ...ride,
            available_seats: calculatedAvailable,
            driver_name: dp?.name || (ride.driver_id ? 'Driver assigned' : undefined),
            driver_rating: dp?.rating,
            driver_photo_url: dp?.driver_photo_url,
            vehicle_model: dp?.vehicle_model,
            vehicle_number: dp?.vehicle_number,
            driver_vehicle: dp ? `${dp.vehicle_model || ''} · ${dp.vehicle_type || ''}` : undefined,
          };
        })
        .filter((r) => r.available_seats >= minPassengers || r.status === 'full');

      setRides(results);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load rides');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRide = async (ride: RideResult) => {
    if (!user) {
      navigate('/auth');
      return;
    }

    // Check if already booked
    const { data: existing } = await supabase
      .from('cab_bookings')
      .select('id')
      .eq('ride_id', ride.id)
      .eq('student_id', user.id)
      .maybeSingle();

    if (existing) {
      toast.error('You have already booked this ride');
      return;
    }

    setBookingDialog({
      isOpen: true,
      sharedRideId: ride.id,
      availableSeats: ride.available_seats,
    });
  };

  const sortedRides = [...rides].sort((a, b) => {
    switch (sortBy) {
      case 'cheapest': return a.price_per_seat - b.price_per_seat;
      case 'price_high': return b.price_per_seat - a.price_per_seat;
      case 'seats': return a.available_seats - b.available_seats;
      default: return new Date(a.departure_time).getTime() - new Date(b.departure_time).getTime();
    }
  });

  const sortOptions: { value: SortBy; label: string; icon: any }[] = [
    { value: 'earliest', label: 'Earliest departure', icon: Clock },
    { value: 'cheapest', label: 'Lowest price', icon: ArrowUpDown },
    { value: 'seats', label: 'Least seats left', icon: Users },
  ];

  const RideCard = ({ ride }: { ride: RideResult }) => {
    const departure = new Date(ride.departure_time);
    const isFull = ride.available_seats === 0;
    const isOwn = user && (ride.created_by === user.id);

    return (
      <div className="border-b border-gray-100 md:border md:border-gray-200 md:rounded-xl hover:shadow-md transition-shadow bg-white">
        <Link to={`/move/ride/${ride.id}`} className="block p-4 md:p-5">
          <div className="flex items-start gap-3">
            <div className="flex flex-col items-center pt-1 flex-shrink-0">
              <div className="w-2.5 h-2.5 rounded-full border-2 border-gray-800" />
              <div className="w-0.5 flex-1 bg-gray-200 my-1 min-h-[32px]" />
              <div className="w-2.5 h-2.5 rounded-full bg-gray-800" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between mb-5">
                <div className="flex items-baseline gap-2">
                  <span className="text-gray-900 font-semibold">{format(departure, 'HH:mm')}</span>
                  <span className="text-gray-600 text-sm truncate">{ride.route_from}</span>
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-gray-600 text-sm truncate">{ride.route_to}</span>
              </div>
            </div>
            <div className="text-right flex-shrink-0 ml-4">
              {isFull ? (
                <span className="text-gray-500 font-bold text-lg">Full</span>
              ) : (
                <span className="text-gray-900 font-bold text-lg">₹{ride.price_per_seat.toFixed(0)}<span className="text-sm font-normal text-gray-500">.00</span></span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-100">
            {ride.driver_name ? (
              <>
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                  {ride.driver_name[0]?.toUpperCase()}
                </div>
                <span className="text-gray-700 text-sm font-medium">{ride.driver_name}</span>
                {ride.driver_rating && (
                  <div className="flex items-center gap-0.5">
                    <Star className="h-3 w-3 text-gray-700 fill-gray-700" />
                    <span className="text-gray-500 text-xs">{Number(ride.driver_rating).toFixed(1)}</span>
                  </div>
                )}
              </>
            ) : (
              <span className="text-gray-400 text-sm italic">No driver yet</span>
            )}
            <div className="ml-auto flex items-center gap-1 text-gray-400 text-xs">
              <Users className="h-3.5 w-3.5" />
              <span>{ride.available_seats} seat{ride.available_seats !== 1 ? 's' : ''} left</span>
            </div>
          </div>
        </Link>

        {/* Join button — only if not full, not own ride, and has a driver (accepted) or is open */}
        {!isFull && !isOwn && ride.status !== 'in_progress' && (
          <div className="px-4 pb-4 md:px-5 md:pb-5">
            <button
              onClick={(e) => { e.preventDefault(); handleJoinRide(ride); }}
              className="w-full bg-[#0f53fa] hover:bg-[#0040e0] text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
            >
              Join ride · ₹{ride.price_per_seat.toFixed(0)}
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-white md:bg-gray-50">
      {/* Desktop Search Bar */}
      <div className="hidden md:block sticky top-16 z-30 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center h-14 gap-4">
            <div className="flex items-center gap-2 flex-1">
              <div className="w-2.5 h-2.5 rounded-full border-2 border-gray-800" />
              <span className="text-gray-900 text-sm font-medium">{from || 'Anywhere'}</span>
            </div>
            <div className="flex items-center gap-2">
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 7l4-4 4 4M8 17l4 4 4-4" /></svg>
            </div>
            <div className="flex items-center gap-2 flex-1">
              <div className="w-2.5 h-2.5 rounded-full bg-gray-800" />
              <span className="text-gray-900 text-sm font-medium">{to || 'Anywhere'}</span>
            </div>
            <div className="border-l border-gray-200 pl-4 text-gray-500 text-sm">{searchDate ? format(new Date(searchDate + 'T00:00:00'), 'EEE, d MMM') : 'Today'}</div>
            <div className="border-l border-gray-200 pl-4 text-gray-500 text-sm">{minPassengers} passenger{minPassengers > 1 ? 's' : ''}</div>
            <button onClick={() => navigate('/move')} className="bg-[#0f53fa] hover:bg-[#0040e0] text-white font-semibold px-6 py-2 rounded-full text-sm transition-colors">
              Search
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Header */}
      <div className="md:hidden sticky top-0 z-40 bg-white border-b border-gray-200">
        <div className="flex items-center gap-3 px-4 py-3">
          <button onClick={() => navigate('/move')} className="p-1">
            <ArrowLeft className="h-5 w-5 text-gray-900" />
          </button>
          <div className="flex-1">
            <p className="text-gray-900 text-sm font-medium">{from || 'Anywhere'} → {to || 'Anywhere'}</p>
            <p className="text-gray-400 text-xs">{rides.length} ride{rides.length !== 1 ? 's' : ''} found</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto md:px-6 md:py-6">
        <div className="hidden md:flex items-center justify-between mb-4">
          <div>
            <span className="text-gray-900 font-medium">{searchDate ? format(new Date(searchDate + 'T00:00:00'), 'EEE, d MMM') : 'Today'}</span>
            <span className="text-gray-500 mx-2">·</span>
            <span className="text-gray-500">{from || 'Anywhere'} → {to || 'Anywhere'}</span>
          </div>
          <span className="text-[#0f53fa] text-sm font-medium">{rides.length} ride{rides.length !== 1 ? 's' : ''} available</span>
        </div>

        <div className="md:flex md:gap-6">
          {/* Desktop Sidebar — working sort */}
          <div className="hidden md:block w-64 flex-shrink-0">
            <div className="sticky top-40 space-y-6">
              <div>
                <h3 className="text-gray-900 font-bold text-base mb-3">Sort by</h3>
                <div className="space-y-2">
                  {sortOptions.map((opt) => (
                    <button key={opt.value} onClick={() => setSortBy(opt.value)} className="flex items-center gap-3 w-full text-left group">
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${sortBy === opt.value ? 'border-[#0f53fa]' : 'border-gray-300 group-hover:border-gray-400'}`}>
                        {sortBy === opt.value && <div className="w-2.5 h-2.5 rounded-full bg-[#0f53fa]" />}
                      </div>
                      <span className="text-gray-700 text-sm">{opt.label}</span>
                      <opt.icon className="h-4 w-4 text-gray-400 ml-auto" />
                    </button>
                  ))}
                </div>
                {sortBy !== 'earliest' && (
                  <button onClick={() => setSortBy('earliest')} className="text-[#0f53fa] text-sm mt-3 hover:underline">Clear all</button>
                )}
              </div>
            </div>
          </div>

          {/* Results */}
          <div className="flex-1 md:max-w-2xl">
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#0f53fa] border-t-transparent" />
              </div>
            ) : sortedRides.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-8 py-20 text-center">
                <Car className="h-16 w-16 text-gray-300 mb-4" />
                <h2 className="text-lg font-bold text-gray-900 mb-2">No rides found</h2>
                <p className="text-gray-500 text-sm mb-6">Try different locations or publish your own ride</p>
                <button onClick={() => navigate('/move/publish')} className="bg-[#0f53fa] text-white px-6 py-3 rounded-xl font-medium">
                  Publish a ride
                </button>
              </div>
            ) : (
              <div className="md:space-y-3">
                {sortedRides.map((ride) => (
                  <RideCard key={ride.id} ride={ride} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* BookingDialog for joining shared rides (from old MoveSharedRides.tsx) */}
      <BookingDialog
        isOpen={bookingDialog.isOpen}
        onClose={() => setBookingDialog({ isOpen: false })}
        bookingType="shared_ride"
        sharedRideId={bookingDialog.sharedRideId}
        sharedRideAvailableSeats={bookingDialog.availableSeats}
        basePrice={0}
        onSuccess={() => {
          setBookingDialog({ isOpen: false });
          fetchRides();
        }}
      />
    </div>
  );
}
