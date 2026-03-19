import React, { useState, useEffect } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { moveDb as supabase } from '@/lib/moveSupabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Car, Users, Bike, Clock, MapPin, ArrowRight, Star, IndianRupee, User, Calendar, Navigation, Phone, CheckCircle, ChevronDown, Truck, XCircle, Filter } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import BookingDialog from '@/components/move/booking/BookingDialog';
import GooglePlacesInput from '@/components/move/booking/GooglePlacesInput';
import RatingDialog from '@/components/move/rating/RatingDialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface Driver {
  user_id: string;
  name: string;
  vehicle_type: string;
  vehicle_model: string;
  vehicle_number: string;
  driver_photo_url?: string;
  vehicle_photo_url?: string;
  rating: number;
  shared_ride_seats: number;
  accepting_rides: boolean;
  price_per_km: number; // Admin-set price per kilometer
  base_fare?: number; // Admin-set base fare
  distance_km?: number; // Distance from student to driver (calculated)
  current_latitude?: number; // Driver's current location
  current_longitude?: number; // Driver's current location
}

interface RentalVehicle {
  id: string;
  vehicle_type: string;
  model: string;
  hourly_rate: number;
  daily_rate: number;
  availability: string;
  shop_name: string;
  image_url?: string;
}

interface SharedRide {
  id: string;
  driver_id: string | null; // NULL = student-initiated, waiting for driver
  route_from: string;
  route_to: string;
  departure_time: string;
  total_seats: number;
  available_seats: number;
  booked_seats?: number; // Calculated booked seats for accurate display
  price_per_seat: number;
  status: string;
  created_by_student?: boolean; // True if student-initiated
  student_has_booked?: boolean; // True if current student has already booked this ride
  created_at?: string;
  // Driver info (when driver is assigned)
  driver_name?: string;
  driver_photo_url?: string;
  driver_rating?: number;
  vehicle_model?: string;
  vehicle_type?: string;
  vehicle_number?: string;
}

interface ActiveRide {
  id: string;
  type: 'solo' | 'shared';
  driver_id: string;
  driver_name?: string;
  driver_phone?: string;
  driver_photo_url?: string;
  vehicle_model?: string;
  vehicle_number?: string;
  pickup_location: string;
  drop_location: string;
  status: 'accepted' | 'on_the_way' | 'in_progress'; // Database enum values
  price: number;
  scheduled_time?: string; // Scheduled time for solo rides
  otp_code?: string;
  created_at: string;
  accepted_at?: string;
  arrived_at?: string;
  started_at?: string;
}

interface RideAcceptanceNotification {
  rideId: string;
  rideType: 'solo' | 'shared';
  driverName: string;
  driverPhone?: string;
  vehicleModel?: string;
  vehicleNumber?: string;
  pickupLocation: string;
  dropLocation: string;
  scheduledTime?: string;
  price: number;
}

// Helper function to get vehicle icon based on vehicle type
const getVehicleIcon = (vehicleType: string): React.ReactElement => {
  const type = vehicleType?.toLowerCase() || '';
  if (type.includes('auto') || type.includes('rickshaw')) {
    return <Truck className="w-8 h-8 text-[#6B7280]" />;
  } else if (type.includes('car') || type.includes('sedan') || type.includes('suv')) {
    return <Car className="w-8 h-8 text-[#6B7280]" />;
  } else if (type.includes('bike') || type.includes('motorcycle') || type.includes('scooty')) {
    return <Bike className="w-8 h-8 text-[#6B7280]" />;
  }
  return <Car className="w-8 h-8 text-[#6B7280]" />;
};

const StudentDashboard: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [sharedRides, setSharedRides] = useState<SharedRide[]>([]);
  const [rentalVehicles, setRentalVehicles] = useState<RentalVehicle[]>([]);
  const [activeRide, setActiveRide] = useState<ActiveRide | null>(null);
  const [acceptanceNotification, setAcceptanceNotification] = useState<RideAcceptanceNotification | null>(null);
  const [loading, setLoading] = useState(true);
  const [pickupTimeOption, setPickupTimeOption] = useState<'now' | 'schedule'>('now');
  const [activeTab, setActiveTab] = useState<'drivers' | 'shared' | 'rentals' | 'history'>('drivers');
  
  // Filter states for each section - default means no sorting (original order)
  const [driverSort, setDriverSort] = useState<'default' | 'distance' | 'price_low' | 'price_high' | 'rating'>('default');
  const [rentalSort, setRentalSort] = useState<'default' | 'year_newest' | 'price_low' | 'price_high'>('default');
  const [sharedSort, setSharedSort] = useState<'default' | 'seats_filled' | 'price_low' | 'price_high' | 'departure_soon'>('default');
  const [imageErrors, setImageErrors] = useState<{ shared: boolean; daily: boolean; rentals: boolean; history: boolean }>({
    shared: false,
    daily: false,
    rentals: false,
    history: false
  });
  const [ratingDialog, setRatingDialog] = useState<{
    open: boolean;
    rideId: string;
    rideType: 'solo' | 'shared';
    driverId: string;
    driverName?: string;
  } | null>(null);
  const [rentalBookingConfirmation, setRentalBookingConfirmation] = useState<{
    open: boolean;
    bookingId: string;
    status: 'confirmed' | 'rejected';
    vehicleModel: string;
    vehicleType: string;
    startDate: string;
    endDate: string;
    shopName?: string;
    shopAddress?: string;
  } | null>(null);

  // Status change dialogs for rides (arrived, started, ended)
  const [rideStatusDialog, setRideStatusDialog] = useState<{
    open: boolean;
    rideId: string;
    rideType: 'solo' | 'shared';
    status: 'arrived' | 'started' | 'ended';
    driverName?: string;
    vehicleModel?: string;
    vehicleNumber?: string;
    pickupLocation?: string;
    dropLocation?: string;
    scheduledTime?: string;
    price?: number;
  } | null>(null);

  // Role redirects removed — in the Circl app, role routing is handled by the Move hub page

  // Greeting + location state for main booking interface
  const [studentName, setStudentName] = useState<string>('');
  const [pickupLocation, setPickupLocation] = useState<{ address: string; lat?: number; lng?: number }>({ address: '' });
  const [dropoffLocation, setDropoffLocation] = useState<{ address: string; lat?: number; lng?: number }>({ address: '' });
  const [bookingDialog, setBookingDialog] = useState<{
    isOpen: boolean;
    type: 'solo_cab' | 'shared_ride' | 'rental';
    driverId?: string;
    vehicleId?: string;
    sharedRideId?: string;
    sharedRideAvailableSeats?: number; // Available seats when joining existing shared ride
    basePrice?: number;
    pricePerKm?: number; // Driver's price per km for distance-based calculation
    baseFare?: number; // Driver's base fare (fixed amount)
    isInstant?: boolean; // If true, hide scheduling (instant ride like Uber)
    prefillPickup?: string;
    prefillDropoff?: string;
    prefillPickupLat?: number;
    prefillPickupLng?: number;
    prefillDropoffLat?: number;
    prefillDropoffLng?: number;
  }>({ isOpen: false, type: 'solo_cab' });

  // Fetch student name for greeting
  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) return;

      // Try to fetch profile name
      const { data, error } = await supabase
        .from('profiles')
        .select('name')
        .eq('user_id', user.id)
        .single();

      if (!error && data?.name) {
        setStudentName(data.name);
      } else {
        // If profile doesn't exist or has no name, use email prefix as fallback
        // Extract name from email (e.g., "maahi.229301245@muj.manipal.edu" -> "maahi")
        const emailPrefix = user.email?.split('@')[0]?.split('.')[0] || 'there';
        setStudentName(emailPrefix.charAt(0).toUpperCase() + emailPrefix.slice(1));

        // If profile doesn't exist, create it with the name from email
        if (error && error.code === 'PGRST116') {
          // Profile doesn't exist - create it
          const nameFromEmail = user.email?.split('@')[0]?.split('.')[0] || 'User';
          await supabase
            .from('profiles')
            .insert({
              user_id: user.id,
              name: nameFromEmail.charAt(0).toUpperCase() + nameFromEmail.slice(1),
              email: user.email
            });
        }
      }
    };

    fetchProfile();
  }, [user]);

  // Check if student needs to rate a completed ride
  const checkAndShowRatingDialog = async (rideId: string, rideType: 'solo' | 'shared', driverId: string) => {
    if (!user) {
      console.log('⚠️ checkAndShowRatingDialog: No user found');
      return;
    }

    try {
      console.log(`🔍 checkAndShowRatingDialog: Checking rating for ride ${rideId}, type: ${rideType}, driver: ${driverId}`);

      // CRITICAL: First check if student has a booking for this ride
      if (rideType === 'shared') {
        const { data: booking } = await supabase
          .from('cab_bookings')
          .select('id')
          .eq('ride_id', rideId)
          .eq('student_id', user.id)
          .maybeSingle();

        if (!booking) {
          console.log(`⚠️ checkAndShowRatingDialog: Student ${user.id} does not have a booking for shared ride ${rideId}`);
          return; // Student didn't book this ride, don't show rating dialog
        }
        console.log(`✅ checkAndShowRatingDialog: Student ${user.id} has booking for shared ride ${rideId}`);
      } else {
        // For solo rides, check if student_id matches
        const { data: soloRide } = await supabase
          .from('on_demand_cabs')
          .select('student_id')
          .eq('id', rideId)
          .maybeSingle();

        if (!soloRide || soloRide.student_id !== user.id) {
          console.log(`⚠️ checkAndShowRatingDialog: Student ${user.id} does not have a booking for solo ride ${rideId}`);
          return; // Student didn't book this ride, don't show rating dialog
        }
        console.log(`✅ checkAndShowRatingDialog: Student ${user.id} has booking for solo ride ${rideId}`);
      }

      // Check if student has already rated this ride
      const { data: existingRating } = await supabase
        .from('driver_ratings')
        .select('id')
        .eq('ride_id', rideId)
        .eq('student_id', user.id)
        .maybeSingle();

      if (existingRating) {
        console.log(`⚠️ checkAndShowRatingDialog: Student ${user.id} has already rated ride ${rideId}`);
        return; // Already rated, don't show dialog
      }

      console.log(`✅ checkAndShowRatingDialog: Student ${user.id} needs to rate ride ${rideId}`);

      // Get driver name for rating dialog
      const { data: driverProfile } = await supabase
        .from('profiles')
        .select('name')
        .eq('user_id', driverId)
        .maybeSingle();

      console.log(`✅ checkAndShowRatingDialog: Opening rating dialog for student ${user.id}, driver: ${driverProfile?.name || driverId}`);

      // Show rating dialog
      setRatingDialog({
        open: true,
        rideId,
        rideType,
        driverId,
        driverName: driverProfile?.name
      });
    } catch (error) {
      console.error('❌ Error checking rating status:', error);
    }
  };

  // Fetch active ride for student
  const fetchActiveRide = async () => {
    if (!user) return;

    try {
      // Fetch active solo ride
      const { data: soloRide, error: soloError } = await supabase
        .from('on_demand_cabs')
        .select(`
          id,
          driver_id,
          pickup_location,
          drop_location,
          price,
          status,
          scheduled_time,
          created_at,
          accepted_at,
          arrived_at,
          started_at
        `)
        .eq('student_id', user.id)
        .in('status', ['accepted', 'on_the_way', 'in_progress']) // Database enum values
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (soloError) {
        console.error('Error fetching active solo ride:', soloError);
      }

      if (soloRide) {
        // Fetch driver info
        const [driverProfileResult, profileResult] = await Promise.all([
          supabase
            .from('driver_profiles')
            .select('vehicle_model, vehicle_number, driver_photo_url')
            .eq('user_id', soloRide.driver_id)
            .single(),
          supabase
            .from('profiles')
            .select('name, phone')
            .eq('user_id', soloRide.driver_id)
            .single()
        ]);

        setActiveRide({
          id: soloRide.id,
          type: 'solo',
          driver_id: soloRide.driver_id,
          driver_name: profileResult.data?.name,
          driver_phone: profileResult.data?.phone,
          driver_photo_url: driverProfileResult.data?.driver_photo_url,
          vehicle_model: driverProfileResult.data?.vehicle_model,
          vehicle_number: driverProfileResult.data?.vehicle_number,
          pickup_location: soloRide.pickup_location,
          drop_location: soloRide.drop_location,
          status: soloRide.status as 'accepted' | 'on_the_way' | 'in_progress', // Database enum values
          price: soloRide.price,
          scheduled_time: soloRide.scheduled_time || undefined,
          // otp_code removed - no longer needed
          created_at: soloRide.created_at,
          accepted_at: soloRide.accepted_at,
          arrived_at: soloRide.arrived_at,
          started_at: soloRide.started_at
        });
        return;
      }

      // Check shared rides via cab_bookings
      const { data: booking, error: bookingError } = await supabase
        .from('cab_bookings')
        .select(`
          id,
          ride_id,
          status,
          cab_rides!inner(
            id,
            driver_id,
            route_from,
            route_to,
            price_per_seat,
            status,
            departure_time
          )
        `)
        .eq('student_id', user.id)
        .in('status', ['confirmed', 'accepted'])
        .limit(1)
        .maybeSingle();

      if (bookingError && bookingError.code !== 'PGRST116') {
        console.error('Error fetching shared ride booking:', bookingError);
      }

      if (booking && booking.cab_rides) {
        const ride = booking.cab_rides as any;
        if (ride.status === 'accepted' || ride.status === 'in_progress') {
          // Fetch driver info
          const [driverProfileResult, profileResult] = await Promise.all([
            supabase
              .from('driver_profiles')
              .select('vehicle_model, vehicle_number, driver_photo_url')
              .eq('user_id', ride.driver_id)
              .single(),
            supabase
              .from('profiles')
              .select('name, phone')
              .eq('user_id', ride.driver_id)
              .single()
          ]);

          setActiveRide({
            id: ride.id,
            type: 'shared',
            driver_id: ride.driver_id,
            driver_name: profileResult.data?.name,
            driver_phone: profileResult.data?.phone,
            driver_photo_url: driverProfileResult.data?.driver_photo_url,
            vehicle_model: driverProfileResult.data?.vehicle_model,
            vehicle_number: driverProfileResult.data?.vehicle_number,
            pickup_location: ride.route_from,
            drop_location: ride.route_to,
            status: ride.status === 'in_progress' ? 'in_progress' : 'accepted',
            price: ride.price_per_seat,
            scheduled_time: ride.departure_time || undefined, // Use departure_time for shared rides
            created_at: ride.departure_time || ride.created_at
          });
          return;
        }
      }

      // No active ride found
      setActiveRide(null);
    } catch (error) {
      console.error('Error fetching active ride:', error);
      setActiveRide(null);
    }
  };

  // Check for completed rides that need rating (in case student wasn't online when ride completed)
  const checkCompletedRidesForRating = async () => {
    if (!user) {
      console.log('⚠️ checkCompletedRidesForRating: No user found');
      return;
    }

    try {
      console.log('🔍 checkCompletedRidesForRating: Checking for completed rides that need rating...');
      console.log('   - Student ID:', user.id);

      // Check solo rides
      const { data: completedSoloRides, error: soloError } = await supabase
        .from('on_demand_cabs')
        .select('id, driver_id, status, completed_at')
        .eq('student_id', user.id)
        .eq('status', 'completed')
        .not('driver_id', 'is', null)
        .order('completed_at', { ascending: false })
        .limit(5); // Check last 5 completed rides

      if (soloError) {
        console.error('❌ Error fetching completed solo rides:', soloError);
      }

      if (completedSoloRides && completedSoloRides.length > 0) {
        console.log(`   - Found ${completedSoloRides.length} completed solo rides`);
        for (const ride of completedSoloRides) {
          // Check if already rated
          const { data: existingRating } = await supabase
            .from('driver_ratings')
            .select('id')
            .eq('ride_id', ride.id)
            .eq('student_id', user.id)
            .maybeSingle();

          if (!existingRating && ride.driver_id) {
            console.log(`✅ checkCompletedRidesForRating: Found unrated solo ride ${ride.id}, showing rating dialog...`);
            setTimeout(() => {
              checkAndShowRatingDialog(ride.id, 'solo', ride.driver_id);
            }, 2000); // Delay to avoid showing multiple dialogs at once
            return; // Only show one rating dialog at a time
          } else if (existingRating) {
            console.log(`   - Solo ride ${ride.id} already rated`);
          }
        }
      } else {
        console.log('   - No completed solo rides found');
      }

      // Check shared rides
      const { data: completedSharedRides, error: sharedError } = await supabase
        .from('cab_rides')
        .select('id, driver_id, status, created_at')
        .eq('status', 'completed')
        .not('driver_id', 'is', null)
        .order('created_at', { ascending: false })
        .limit(10); // Check last 10 completed shared rides

      if (sharedError) {
        console.error('❌ Error fetching completed shared rides:', sharedError);
      }

      if (completedSharedRides && completedSharedRides.length > 0) {
        console.log(`   - Found ${completedSharedRides.length} completed shared rides`);
        // Get all ride IDs
        const rideIds = completedSharedRides.map(r => r.id);

        // Check which ones the student has bookings for
        const { data: studentBookings, error: bookingsError } = await supabase
          .from('cab_bookings')
          .select('ride_id')
          .eq('student_id', user.id)
          .in('ride_id', rideIds);

        if (bookingsError) {
          console.error('❌ Error fetching student bookings:', bookingsError);
        }

        if (studentBookings && studentBookings.length > 0) {
          console.log(`   - Student has bookings for ${studentBookings.length} of these rides`);
          const bookedRideIds = new Set(studentBookings.map(b => b.ride_id));

          for (const ride of completedSharedRides) {
            if (bookedRideIds.has(ride.id) && ride.driver_id) {
              // Check if already rated
              const { data: existingRating } = await supabase
                .from('driver_ratings')
                .select('id')
                .eq('ride_id', ride.id)
                .eq('student_id', user.id)
                .maybeSingle();

              if (!existingRating) {
                console.log(`✅ checkCompletedRidesForRating: Found unrated shared ride ${ride.id}, showing rating dialog...`);
                setTimeout(() => {
                  checkAndShowRatingDialog(ride.id, 'shared', ride.driver_id);
                }, 2000); // Delay to avoid showing multiple dialogs at once
                return; // Only show one rating dialog at a time
              } else {
                console.log(`   - Shared ride ${ride.id} already rated`);
              }
            }
          }
        } else {
          console.log('   - Student has no bookings for these completed shared rides');
        }
      } else {
        console.log('   - No completed shared rides found');
      }
    } catch (error) {
      console.error('❌ Error checking completed rides for rating:', error);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    fetchActiveRide();

    // Check for completed rides that need rating (in case student wasn't online)
    checkCompletedRidesForRating();

    // Set up comprehensive real-time subscriptions for instant updates
    const driverStatusChannel = supabase
      .channel('driver-status-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'driver_profiles',
        },
        () => {
          console.log('🔄 Real-time: Driver status changed, refreshing...');
          fetchDashboardData();
        }
      )
      .subscribe();

    // Subscribe to booking changes (when rides are accepted/completed)
    const bookingChannel = supabase
      .channel('booking-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'on_demand_cabs',
          filter: `student_id=eq.${user?.id}` // on_demand_cabs has student_id column
        },
        async (payload) => {
          console.log('📬 StudentDashboard: Solo ride change detected:', payload);

          // CRITICAL: Show acceptance notification when driver accepts solo ride
          if (payload.eventType === 'UPDATE' &&
            (payload.old.status === 'requested' || payload.old.status === 'pending') &&
            payload.new.status === 'accepted' &&
            payload.new.driver_id) {
            console.log('✅ Solo ride accepted! Fetching driver details...');

            // Fetch driver details
            const [driverProfileResult, profileResult] = await Promise.all([
              supabase
                .from('driver_profiles')
                .select('vehicle_model, vehicle_number, vehicle_type')
                .eq('user_id', payload.new.driver_id)
                .single(),
              supabase
                .from('profiles')
                .select('name, phone')
                .eq('user_id', payload.new.driver_id)
                .single()
            ]);

            setAcceptanceNotification({
              rideId: payload.new.id,
              rideType: 'solo',
              driverName: profileResult.data?.name || 'Driver',
              driverPhone: profileResult.data?.phone,
              vehicleModel: driverProfileResult.data?.vehicle_model,
              vehicleNumber: driverProfileResult.data?.vehicle_number,
              pickupLocation: payload.new.pickup_location || 'Pickup location',
              dropLocation: payload.new.drop_location || 'Drop location',
              scheduledTime: payload.new.scheduled_time || undefined,
              price: payload.new.price || 0
            });
          }

          // Real-time update: Refresh active ride immediately when status changes
          if (payload.eventType === 'UPDATE' && payload.old.status !== payload.new.status) {
            console.log('🔄 Status changed from', payload.old.status, 'to', payload.new.status);

            // Show dialog for status changes
            if (payload.new.status === 'on_the_way' && payload.old.status === 'accepted') {
              // Driver arrived
              const [driverProfileResult, profileResult] = await Promise.all([
                supabase
                  .from('driver_profiles')
                  .select('vehicle_model, vehicle_number')
                  .eq('user_id', payload.new.driver_id)
                  .single(),
                supabase
                  .from('profiles')
                  .select('name')
                  .eq('user_id', payload.new.driver_id)
                  .single()
              ]);

              setRideStatusDialog({
                open: true,
                rideId: payload.new.id,
                rideType: 'solo',
                status: 'arrived',
                driverName: profileResult.data?.name,
                vehicleModel: driverProfileResult.data?.vehicle_model,
                vehicleNumber: driverProfileResult.data?.vehicle_number,
                pickupLocation: payload.new.pickup_location,
                dropLocation: payload.new.drop_location,
                scheduledTime: payload.new.scheduled_time,
                price: payload.new.price
              });

              toast.success('Driver has arrived!', {
                description: 'Please proceed to the pickup location.',
                duration: 5000,
              });
            } else if (payload.new.status === 'in_progress' && payload.old.status === 'on_the_way') {
              // Ride started
              const [driverProfileResult, profileResult] = await Promise.all([
                supabase
                  .from('driver_profiles')
                  .select('vehicle_model, vehicle_number')
                  .eq('user_id', payload.new.driver_id)
                  .single(),
                supabase
                  .from('profiles')
                  .select('name')
                  .eq('user_id', payload.new.driver_id)
                  .single()
              ]);

              setRideStatusDialog({
                open: true,
                rideId: payload.new.id,
                rideType: 'solo',
                status: 'started',
                driverName: profileResult.data?.name,
                vehicleModel: driverProfileResult.data?.vehicle_model,
                vehicleNumber: driverProfileResult.data?.vehicle_number,
                pickupLocation: payload.new.pickup_location,
                dropLocation: payload.new.drop_location,
                scheduledTime: payload.new.scheduled_time,
                price: payload.new.price
              });

              toast.success('Ride started!', {
                description: 'Enjoy your journey!',
                duration: 5000,
              });
            } else if (payload.new.status === 'completed' &&
              payload.old.status !== 'completed' &&
              payload.new.driver_id) {
              console.log('✅ Solo ride completed! Status changed from', payload.old.status, 'to completed');
              console.log('   - Ride ID:', payload.new.id);
              console.log('   - Driver ID:', payload.new.driver_id);
              console.log('   - Student ID:', payload.new.student_id);

              // Ride ended
              const [driverProfileResult, profileResult] = await Promise.all([
                supabase
                  .from('driver_profiles')
                  .select('vehicle_model, vehicle_number')
                  .eq('user_id', payload.new.driver_id)
                  .single(),
                supabase
                  .from('profiles')
                  .select('name')
                  .eq('user_id', payload.new.driver_id)
                  .single()
              ]);

              setRideStatusDialog({
                open: true,
                rideId: payload.new.id,
                rideType: 'solo',
                status: 'ended',
                driverName: profileResult.data?.name,
                vehicleModel: driverProfileResult.data?.vehicle_model,
                vehicleNumber: driverProfileResult.data?.vehicle_number,
                pickupLocation: payload.new.pickup_location,
                dropLocation: payload.new.drop_location,
                scheduledTime: payload.new.scheduled_time,
                price: payload.new.price
              });

              toast.success('Ride completed!', {
                description: 'Thank you for using our service!',
                duration: 5000,
              });

              // Check if student needs to rate - use setTimeout to ensure dialog shows after status dialog
              setTimeout(() => {
                console.log('⏰ Triggering rating dialog for solo ride after 1 second delay...');
                console.log('   - Calling checkAndShowRatingDialog with:', {
                  rideId: payload.new.id,
                  rideType: 'solo',
                  driverId: payload.new.driver_id
                });
                checkAndShowRatingDialog(payload.new.id, 'solo', payload.new.driver_id);
              }, 1000);
            }

            fetchActiveRide(); // Refresh active ride immediately
          }
          fetchDashboardData(); // Refresh drivers list (hides accepted driver)
          fetchActiveRide(); // Always refresh active ride
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'cab_rides'
          // NOTE: cab_rides doesn't have student_id column, so we listen to all rides
          // and check if student has a booking below
        },
        async (payload) => {
          console.log('📬 StudentDashboard: Shared ride change detected:', payload);

          // First check if this student has a booking for this ride
          const { data: booking } = await supabase
            .from('cab_bookings')
            .select('ride_id')
            .eq('student_id', user?.id)
            .eq('ride_id', (payload.new as any)?.id)
            .maybeSingle();

          // Only process if student has a booking for this ride
          if (!booking) {
            return; // Student doesn't have a booking, ignore this change
          }

          // Check if shared ride was just accepted
          if (payload.eventType === 'UPDATE' && payload.new.status === 'accepted' && payload.old.status !== 'accepted') {
            if (payload.new.driver_id) {
              console.log('✅ Shared ride accepted for student! Showing acceptance dialog...');
              // Fetch driver details
              const [driverProfileResult, profileResult] = await Promise.all([
                supabase
                  .from('driver_profiles')
                  .select('vehicle_model, vehicle_number')
                  .eq('user_id', payload.new.driver_id)
                  .single(),
                supabase
                  .from('profiles')
                  .select('name, phone')
                  .eq('user_id', payload.new.driver_id)
                  .single()
              ]);

              setAcceptanceNotification({
                rideId: payload.new.id,
                rideType: 'shared',
                driverName: profileResult.data?.name || 'Driver',
                driverPhone: profileResult.data?.phone,
                vehicleModel: driverProfileResult.data?.vehicle_model,
                vehicleNumber: driverProfileResult.data?.vehicle_number,
                pickupLocation: payload.new.route_from,
                dropLocation: payload.new.route_to,
                scheduledTime: payload.new.departure_time,
                price: payload.new.price_per_seat
              });
            }
          }

          fetchDashboardData();
          fetchActiveRide(); // Refresh active ride
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'cab_bookings',
          filter: `student_id=eq.${user?.id}`
        },
        (payload) => {
          console.log('📬 StudentDashboard: Shared ride booking change detected:', payload);
          fetchDashboardData();
          fetchActiveRide(); // Refresh active ride
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'cab_rides'
          // NOTE: cab_rides doesn't have student_id column, so we listen to all rides
          // and check if student has a booking below
        },
        async (payload) => {
          console.log('🔄 Real-time: Shared ride changed, refreshing...', payload);

          // Check if this student has a booking for this ride
          const { data: booking } = await supabase
            .from('cab_bookings')
            .select('ride_id')
            .eq('student_id', user?.id)
            .eq('ride_id', (payload.new as any)?.id)
            .maybeSingle();

          if (!booking) {
            // Student doesn't have a booking for this ride, just refresh
            if (payload.eventType === 'UPDATE' && (
              payload.old.status !== payload.new.status ||
              payload.old.available_seats !== payload.new.available_seats ||
              payload.old.driver_id !== payload.new.driver_id
            )) {
              fetchDashboardData();
              fetchActiveRide();
            }
            return;
          }

          // Refresh if status, available_seats, or driver_id changed
          if (payload.eventType === 'UPDATE' && (
            payload.old.status !== payload.new.status ||
            payload.old.available_seats !== payload.new.available_seats ||
            payload.old.driver_id !== payload.new.driver_id
          )) {
            // Show dialog for status changes
            if (payload.new.status === 'on_the_way' && payload.old.status === 'accepted' && payload.new.driver_id) {
              // Driver arrived
              const [driverProfileResult, profileResult] = await Promise.all([
                supabase
                  .from('driver_profiles')
                  .select('vehicle_model, vehicle_number')
                  .eq('user_id', payload.new.driver_id)
                  .single(),
                supabase
                  .from('profiles')
                  .select('name')
                  .eq('user_id', payload.new.driver_id)
                  .single()
              ]);

              setRideStatusDialog({
                open: true,
                rideId: payload.new.id,
                rideType: 'shared',
                status: 'arrived',
                driverName: profileResult.data?.name,
                vehicleModel: driverProfileResult.data?.vehicle_model,
                vehicleNumber: driverProfileResult.data?.vehicle_number,
                pickupLocation: payload.new.route_from,
                dropLocation: payload.new.route_to,
                scheduledTime: payload.new.departure_time,
                price: payload.new.price_per_seat
              });

              toast.success('Driver has arrived!', {
                description: 'Please proceed to the pickup location.',
                duration: 5000,
              });
            } else if (payload.new.status === 'in_progress' && payload.old.status === 'on_the_way' && payload.new.driver_id) {
              // Ride started
              const [driverProfileResult, profileResult] = await Promise.all([
                supabase
                  .from('driver_profiles')
                  .select('vehicle_model, vehicle_number')
                  .eq('user_id', payload.new.driver_id)
                  .single(),
                supabase
                  .from('profiles')
                  .select('name')
                  .eq('user_id', payload.new.driver_id)
                  .single()
              ]);

              setRideStatusDialog({
                open: true,
                rideId: payload.new.id,
                rideType: 'shared',
                status: 'started',
                driverName: profileResult.data?.name,
                vehicleModel: driverProfileResult.data?.vehicle_model,
                vehicleNumber: driverProfileResult.data?.vehicle_number,
                pickupLocation: payload.new.route_from,
                dropLocation: payload.new.route_to,
                scheduledTime: payload.new.departure_time,
                price: payload.new.price_per_seat
              });

              toast.success('Ride started!', {
                description: 'Enjoy your journey!',
                duration: 5000,
              });
            } else if (payload.new.status === 'completed' &&
              payload.old.status !== 'completed' &&
              payload.new.driver_id) {
              console.log('✅ Shared ride completed! Status changed from', payload.old.status, 'to completed');
              console.log('   - Ride ID:', payload.new.id);
              console.log('   - Driver ID:', payload.new.driver_id);
              console.log('   - Student has booking:', !!booking);

              // Ride ended
              const [driverProfileResult, profileResult] = await Promise.all([
                supabase
                  .from('driver_profiles')
                  .select('vehicle_model, vehicle_number')
                  .eq('user_id', payload.new.driver_id)
                  .single(),
                supabase
                  .from('profiles')
                  .select('name')
                  .eq('user_id', payload.new.driver_id)
                  .single()
              ]);

              setRideStatusDialog({
                open: true,
                rideId: payload.new.id,
                rideType: 'shared',
                status: 'ended',
                driverName: profileResult.data?.name,
                vehicleModel: driverProfileResult.data?.vehicle_model,
                vehicleNumber: driverProfileResult.data?.vehicle_number,
                pickupLocation: payload.new.route_from,
                dropLocation: payload.new.route_to,
                scheduledTime: payload.new.departure_time,
                price: payload.new.price_per_seat
              });

              toast.success('Ride completed!', {
                description: 'Thank you for using our service!',
                duration: 5000,
              });

              // Check if student needs to rate - use setTimeout to ensure dialog shows after status dialog
              setTimeout(() => {
                console.log('⏰ Triggering rating dialog for shared ride after 1 second delay...');
                console.log('   - Calling checkAndShowRatingDialog with:', {
                  rideId: payload.new.id,
                  rideType: 'shared',
                  driverId: payload.new.driver_id
                });
                checkAndShowRatingDialog(payload.new.id, 'shared', payload.new.driver_id);
              }, 1000);
            }

            fetchDashboardData();
            fetchActiveRide(); // Refresh active ride
          } else if (payload.eventType === 'INSERT' || payload.eventType === 'DELETE') {
            fetchDashboardData();
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rental_bookings',
          filter: `student_id=eq.${user?.id}` // Only listen to this student's bookings
        },
        async (payload: any) => {
          console.log('🔄 Real-time: Rental booking UPDATE event:', {
            bookingId: payload.new.id,
            studentId: payload.new.student_id,
            oldStatus: payload.old?.status,
            newStatus: payload.new.status,
            currentUserId: user?.id,
            isStudentBooking: payload.new.student_id === user?.id
          });

          // Check if status changed to confirmed/rejected from pending
          if ((payload.new.status === 'confirmed' || payload.new.status === 'rejected') &&
            payload.old?.status === 'pending') {

            console.log('✅ StudentDashboard: Booking status changed from pending to', payload.new.status);
            console.log('   - This is the student\'s booking, showing confirmation dialog');

            // Don't show if dialog is already open for this booking
            if (rentalBookingConfirmation && rentalBookingConfirmation.bookingId === payload.new.id) {
              console.log('⚠️ StudentDashboard: Dialog already open for this booking, skipping');
              fetchDashboardData();
              return;
            }

            // Force close any existing dialog first
            if (rentalBookingConfirmation) {
              console.log('🔄 StudentDashboard: Closing existing dialog to show new one');
              setRentalBookingConfirmation(null);
              // Small delay to ensure state updates
              await new Promise(resolve => setTimeout(resolve, 100));
            }

            // Fetch vehicle and shop details with address
            const { data: bookingData, error } = await supabase
              .from('rental_bookings')
              .select(`
                id,
                vehicle_id,
                start_date,
                end_date,
                status,
                rental_vehicles!rental_bookings_vehicle_id_fkey(
                  model,
                  vehicle_type,
                  rental_shops!rental_vehicles_shop_id_fkey(
                    shop_name,
                    address
                  )
                )
              `)
              .eq('id', payload.new.id)
              .single();

            if (error) {
              console.error('❌ Error fetching booking details:', error);
            } else if (bookingData) {
              console.log('✅ StudentDashboard: Showing confirmation dialog for booking:', bookingData.id);
              console.log('   - Dialog state will be set to:', {
                open: true,
                bookingId: bookingData.id,
                status: bookingData.status,
                vehicleModel: bookingData.rental_vehicles?.model,
                shopName: bookingData.rental_vehicles?.rental_shops?.shop_name
              });

              setRentalBookingConfirmation({
                open: true,
                bookingId: bookingData.id,
                status: bookingData.status as 'confirmed' | 'rejected',
                vehicleModel: bookingData.rental_vehicles?.model || 'Unknown',
                vehicleType: bookingData.rental_vehicles?.vehicle_type || 'Unknown',
                startDate: bookingData.start_date,
                endDate: bookingData.end_date,
                shopName: bookingData.rental_vehicles?.rental_shops?.shop_name,
                shopAddress: bookingData.rental_vehicles?.rental_shops?.address,
              });

              // Show toast notification
              if (bookingData.status === 'confirmed') {
                toast.success('Your rental booking has been approved!', {
                  description: `See you at ${bookingData.rental_vehicles?.rental_shops?.shop_name || 'the shop'} on ${new Date(bookingData.start_date).toLocaleString('en-IN', {
                    weekday: 'long',
                    day: '2-digit',
                    month: 'long',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}`,
                  duration: 7000,
                });
              } else {
                toast.error('Your booking request was rejected');
              }
            }
          }

          fetchDashboardData();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'rental_bookings',
        },
        () => {
          console.log('🔄 Real-time: New rental booking created, refreshing...');
          fetchDashboardData();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'rental_vehicles',
        },
        () => {
          console.log('🔄 Real-time: Rental vehicle changed, refreshing...');
          fetchDashboardData();
        }
      )
      .subscribe();

    // CRITICAL: Subscribe to cab_bookings changes to update seat availability in real-time
    const seatAvailabilityChannel = supabase
      .channel('seat-availability-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'cab_bookings'
        },
        (payload) => {
          console.log('🔄 Real-time: Seat booking changed, updating shared rides...', payload);
          // Refresh shared rides to show updated seat availability
          fetchDashboardData();
        }
      )
      .subscribe();

    // CRITICAL: Subscribe to on_demand_cabs for all status changes (not just student's rides)
    // This ensures driver visibility updates when any ride status changes
    const allRidesChannel = supabase
      .channel('all-rides-status-updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'on_demand_cabs'
        },
        (payload) => {
          // Only refresh if status changed (to avoid unnecessary refreshes)
          if (payload.old.status !== payload.new.status) {
            console.log('🔄 Real-time: Ride status changed, updating driver visibility...', {
              rideId: payload.new.id,
              oldStatus: payload.old.status,
              newStatus: payload.new.status
            });
            fetchDashboardData(); // Refresh to update driver visibility
          }
        }
      )
      .subscribe();

    // Cleanup subscription on unmount
    return () => {
      supabase.removeChannel(driverStatusChannel);
      supabase.removeChannel(bookingChannel);
      supabase.removeChannel(seatAvailabilityChannel);
      supabase.removeChannel(allRidesChannel);
    };
  }, [user]);

  // Handle hash-based scrolling (for Book Cab link)
  useEffect(() => {
    if (window.location.hash === '#book-cab') {
      setTimeout(() => {
        const element = document.getElementById('book-cab');
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 300);
    }
  }, []);

  // Handle tab changes and scroll to specific sections
  useEffect(() => {
    if (activeTab === 'drivers' || activeTab === 'rentals') {
      // Use requestAnimationFrame for smoother scrolling
      requestAnimationFrame(() => {
        setTimeout(() => {
          const targetId = activeTab === 'drivers' ? 'daily-rides-section' : 'rentals-section';
          const target = document.getElementById(targetId);
          if (target) {
            // Calculate exact position with header offset
            const headerOffset = 100; // Adjust based on your header height
            const elementPosition = target.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

            // Use window.scrollTo for more precise control
            window.scrollTo({
              top: offsetPosition,
              behavior: 'smooth'
            });
          }
        }, 200); // Small delay to ensure DOM is updated
      });
    }
  }, [activeTab]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      console.log('🚀 StudentDashboard: Starting data fetch...');

      // First, let's check ALL drivers to see what we have
      const allDriversCheck = await supabase
        .from('driver_profiles')
        .select('user_id, is_online, accepting_rides, vehicle_type, vehicle_model, vehicle_number')
        .limit(100);

      console.log('📊 ALL drivers in database:', allDriversCheck.data?.length || 0);
      if (allDriversCheck.data) {
        console.log('   - All drivers:', allDriversCheck.data.map(d => ({
          user_id: d.user_id,
          is_online: d.is_online,
          accepting_rides: d.accepting_rides,
          vehicle: `${d.vehicle_type} ${d.vehicle_model}`
        })));
      }

      // Fetch available ONLINE drivers only (separate queries to avoid relationship issues)
      // Show drivers who are online - accepting_rides can be null/undefined, so we check is_online first
      // IMPORTANT: Also fetch driver locations for distance calculation (Uber/Ola style)
      const [driverProfilesResult, profilesResult] = await Promise.all([
        supabase
          .from('driver_profiles')
          .select('user_id, vehicle_type, vehicle_model, vehicle_number, driver_photo_url, vehicle_photo_url, rating, shared_ride_seats, accepting_rides, is_online, price_per_km, base_fare, current_latitude, current_longitude, location_updated_at')
          .eq('is_online', true),  // Only show online drivers - removed accepting_rides requirement
        supabase
          .from('profiles')
          .select('user_id, name, avatar_url')
          .limit(100)
      ]);

      console.log('🔍 StudentDashboard: Fetching drivers...');
      console.log('   - Driver profiles query result:', driverProfilesResult);
      console.log('   - Query error:', driverProfilesResult.error);
      console.log('   - Total drivers found:', driverProfilesResult.data?.length || 0);
      console.log('   - Profiles result:', profilesResult);
      console.log('   - Profiles error:', profilesResult.error);

      // Debug: Log all online drivers
      if (driverProfilesResult.data) {
        console.log('   - Online drivers:', driverProfilesResult.data.map(d => ({
          user_id: d.user_id,
          is_online: d.is_online,
          accepting_rides: d.accepting_rides,
          vehicle_model: d.vehicle_model,
          vehicle_type: d.vehicle_type,
          vehicle_number: d.vehicle_number
        })));
      }

      if (driverProfilesResult.error) {
        console.error('Driver profiles fetch error:', driverProfilesResult.error);
        throw driverProfilesResult.error;
      }
      if (profilesResult.error) {
        console.error('Profiles fetch error:', profilesResult.error);
        throw profilesResult.error;
      }

      // VEHICLE STATE FILTERING: Hide drivers who are on active rides
      // One vehicle = one state at a time (solo/shared/rental)
      const driverIds = driverProfilesResult.data?.map(d => d.user_id) || [];

      // Check vehicle state from driver_profiles (most reliable)
      const { data: driverStates } = await supabase
        .from('driver_profiles')
        .select('user_id, current_vehicle_state, current_ride_id, current_ride_type')
        .in('user_id', driverIds);

      // CRITICAL: Smart driver visibility logic
      // 1. Instant rides (no scheduled_time): Hide driver immediately when accepted
      // 2. Scheduled rides (has scheduled_time): Hide driver only when scheduled time arrives
      // 3. Always hide if ride is started/in_progress (ride in progress)
      // NOTE: We check ALL active rides (not just this student's) because a driver on ANY ride should be hidden
      // CRITICAL: Don't filter by driverIds - check ALL active rides to catch any driver who is busy
      // This ensures we don't miss drivers who started rides
      const { data: activeRides } = await supabase
        .from('on_demand_cabs')
        .select('driver_id, scheduled_time, status')
        .not('driver_id', 'is', null) // Only rides with assigned drivers
        .in('status', ['accepted', 'on_the_way', 'in_progress']) // Database enum values - Check all active statuses

      // Check active shared rides - check all active statuses
      const { data: activeSharedRides } = await supabase
        .from('cab_rides')
        .select('driver_id, departure_time, status')
        .not('driver_id', 'is', null) // Only rides with assigned drivers
        .in('status', ['accepted', 'on_the_way', 'in_progress']); // Database enum values - Check all active statuses

      const currentTime = new Date();

      // CRITICAL: Check driver_profiles.current_vehicle_state
      // This is the most reliable way to check if a driver is locked
      // For instant rides: current_vehicle_state is set to 'solo_ride' immediately when driver accepts
      // For scheduled rides: current_vehicle_state is set to 'solo_ride' when driver clicks "Arrived"
      // For shared rides: 
      //   - If scheduled (departure_time in future): current_vehicle_state is set to 'shared_ride' when driver accepts
      //     BUT driver should remain visible until ride starts (status = 'on_the_way' or 'in_progress')
      //   - If instant: driver is hidden immediately when accepted
      const lockedDriverIds = new Set(
        (driverStates || [])
          .filter(ds => {
            // Check if driver has a locked vehicle state
            if (!ds.current_vehicle_state ||
              ds.current_vehicle_state === 'available' ||
              !ds.current_ride_id) {
              return false; // Driver is not locked
            }

            // If it's a shared ride, check if the ride has actually started
            if (ds.current_vehicle_state === 'shared_ride' && ds.current_ride_id) {
              // Check the actual ride status - driver should be visible until ride starts
              const sharedRide = activeSharedRides?.find(r => r.driver_id === ds.user_id);
              if (sharedRide) {
                // Only hide if ride is actually in progress (on_the_way or in_progress)
                if (sharedRide.status === 'on_the_way' || sharedRide.status === 'in_progress') {
                  console.log(`   🔒 Driver ${ds.user_id} is locked: shared ride in progress (${sharedRide.status})`);
                  return true; // HIDE - ride is in progress
                } else {
                  // Ride is accepted but not started yet - driver can take other rides
                  console.log(`   ✅ Driver ${ds.user_id} has shared ride (${sharedRide.status}), visible for other rides`);
                  return false; // SHOW - ride not started yet
                }
              } else {
                // Shared ride not found in activeSharedRides - might be scheduled for future
                // Don't hide driver until ride actually starts (on_the_way or in_progress)
                console.log(`   ✅ Driver ${ds.user_id} has shared ride (ride_id: ${ds.current_ride_id}), but ride not in active list - visible for other rides`);
                return false; // SHOW - ride not started yet
              }
            }

            // For solo rides or other states, use the vehicle state
            // Hide drivers with locked vehicle state (solo_ride, etc.)
            console.log(`   🔒 Driver ${ds.user_id} is locked: state=${ds.current_vehicle_state}, ride_id=${ds.current_ride_id}, type=${ds.current_ride_type}`);
            return true; // HIDE - driver is locked
          })
          .map(ds => ds.user_id)
      );

      console.log('🔒 StudentDashboard: Locked driver IDs from vehicle_state:', Array.from(lockedDriverIds));
      if (lockedDriverIds.size > 0) {
        console.log('   - Total locked drivers:', lockedDriverIds.size);
        console.log('   - Locked driver IDs:', Array.from(lockedDriverIds));
      }

      // Build busy driver IDs from multiple sources
      // CRITICAL: Only include drivers who are in our driverIds list (online drivers we're showing)
      const busyDriverIdsFromRides = new Set([
        // Filter solo rides based on instant vs scheduled
        ...(activeRides
          ?.filter(r => {
            // Only process rides for drivers we're showing (in driverIds list)
            if (!driverIds.includes(r.driver_id)) {
              return false; // Skip rides for drivers not in our list
            }

            // CRITICAL: Always hide if ride is in_progress (ride is actively happening)
            if (r.status === 'in_progress') {
              console.log(`   🚫 Driver ${r.driver_id} is in_progress`);
              return true; // HIDE - ride is in progress
            }

            // CRITICAL: Always hide if driver has marked as arrived (on_the_way)
            // This means driver is at pickup location, ready to start ride
            if (r.status === 'on_the_way') {
              console.log(`   🚫 Driver ${r.driver_id} is on_the_way (arrived)`);
              return true; // HIDE - driver has arrived, ride is about to start
            }

            // For instant rides (no scheduled_time): Hide immediately when accepted
            if (!r.scheduled_time) {
              // Instant ride with status 'accepted' → HIDE immediately
              // Driver is locked and cannot take other rides
              if (r.status === 'accepted') {
                console.log(`   🚫 Driver ${r.driver_id} has instant ride accepted`);
                return true;
              }
            } else {
              // For scheduled rides with status 'accepted':
              // - Driver is visible for other scheduled rides (conflict checking happens in BookingDialog)
              // - Only hide if ride is actively happening (on_the_way or in_progress)
              // - This allows students to book scheduled rides at different times (e.g., 7 AM vs 7 PM)
              // - The actual time conflict check (2-hour window) happens when booking in BookingDialog
              if (r.status === 'accepted') {
                // Driver has a scheduled ride, but it's not actively happening yet
                // They can take other scheduled rides - conflict checking happens during booking
                console.log(`   ✅ Driver ${r.driver_id} has scheduled ride (${r.scheduled_time}), visible for other scheduled rides`);
                return false; // DON'T HIDE - driver can take other scheduled rides (conflict check in BookingDialog)
              }
            }

            // If we reach here, the ride doesn't block the driver
            return false;
          })
          .map(r => r.driver_id) || []),

        // Filter shared rides based on departure_time
        ...(activeSharedRides
          ?.filter(r => {
            // Only process rides for drivers we're showing (in driverIds list)
            if (!driverIds.includes(r.driver_id)) {
              return false; // Skip rides for drivers not in our list
            }

            // CRITICAL: Always hide if ride is in_progress (ride is actively happening)
            if (r.status === 'in_progress') {
              console.log(`   🚫 Driver ${r.driver_id} has shared ride in_progress`);
              return true; // HIDE - ride is in progress
            }

            // CRITICAL: Always hide if driver has marked as arrived (on_the_way)
            // This means driver is at pickup location, ready to start ride
            if (r.status === 'on_the_way') {
              console.log(`   🚫 Driver ${r.driver_id} has shared ride on_the_way (arrived)`);
              return true; // HIDE - driver has arrived, ride is about to start
            }

            // For shared rides with status 'accepted':
            // - Driver can still take other rides until they click "Arrived"
            // - Driver becomes hidden only when they click "Arrived" (status becomes 'on_the_way')
            // - Even if departure_time has passed, driver is visible until they click "Arrived"
            // - Driver is visible for other scheduled rides (conflict checking happens in BookingDialog)
            // - After ride is completed (status = 'completed'), driver is visible again
            if (r.status === 'accepted') {
              // Driver has a shared ride, but it's not actively happening yet
              // They can take other scheduled rides - conflict checking happens during booking
              console.log(`   ✅ Driver ${r.driver_id} has shared ride (${r.departure_time}), visible for other scheduled rides`);
              return false; // DON'T HIDE - driver can take other scheduled rides (conflict check in BookingDialog)
            }
            return false; // SHOW - shared ride accepted but driver hasn't arrived yet
          })
          .map(r => r.driver_id) || [])
      ]);

      // Combine all sources: locked vehicle state + active rides
      const busyDriverIds = new Set([
        // CRITICAL: Include drivers with locked vehicle state (most reliable)
        // This catches:
        // - Instant rides immediately when driver accepts
        // - Scheduled rides when driver clicks "Arrived"
        // - Shared rides when driver accepts
        ...Array.from(lockedDriverIds),

        // Also include drivers from active rides query (backup check)
        ...Array.from(busyDriverIdsFromRides)
      ]);

      console.log('🚫 StudentDashboard: Total busy driver IDs:', busyDriverIds.size);
      if (busyDriverIds.size > 0) {
        console.log('   - Busy driver IDs:', Array.from(busyDriverIds));
        console.log('   - From vehicle_state:', lockedDriverIds.size, Array.from(lockedDriverIds));
        console.log('   - From active rides:', busyDriverIdsFromRides.size, Array.from(busyDriverIdsFromRides));
      }

      // Debug: Log all active rides found
      if (activeRides && activeRides.length > 0) {
        console.log('📋 StudentDashboard: Active rides found:', activeRides.map(r => ({
          driver_id: r.driver_id,
          status: r.status,
          scheduled_time: r.scheduled_time
        })));
      } else {
        console.log('📋 StudentDashboard: No active rides found');
      }

      // Debug: Log all driver states
      if (driverStates && driverStates.length > 0) {
        console.log('📋 StudentDashboard: Driver states:', driverStates.map(ds => ({
          user_id: ds.user_id,
          current_vehicle_state: ds.current_vehicle_state,
          current_ride_id: ds.current_ride_id,
          current_ride_type: ds.current_ride_type
        })));
      } else {
        console.log('📋 StudentDashboard: No driver states found');
      }

      // Get student's current location for distance calculation (Uber/Ola style)
      let studentLocation: { lat: number; lng: number } | null = null;
      try {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          if (!navigator.geolocation) {
            reject(new Error('Geolocation not supported'));
            return;
          }
          navigator.geolocation.getCurrentPosition(
            resolve,
            reject,
            { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
          );
        });
        studentLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        console.log('📍 StudentDashboard: Student location obtained:', studentLocation);
      } catch (error) {
        console.warn('⚠️ StudentDashboard: Could not get student location:', error);
        // Continue without location - drivers will still show but not sorted by distance
      }

      // Helper function to calculate distance using Haversine formula
      const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
        const R = 6371; // Earth's radius in km
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a =
          Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
          Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
      };

      const formattedDrivers = (driverProfilesResult.data || [])
        .map((driver) => {
          const profile = profilesResult.data?.find(p => p.user_id === driver.user_id);
          if (!profile) {
            console.log(`   ⚠️ No profile found for driver ${driver.user_id}`);
            return null;
          }

          // CRITICAL: Skip drivers who are already on a ride
          // Check if driver.user_id is in busyDriverIds set
          const isBusy = busyDriverIds.has(driver.user_id);

          if (isBusy) {
            console.log(`   ⏸️ Driver ${profile.name} (${driver.user_id}) is BUSY - filtering out`);
            console.log(`      - Driver user_id: ${driver.user_id}`);
            console.log(`      - Busy driver IDs:`, Array.from(busyDriverIds));
            console.log(`      - Is in busy set: ${busyDriverIds.has(driver.user_id)}`);

            // Double-check: Verify this driver is actually on a ride
            const activeRideForDriver = activeRides?.find(r => r.driver_id === driver.user_id);
            const lockedState = driverStates?.find(ds => ds.user_id === driver.user_id);

            if (activeRideForDriver) {
              console.log(`      - Active ride found: status=${activeRideForDriver.status}, scheduled=${activeRideForDriver.scheduled_time}`);
            }
            if (lockedState) {
              console.log(`      - Locked state: ${lockedState.current_vehicle_state}, ride_id=${lockedState.current_ride_id}`);
            }

            return null;
          }

          // Debug: Log drivers that are NOT being filtered
          console.log(`   ✅ Driver ${profile.name} (${driver.user_id}) is AVAILABLE`);

          // Calculate distance from student to driver (if both have locations)
          let distance_km: number | undefined = undefined;
          if (studentLocation && driver.current_latitude && driver.current_longitude) {
            distance_km = calculateDistance(
              studentLocation.lat,
              studentLocation.lng,
              driver.current_latitude,
              driver.current_longitude
            );
            console.log(`   📍 Driver ${profile.name} is ${distance_km.toFixed(2)} km away`);
          }

          return {
            user_id: driver.user_id,
            name: profile.name,
            vehicle_type: driver.vehicle_type,
            vehicle_model: driver.vehicle_model,
            vehicle_number: driver.vehicle_number,
            driver_photo_url: profile.avatar_url || driver.driver_photo_url || null, // Use avatar_url from profiles first, fallback to driver_photo_url
            vehicle_photo_url: driver.vehicle_photo_url || null,
            rating: driver.rating || 4.5,
            shared_ride_seats: driver.shared_ride_seats || 4,
            accepting_rides: driver.accepting_rides !== false,
            price_per_km: (driver as any).price_per_km || null, // Must be set by admin
            base_fare: (driver as any).base_fare || null, // Must be set by admin
            distance_km, // Distance from student to driver
            current_latitude: driver.current_latitude,
            current_longitude: driver.current_longitude,
          };
        })
        .filter((driver) => {
          if (!driver) return false;
          // Only filter out drivers with incomplete information
          // Allow all drivers with valid info - no test driver filter
          const hasValidInfo = driver.vehicle_type &&
            driver.vehicle_model &&
            driver.vehicle_number &&
            driver.vehicle_type !== 'Pending' &&
            driver.vehicle_model !== 'Pending' &&
            driver.vehicle_number !== 'Pending';

          if (!hasValidInfo) {
            console.log(`   ⚠️ Driver ${driver.name} filtered out - missing vehicle info`);
            return false;
          }

          // CRITICAL: MANDATORY PRICING REQUIREMENT - Admin must set price_per_km
          // Driver must have price_per_km set to appear on student dashboard
          // NOTE: base_fare column doesn't exist yet - check only price_per_km for now
          const hasPricing = driver.price_per_km !== null &&
            driver.price_per_km !== undefined &&
            driver.price_per_km > 0;
          // TODO: Add base_fare check when column is added:
          // && driver.base_fare !== null && 
          // driver.base_fare !== undefined && 
          // driver.base_fare >= 0;

          if (!hasPricing) {
            console.log(`   ⏸️ Driver ${driver.name} filtered out - pricing not set by admin (requires base_fare + price_per_km)`);
            return false;
          }

          return true;
        }) as Driver[];

      // Sort drivers by distance (nearest first) - Uber/Ola style
      // Drivers with location data come first, sorted by distance
      // Drivers without location data come last
      formattedDrivers.sort((a, b) => {
        if (a.distance_km !== undefined && b.distance_km !== undefined) {
          return a.distance_km - b.distance_km; // Nearest first
        }
        if (a.distance_km !== undefined) return -1; // Drivers with location first
        if (b.distance_km !== undefined) return 1;
        return 0; // Both without location - keep original order
      });

      console.log('   ✅ Formatted drivers count:', formattedDrivers.length);
      console.log('   ✅ Driver names (sorted by distance):', formattedDrivers.map(d => ({
        name: d.name,
        distance: d.distance_km ? `${d.distance_km.toFixed(2)} km` : 'Unknown'
      })));
      setDrivers(formattedDrivers);

      // Fetch shared rides with proper visibility rules:
      // 1. Rides with driver_id IS NULL (unassigned) - visible to ALL students
      // 2. Rides with driver_id set AND status = 'accepted' - visible to ALL students (driver accepted)
      // 3. Rides with driver_id set AND status = 'requested'/'pending' - ONLY visible to creator (waiting for driver)
      // CRITICAL: Must fetch driver info when driver_id is set (for accepted rides)
      // Note: Fetch bookings separately to avoid RLS recursion issues
      const { data: ridesData, error: ridesError } = await supabase
        .from('cab_rides')
        .select(`
          id,
          driver_id,
          route_from,
          route_to,
          departure_time,
          price_per_seat,
          available_seats,
          total_seats,
          status,
          created_at
        `)
        .in('status', ['pending', 'accepted', 'requested'])
        // Exclude 'in_progress' rides - once driver starts, students cannot join
        .not('status', 'eq', 'in_progress')
        // Only future rides (scheduled rides visible before time)
        .gte('departure_time', new Date().toISOString())
        .order('driver_id', { ascending: true, nullsFirst: true }) // NULL (student-initiated) first
        .order('created_at', { ascending: false }); // Then by newest

      if (ridesError) throw ridesError;

      // Fetch driver profiles separately (driver_id references auth.users, not driver_profiles directly)
      const sharedRideDriverIds = (ridesData || [])
        .map((ride: any) => ride.driver_id)
        .filter((id: string | null) => id !== null) as string[];

      let driverProfilesMap: Record<string, any> = {};
      let driverNamesMap: Record<string, string> = {};

      if (sharedRideDriverIds.length > 0) {
        // Fetch driver profiles
        const { data: profilesData } = await supabase
          .from('driver_profiles')
          .select('user_id, vehicle_type, vehicle_model, vehicle_number, driver_photo_url, rating')
          .in('user_id', sharedRideDriverIds);

        if (profilesData) {
          profilesData.forEach((profile: any) => {
            driverProfilesMap[profile.user_id] = profile;
          });
        }

        // Fetch driver names from profiles table
        const { data: namesData } = await supabase
          .from('profiles')
          .select('user_id, name')
          .in('user_id', sharedRideDriverIds);

        if (namesData) {
          namesData.forEach((profile: any) => {
            driverNamesMap[profile.user_id] = profile.name;
          });
        }
      }

      // Fetch all bookings for current student to check if they've already booked
      const { data: studentBookings } = await supabase
        .from('cab_bookings')
        .select('ride_id, student_id, seats_booked')
        .eq('student_id', user.id);

      const studentBookedRideIds = new Set(
        (studentBookings || []).map(booking => booking.ride_id)
      );

      // CRITICAL: Fetch ALL bookings for all rides to calculate accurate seat counts
      // This ensures we get the correct booked seats even if cab_bookings join didn't work
      const rideIds = (ridesData || []).map((ride: any) => ride.id);
      const { data: allBookings, error: bookingsError } = rideIds.length > 0 ? await supabase
        .from('cab_bookings')
        .select('ride_id, student_id, seats_booked')
        .in('ride_id', rideIds) : { data: [], error: null };

      if (bookingsError) {
        console.error('❌ Error fetching all bookings:', bookingsError);
      }

      // Create a map of ride_id -> total booked seats
      // CRITICAL: Sum seats_booked for each ride, ensuring we don't exceed total_seats
      const bookingsByRide = new Map<string, number>();
      (allBookings || []).forEach((booking: any) => {
        if (!booking.ride_id || !booking.seats_booked) return; // Skip invalid bookings
        const current = bookingsByRide.get(booking.ride_id) || 0;
        const seatsToAdd = Math.max(0, booking.seats_booked || 0); // Ensure non-negative
        bookingsByRide.set(booking.ride_id, current + seatsToAdd);
      });

      console.log('🔍 StudentDashboard: Bookings by ride:', Object.fromEntries(bookingsByRide));
      console.log('🔍 StudentDashboard: Total bookings fetched:', allBookings?.length || 0);
      if (allBookings && allBookings.length > 0) {
        console.log('🔍 StudentDashboard: Sample bookings:', allBookings.slice(0, 3).map(b => ({
          ride_id: b.ride_id,
          student_id: b.student_id,
          seats_booked: b.seats_booked
        })));
      }

      // Format rides with driver info if driver is assigned
      // CRITICAL: Filter rides based on visibility rules BEFORE mapping:
      // - Rides with status 'accepted' AND driver_id IS NOT NULL: visible to all (driver accepted)
      // - Rides with driver_id IS NULL OR status 'requested'/'pending': ONLY visible to creator (waiting for driver)
      // - Rides remain visible after seats full until ride is completed
      const filteredRides = (ridesData || []).filter((ride: any) => {
        // If driver accepted (status = 'accepted' AND driver_id is set), show to everyone
        if (ride.driver_id && ride.status === 'accepted') {
          return true;
        }

        // If waiting for driver (driver_id IS NULL OR status 'requested'/'pending'), only show to creator
        if (!ride.driver_id || ride.status === 'requested' || ride.status === 'pending') {
          // Get creator from bookings - check if current user has a booking for this ride
          const rideBookings = (allBookings || []).filter((b: any) => b.ride_id === ride.id);
          if (rideBookings.length === 0) return false; // No bookings yet, don't show

          // Check if current user has a booking (they're the creator or participant)
          const userHasBooking = rideBookings.some((b: any) => b.student_id === user.id);
          return userHasBooking; // Show to user if they have a booking (creator or participant)
        }

        return false;
      });

      const formattedRides = filteredRides.map((ride: any) => {
        // CRITICAL: Get driver info from separately fetched data
        const driverProfile = ride.driver_id ? driverProfilesMap[ride.driver_id] : null;
        const driverName = ride.driver_id ? driverNamesMap[ride.driver_id] : undefined;

        // Check if current student has already booked this ride
        const studentHasBooked = studentBookedRideIds.has(ride.id);

        // Calculate booked seats from ALL bookings (more accurate than relying on available_seats)
        // This fixes the issue where available_seats might not be updated correctly
        // Use the bookings map we fetched separately (more reliable than join)
        const bookedSeatsFromMap = bookingsByRide.get(ride.id) || 0;
        // CRITICAL: Always use the map value (it's fetched separately and more reliable)
        // If map is 0, use database available_seats as last resort
        let bookedSeats = bookedSeatsFromMap;
        if (bookedSeats === 0) {
          // Last resort: calculate from database available_seats
          // This should only happen if bookings weren't fetched correctly
          bookedSeats = Math.max(0, ride.total_seats - ride.available_seats);
          if (bookedSeats > 0) {
            console.warn(`⚠️ Ride ${ride.id}: Could not fetch bookings, using database available_seats. booked=${bookedSeats}, total=${ride.total_seats}, available=${ride.available_seats}`);
          }
        }
        // CRITICAL: Ensure booked seats never exceed total seats (prevent display of 6/5)
        // Formula: booked ≤ total, available = total - booked
        const maxBookedSeats = Math.min(bookedSeats, ride.total_seats);

        // CRITICAL: Calculate available seats correctly: available = total - booked
        const calculatedAvailableSeats = Math.max(0, ride.total_seats - maxBookedSeats);

        // Use calculated available_seats for display (more accurate)
        const finalAvailableSeats = calculatedAvailableSeats;

        // Use the capped booked seats for display
        bookedSeats = maxBookedSeats;

        console.log(`   - Ride ${ride.id}: total=${ride.total_seats}, booked_map=${bookedSeatsFromMap}, booked_final=${bookedSeats}, available_db=${ride.available_seats}, available_calc=${finalAvailableSeats}`);

        return {
          ...ride,
          available_seats: finalAvailableSeats, // Use calculated value for accuracy
          booked_seats: bookedSeats, // Track booked seats for accurate display
          created_by_student: ride.driver_id === null,
          student_has_booked: studentHasBooked, // Track if current student booked this ride
          // Add driver info if driver is assigned
          driver_name: driverName || undefined,
          vehicle_type: driverProfile?.vehicle_type || undefined,
          driver_photo_url: driverProfile?.driver_photo_url || undefined,
          driver_rating: driverProfile?.rating ? Number(driverProfile.rating) : undefined,
          vehicle_model: driverProfile?.vehicle_model || undefined,
          vehicle_number: driverProfile?.vehicle_number || undefined,
        };
      });

      setSharedRides(formattedRides);

      // First check ALL rental vehicles
      const allVehiclesCheck = await supabase
        .from('rental_vehicles')
        .select('id, vehicle_type, model, availability, shop_id')
        .limit(100);

      console.log('📊 ALL rental vehicles in database:', allVehiclesCheck.data?.length || 0);
      if (allVehiclesCheck.data) {
        console.log('   - All vehicles:', allVehiclesCheck.data.map(v => ({
          id: v.id,
          type: v.vehicle_type,
          model: v.model,
          availability: v.availability,
          shop_id: v.shop_id
        })));
      }

      // Fetch rental vehicles - use same query as /rentals page for consistency
      // STRICT: Only show vehicles that are available and from valid shops
      console.log('🔍 StudentDashboard: Fetching rental vehicles...');
      const { data: vehiclesData, error: vehiclesError } = await supabase
        .from('rental_vehicles')
        .select(`
          id,
          vehicle_type,
          model,
          hourly_rate,
          daily_rate,
          availability,
          image_url,
          shop_id,
          shop:rental_shops!inner(shop_name, rating, user_id)
        `)
        .eq('availability', 'available')
        .order('created_at', { ascending: false });

      if (vehiclesError) {
        console.error('❌ Error fetching rental vehicles:', vehiclesError);
        console.error('   - Error details:', JSON.stringify(vehiclesError, null, 2));
        throw vehiclesError;
      }

      console.log('   - Raw vehicles data:', vehiclesData);
      console.log('   - Total vehicles found:', vehiclesData?.length || 0);

      // Check if shops are being fetched
      if (vehiclesData) {
        vehiclesData.forEach(v => {
          console.log(`   - Vehicle ${v.id}: shop=${v.shop ? JSON.stringify(v.shop) : 'NULL'}`);
        });
      }

      // NOTE: We show ALL vehicles - time conflict checking happens during booking
      // The check_rental_availability function will prevent double-booking for specific time windows
      // This allows vehicles to be visible even when booked, as long as the requested time doesn't conflict

      // Fetch owner profiles for shops
      const shopUserIds = (vehiclesData || [])
        .map(v => v.shop?.user_id)
        .filter(Boolean) as string[];

      let ownerProfiles: Record<string, string> = {};
      if (shopUserIds.length > 0) {
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('user_id, name')
          .in('user_id', shopUserIds);

        if (profilesData) {
          ownerProfiles = profilesData.reduce((acc, p) => {
            acc[p.user_id] = p.name;
            return acc;
          }, {} as Record<string, string>);
        }
      }

      const formattedRentals: RentalVehicle[] = (vehiclesData || [])
        .map(vehicle => {
          // Show ALL vehicles - booking dialog will check for time conflicts

          const shop = vehicle.shop as any;
          const ownerName = shop?.user_id ? (ownerProfiles[shop.user_id] || 'Owner') : 'Owner';
          const shopName = shop?.shop_name || 'Unknown Shop';

          console.log(`   - Vehicle ${vehicle.id}: shop=${shopName}, type=${vehicle.vehicle_type}, model=${vehicle.model}`);

          return {
            id: vehicle.id,
            vehicle_type: vehicle.vehicle_type,
            model: vehicle.model,
            hourly_rate: vehicle.hourly_rate || 0,
            daily_rate: vehicle.daily_rate || 0,
            availability: vehicle.availability,
            shop_name: shopName, // Just shop name, cleaner display
            image_url: vehicle.image_url,
          };
        })
        .filter(v => {
          if (v === null) return false;
          // CRITICAL: MANDATORY PRICING REQUIREMENT - Vehicle must have pricing set
          // Vehicle must have at least hourly_rate OR daily_rate set to appear
          const hasPricing = (v.hourly_rate !== null && v.hourly_rate !== undefined && v.hourly_rate > 0) ||
            (v.daily_rate !== null && v.daily_rate !== undefined && v.daily_rate > 0);

          if (!hasPricing) {
            console.log(`   ⏸️ Vehicle ${v.id} filtered out - pricing not set by admin`);
            return false;
          }
          return true;
        }) as RentalVehicle[];

      console.log('   ✅ Formatted rental vehicles count:', formattedRentals.length);
      console.log('   ✅ Rental vehicles:', formattedRentals.map(v => `${v.shop_name} - ${v.vehicle_type} ${v.model}`));
      setRentalVehicles(formattedRentals);

    } catch (error) {
      console.error('❌ Error fetching dashboard data:', error);
      console.error('   - Error stack:', error instanceof Error ? error.stack : 'No stack trace');
      console.error('   - Full error:', JSON.stringify(error, null, 2));
      // Show error to user
      toast.error('Failed to load dashboard data. Check console for details.');
    } finally {
      setLoading(false);
      console.log('✅ StudentDashboard: Data fetch completed');
      console.log('   - Final drivers count:', drivers.length);
      console.log('   - Final rental vehicles count:', rentalVehicles.length);

      // Check for completed rides that need rating after data fetch
      // This ensures we catch any rides that completed while student was offline
      setTimeout(() => {
        checkCompletedRidesForRating();
      }, 2000); // Delay to avoid showing dialog immediately on page load
    }
  };

  const handleBookRide = (driverId: string, isShared: boolean = false) => {
    // Find the driver to get their price_per_km
    const driver = drivers.find(d => d.user_id === driverId);
    setBookingDialog({
      isOpen: true,
      type: isShared ? 'shared_ride' : 'solo_cab',
      driverId,
      basePrice: 0, // Will be calculated based on distance × price_per_km
      pricePerKm: driver?.price_per_km || 15.00,
      baseFare: driver?.base_fare || 0,
      isInstant: false // Allow instant/scheduled toggle when booking from Available Drivers
    });
  };

  const handleJoinSharedRide = (rideId: string) => {
    // Find the shared ride to get pricing info and route
    const ride = sharedRides.find(r => r.id === rideId);
    if (!ride) {
      toast.error('Ride not found');
      return;
    }

    // When joining existing shared ride:
    // - Pickup is PRE-FILLED from ride's route_from (same for everyone)
    // - Dropoff is PRE-FILLED from ride's route_to (same destination for everyone)
    // - Available seats: limit passenger count to available seats (not total seats)
    // - Student only needs to select number of passengers
    setBookingDialog({
      isOpen: true,
      type: 'shared_ride',
      sharedRideId: rideId,
      sharedRideAvailableSeats: ride.available_seats, // Pass available seats to limit passenger count
      basePrice: ride.price_per_seat || 50,
      prefillPickup: ride.route_from, // Pre-fill pickup from existing ride
      prefillDropoff: ride.route_to, // Pre-fill dropoff from existing ride (same destination for everyone)
    });
  };

  const handleRentVehicle = (vehicleId: string) => {
    // Find the vehicle to get pricing info
    const vehicle = rentalVehicles.find(v => v.id === vehicleId);
    setBookingDialog({
      isOpen: true,
      type: 'rental',
      vehicleId,
      basePrice: vehicle?.hourly_rate || 100
    });
  };

  const handleBookingSuccess = () => {
    // Refresh dashboard data after successful booking
    fetchDashboardData();
  };

  const closeBookingDialog = () => {
    setBookingDialog({ isOpen: false, type: 'solo_cab' });
  };

  return (
    <div className="bg-white md:bg-gray-50 p-4 md:p-6 lg:p-8 space-y-4 md:space-y-5 animate-fade-in pb-28 md:pb-8 max-w-lg md:max-w-7xl mx-auto">
      {/* Friendly Greeting - Enhanced with Graphics */}
      <div className="relative space-y-1 pt-1 overflow-hidden rounded-xl p-4 md:p-6 bg-gradient-to-br from-white via-primary/5 to-secondary/5 border border-primary/10">
        {/* Decorative graphic elements */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-secondary/5 rounded-full blur-2xl translate-y-1/2 -translate-x-1/2"></div>
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-lg">
              <MapPin className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-[#111827] leading-tight">
              Hey, {studentName || user?.email?.split('@')[0] || 'there'} 👋
            </h1>
          </div>
          <p className="text-sm md:text-base text-[#374151] font-medium ml-12">
            Where are you heading today?
          </p>
        </div>
      </div>

      {/* Ride Acceptance Notification Popup - Celebratory but Calm */}
      <Dialog open={!!acceptanceNotification} onOpenChange={(open) => !open && setAcceptanceNotification(null)}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] rounded-[24px] p-0 overflow-y-auto shadow-[0_16px_48px_rgba(0,0,0,0.12)]">
          <div className="bg-gradient-to-br from-[#10B981]/15 via-white to-[#10B981]/5 p-12 text-center border-b-2 border-[#10B981]/20">
            <div className="w-28 h-28 rounded-full bg-[#10B981] flex items-center justify-center mx-auto mb-6 shadow-[0_8px_32px_rgba(16,185,129,0.4)] ring-8 ring-[#10B981]/20">
              <CheckCircle className="w-16 h-16 text-white" />
            </div>
            <DialogTitle className="text-4xl font-bold text-[#1F2937] mb-4 leading-tight">
              Ride Accepted! 🎉
            </DialogTitle>
            <DialogDescription className="text-xl text-[#6B7280] font-semibold">
              Your {acceptanceNotification?.rideType === 'solo' ? 'solo' : 'shared'} ride has been accepted by the driver.
            </DialogDescription>
          </div>
          {acceptanceNotification && (
            <div className="px-10 py-8 space-y-6">
              {/* Driver Info Card */}
              <div className="p-8 bg-white border-2 border-[#E5E7EB] rounded-[24px] shadow-[0_4px_16px_rgba(0,0,0,0.08)]">
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-[#10B981]/10 flex items-center justify-center">
                      <User className="w-6 h-6 text-[#10B981]" />
                    </div>
                    <div>
                      <p className="font-bold text-lg text-[#1F2937]">{acceptanceNotification.driverName}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Phone className="w-4 h-4 text-[#6B7280]" />
                        <span className="text-sm text-[#6B7280] font-medium">
                          {acceptanceNotification.driverPhone || 'Phone number not available'}
                        </span>
                      </div>
                    </div>
                  </div>
                  {acceptanceNotification.vehicleModel && acceptanceNotification.vehicleNumber && (
                    <div className="flex items-center gap-2 pt-3 border-t border-[#E5E7EB]">
                      <Car className="w-5 h-5 text-[#6B7280]" />
                      <span className="text-sm font-semibold text-[#1F2937]">
                        {acceptanceNotification.vehicleModel} • {acceptanceNotification.vehicleNumber}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Route Details */}
              <div className="space-y-6 p-8 bg-white border-2 border-[#E5E7EB] rounded-[24px] shadow-[0_4px_16px_rgba(0,0,0,0.08)]">
                <div className="flex items-start gap-5">
                  <div className="w-12 h-12 rounded-2xl bg-[#10B981]/10 flex items-center justify-center flex-shrink-0 shadow-sm">
                    <MapPin className="w-6 h-6 text-[#10B981]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2">Pickup</p>
                    <p className="font-bold text-lg text-[#1F2937] leading-relaxed">{acceptanceNotification.pickupLocation}</p>
                  </div>
                </div>
                <div className="flex items-center justify-center py-3">
                  <div className="w-16 h-0.5 bg-gradient-to-r from-[#10B981] to-[#F37A24]"></div>
                  <ArrowRight className="w-6 h-6 text-[#6B7280] mx-2" />
                  <div className="w-16 h-0.5 bg-gradient-to-r from-[#F37A24] to-[#10B981]"></div>
                </div>
                <div className="flex items-start gap-5">
                  <div className="w-12 h-12 rounded-2xl bg-[#F37A24]/10 flex items-center justify-center flex-shrink-0 shadow-sm">
                    <Navigation className="w-6 h-6 text-[#F37A24]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2">Drop-off</p>
                    <p className="font-bold text-lg text-[#1F2937] leading-relaxed">{acceptanceNotification.dropLocation}</p>
                  </div>
                </div>
                {acceptanceNotification.scheduledTime && (
                  <div className="flex items-start gap-5 pt-4 border-t-2 border-[#E5E7EB]">
                    <div className="w-12 h-12 rounded-2xl bg-[#6B7280]/10 flex items-center justify-center flex-shrink-0 shadow-sm">
                      <Clock className="w-6 h-6 text-[#6B7280]" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-bold text-[#6B7280] uppercase tracking-wider mb-2">Scheduled Time</p>
                      <p className="font-bold text-lg text-[#1F2937]">
                        {new Date(acceptanceNotification.scheduledTime).toLocaleString('en-IN', {
                          weekday: 'short',
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                )}
                <div className="flex items-center justify-between pt-6 mt-4 border-t-2 border-[#E5E7EB]">
                  <span className="text-lg font-bold text-[#6B7280] uppercase tracking-wide">Fare</span>
                  <span className="font-bold text-3xl text-[#10B981]">
                    ₹{acceptanceNotification.price.toFixed(2)}
                  </span>
                </div>
              </div>

              <Button
                onClick={() => setAcceptanceNotification(null)}
                className="w-full bg-[#10B981] hover:bg-[#059669] text-white font-bold rounded-[24px] h-16 shadow-[0_4px_16px_rgba(16,185,129,0.3)] hover:shadow-[0_6px_24px_rgba(16,185,129,0.4)] text-xl transition-all duration-200 active:scale-[0.98]"
              >
                Got it!
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Booking Form - Hero Card (Always Visible) - Enhanced with Graphics */}
      <Card id="book-cab" className="relative border border-primary/20 shadow-[0_4px_16px_rgba(0,0,0,0.08)] overflow-hidden bg-gradient-to-br from-white via-white to-primary/3 rounded-xl hover:shadow-[0_8px_24px_rgba(0,0,0,0.12)] hover:-translate-y-0.5 transition-all duration-300 group">
        {/* Decorative background pattern */}
        <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-primary/10 to-transparent rounded-full blur-2xl opacity-50 group-hover:opacity-70 transition-opacity duration-300"></div>
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-secondary/10 to-transparent rounded-full blur-xl opacity-40"></div>

        <CardContent className="relative z-10 p-4 md:p-6 space-y-3 md:space-y-4">
          {/* FROM Field */}
          <div className="space-y-1.5">
            <Label className="text-[10px] md:text-xs font-bold text-[#374151] uppercase tracking-wide flex items-center gap-1.5">
              <MapPin className="w-3 h-3 text-primary" />
              From
            </Label>
            <div className="relative">
              <GooglePlacesInput
                label=""
                value={pickupLocation.address}
                onChange={(address, lat, lng) => {
                  setPickupLocation({ address, lat, lng });
                }}
                placeholder="Pickup location"
                required
              />
            </div>
          </div>

          {/* TO Field */}
          <div className="space-y-1.5">
            <Label className="text-[10px] md:text-xs font-bold text-[#374151] uppercase tracking-wide flex items-center gap-1.5">
              <Navigation className="w-3 h-3 text-secondary" />
              To
            </Label>
            <div className="relative">
              <GooglePlacesInput
                label=""
                value={dropoffLocation.address}
                onChange={(address, lat, lng) => {
                  setDropoffLocation({ address, lat, lng });
                }}
                placeholder="Drop-off location"
                required={false}
              />
            </div>
          </div>

          {/* WHEN Field */}
          <div className="space-y-1.5">
            <Label className="text-[10px] md:text-xs font-bold text-[#374151] uppercase tracking-wide flex items-center gap-1.5">
              <Clock className="w-3 h-3 text-accent" />
              When
            </Label>
            <Select
              value={pickupTimeOption === 'now' ? 'now' : 'schedule'}
              onValueChange={(value) => {
                setPickupTimeOption(value === 'now' ? 'now' : 'schedule');
              }}
            >
              <SelectTrigger className="w-full h-10 md:h-11 border-2 border-[#E5E7EB] rounded-xl bg-white hover:border-primary focus:border-primary transition-all duration-200 text-sm shadow-sm hover:shadow-md">
                <SelectValue placeholder="Select time">
                  {pickupTimeOption === 'now' ? 'Now' : 'Schedule for later'}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="now">Now</SelectItem>
                <SelectItem value="schedule">Schedule for later</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Primary Action - See Prices */}
          <Button
            onClick={() => {
              if (!pickupLocation.address || !dropoffLocation.address) {
                toast.error('Please enter both pickup and dropoff locations');
                return;
              }
              setBookingDialog({
                isOpen: true,
                type: 'solo_cab',
                isInstant: pickupTimeOption === 'now',
                basePrice: 0,
                pricePerKm: undefined,
                prefillPickup: pickupLocation.address,
                prefillDropoff: dropoffLocation.address,
                prefillPickupLat: pickupLocation.lat,
                prefillPickupLng: pickupLocation.lng,
                prefillDropoffLat: dropoffLocation.lat,
                prefillDropoffLng: dropoffLocation.lng
              });
            }}
            className="w-full bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary text-white font-bold py-3 md:py-3.5 text-sm md:text-base rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 active:scale-[0.97] transform hover:-translate-y-0.5"
          >
            <span className="flex items-center justify-center gap-2">
              See prices
              <ArrowRight className="w-4 h-4" />
            </span>
          </Button>
        </CardContent>
      </Card>

      {/* Banner Cards - Mixed Size Grid Layout (Clickable) */}
      <div className="grid grid-cols-3 gap-3 md:gap-4">
        {/* Top-left: Shared Rides (Small Card - 1 grid unit) */}
        <Card
          className="relative shadow-[0_2px_8px_rgba(0,0,0,0.08)] rounded-lg overflow-hidden hover:shadow-[0_4px_12px_rgba(0,0,0,0.12)] hover:-translate-y-0.5 transition-all duration-300 cursor-pointer group h-32 md:h-36"
          onClick={() => navigate('/move')}
        >
          {/* Background Image */}
          {!imageErrors.shared ? (
            <img
              src="https://drivemond.app/wp-content/uploads/2025/01/ride-sharing.webp"
              alt="Shared Rides"
              className="absolute inset-0 w-full h-full object-cover"
              onError={() => setImageErrors(prev => ({ ...prev, shared: true }))}
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-yellow-100 to-yellow-50 flex items-center justify-center">
              <Users className="w-12 h-12 md:w-16 md:h-16 text-yellow-400" />
            </div>
          )}

          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/20 to-transparent group-hover:from-black/60 transition-all duration-300"></div>

          {/* Text Overlay */}
          <CardContent className="relative z-10 h-full flex flex-col justify-end p-4">
            <h3 className="font-bold text-base md:text-lg text-white drop-shadow-md mb-0.5">Shared</h3>
            <p className="text-xs md:text-sm text-white/90 font-medium">Rides</p>
          </CardContent>
        </Card>

        {/* Top-right: Daily Rides (Large Wide Card - 2 grid units horizontally) */}
        <Card
          className="relative shadow-[0_2px_8px_rgba(0,0,0,0.08)] rounded-lg overflow-hidden hover:shadow-[0_4px_12px_rgba(0,0,0,0.12)] hover:-translate-y-0.5 transition-all duration-300 cursor-pointer group h-32 md:h-36 col-span-2"
          onClick={() => {
            setActiveTab('drivers');
            // Smooth scroll to daily rides section after state update
            requestAnimationFrame(() => {
              setTimeout(() => {
                const target = document.getElementById('daily-rides-section');
                if (target) {
                  const headerOffset = 100;
                  const elementPosition = target.getBoundingClientRect().top;
                  const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
                  window.scrollTo({
                    top: offsetPosition,
                    behavior: 'smooth'
                  });
                }
              }, 200);
            });
          }}
        >
          {/* Background Image */}
          {!imageErrors.daily ? (
            <img
              src="https://www.hyundai.com/content/dam/hyundai/in/en/data/find-a-car/Prime-hb/primehb-home-carousel.jpg"
              alt="Daily Rides"
              className="absolute inset-0 w-full h-full object-cover"
              onError={() => setImageErrors(prev => ({ ...prev, daily: true }))}
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-green-100 to-green-50 flex items-center justify-center">
              <Car className="w-16 h-16 md:w-20 md:h-20 text-green-400" />
            </div>
          )}

          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/20 to-transparent group-hover:from-black/60 transition-all duration-300"></div>

          {/* Text Overlay */}
          <CardContent className="relative z-10 h-full flex flex-col justify-end p-4 md:p-5">
            <h3 className="font-bold text-lg md:text-xl text-white drop-shadow-md mb-0.5">Daily</h3>
            <p className="text-sm md:text-base text-white/90 font-medium">Rides</p>
          </CardContent>
        </Card>

        {/* Bottom-left: Rentals (Large Wide Card - 2 grid units horizontally) */}
        <Card
          className="relative shadow-[0_2px_8px_rgba(0,0,0,0.08)] rounded-lg overflow-hidden hover:shadow-[0_4px_12px_rgba(0,0,0,0.12)] hover:-translate-y-0.5 transition-all duration-300 cursor-pointer group h-32 md:h-36 col-span-2"
          onClick={() => {
            setActiveTab('rentals');
            // Smooth scroll to rentals section after state update
            requestAnimationFrame(() => {
              setTimeout(() => {
                const target = document.getElementById('rentals-section');
                if (target) {
                  const headerOffset = 100;
                  const elementPosition = target.getBoundingClientRect().top;
                  const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
                  window.scrollTo({
                    top: offsetPosition,
                    behavior: 'smooth'
                  });
                }
              }, 200);
            });
          }}
        >
          {/* Background Image */}
          {!imageErrors.rentals ? (
            <img
              src="https://cdn.create.vista.com/api/media/medium/317593818/stock-photo-top-view-paper-cut-vehicles-white-background-copy-space-panoramic?token="
              alt="Rentals"
              className="absolute inset-0 w-full h-full object-cover"
              onError={() => setImageErrors(prev => ({ ...prev, rentals: true }))}
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-white to-gray-50 flex items-center justify-center">
              <Bike className="w-16 h-16 md:w-20 md:h-20 text-gray-400" />
            </div>
          )}

          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/20 to-transparent group-hover:from-black/60 transition-all duration-300"></div>

          {/* Text Overlay */}
          <CardContent className="relative z-10 h-full flex flex-col justify-end p-4 md:p-5">
            <h3 className="font-bold text-lg md:text-xl text-white drop-shadow-md mb-0.5">Rentals</h3>
            <p className="text-sm md:text-base text-white/90 font-medium">Vehicles</p>
          </CardContent>
        </Card>

        {/* Bottom-right: History (Small Card - 1 grid unit) */}
        <Card
          className="relative shadow-[0_2px_8px_rgba(0,0,0,0.08)] rounded-lg overflow-hidden hover:shadow-[0_4px_12px_rgba(0,0,0,0.12)] hover:-translate-y-0.5 transition-all duration-300 cursor-pointer group h-32 md:h-36"
          onClick={() => navigate('/move/ride-history')}
        >
          {/* Background Image */}
          {!imageErrors.history ? (
            <img
              src="https://static.vecteezy.com/system/resources/previews/000/000/000/original/activity-log-solid-icon-for-app-screen-vector.jpg"
              alt="History"
              className="absolute inset-0 w-full h-full object-cover"
              onError={() => setImageErrors(prev => ({ ...prev, history: true }))}
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-gray-100 to-gray-50 flex items-center justify-center">
              <Clock className="w-12 h-12 md:w-16 md:h-16 text-gray-400" />
            </div>
          )}

          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/20 to-transparent group-hover:from-black/60 transition-all duration-300"></div>

          {/* Text Overlay */}
          <CardContent className="relative z-10 h-full flex flex-col justify-end p-4">
            <h3 className="font-bold text-base md:text-lg text-white drop-shadow-md mb-0.5">History</h3>
            <p className="text-xs md:text-sm text-white/90 font-medium">Rides</p>
          </CardContent>
        </Card>
      </div>

      {/* Active Ride - HERO CARD (Most Prominent) - Enhanced Graphics */}
      {activeRide && (
        <Card className="relative border-2 border-[#10B981]/30 shadow-[0_4px_16px_rgba(16,185,129,0.2)] bg-gradient-to-br from-white via-[#F0FDF4]/40 to-[#10B981]/10 rounded-2xl overflow-hidden mb-4 ring-2 ring-[#10B981]/20 mt-4">
          {/* Decorative background graphics */}
          <div className="absolute top-0 right-0 w-40 h-40 bg-[#10B981]/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl"></div>

          {/* Status Badge - Top Right - Enhanced */}
          <div className="absolute top-4 right-4 z-10">
            <Badge className="bg-gradient-to-r from-[#10B981] to-[#059669] text-white border-0 font-bold px-3 py-1.5 rounded-full text-[10px] md:text-xs shadow-lg ring-2 ring-[#10B981]/30">
              {activeRide.status === 'accepted' ? 'Accepted' : activeRide.status === 'on_the_way' ? 'Arrived' : 'In Progress'}
            </Badge>
          </div>
          <CardHeader className="relative z-10 pb-2 pt-4 px-4">
            <CardTitle className="text-base md:text-lg font-bold text-[#111827] leading-snug">
              {activeRide.status === 'accepted' ? 'Your driver is on the way! 🚗' : activeRide.status === 'on_the_way' ? 'Driver has arrived! 🎉' : 'You\'re moving — sit back & relax 🚀'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pb-4 px-4">
            {/* Driver Info - Compact Card */}
            <div className="flex items-center gap-3 p-3 bg-white border border-[#E5E7EB] rounded-lg shadow-sm">
              {activeRide.driver_photo_url ? (
                <img src={activeRide.driver_photo_url} alt={activeRide.driver_name} className="w-12 h-12 rounded-lg object-cover" />
              ) : (
                <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-[#F37A24] to-[#E06A1A] flex items-center justify-center text-white text-lg font-semibold">
                  {activeRide.driver_name?.[0] || 'D'}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-[#1F2937] leading-tight">{activeRide.driver_name || 'Driver'}</p>
                <p className="text-xs text-[#6B7280] font-medium">
                  {activeRide.vehicle_model} • {activeRide.vehicle_number}
                </p>
                {activeRide.driver_phone && (
                  <div className="flex items-center gap-1.5 text-xs text-[#6B7280] mt-0.5">
                    <Phone className="w-3 h-3" />
                    <span>{activeRide.driver_phone}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Ride Details - Route Section - Compact */}
            <div className="space-y-2.5 p-3 bg-white border border-[#E5E7EB] rounded-lg shadow-sm">
              <div className="flex items-start gap-2">
                <div className="flex-shrink-0 w-7 h-7 rounded-md bg-[#F37A24]/10 flex items-center justify-center">
                  <MapPin className="w-3.5 h-3.5 text-[#F37A24]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-semibold text-[#6B7280] uppercase tracking-wide mb-0.5">Pickup</p>
                  <p className="font-medium text-xs text-[#1F2937] leading-snug">{activeRide.pickup_location}</p>
                </div>
              </div>
              <div className="flex items-center justify-center py-1">
                <div className="w-6 h-0.5 bg-gradient-to-r from-[#F37A24] to-[#2563EB]"></div>
                <ArrowRight className="w-3.5 h-3.5 text-[#6B7280] mx-1.5" />
                <div className="w-6 h-0.5 bg-gradient-to-r from-[#2563EB] to-[#F37A24]"></div>
              </div>
              <div className="flex items-start gap-2">
                <div className="flex-shrink-0 w-7 h-7 rounded-md bg-[#2563EB]/10 flex items-center justify-center">
                  <Navigation className="w-3.5 h-3.5 text-[#2563EB]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-semibold text-[#6B7280] uppercase tracking-wide mb-0.5">Drop-off</p>
                  <p className="font-medium text-xs text-[#1F2937] leading-snug">{activeRide.drop_location}</p>
                </div>
              </div>
              {activeRide.scheduled_time && (
                <div className="flex items-start gap-2 pt-2 border-t border-[#E5E7EB]">
                  <div className="flex-shrink-0 w-7 h-7 rounded-md bg-[#6B7280]/10 flex items-center justify-center">
                    <Clock className="w-3.5 h-3.5 text-[#6B7280]" />
                  </div>
                  <div className="flex-1">
                    <p className="text-[10px] font-semibold text-[#6B7280] uppercase tracking-wide mb-0.5">Scheduled Time</p>
                    <p className="font-medium text-xs text-[#1F2937]">
                      {new Date(activeRide.scheduled_time).toLocaleString('en-IN', {
                        weekday: 'short',
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>
              )}
              <div className="flex items-center justify-between pt-2 mt-2 border-t border-[#E5E7EB]">
                <span className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide">Fare</span>
                <span className="font-bold text-lg text-[#F37A24]">₹{activeRide.price.toFixed(2)}</span>
              </div>
            </div>

            {/* Status Messages - Removed (info already in title) */}
          </CardContent>
        </Card>
      )}

      {/* Latest Shared Rides - Show only newest/recent rides */}
      {sharedRides.filter(ride => ride.student_has_booked || ride.available_seats > 0).length > 0 && (
        <Card className="border border-[#E5E7EB]/50 shadow-[0_2px_8px_rgba(0,0,0,0.06)] bg-white rounded-xl mb-4">
          <CardHeader className="pb-2 px-4 pt-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge className="bg-[#2563EB]/10 text-[#2563EB] border border-[#2563EB]/20 font-semibold px-2 py-0.5 rounded-full text-[10px]">
                  Shared Rides
                </Badge>
                <CardTitle className="text-sm md:text-base font-semibold text-[#1F2937]">Latest Shared Rides</CardTitle>
              </div>
              <Link to="/move">
                <Button variant="ghost" size="sm" className="text-xs h-7 px-2">
                  View All
                  <ArrowRight className="w-3 h-3 ml-1" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="space-y-2.5">
              {[...sharedRides]
                .filter(ride => (ride.student_has_booked || ride.available_seats > 0) && ride.status !== 'in_progress')
                .sort((a, b) => {
                  // Sort by newest first (most recently created)
                  const timeA = a.created_at ? new Date(a.created_at).getTime() : new Date(a.departure_time).getTime();
                  const timeB = b.created_at ? new Date(b.created_at).getTime() : new Date(b.departure_time).getTime();
                  return timeB - timeA; // Newest first
                })
                .slice(0, 2) // Show only 2 latest rides
                .map((ride) => (
                  <Card key={ride.id} className="border border-[#E5E7EB] shadow-sm bg-white rounded-lg hover:shadow-md hover:border-[#2563EB]/30 transition-all duration-200 cursor-pointer">
                    <CardContent className="p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0 space-y-1.5">
                          {/* Route - Compact */}
                          <div>
                            <div className="flex items-center gap-1.5 mb-1">
                              <MapPin className="w-3 h-3 text-[#2563EB] flex-shrink-0" />
                              <span className="font-semibold text-xs text-[#1F2937] truncate">{ride.route_from}</span>
                            </div>
                            <div className="flex items-center gap-1.5 pl-4.5 mb-1.5">
                              <ArrowRight className="w-3 h-3 text-[#6B7280]" />
                              <span className="font-semibold text-xs text-[#1F2937] truncate">{ride.route_to}</span>
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap pl-4.5">
                              {ride.created_by_student && (
                                <Badge className="text-[10px] bg-[#F59E0B]/10 text-[#F59E0B] border border-[#F59E0B]/20 rounded-full px-1.5 py-0.5">Waiting</Badge>
                              )}
                              {ride.driver_id && (
                                <Badge className="text-[10px] bg-[#10B981]/10 text-[#10B981] border border-[#10B981]/20 rounded-full px-1.5 py-0.5">✓ Driver</Badge>
                              )}
                            </div>
                          </div>

                          {/* Driver Info - Compact */}
                          {ride.driver_id && ride.driver_name && (
                            <div className="flex items-center gap-2 pl-4.5 p-1.5 bg-[#F7F8FC] rounded-md">
                              <User className="w-3 h-3 text-[#6B7280]" />
                              <span className="font-medium text-[10px] text-[#1F2937]">{ride.driver_name}</span>
                              {ride.vehicle_model && ride.vehicle_number && (
                                <span className="text-[10px] text-[#6B7280]">• {ride.vehicle_model}</span>
                              )}
                              {ride.driver_rating && (
                                <div className="flex items-center gap-0.5 ml-auto">
                                  <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                                  <span className="text-[10px] font-semibold text-[#1F2937]">{ride.driver_rating.toFixed(1)}</span>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Meta Info */}
                          <div className="flex items-center gap-2 text-[10px] text-[#6B7280] pl-4.5">
                            <Clock className="w-3 h-3" />
                            <span>{new Date(ride.departure_time).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                            <Badge className="bg-[#F7F8FC] text-[#1F2937] border border-[#E5E7EB] rounded-full px-1.5 py-0.5 text-[10px] font-medium">
                              {ride.booked_seats ?? (ride.total_seats - ride.available_seats)}/{ride.total_seats} seats
                            </Badge>
                          </div>
                        </div>

                        {/* Price & CTA - Right Side - Compact */}
                        <div className="text-right flex flex-col items-end gap-2 min-w-[90px]">
                          <div className="text-center p-2 bg-[#2563EB]/5 rounded-lg border border-[#2563EB]/20">
                            <div className="flex items-baseline justify-end gap-0.5 mb-0.5">
                              <IndianRupee className="w-3 h-3 text-[#2563EB]" />
                              <span className="font-bold text-base text-[#2563EB]">₹{ride.price_per_seat.toFixed(0)}</span>
                            </div>
                            <span className="text-[9px] text-[#6B7280] font-medium">per seat</span>
                          </div>
                          {ride.student_has_booked ? (
                            <Button
                              size="sm"
                              disabled
                              className="bg-[#10B981] text-white font-semibold rounded-lg px-3 h-8 border-0 cursor-default text-[10px] shadow-sm"
                            >
                              ✓ In ride
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => handleJoinSharedRide(ride.id)}
                              disabled={ride.available_seats === 0 || ride.status === 'in_progress'}
                              className="bg-primary hover:bg-primary/90 text-white font-semibold rounded-lg px-3 h-8 shadow-sm hover:shadow-md transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed text-[10px]"
                            >
                              {ride.status === 'in_progress' ? 'Started' : ride.available_seats === 0 ? 'Full' : 'Join'}
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Mode Tabs - Daily / Shared / Rentals (logic kept, visual tabs removed) */}
      <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as 'drivers' | 'shared' | 'rentals' | 'history')}
        className="w-full mt-2"
        data-tabs="mode-tabs"
      >
        {/* Daily Rides / Drivers Tab */}
        <TabsContent value="drivers" className="space-y-6 mt-6">
          <div
            id="daily-rides-section"
            className="space-y-3"
          >
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-white to-primary/5 rounded-lg border border-primary/10 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-md bg-primary/10 flex items-center justify-center">
                  <Car className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-bold text-xl text-[#111827]">Available Rides</h3>
              </div>
              <Badge
                variant="secondary"
                className="bg-blue-100 text-blue-700 border border-blue-300 font-bold px-4 py-1.5 rounded-md text-xs shadow-sm"
              >
                {drivers.length} online
              </Badge>
            </div>
            
            {/* Filter Bar for Available Rides */}
            {drivers.length > 0 && (
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-muted-foreground" />
                  <span className="text-xs font-medium text-muted-foreground">Sort by:</span>
                </div>
                <Select value={driverSort} onValueChange={(value: any) => setDriverSort(value)}>
                  <SelectTrigger className="w-[160px] h-8 text-xs rounded-md">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">Default</SelectItem>
                    <SelectItem value="distance">Closest Distance</SelectItem>
                    <SelectItem value="price_low">Lowest Fare</SelectItem>
                    <SelectItem value="price_high">Highest Fare</SelectItem>
                    <SelectItem value="rating">Highest Rated</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {loading ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {[...Array(3)].map((_, i) => (
                <Card key={i} className="border border-[#E5E7EB] shadow-sm bg-white rounded-2xl">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-5">
                      <Skeleton className="w-16 h-16 rounded-full" />
                      <div className="flex-1 space-y-3">
                        <div className="flex items-center gap-2.5">
                          <Skeleton className="h-5 w-28" />
                          <Skeleton className="h-5 w-16 rounded-full" />
                        </div>
                        <Skeleton className="h-4 w-36" />
                        <div className="flex gap-4">
                          <Skeleton className="h-3.5 w-24" />
                          <Skeleton className="h-3.5 w-20" />
                        </div>
                        <div className="flex items-center justify-between pt-1">
                          <Skeleton className="h-6 w-24" />
                          <div className="flex gap-3">
                            <Skeleton className="h-11 w-24 rounded-[14px]" />
                            <Skeleton className="h-11 w-28 rounded-[14px]" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : drivers.length === 0 ? (
            <Card className="border border-[#E5E7EB] shadow-sm bg-white rounded-2xl">
              <CardContent className="p-10 text-center">
                <Car className="w-14 h-14 text-[#6B7280]/30 mx-auto mb-4" />
                <p className="text-base text-[#1F2937] font-medium mb-1">No drivers available right now</p>
                <p className="text-sm text-[#6B7280]">Check back later or try shared rides</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3 md:gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[...drivers]
                .sort((a, b) => {
                  if (driverSort === 'default') {
                    return 0; // Keep original order
                  } else if (driverSort === 'distance') {
                    return (a.distance_km || Infinity) - (b.distance_km || Infinity);
                  } else if (driverSort === 'price_low' || driverSort === 'price_high') {
                    // Calculate fare: base_fare + (price_per_km * distance)
                    const calculateFare = (driver: Driver) => {
                      const baseFare = driver.base_fare || 0;
                      const pricePerKm = driver.price_per_km || 0;
                      const distance = driver.distance_km || 0;
                      return baseFare + (pricePerKm * distance);
                    };
                    const fareA = calculateFare(a);
                    const fareB = calculateFare(b);
                    return driverSort === 'price_low' ? fareA - fareB : fareB - fareA;
                  } else if (driverSort === 'rating') {
                    return (b.rating || 0) - (a.rating || 0);
                  }
                  return 0;
                })
                .map((driver, index) => (
                <Card
                  key={driver.user_id}
                  className="relative border-2 border-[#E5E7EB] shadow-md overflow-hidden bg-gradient-to-br from-white to-primary/3 rounded-xl hover:shadow-xl hover:border-primary/40 hover:-translate-y-1 transition-all duration-300 cursor-pointer group"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  {/* Decorative gradient overlay on hover */}
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

                  <CardContent className="relative z-10 p-3 md:p-4">
                    <div className="flex items-start gap-3">
                      {/* Driver Avatar - Enhanced */}
                      <div className="flex-shrink-0 relative">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center overflow-hidden shadow-lg ring-2 ring-primary/20 group-hover:ring-primary/40 transition-all duration-300">
                          {driver.driver_photo_url ? (
                            <img
                              src={driver.driver_photo_url}
                              alt={driver.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <User className="w-6 h-6 text-white" />
                          )}
                        </div>
                        {/* Distance Chip - Enhanced */}
                        {driver.distance_km !== undefined && (
                          <div className="flex items-center justify-center gap-1 mt-1.5 px-2 py-0.5 bg-white border-2 border-primary/20 rounded-lg text-[9px] text-primary font-bold shadow-sm">
                            <Navigation className="w-2.5 h-2.5" />
                            <span>{driver.distance_km.toFixed(1)} km</span>
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0 space-y-2">
                        {/* Driver Name + Star Rating - Enhanced */}
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="font-bold text-sm text-[#111827] leading-tight">{driver.name}</h4>
                          <div className="flex items-center gap-0.5 bg-gradient-to-r from-yellow-50 to-yellow-100 px-2 py-0.5 rounded-full border-2 border-yellow-300 shadow-sm">
                            <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                            <span className="text-[10px] font-bold text-[#111827]">{driver.rating.toFixed(1)}</span>
                          </div>
                        </div>

                        {/* Vehicle Info - Enhanced */}
                        <div className="flex items-center gap-1.5 p-1.5 bg-[#F7F8FC] rounded-lg">
                          <Car className="w-3.5 h-3.5 text-primary" />
                          <p className="text-[10px] font-semibold text-[#374151]">
                            {driver.vehicle_type} • {driver.vehicle_model}
                          </p>
                        </div>

                        {/* Distance & Seats - Chips - Enhanced */}
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {driver.distance_km !== undefined && (
                            <Badge className="bg-gradient-to-r from-[#F7F8FC] to-white text-[#374151] border-2 border-[#E5E7EB] rounded-lg px-2 py-0.5 text-[9px] font-bold shadow-sm">
                              {driver.distance_km.toFixed(1)} km
                            </Badge>
                          )}
                          <Badge className="bg-gradient-to-r from-secondary/10 to-secondary/5 text-secondary border-2 border-secondary/30 rounded-lg px-2 py-0.5 text-[9px] font-bold shadow-sm">
                            {driver.shared_ride_seats} seats
                          </Badge>
                        </div>

                        {/* Action Buttons - Enhanced */}
                        <div className="flex gap-1.5 pt-2">
                          <Button
                            size="sm"
                            onClick={() => handleBookRide(driver.user_id, false)}
                            className="flex-1 bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary text-white font-bold rounded-lg h-8 shadow-md hover:shadow-lg transition-all duration-300 active:scale-[0.97] text-[10px] transform hover:-translate-y-0.5"
                          >
                            Book Ride
                          </Button>
                          {driver.shared_ride_seats > 0 && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleBookRide(driver.user_id, true)}
                              className="flex-1 border-2 border-secondary/30 bg-white text-secondary hover:bg-secondary/5 hover:border-secondary/50 font-bold rounded-lg h-8 transition-all duration-300 active:scale-[0.97] text-[10px] shadow-sm hover:shadow-md transform hover:-translate-y-0.5"
                            >
                              Share
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Shared Rides Tab */}
        <TabsContent value="shared" className="space-y-6 mt-6">
          <div className="flex items-center justify-between p-4 bg-gradient-to-r from-white to-secondary/5 rounded-2xl border border-secondary/10 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-secondary/10 flex items-center justify-center">
                <Users className="w-5 h-5 text-secondary" />
              </div>
              <h3 className="font-bold text-xl text-[#111827]">Available Shared Rides</h3>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="secondary" className="bg-gradient-to-r from-secondary/15 to-secondary/5 text-secondary border-2 border-secondary/30 font-bold px-4 py-1.5 rounded-full text-xs shadow-sm">{sharedRides.length} rides</Badge>
              <Button
                size="sm"
                onClick={() => {
                  setBookingDialog({
                    isOpen: true,
                    type: 'shared_ride',
                    basePrice: 0
                  });
                }}
                className="bg-gradient-to-r from-secondary to-secondary/90 hover:from-secondary/90 hover:to-secondary text-white font-bold rounded-xl px-4 h-9 shadow-md hover:shadow-lg transition-all duration-300 active:scale-[0.97] transform hover:-translate-y-0.5"
              >
                + Create
              </Button>
            </div>
          </div>

          {sharedRides.length === 0 ? (
            <Card className="border border-[#E5E7EB] shadow-sm bg-white rounded-2xl">
              <CardContent className="p-10 text-center">
                <Users className="w-14 h-14 text-[#6B7280]/30 mx-auto mb-4" />
                <p className="text-base text-[#1F2937] font-medium mb-1">No shared rides available</p>
                <p className="text-sm text-[#6B7280]">Be the first to create a shared ride!</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {sharedRides.map((ride) => (
                <Card key={ride.id} className="relative border-2 border-[#E5E7EB] shadow-md bg-gradient-to-br from-white to-secondary/5 rounded-2xl hover:shadow-xl hover:border-secondary/40 hover:-translate-y-1 transition-all duration-300 group overflow-hidden">
                  {/* Decorative gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-br from-secondary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <CardContent className="relative z-10 p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <MapPin className="w-4 h-4 text-secondary flex-shrink-0" />
                          <span className="font-semibold text-[15px] text-[#1F2937]">{ride.route_from} → {ride.route_to}</span>
                          {ride.created_by_student && (
                            <Badge variant="outline" className="text-[11px] bg-secondary/10 text-secondary border-secondary/20 rounded-full px-2 py-0.5">⏳ Waiting for driver</Badge>
                          )}
                          {ride.driver_id && (
                            <Badge variant="outline" className="text-[11px] bg-[#E9F6EF] text-[#1F2937] border-[#E9F6EF] rounded-full px-2 py-0.5">
                              ✓ Driver assigned
                            </Badge>
                          )}
                        </div>
                        {ride.driver_id && ride.driver_name && (
                          <div className="flex items-center gap-2 mb-3 text-[14px] flex-wrap">
                            <User className="w-4 h-4 text-[#6B7280]" />
                            <span className="font-medium text-[#1F2937]">{ride.driver_name}</span>
                            {ride.vehicle_model && ride.vehicle_number && (
                              <span className="text-[#6B7280]">
                                • {ride.vehicle_model} ({ride.vehicle_number})
                              </span>
                            )}
                            {ride.driver_rating && (
                              <div className="flex items-center gap-1">
                                <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
                                <span className="text-[12px] text-[#6B7280] font-medium">{ride.driver_rating.toFixed(1)}</span>
                              </div>
                            )}
                          </div>
                        )}
                        <div className="flex items-center gap-4 text-[13px] text-[#6B7280] mb-3">
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-4 h-4" />
                            <span>{new Date(ride.departure_time).toLocaleString()}</span>
                          </div>
                          <Badge variant="outline" className="bg-green-100 border-green-300 text-green-700 rounded-full px-2.5 py-0.5 font-semibold">
                            {ride.booked_seats || (ride.total_seats - ride.available_seats)}/{ride.total_seats} seats
                          </Badge>
                        </div>
                      </div>

                      <div className="text-right flex-shrink-0">
                        <div className="flex items-center justify-end gap-1 mb-3">
                          <IndianRupee className="w-4 h-4 text-secondary" />
                          <span className="font-bold text-[18px] text-secondary">₹{ride.price_per_seat.toFixed(2)}</span>
                          <span className="text-[13px] text-[#6B7280]">/seat</span>
                        </div>
                        {ride.student_has_booked ? (
                          <Button
                            size="sm"
                            disabled
                            className="bg-gradient-to-r from-[#10B981]/15 to-[#10B981]/5 text-[#10B981] font-bold rounded-xl px-4 h-9 border-2 border-[#10B981]/30 cursor-default shadow-sm"
                          >
                            You're in this ride
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => handleJoinSharedRide(ride.id)}
                            disabled={ride.available_seats === 0 || ride.status === 'in_progress'}
                            className="bg-gradient-to-r from-secondary to-secondary/90 hover:from-secondary/90 hover:to-secondary text-white font-bold rounded-xl px-4 h-9 shadow-md hover:shadow-lg transition-all duration-300 active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-secondary transform hover:-translate-y-0.5"
                          >
                            {ride.status === 'in_progress' ? 'Started' : ride.available_seats === 0 ? 'Full' : 'Join Ride'}
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Rentals Tab */}
        <TabsContent value="rentals" className="space-y-4 mt-6">
          <div
            id="rentals-section"
            className="space-y-3"
          >
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-white to-accent/5 rounded-lg border border-accent/10 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-md bg-accent/10 flex items-center justify-center">
                  <Bike className="w-5 h-5 text-accent" />
                </div>
                <h3 className="font-bold text-xl text-[#111827]">Available rentals</h3>
              </div>
              <Badge variant="secondary" className="bg-gradient-to-r from-accent/15 to-accent/5 text-accent border-2 border-accent/30 font-bold px-4 py-1.5 rounded-full text-xs shadow-sm">
                {rentalVehicles.length} vehicles
              </Badge>
            </div>
            
            {/* Filter Bar for Rentals */}
            {rentalVehicles.length > 0 && (
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-muted-foreground" />
                  <span className="text-xs font-medium text-muted-foreground">Sort by:</span>
                </div>
                <Select value={rentalSort} onValueChange={(value: any) => setRentalSort(value)}>
                  <SelectTrigger className="w-[160px] h-8 text-xs rounded-md">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">Default</SelectItem>
                    <SelectItem value="year_newest">Newest Year</SelectItem>
                    <SelectItem value="price_low">Lowest Price</SelectItem>
                    <SelectItem value="price_high">Highest Price</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {rentalVehicles.length === 0 ? (
            <Card className="border border-[#E5E7EB] shadow-sm bg-white rounded-xl">
              <CardContent className="p-8 text-center">
                <Bike className="w-12 h-12 text-[#6B7280]/30 mx-auto mb-3" />
                <p className="text-base text-[#1F2937] font-medium mb-1">No vehicles available for rent</p>
                <p className="text-sm text-[#6B7280]">Check back later or contact rental shops</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              {Object.entries(
                rentalVehicles.reduce<Record<string, typeof rentalVehicles>>((acc, vehicle) => {
                  const key = vehicle.shop_name || 'Other rentals';
                  if (!acc[key]) acc[key] = [];
                  acc[key].push(vehicle);
                  return acc;
                }, {})
              ).map(([shopName, shopVehicles]) => (
                <section key={shopName} className="space-y-2">
                  {/* Shop header */}
                  <div className="space-y-0.5">
                    <h4 className="text-sm md:text-base font-semibold text-[#1F2937]">{shopName}</h4>
                    <div className="flex items-center gap-2 text-[11px] text-[#6B7280]">
                      <span>{shopVehicles.length} vehicles</span>
                      <span>•</span>
                      <span>Near campus</span>
                    </div>
                  </div>

                  {/* Horizontal vehicle slider */}
                  <div className="-mx-4 px-4 pb-2 overflow-x-auto scrollbar-thin scrollbar-thumb-muted/60 scrollbar-track-transparent">
                    <div className="flex gap-3 snap-x snap-mandatory">
                      {[...shopVehicles]
                        .sort((a, b) => {
                          if (rentalSort === 'default') {
                            return 0; // Keep original order
                          } else if (rentalSort === 'year_newest') {
                            const yearA = (a as any).year || 0;
                            const yearB = (b as any).year || 0;
                            return yearB - yearA; // Newest first
                          } else if (rentalSort === 'price_low') {
                            return a.daily_rate - b.daily_rate;
                          } else if (rentalSort === 'price_high') {
                            return b.daily_rate - a.daily_rate;
                          }
                          return 0;
                        })
                        .map((vehicle) => (
                        <div
                          key={vehicle.id}
                          className="snap-start shrink-0 w-[210px] sm:w-[230px] md:w-[250px]"
                        >
                          <Card className="relative border-0 bg-gradient-to-br from-white to-accent/5 rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.08)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.12)] hover:-translate-y-1 transition-all duration-300 group overflow-hidden">
                            {/* Decorative gradient overlay */}
                            <div className="absolute inset-0 bg-gradient-to-br from-accent/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                            <CardContent className="relative z-10 p-0">
                              <div className="h-28 md:h-32 bg-gradient-to-br from-[#F7F8FC] to-accent/5 flex items-center justify-center overflow-hidden rounded-t-2xl">
                                {vehicle.image_url ? (
                                  <img
                                    src={vehicle.image_url}
                                    alt={vehicle.model}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  getVehicleIcon(vehicle.vehicle_type)
                                )}
                              </div>

                              <div className="p-3 space-y-2">
                                <div className="space-y-0.5">
                                  <p className="text-[11px] uppercase tracking-wide text-[#6B7280] font-semibold">
                                    {vehicle.vehicle_type}
                                  </p>
                                  <h5 className="text-sm font-semibold text-[#1F2937] truncate">
                                    {vehicle.model}
                                  </h5>
                                </div>

                                <div className="flex items-center justify-between text-[11px] text-[#6B7280]">
                                  <div className="flex flex-col">
                                    <span className="font-medium text-[#1F2937]">
                                      ₹{vehicle.hourly_rate}/hour
                                    </span>
                                    <span>Hourly</span>
                                  </div>
                                  <div className="flex flex-col text-right">
                                    <span className="font-medium text-[#1F2937]">
                                      ₹{vehicle.daily_rate}/day
                                    </span>
                                    <span>Daily</span>
                                  </div>
                                </div>

                                <div className="flex items-center justify-between pt-1">
                                  <Badge
                                    variant="secondary"
                                    className="text-[10px] bg-[#10B981]/10 text-[#10B981] border border-[#10B981]/20 rounded-full px-2 py-0.5"
                                  >
                                    Available
                                  </Badge>
                                  <Button
                                    size="sm"
                                    onClick={() => handleRentVehicle(vehicle.id)}
                                    className="bg-gradient-to-r from-accent to-accent/90 hover:from-accent/90 hover:to-accent text-white font-bold rounded-xl px-3 h-8 shadow-md hover:shadow-lg transition-all duration-300 active:scale-[0.97] text-[11px] transform hover:-translate-y-0.5"
                                  >
                                    Book
                                  </Button>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              ))}
            </div>
          )}
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history" className="space-y-4 mt-6">
          <div className="flex items-center justify-between p-4 bg-gradient-to-r from-white to-[#6B7280]/5 rounded-2xl border border-[#6B7280]/10 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#6B7280]/10 flex items-center justify-center">
                <Clock className="w-5 h-5 text-[#6B7280]" />
              </div>
              <h3 className="font-bold text-xl text-[#111827]">Ride History</h3>
            </div>
          </div>

          <Card className="border border-[#E5E7EB] shadow-sm bg-white rounded-xl">
            <CardContent className="p-10 text-center">
              <Clock className="w-14 h-14 text-[#6B7280]/30 mx-auto mb-4" />
              <p className="text-base text-[#1F2937] font-medium mb-1">No ride history yet</p>
              <p className="text-sm text-[#6B7280]">Your completed rides will appear here</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Booking Dialog */}
      <BookingDialog
        isOpen={bookingDialog.isOpen}
        onClose={closeBookingDialog}
        bookingType={bookingDialog.type}
        driverId={bookingDialog.driverId}
        vehicleId={bookingDialog.vehicleId}
        sharedRideId={bookingDialog.sharedRideId}
        sharedRideAvailableSeats={bookingDialog.sharedRideAvailableSeats}
        basePrice={bookingDialog.basePrice}
        pricePerKm={bookingDialog.pricePerKm}
        isInstant={bookingDialog.isInstant}
        prefillPickup={bookingDialog.prefillPickup}
        prefillDropoff={bookingDialog.prefillDropoff}
        prefillPickupLat={bookingDialog.prefillPickupLat}
        prefillPickupLng={bookingDialog.prefillPickupLng}
        prefillDropoffLat={bookingDialog.prefillDropoffLat}
        prefillDropoffLng={bookingDialog.prefillDropoffLng}
        onSuccess={handleBookingSuccess}
      />

      {/* Rating Dialog */}
      {ratingDialog && (
        <RatingDialog
          open={ratingDialog.open}
          onOpenChange={(open) => {
            if (!open) {
              setRatingDialog(null);
            } else {
              setRatingDialog({ ...ratingDialog, open });
            }
          }}
          rideId={ratingDialog.rideId}
          rideType={ratingDialog.rideType}
          driverId={ratingDialog.driverId}
          driverName={ratingDialog.driverName}
          onRated={() => {
            setRatingDialog(null);
            fetchDashboardData(); // Refresh to show updated rating
          }}
        />
      )}

      {/* Ride Status Dialog (Arrived, Started, Ended) - Celebratory but Calm */}
      {rideStatusDialog && (
        <Dialog
          open={rideStatusDialog.open}
          onOpenChange={(open) => {
            if (!open) {
              setRideStatusDialog(null);
            }
          }}
        >
          <DialogContent className="sm:max-w-lg max-h-[85vh] rounded-[24px] p-0 overflow-y-auto shadow-[0_16px_48px_rgba(0,0,0,0.12)]">
            {/* Status Header - Color-coded */}
            <div className={`p-12 text-center border-b-2 ${rideStatusDialog.status === 'arrived' ? 'bg-gradient-to-br from-[#F59E0B]/15 via-white to-[#F59E0B]/5 border-[#F59E0B]/30' :
              rideStatusDialog.status === 'started' ? 'bg-gradient-to-br from-[#10B981]/15 via-white to-[#10B981]/5 border-[#10B981]/30' :
                'bg-gradient-to-br from-[#2563EB]/15 via-white to-[#2563EB]/5 border-[#2563EB]/30'
              }`}>
              <div className={`w-28 h-28 rounded-full flex items-center justify-center mx-auto mb-6 shadow-[0_8px_32px_rgba(0,0,0,0.2)] ring-8 ${rideStatusDialog.status === 'arrived' ? 'bg-[#F59E0B] ring-[#F59E0B]/20' :
                rideStatusDialog.status === 'started' ? 'bg-[#10B981] ring-[#10B981]/20' :
                  'bg-[#2563EB] ring-[#2563EB]/20'
                }`}>
                <CheckCircle className="w-16 h-16 text-white" />
              </div>
              <DialogTitle className={`text-4xl font-bold mb-4 leading-tight ${rideStatusDialog.status === 'arrived' ? 'text-[#F59E0B]' :
                rideStatusDialog.status === 'started' ? 'text-[#10B981]' :
                  'text-[#2563EB]'
                }`}>
                {rideStatusDialog.status === 'arrived' ? 'Driver Arrived! 🚗' :
                  rideStatusDialog.status === 'started' ? 'Ride Started! 🚀' :
                    'Ride Completed! ✅'}
              </DialogTitle>
              <DialogDescription className="text-xl text-[#6B7280] font-semibold">
                {rideStatusDialog.status === 'arrived'
                  ? 'Your driver has arrived at the pickup location. Please proceed to meet them.'
                  : rideStatusDialog.status === 'started'
                    ? 'Your ride has started. Enjoy your journey!'
                    : 'Your ride has been completed. Thank you for using our service!'}
              </DialogDescription>
            </div>
            {rideStatusDialog && (
              <div className="px-10 py-8 space-y-6">
                {/* Driver Info Card */}
                {rideStatusDialog.driverName && (
                  <div className="p-8 bg-white border-2 border-[#E5E7EB] rounded-[24px] shadow-[0_4px_16px_rgba(0,0,0,0.08)]">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-[#F37A24]/10 flex items-center justify-center">
                        <User className="w-6 h-6 text-[#F37A24]" />
                      </div>
                      <div className="flex-1">
                        <p className="font-bold text-lg text-[#1F2937]">{rideStatusDialog.driverName}</p>
                        {rideStatusDialog.vehicleModel && rideStatusDialog.vehicleNumber && (
                          <p className="text-sm font-semibold text-[#6B7280] mt-1">
                            {rideStatusDialog.vehicleModel} • {rideStatusDialog.vehicleNumber}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Route Details */}
                <div className="space-y-4 p-6 bg-white border border-[#E5E7EB] rounded-2xl shadow-sm">
                  {rideStatusDialog.pickupLocation && (
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-xl bg-[#10B981]/10 flex items-center justify-center flex-shrink-0">
                        <MapPin className="w-5 h-5 text-[#10B981]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-1.5">Pickup</p>
                        <p className="font-semibold text-base text-[#1F2937] leading-relaxed">{rideStatusDialog.pickupLocation}</p>
                      </div>
                    </div>
                  )}
                  {rideStatusDialog.dropLocation && (
                    <>
                      <div className="flex items-center justify-center py-2">
                        <ArrowRight className="w-5 h-5 text-[#6B7280]" />
                      </div>
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-xl bg-[#F37A24]/10 flex items-center justify-center flex-shrink-0">
                          <Navigation className="w-5 h-5 text-[#F37A24]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-1.5">Drop-off</p>
                          <p className="font-semibold text-base text-[#1F2937] leading-relaxed">{rideStatusDialog.dropLocation}</p>
                        </div>
                      </div>
                    </>
                  )}
                  {rideStatusDialog.scheduledTime && (
                    <div className="flex items-start gap-4 pt-4 border-t border-[#E5E7EB]">
                      <div className="w-10 h-10 rounded-xl bg-[#6B7280]/10 flex items-center justify-center flex-shrink-0">
                        <Clock className="w-5 h-5 text-[#6B7280]" />
                      </div>
                      <div className="flex-1">
                        <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-1.5">Scheduled Time</p>
                        <p className="font-semibold text-base text-[#1F2937]">
                          {new Date(rideStatusDialog.scheduledTime).toLocaleString('en-IN', {
                            weekday: 'short',
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <Button
                  onClick={() => setRideStatusDialog(null)}
                  className={`w-full font-bold rounded-2xl h-12 shadow-md hover:shadow-lg text-base transition-all duration-200 ${rideStatusDialog.status === 'arrived' ? 'bg-[#F59E0B] hover:bg-[#D97706] text-white' :
                    rideStatusDialog.status === 'started' ? 'bg-[#10B981] hover:bg-[#059669] text-white' :
                      'bg-[#2563EB] hover:bg-[#1D4ED8] text-white'
                    }`}
                >
                  Got it!
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}

      {/* Rental Booking Confirmation Dialog */}
      {rentalBookingConfirmation && (
        <Dialog
          open={rentalBookingConfirmation.open}
          onOpenChange={(open) => {
            if (!open) {
              setRentalBookingConfirmation(null);
            }
          }}
        >
          <DialogContent className="w-[95vw] max-w-[500px] md:max-w-[600px] max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-xl font-semibold flex items-center gap-2">
                {rentalBookingConfirmation.status === 'confirmed' ? (
                  <>
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    Vehicle Booking Confirmed!
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-red-600" />
                    Booking Rejected
                  </>
                )}
              </DialogTitle>
              <DialogDescription>
                {rentalBookingConfirmation.status === 'confirmed'
                  ? `${rentalBookingConfirmation.shopName || 'The shop'} has accepted your booking! See you at the location.`
                  : 'Unfortunately, your booking request was rejected'}
              </DialogDescription>
            </DialogHeader>
            {rentalBookingConfirmation.status === 'confirmed' ? (
              <div className="space-y-4 md:space-y-6 mt-4 md:mt-6">
                {/* Shop Info */}
                {rentalBookingConfirmation.shopName && (
                  <div className="bg-blue-50 rounded-lg p-4 md:p-6 border border-blue-200">
                    <div className="flex items-center gap-2 md:gap-3 mb-2">
                      <MapPin className="w-5 h-5 md:w-6 md:h-6 text-blue-600 flex-shrink-0" />
                      <span className="font-semibold text-base md:text-lg">{rentalBookingConfirmation.shopName}</span>
                    </div>
                    {rentalBookingConfirmation.shopAddress && (
                      <p className="text-sm md:text-base text-muted-foreground">{rentalBookingConfirmation.shopAddress}</p>
                    )}
                  </div>
                )}

                {/* Vehicle Info */}
                <div className="bg-green-50 rounded-lg p-4 md:p-6 border border-green-200">
                  <div className="flex items-center gap-2 md:gap-3 mb-2">
                    <Car className="w-5 h-5 md:w-6 md:h-6 text-green-600 flex-shrink-0" />
                    <span className="font-semibold text-base md:text-lg">{rentalBookingConfirmation.vehicleModel}</span>
                  </div>
                  <p className="text-sm md:text-base text-muted-foreground">{rentalBookingConfirmation.vehicleType}</p>
                </div>

                {/* Pickup Time - Responsive Grid */}
                <div className="grid gap-3 md:grid-cols-2 md:gap-4">
                  <div className="flex items-start gap-2 md:gap-3 p-3 md:p-4 bg-muted/50 rounded-lg">
                    <Clock className="w-5 h-5 md:w-6 md:h-6 text-primary mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs md:text-sm text-muted-foreground mb-1 font-medium uppercase tracking-wide">PICKUP TIME</p>
                      <p className="text-sm md:text-base font-medium text-foreground break-words">
                        {new Date(rentalBookingConfirmation.startDate).toLocaleString('en-IN', {
                          weekday: 'long',
                          day: '2-digit',
                          month: 'long',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 md:gap-3 p-3 md:p-4 bg-muted/50 rounded-lg">
                    <Calendar className="w-5 h-5 md:w-6 md:h-6 text-primary mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs md:text-sm text-muted-foreground mb-1 font-medium uppercase tracking-wide">RETURN TIME</p>
                      <p className="text-sm md:text-base font-medium text-foreground break-words">
                        {new Date(rentalBookingConfirmation.endDate).toLocaleString('en-IN', {
                          weekday: 'long',
                          day: '2-digit',
                          month: 'long',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Confirmation Message */}
                <div className="bg-primary/10 rounded-lg p-4 md:p-6 border border-primary/20">
                  <p className="text-sm md:text-base font-medium text-foreground text-center">
                    Your vehicle is booked! See you at {rentalBookingConfirmation.shopName || 'the shop'} on {new Date(rentalBookingConfirmation.startDate).toLocaleString('en-IN', {
                      weekday: 'long',
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                    {rentalBookingConfirmation.shopAddress && (
                      <span className="block text-xs md:text-sm text-muted-foreground mt-2">
                        📍 {rentalBookingConfirmation.shopAddress}
                      </span>
                    )}
                    {' '}on{' '}
                    <span className="font-semibold">
                      {new Date(rentalBookingConfirmation.startDate).toLocaleString('en-IN', {
                        weekday: 'long',
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span> 🚗
                  </p>
                </div>

                <Button
                  onClick={() => setRentalBookingConfirmation(null)}
                  className="w-full bg-primary hover:bg-primary/90 text-base md:text-lg py-3 md:py-4"
                >
                  Got it!
                </Button>
              </div>
            ) : (
              <div className="space-y-4 mt-4">
                <div className="bg-red-50 rounded-lg p-4 border border-red-200">
                  <p className="text-sm text-foreground">
                    Your booking request for <strong>{rentalBookingConfirmation.vehicleModel}</strong> has been rejected.
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">
                    You can try booking a different vehicle or contact the shop for more information.
                  </p>
                </div>
                <Button
                  onClick={() => setRentalBookingConfirmation(null)}
                  variant="outline"
                  className="w-full"
                >
                  Close
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default StudentDashboard;
