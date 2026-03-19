import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { moveDb as supabase } from '@/lib/moveSupabase';
import { ChevronRight, Car, Search, Star, X, Loader2 } from 'lucide-react';
import { format, isToday, isTomorrow } from 'date-fns';
import { toast } from 'sonner';
import RatingDialog from '@/components/move/rating/RatingDialog';

interface Ride {
  id: string;
  type: 'shared' | 'solo';
  from: string;
  to: string;
  date: string;
  departureTime?: string;
  price: number;
  status: string;
  driverName?: string;
  driverId?: string | null;
  seats?: number;
}

const STATUS_LABELS: Record<string, string> = {
  requested: 'Waiting for driver',
  pending: 'Pending',
  accepted: 'Driver accepted',
  open: 'Open',
  full: 'Full',
  on_the_way: 'Driver on the way',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const STATUS_COLORS_DESKTOP: Record<string, string> = {
  requested: 'bg-yellow-100 text-yellow-800',
  pending: 'bg-yellow-100 text-yellow-800',
  accepted: 'bg-green-100 text-green-800',
  open: 'bg-blue-100 text-blue-800',
  full: 'bg-gray-100 text-gray-800',
  on_the_way: 'bg-blue-100 text-blue-800',
  in_progress: 'bg-emerald-100 text-emerald-800',
  completed: 'bg-gray-100 text-gray-600',
  cancelled: 'bg-red-100 text-red-800',
};

const STATUS_COLORS_MOBILE: Record<string, string> = {
  requested: 'bg-yellow-900/30 text-yellow-400',
  pending: 'bg-yellow-900/30 text-yellow-400',
  accepted: 'bg-green-900/30 text-green-400',
  open: 'bg-blue-900/30 text-blue-400',
  full: 'bg-gray-700/50 text-gray-300',
  on_the_way: 'bg-blue-900/30 text-blue-400',
  in_progress: 'bg-emerald-900/30 text-emerald-400',
  completed: 'bg-gray-700/50 text-gray-400',
  cancelled: 'bg-red-900/30 text-red-400',
};

export default function MoveYourRides() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [ratingDialog, setRatingDialog] = useState<{
    open: boolean;
    rideId: string;
    rideType: 'solo' | 'shared';
    driverId: string;
    driverName?: string;
  }>({ open: false, rideId: '', rideType: 'shared', driverId: '' });

  useEffect(() => {
    if (!user) return;
    fetchRides();

    // Realtime subscriptions
    const channel = supabase
      .channel('your-rides-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'cab_rides' }, () => fetchRides())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'cab_bookings' }, () => fetchRides())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'on_demand_cabs' }, () => fetchRides())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const fetchRides = async () => {
    if (!user) return;
    setLoading(true);
    try {
      // Shared rides I created or am driving
      const { data: myRides } = await supabase
        .from('cab_rides')
        .select('id, route_from, route_to, departure_time, price_per_seat, status, available_seats, total_seats, driver_id')
        .or(`created_by.eq.${user.id},driver_id.eq.${user.id}`)
        .in('status', ['open', 'full', 'in_progress', 'requested', 'accepted', 'pending', 'on_the_way'])
        .order('departure_time', { ascending: true });

      // Rides I've booked as a passenger
      const { data: myBookings } = await supabase
        .from('cab_bookings')
        .select('ride_id, seats_booked, cab_rides(id, route_from, route_to, departure_time, price_per_seat, status, driver_id)')
        .eq('student_id', user.id);

      // Collect all driver IDs for batch name fetch
      const allDriverIds = new Set<string>();
      (myRides || []).forEach((r: any) => { if (r.driver_id) allDriverIds.add(r.driver_id); });
      (myBookings || []).forEach((b: any) => { if (b.cab_rides?.driver_id) allDriverIds.add(b.cab_rides.driver_id); });

      let driverNames: Record<string, string> = {};
      if (allDriverIds.size > 0) {
        const { data: profiles } = await supabase.from('profiles').select('id, name').in('id', [...allDriverIds]);
        if (profiles) profiles.forEach((p: any) => { driverNames[p.id] = p.name; });
      }

      const rideMap = new Map<string, Ride>();

      (myRides || []).forEach((r: any) => {
        rideMap.set(r.id, {
          id: r.id,
          type: 'shared',
          from: r.route_from,
          to: r.route_to,
          date: r.departure_time,
          departureTime: r.departure_time,
          price: r.price_per_seat,
          status: r.status,
          seats: r.total_seats - r.available_seats,
          driverId: r.driver_id,
          driverName: r.driver_id ? driverNames[r.driver_id] : undefined,
        });
      });

      (myBookings || []).forEach((b: any) => {
        const r = b.cab_rides;
        if (!r || rideMap.has(r.id)) return;
        // Only include active rides (filter out completed/cancelled)
        if (['completed', 'cancelled'].includes(r.status)) return;
        rideMap.set(r.id, {
          id: r.id,
          type: 'shared',
          from: r.route_from,
          to: r.route_to,
          date: r.departure_time,
          departureTime: r.departure_time,
          price: r.price_per_seat,
          status: r.status,
          seats: b.seats_booked,
          driverId: r.driver_id,
          driverName: r.driver_id ? driverNames[r.driver_id] : undefined,
        });
      });

      // Solo rides
      const { data: soloRides } = await supabase
        .from('on_demand_cabs')
        .select('id, pickup_location, drop_location, price, status, created_at, scheduled_time, driver_id')
        .eq('student_id', user.id)
        .in('status', ['requested', 'accepted', 'on_the_way', 'in_progress'])
        .order('created_at', { ascending: false });

      // Fetch solo driver names
      const soloDriverIds = (soloRides || []).filter((r: any) => r.driver_id).map((r: any) => r.driver_id);
      if (soloDriverIds.length > 0) {
        const { data: soloProfiles } = await supabase.from('profiles').select('id, name').in('id', soloDriverIds);
        if (soloProfiles) soloProfiles.forEach((p: any) => { driverNames[p.id] = p.name; });
      }

      (soloRides || []).forEach((r: any) => {
        rideMap.set(`solo-${r.id}`, {
          id: r.id,
          type: 'solo',
          from: r.pickup_location,
          to: r.drop_location,
          date: r.scheduled_time || r.created_at,
          price: r.price,
          status: r.status,
          driverId: r.driver_id,
          driverName: r.driver_id ? driverNames[r.driver_id] : undefined,
        });
      });

      setRides(Array.from(rideMap.values()));
    } catch (err) {
      console.error('Failed to fetch rides:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (ride: Ride) => {
    if (!user) return;
    setCancellingId(ride.id);
    try {
      if (ride.type === 'shared') {
        // Cancel booking first
        await supabase.from('cab_bookings').delete().eq('ride_id', ride.id).eq('student_id', user.id);
        // If creator, cancel the ride itself
        const { data: rideData } = await supabase.from('cab_rides').select('created_by').eq('id', ride.id).single();
        if (rideData?.created_by === user.id) {
          await supabase.from('cab_rides').update({ status: 'cancelled' }).eq('id', ride.id);
        }
      } else {
        await supabase.from('on_demand_cabs').update({ status: 'cancelled' }).eq('id', ride.id).eq('student_id', user.id);
      }
      toast.success('Ride cancelled');
      fetchRides();
    } catch (err: any) {
      toast.error(err.message || 'Failed to cancel');
    } finally {
      setCancellingId(null);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-white md:bg-gray-50 flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-gray-500 mb-4">Sign in to see your rides</p>
          <button onClick={() => navigate('/auth')} className="bg-[#0f53fa] text-white px-6 py-3 rounded-xl font-medium">Sign In</button>
        </div>
      </div>
    );
  }

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    if (isToday(d)) return 'Today';
    if (isTomorrow(d)) return 'Tomorrow';
    return format(d, 'EEE d MMM');
  };

  const formatTime = (dateStr: string) => format(new Date(dateStr), 'HH:mm');

  const canCancel = (status: string) => ['requested', 'pending', 'open', 'accepted'].includes(status);

  // === Desktop ride card ===
  const RideCardDesktop = ({ ride }: { ride: Ride }) => (
    <div className="bg-white border border-gray-200 rounded-xl hover:shadow-md transition-shadow">
      <Link to={ride.type === 'shared' ? `/move/ride/${ride.id}` : '#'} className="block p-5">
        <div className="flex items-center justify-between mb-3">
          <p className="text-gray-500 text-xs font-medium">{formatDate(ride.date)}</p>
          <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${STATUS_COLORS_DESKTOP[ride.status] || 'bg-gray-100 text-gray-600'}`}>
            {STATUS_LABELS[ride.status] || ride.status}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-center gap-1 flex-shrink-0">
            <div className="w-2.5 h-2.5 rounded-full border-2 border-gray-800" />
            <div className="w-0.5 h-8 bg-gray-200" />
            <div className="w-2.5 h-2.5 rounded-full bg-gray-800" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-4">
              <p className="text-gray-900 font-medium text-sm truncate">{ride.from}</p>
              {ride.departureTime && <span className="text-gray-500 text-sm font-medium">{formatTime(ride.departureTime)}</span>}
            </div>
            <p className="text-gray-900 font-medium text-sm truncate">{ride.to}</p>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0 ml-4">
            <div className="text-right">
              <span className="text-gray-900 font-bold">₹{ride.price}</span>
              <p className="text-gray-400 text-xs capitalize">{ride.type}</p>
            </div>
            <ChevronRight className="h-5 w-5 text-gray-400" />
          </div>
        </div>
        {ride.driverName && (
          <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-100">
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-xs font-bold">
              {ride.driverName[0]?.toUpperCase()}
            </div>
            <span className="text-gray-600 text-xs">{ride.driverName}</span>
          </div>
        )}
      </Link>
      {canCancel(ride.status) && (
        <div className="px-5 pb-4 flex gap-2">
          <button
            onClick={(e) => { e.preventDefault(); handleCancel(ride); }}
            disabled={cancellingId === ride.id}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
          >
            {cancellingId === ride.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <X className="h-3 w-3" />}
            Cancel
          </button>
        </div>
      )}
    </div>
  );

  // === Mobile ride card ===
  const RideCardMobile = ({ ride }: { ride: Ride }) => (
    <div className="bg-white border border-gray-100 shadow-sm rounded-2xl hover:bg-gray-50 transition-colors">
      <Link to={ride.type === 'shared' ? `/move/ride/${ride.id}` : '#'} className="block p-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-gray-500 text-xs font-medium">{formatDate(ride.date)}</p>
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${STATUS_COLORS_DESKTOP[ride.status] || 'bg-gray-100 text-gray-600'}`}>
            {STATUS_LABELS[ride.status] || ride.status}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex flex-col items-center gap-1">
            <div className="w-2.5 h-2.5 rounded-full border-2 border-gray-900" />
            <div className="w-0.5 h-8 bg-gray-200" />
            <div className="w-2.5 h-2.5 rounded-full bg-gray-900" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-3">
              <p className="text-gray-900 font-bold text-sm truncate">{ride.from}</p>
              {ride.departureTime && <span className="text-gray-500 text-xs font-medium">{formatTime(ride.departureTime)}</span>}
            </div>
            <p className="text-gray-900 font-bold text-sm truncate">{ride.to}</p>
          </div>
          <ChevronRight className="h-5 w-5 text-gray-400 flex-shrink-0" />
        </div>
        <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
          <div className="flex items-center gap-2">
            <Car className="h-4 w-4 text-gray-500" />
            <span className="text-gray-500 font-semibold text-xs capitalize">{ride.type} ride</span>
            {ride.driverName && <span className="text-gray-400 text-xs">· {ride.driverName}</span>}
          </div>
          <span className="text-gray-900 font-bold text-sm">₹{ride.price}</span>
        </div>
      </Link>
      {canCancel(ride.status) && (
        <div className="px-4 pb-3">
          <button
            onClick={(e) => { e.preventDefault(); handleCancel(ride); }}
            disabled={cancellingId === ride.id}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-400 border border-red-800/40 rounded-lg hover:bg-red-900/20 transition-colors disabled:opacity-50"
          >
            {cancellingId === ride.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <X className="h-3 w-3" />}
            Cancel ride
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-white md:bg-gray-50">
      {/* Desktop */}
      <div className="hidden md:block">
        <div className="max-w-2xl mx-auto py-10 px-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">Your rides</h1>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-gray-900 border-t-transparent" />
            </div>
          ) : rides.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-8 py-16 text-center bg-white rounded-2xl border border-gray-200">
              <div className="w-32 h-32 mb-6 bg-gray-100 rounded-full flex items-center justify-center">
                <Search className="h-14 w-14 text-gray-300" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">Your future travel plans will appear here.</h2>
              <p className="text-gray-500 text-sm max-w-sm">Find the perfect ride or publish to share your travel costs.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {rides.map((ride) => (
                <RideCardDesktop key={`${ride.type}-${ride.id}`} ride={ride} />
              ))}
            </div>
          )}

          <button onClick={() => navigate('/move/ride-history')} className="mt-6 w-full flex items-center justify-between py-4 border-t border-gray-200 text-gray-900 font-medium hover:text-black transition-colors">
            <span>Archived rides</span>
            <ChevronRight className="h-5 w-5 text-gray-400" />
          </button>
        </div>
      </div>

      {/* Mobile */}
      <div className="md:hidden min-h-[100dvh] bg-gray-50 relative pb-24">
        <div className="px-5 pt-12 pb-4 bg-white shadow-sm rounded-b-3xl mb-4 relative z-10">
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Your rides</h1>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-gray-900 border-t-transparent" />
          </div>
        ) : rides.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-8 py-16 text-center mt-10">
            <div className="w-32 h-32 mb-6 bg-gray-100 rounded-full flex items-center justify-center shadow-inner">
              <Search className="h-12 w-12 text-gray-300" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Your future travel plans will appear here.</h2>
            <p className="text-gray-500 text-sm font-medium">Find the perfect ride or publish to share your travel costs.</p>
          </div>
        ) : (
          <div className="px-5 space-y-4">
            {rides.map((ride) => (
              <RideCardMobile key={`${ride.type}-${ride.id}`} ride={ride} />
            ))}
          </div>
        )}

        <div className="px-5 mt-8">
          <button onClick={() => navigate('/move/ride-history')} className="w-full flex items-center justify-between bg-white py-4 px-5 rounded-2xl shadow-sm border border-gray-100 active:scale-95 transition-transform">
            <span className="text-gray-900 font-bold">Archived rides</span>
            <ChevronRight className="h-5 w-5 text-gray-400" />
          </button>
        </div>
      </div>

      {/* Rating Dialog */}
      <RatingDialog
        open={ratingDialog.open}
        onOpenChange={(open) => setRatingDialog((prev) => ({ ...prev, open }))}
        rideId={ratingDialog.rideId}
        rideType={ratingDialog.rideType}
        driverId={ratingDialog.driverId}
        driverName={ratingDialog.driverName}
        onRated={() => {
          setRatingDialog((prev) => ({ ...prev, open: false }));
          fetchRides();
        }}
      />
    </div>
  );
}
