import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useMoveRole } from '@/hooks/useMoveRole';
import { moveDb as supabase } from '@/lib/moveSupabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar, MapPin, Clock, IndianRupee, Star, Car, Users, Bike, Loader2, User, AlertCircle, ArrowLeft } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

interface SoloRide {
  id: string;
  pickup_location: string;
  drop_location: string;
  price: number;
  status: string;
  scheduled_time?: string;
  created_at: string;
  accepted_at?: string;
  completed_at?: string;
  distance_km?: number;
  driver_id?: string;
  profiles?: {
    name: string;
  };
}

interface SharedRide {
  id: string;
  route_from: string;
  route_to: string;
  price_per_seat: number;
  status: string;
  created_at: string;
  departure_time: string;
  distance_km?: number;
  driver_id?: string;
  profiles?: {
    name: string;
  };
  passengers?: string[];
}

interface RentalBooking {
  id: string;
  start_date: string;
  end_date: string;
  total_price: number;
  status: string;
  created_at: string;
  rental_vehicles: {
    model: string;
    vehicle_type: string;
  };
  profiles?: {
    name: string;
    phone?: string;
  };
}

const RideHistory: React.FC = () => {
  const { user } = useAuth();
  const { activeRole } = useMoveRole();
  const navigate = useNavigate();
  const [soloRides, setSoloRides] = useState<SoloRide[]>([]);
  const [sharedRides, setSharedRides] = useState<SharedRide[]>([]);
  const [rentalBookings, setRentalBookings] = useState<RentalBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  const fetchStudentHistory = async () => {
    if (!user) return;

    // Fetch solo rides
    console.log('🔍 RideHistory: Fetching solo rides for student:', user.id);
    const { data: soloData, error: soloError } = await supabase
      .from('on_demand_cabs')
      .select(`
        id,
        pickup_location,
        drop_location,
        price,
        status,
        scheduled_time,
        created_at,
        accepted_at,
        completed_at,
        driver_id
      `)
      .eq('student_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (soloError) {
      console.error('❌ Error fetching solo rides:', soloError);
      toast.error('Failed to load solo rides');
    } else {
      console.log('✅ Solo rides fetched:', soloData?.length || 0);

      // Fetch driver profiles separately
      const driverIds = soloData?.map(r => r.driver_id).filter(Boolean) || [];
      let driverProfiles: Record<string, { name: string }> = {};

      if (driverIds.length > 0) {
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('user_id, name')
          .in('user_id', driverIds);

        if (profilesData) {
          profilesData.forEach(p => {
            driverProfiles[p.user_id] = { name: p.name };
          });
        }
      }

      // Add distance_km if it exists, otherwise set to undefined
      const ridesWithDistance = (soloData || []).map(ride => ({
        ...ride,
        distance_km: (ride as any).distance_km || undefined,
        profiles: ride.driver_id ? driverProfiles[ride.driver_id] : undefined
      }));
      setSoloRides(ridesWithDistance);
    }

    // Fetch shared ride bookings
    console.log('🔍 RideHistory: Fetching shared rides for student:', user.id);
    const { data: sharedData, error: sharedError } = await supabase
      .from('cab_bookings')
      .select(`
        id,
        created_at,
        cab_rides!inner(
          id,
          route_from,
          route_to,
          price_per_seat,
          status,
          departure_time,
          driver_id
        )
      `)
      .eq('student_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (sharedError) {
      console.error('❌ Error fetching shared rides:', sharedError);
      toast.error('Failed to load shared rides');
    } else {
      console.log('✅ Shared rides fetched:', sharedData?.length || 0);

      // Fetch driver profiles separately
      const driverIds = sharedData?.map((b: any) => b.cab_rides?.driver_id).filter(Boolean) || [];
      let driverProfiles: Record<string, { name: string }> = {};

      if (driverIds.length > 0) {
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('user_id, name')
          .in('user_id', driverIds);

        if (profilesData) {
          profilesData.forEach(p => {
            driverProfiles[p.user_id] = { name: p.name };
          });
        }
      }

      const formattedShared = (sharedData || []).map((booking: any) => ({
        id: booking.cab_rides.id,
        route_from: booking.cab_rides.route_from,
        route_to: booking.cab_rides.route_to,
        price_per_seat: booking.cab_rides.price_per_seat,
        status: booking.cab_rides.status,
        departure_time: booking.cab_rides.departure_time,
        distance_km: booking.cab_rides.distance_km || undefined, // Handle if column doesn't exist
        driver_id: booking.cab_rides.driver_id,
        profiles: booking.cab_rides.driver_id ? driverProfiles[booking.cab_rides.driver_id] : undefined,
        created_at: booking.created_at,
      }));
      setSharedRides(formattedShared);
    }

    // Fetch rental bookings
    console.log('🔍 RideHistory: Fetching rental bookings for student:', user.id);
    const { data: rentalData, error: rentalError } = await supabase
      .from('rental_bookings')
      .select(`
        id,
        start_date,
        end_date,
        total_price,
        status,
        created_at,
        rental_vehicles(model, vehicle_type)
      `)
      .eq('student_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (rentalError) {
      console.error('❌ Error fetching rental bookings:', rentalError);
      toast.error('Failed to load rental bookings');
    } else {
      console.log('✅ Rental bookings fetched:', rentalData?.length || 0);
      setRentalBookings(rentalData || []);
    }
  };

  const fetchDriverHistory = async () => {
    if (!user) return;

    // Fetch ALL solo rides by this driver (including completed, cancelled, etc.)
    console.log('🔍 RideHistory: Fetching driver solo rides for:', user.id);
    const { data: soloData, error: soloError } = await supabase
      .from('on_demand_cabs')
      .select(`
        id,
        pickup_location,
        drop_location,
        price,
        status,
        scheduled_time,
        created_at,
        accepted_at,
        completed_at,
        student_id,
        distance_km
      `)
      .eq('driver_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (soloError) {
      console.error('Error fetching driver solo rides:', soloError);
    } else {
      // Fetch student profiles separately
      const studentIds = soloData?.map(r => r.student_id).filter(Boolean) || [];
      let studentProfiles: Record<string, { name: string; phone?: string }> = {};

      if (studentIds.length > 0) {
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('user_id, name, phone')
          .in('user_id', studentIds);

        if (profilesData) {
          profilesData.forEach(p => {
            studentProfiles[p.user_id] = { name: p.name, phone: p.phone || undefined };
          });
        }
      }

      const ridesWithProfiles = (soloData || []).map(ride => ({
        ...ride,
        distance_km: (ride as any).distance_km || undefined,
        profiles: ride.student_id ? studentProfiles[ride.student_id] : undefined
      }));
      setSoloRides(ridesWithProfiles);
    }

    // Fetch ALL shared rides by this driver (including completed ones)
    console.log('🔍 RideHistory: Fetching driver shared rides for:', user.id);
    const { data: sharedData, error: sharedError } = await supabase
      .from('cab_rides')
      .select(`
        id,
        route_from,
        route_to,
        price_per_seat,
        status,
        departure_time,
        created_at,
        distance_km,
        cab_bookings(
          student_id,
          seats_booked
        )
      `)
      .eq('driver_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (sharedError) {
      console.error('Error fetching driver shared rides:', sharedError);
    } else {
      // Fetch student profiles separately
      const studentIds = sharedData?.flatMap((r: any) => r.cab_bookings?.map((b: any) => b.student_id) || []).filter(Boolean) || [];
      let studentProfiles: Record<string, { name: string }> = {};

      if (studentIds.length > 0) {
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('user_id, name')
          .in('user_id', studentIds);

        if (profilesData) {
          profilesData.forEach(p => {
            studentProfiles[p.user_id] = { name: p.name };
          });
        }
      }

      const formattedShared = (sharedData || []).map((ride: any) => ({
        id: ride.id,
        route_from: ride.route_from,
        route_to: ride.route_to,
        price_per_seat: ride.price_per_seat,
        status: ride.status,
        departure_time: ride.departure_time,
        distance_km: ride.distance_km || undefined,
        created_at: ride.created_at,
        passengers: (ride.cab_bookings || []).map((b: any) => studentProfiles[b.student_id]?.name).filter(Boolean) || [],
      }));
      setSharedRides(formattedShared);
    }
  };

  const fetchRentalOwnerHistory = async () => {
    if (!user) return;

    // First get the rental shop for this owner
    const { data: shopData } = await supabase
      .from('rental_shops')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!shopData) {
      setRentalBookings([]);
      return;
    }

    // Get all vehicles for this shop
    const { data: vehiclesData } = await supabase
      .from('rental_vehicles')
      .select('id')
      .eq('shop_id', shopData.id);

    const vehicleIds = vehiclesData?.map(v => v.id) || [];

    if (vehicleIds.length === 0) {
      setRentalBookings([]);
      return;
    }

    // Fetch all bookings for these vehicles
    const { data: rentalData, error: rentalError } = await supabase
      .from('rental_bookings')
      .select(`
        id,
        start_date,
        end_date,
        total_price,
        status,
        created_at,
        student_id,
        rental_vehicles(model, vehicle_type)
      `)
      .in('vehicle_id', vehicleIds)
      .order('created_at', { ascending: false })
      .limit(50);

    if (rentalError) {
      console.error('Error fetching rental owner bookings:', rentalError);
    } else {
      // Fetch student profiles separately
      const studentIds = rentalData?.map(r => r.student_id).filter(Boolean) || [];
      let studentProfiles: Record<string, { name: string; phone?: string }> = {};

      if (studentIds.length > 0) {
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('user_id, name, phone')
          .in('user_id', studentIds);

        if (profilesData) {
          profilesData.forEach(p => {
            studentProfiles[p.user_id] = { name: p.name, phone: p.phone || undefined };
          });
        }
      }

      const bookingsWithProfiles = (rentalData || []).map(booking => ({
        ...booking,
        profiles: booking.student_id ? studentProfiles[booking.student_id] : undefined
      }));
      setRentalBookings(bookingsWithProfiles);
    }
  };

  const fetchRideHistory = useCallback(async () => {
    if (!user || !activeRole) return;

    try {
      setLoading(true);

      if (activeRole === 'student') {
        await fetchStudentHistory();
      } else if (activeRole === 'driver') {
        await fetchDriverHistory();
      } else if (activeRole === 'rental_owner') {
        await fetchRentalOwnerHistory();
      }
    } catch (error) {
      console.error('Error fetching ride history:', error);
      toast.error('Failed to load ride history');
    } finally {
      setLoading(false);
    }
  }, [user, activeRole]);

  useEffect(() => {
    if (user && activeRole) {
      fetchRideHistory();
    } else if (user && !activeRole) {
      // User logged in but no active role - wait a bit for role to load
      const timeout = setTimeout(() => {
        if (!activeRole) {
          setLoading(false);
        }
      }, 3000);
      return () => clearTimeout(timeout);
    } else {
      setLoading(false);
    }
  }, [user, activeRole, fetchRideHistory]);

  // Memoize tabs to avoid dependency issues - MUST be before any early returns
  const tabs = useMemo(() => {
    if (activeRole === 'rental_owner') {
      return [{ value: 'rental', label: 'All Rentals' }];
    }
    if (activeRole === 'driver') {
      // Only count completed rides for tabs
      const completedSolo = soloRides.filter(r => r.status === 'completed').length;
      const completedShared = sharedRides.filter(r => r.status === 'completed').length;
      return [
        { value: 'all', label: `All (${completedSolo + completedShared})` },
        { value: 'solo', label: `Solo (${completedSolo})` },
        { value: 'shared', label: `Shared (${completedShared})` },
      ];
    }
    return [
      { value: 'all', label: 'All' },
      { value: 'solo', label: 'Solo' },
      { value: 'shared', label: 'Shared' },
      { value: 'rental', label: 'Rental' },
    ];
  }, [activeRole, soloRides, sharedRides]);

  const defaultTab = useMemo(() => {
    return activeRole === 'rental_owner' ? 'rental' : 'all';
  }, [activeRole]);

  // Set default tab if current tab is not valid for role
  // MUST be called before any early returns to follow Rules of Hooks
  useEffect(() => {
    if (activeRole && tabs.length > 0 && !tabs.find(t => t.value === activeTab)) {
      setActiveTab(defaultTab);
    }
  }, [activeRole, activeTab, defaultTab, tabs]);

  const getStatusBadge = (status: string) => {
    // Flat, muted status badges – small, rectangular, no gradients
    const baseClasses =
      "inline-flex items-center rounded-[6px] px-2 py-0.5 text-[11px] font-medium border";

    switch (status) {
      case 'completed':
      case 'confirmed':
      case 'accepted':
        return (
          <Badge
            variant="outline"
            className={`${baseClasses} border-emerald-100 bg-emerald-50 text-emerald-700`}
          >
            {status === 'completed' ? 'Completed' : status === 'confirmed' ? 'Confirmed' : 'Accepted'}
          </Badge>
        );
      case 'on_the_way':
      case 'in_progress':
        return (
          <Badge
            variant="outline"
            className={`${baseClasses} border-sky-100 bg-sky-50 text-sky-700`}
          >
            {status === 'on_the_way' ? 'On the way' : 'In progress'}
          </Badge>
        );
      case 'pending':
        return (
          <Badge
            variant="outline"
            className={`${baseClasses} border-slate-200 bg-slate-50 text-slate-700`}
          >
            Pending
          </Badge>
        );
      case 'cancelled':
      case 'rejected':
        return (
          <Badge
            variant="outline"
            className={`${baseClasses} border-rose-100 bg-rose-50 text-rose-700`}
          >
            {status === 'cancelled' ? 'Cancelled' : 'Rejected'}
          </Badge>
        );
      default:
        return (
          <Badge
            variant="outline"
            className={`${baseClasses} border-slate-200 bg-slate-50 text-slate-700`}
          >
            {status}
          </Badge>
        );
    }
  };

  const allRides = [
    ...soloRides.map(r => ({ type: 'solo' as const, data: r, date: r.created_at })),
    ...sharedRides.map(r => ({ type: 'shared' as const, data: r, date: r.created_at })),
    ...rentalBookings.map(r => ({ type: 'rental' as const, data: r, date: r.created_at })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const filteredRides = activeTab === 'all'
    ? allRides
    : allRides.filter(r => r.type === activeTab);

  // Safety check: Don't render if no active role
  // STRICT: Show pending approval message if user is logged in but has no active role
  if (!user) {
    return (
      <div className="min-h-screen bg-white md:bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#0f53fa] mx-auto mb-4" />
          <p className="text-gray-500">Please log in to view your history</p>
        </div>
      </div>
    );
  }

  if (!activeRole) {
    return (
      <div className="p-4 flex items-center justify-center min-h-[50vh]">
        <Card className="max-w-md w-full border-orange-200">
          <CardHeader className="text-center">
            <div className="w-16 h-16 rounded-full bg-orange-100 flex items-center justify-center mx-auto mb-4">
              <Clock className="w-8 h-8 text-orange-600" />
            </div>
            <CardTitle className="text-2xl">Pending Approval</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-orange-600 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm text-orange-900 font-medium mb-1">
                    Your application is pending approval
                  </p>
                  <p className="text-sm text-orange-700">
                    An administrator will review your request shortly. You'll be able to access your history once approved.
                  </p>
                </div>
              </div>
            </div>
            <div className="text-center text-sm text-muted-foreground">
              <p>Please check back later or contact support if you have questions.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white md:bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#0f53fa] border-t-transparent" />
      </div>
    );
  }

  const getPageTitle = () => {
    if (activeRole === 'driver') return 'Activity & Stats';
    if (activeRole === 'rental_owner') return 'Rental History';
    return 'Ride History';
  };

  const getPageDescription = () => {
    if (activeRole === 'driver') {
      // Only count completed rides for description
      const completedSolo = soloRides.filter(r => r.status === 'completed').length;
      const completedShared = sharedRides.filter(r => r.status === 'completed').length;
      return `View all your completed rides • Solo: ${completedSolo} | Shared: ${completedShared}`;
    }
    if (activeRole === 'rental_owner') return 'View all vehicles you have rented out';
    return 'View all your past and current rides';
  };

  return (
    <div className="min-h-screen bg-white md:bg-gray-50">
      {/* Desktop header */}
      <div className="hidden md:block sticky top-16 z-30 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center h-14 gap-4">
            <button onClick={() => navigate('/move/your-rides')} className="flex items-center gap-2 text-gray-500 hover:text-gray-700 text-sm">
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
            <span className="text-gray-900 font-semibold">{getPageTitle()}</span>
          </div>
        </div>
      </div>

      {/* Mobile header */}
      <div className="md:hidden sticky top-0 z-40 bg-white border-b border-gray-200">
        <div className="flex items-center gap-3 px-4 py-3">
          <button onClick={() => navigate('/move/your-rides')} className="p-1">
            <ArrowLeft className="h-5 w-5 text-gray-900" />
          </button>
          <span className="text-gray-900 text-sm font-medium">{getPageTitle()}</span>
        </div>
      </div>

      <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-6 animate-fade-in pb-20">
      <div className="space-y-2">
        <h2 className="text-2xl font-bold text-gray-900">
          {getPageTitle()}
        </h2>
        <p className="text-gray-500 text-sm">{getPageDescription()}</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full bg-white border border-slate-200 rounded-lg shadow-[0_1px_3px_rgba(15,23,42,0.06)]" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
          {tabs.map(tab => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={activeTab} className="space-y-4 mt-4">
          {filteredRides.length === 0 ? (
            <Card className="border border-slate-200 shadow-[0_1px_4px_rgba(15,23,42,0.06)] rounded-[10px] bg-white">
              <CardContent className="p-12 text-center">
                <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-6">
                  <Calendar className="w-10 h-10 text-slate-500" />
                </div>
                <h3 className="font-bold text-xl text-slate-900 mb-2">No rides found</h3>
                <p className="text-muted-foreground text-sm">
                  {activeTab === 'all'
                    ? 'You haven\'t booked any rides yet'
                    : `You haven't booked any ${activeTab} rides yet`}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {filteredRides.map((ride, index) => (
                <Card
                  key={`${ride.type}-${ride.data.id}`}
                  className="border border-slate-200 shadow-[0_1px_4px_rgba(15,23,42,0.06)] rounded-[10px] bg-white overflow-hidden relative group animate-slide-in-right"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <CardContent className="p-5">
                    <div className="flex items-start gap-4">
                      {/* Icon container */}
                      <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center shadow-[0_1px_3px_rgba(15,23,42,0.08)]">
                        {ride.type === 'solo' && <Car className="w-6 h-6 text-slate-700" />}
                        {ride.type === 'shared' && <Users className="w-6 h-6 text-slate-700" />}
                        {ride.type === 'rental' && <Bike className="w-6 h-6 text-slate-700" />}
                      </div>

                      <div className="flex-1 space-y-2">
                        {/* Header */}
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <h3 className="font-bold text-lg text-slate-900 mb-1">
                              {ride.type === 'solo' && '🚗 Solo Ride'}
                              {ride.type === 'shared' && '👥 Shared Ride'}
                              {ride.type === 'rental' && '🏍️ Rental Booking'}
                            </h3>
                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {format(new Date(ride.date), 'MMM dd, yyyy • hh:mm a')}
                            </p>
                          </div>
                          <div className="ml-2">
                            {getStatusBadge(ride.data.status)}
                          </div>
                        </div>

                        {/* Details */}
                        {ride.type === 'solo' && (
                          <>
                            <div className="space-y-1 text-sm">
                              <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4 text-muted-foreground" />
                                <span className="text-foreground">{ride.data.pickup_location}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4 text-muted-foreground" />
                                <span className="text-foreground">{ride.data.drop_location}</span>
                              </div>
                              {ride.data.distance_km && (
                                <div className="flex items-center gap-2 text-muted-foreground">
                                  <Clock className="w-4 h-4" />
                                  <span>{ride.data.distance_km.toFixed(2)} km</span>
                                </div>
                              )}
                              {ride.data.scheduled_time && (
                                <div className="flex items-center gap-2 text-muted-foreground">
                                  <Calendar className="w-4 h-4" />
                                  <span className="font-medium">
                                    Scheduled: {new Date(ride.data.scheduled_time).toLocaleString('en-IN', {
                                      weekday: 'short',
                                      year: 'numeric',
                                      month: 'short',
                                      day: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })}
                                  </span>
                                </div>
                              )}
                              {activeRole === 'student' && ride.data.profiles && (
                                <div className="flex items-center gap-2 text-muted-foreground">
                                  <Car className="w-4 h-4" />
                                  <span>Driver: {ride.data.profiles.name}</span>
                                </div>
                              )}
                              {activeRole === 'driver' && ride.data.profiles && (
                                <div className="flex items-center gap-2 text-muted-foreground">
                                  <User className="w-4 h-4" />
                                  <span>Passenger: {ride.data.profiles.name}</span>
                                </div>
                              )}
                            </div>
                            <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100">
                              <div className="flex items-center gap-2 px-0.5">
                                <IndianRupee className="w-5 h-5 text-slate-900" />
                                <span className="font-bold text-xl text-slate-900">₹{ride.data.price.toFixed(2)}</span>
                              </div>
                            </div>
                          </>
                        )}

                        {ride.type === 'shared' && (
                          <>
                            <div className="space-y-1 text-sm">
                              <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4 text-muted-foreground" />
                                <span className="text-foreground">{ride.data.route_from} → {ride.data.route_to}</span>
                              </div>
                              {ride.data.distance_km && (
                                <div className="flex items-center gap-2 text-muted-foreground">
                                  <Clock className="w-4 h-4" />
                                  <span>{ride.data.distance_km.toFixed(2)} km</span>
                                </div>
                              )}
                              <div className="flex items-center gap-2 text-muted-foreground">
                                <Calendar className="w-4 h-4" />
                                <span>{format(new Date(ride.data.departure_time), 'MMM dd, yyyy • hh:mm a')}</span>
                              </div>
                              {activeRole === 'student' && ride.data.profiles && (
                                <div className="flex items-center gap-2 text-muted-foreground">
                                  <Car className="w-4 h-4" />
                                  <span>Driver: {ride.data.profiles.name}</span>
                                </div>
                              )}
                              {activeRole === 'driver' && ride.data.passengers && ride.data.passengers.length > 0 && (
                                <div className="flex items-center gap-2 text-muted-foreground">
                                  <Users className="w-4 h-4" />
                                  <span>Passengers: {ride.data.passengers.join(', ')}</span>
                                </div>
                              )}
                            </div>
                            <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100">
                              <div className="flex items-center gap-2 px-0.5">
                                <IndianRupee className="w-5 h-5 text-slate-900" />
                                <span className="font-bold text-xl text-slate-900">₹{ride.data.price_per_seat.toFixed(2)}</span>
                                <span className="text-sm text-muted-foreground">/ seat</span>
                              </div>
                            </div>
                          </>
                        )}

                        {ride.type === 'rental' && (
                          <>
                            <div className="space-y-1 text-sm">
                              <div className="flex items-center gap-2">
                                <Bike className="w-4 h-4 text-muted-foreground" />
                                <span className="text-foreground">
                                  {ride.data.rental_vehicles.vehicle_type} - {ride.data.rental_vehicles.model}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-muted-foreground">
                                <Calendar className="w-4 h-4" />
                                <span>
                                  {format(new Date(ride.data.start_date), 'MMM dd, yyyy • hh:mm a')} -{' '}
                                  {format(new Date(ride.data.end_date), 'MMM dd, yyyy • hh:mm a')}
                                </span>
                              </div>
                              {activeRole === 'rental_owner' && ride.data.profiles && (
                                <div className="flex items-center gap-2 text-muted-foreground">
                                  <User className="w-4 h-4" />
                                  <span>Rented to: {ride.data.profiles.name}</span>
                                </div>
                              )}
                            </div>
                            <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100">
                              <div className="flex items-center gap-2 px-0.5">
                                <IndianRupee className="w-5 h-5 text-slate-900" />
                                <span className="font-bold text-xl text-slate-900">₹{ride.data.total_price.toFixed(2)}</span>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
    </div>
  );
};

export default RideHistory;

