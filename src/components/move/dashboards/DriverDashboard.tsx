import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { moveDb as supabase } from '@/lib/moveSupabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Car, IndianRupee, Clock, Star, MapPin, CheckCircle, XCircle, Users, User, Phone, Navigation, Play, CheckCircle2, Flag, X, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
// OTP functionality removed - no longer needed

interface Booking {
  id: string;
  type: 'solo' | 'sharing';
  student_name: string;
  student_phone?: string;
  pickup_location: string;
  drop_location: string;
  pickup_lat?: number;
  pickup_lng?: number;
  drop_lat?: number;
  drop_lng?: number;
  status: 'pending' | 'requested' | 'accepted' | 'on_the_way' | 'in_progress' | 'rejected' | 'completed'; // Database enum values
  price: number;
  scheduled_time?: string; // Scheduled time for solo rides
  created_at: string;
  // otp_code removed
  sharing_details?: {
    total_passengers: number;
    destinations: string[];
    departure_time?: string; // Add departure time for shared rides
    all_students?: Array<{
      name: string;
      phone?: string;
      seats_booked?: number;
      pickup_location?: string;
      dropoff_location?: string;
      pickup_lat?: number;
      pickup_lng?: number;
      dropoff_lat?: number;
      dropoff_lng?: number;
    }>; // All students who booked this shared ride with their individual locations
    available_seats?: number; // Remaining seats
  };
}

interface ActiveRide {
  id: string;
  type: 'solo' | 'sharing';
  student_name: string;
  student_phone?: string;
  pickup_location: string;
  drop_location: string;
  status: 'accepted' | 'on_the_way' | 'in_progress';  // Database enum values
  price: number;
  scheduled_time?: string;  // Scheduled time for solo rides
  // otp_code removed
  created_at: string;
  accepted_at?: string;
  arrived_at?: string;
  started_at?: string;
  sharing_details?: {
    total_passengers: number;
    destinations: string[];
    departure_time?: string; // Add departure time for shared rides
    all_students?: Array<{
      name: string;
      phone?: string;
      seats_booked?: number;
      pickup_location?: string;
      dropoff_location?: string;
    }>;  // All students who booked this shared ride with their individual locations
    available_seats?: number;  // Remaining seats
  };
}

interface DriverProfile {
  user_id: string;
  total_rides: number;
  rating: number;
  is_online: boolean;
  current_vehicle_state?: string | null;
  current_ride_id?: string | null;
  current_ride_type?: string | null;
  today_earnings?: number;
  total_earnings?: number;
}

const DriverDashboard: React.FC = () => {
  const { user } = useAuth();
  const [isOnline, setIsOnline] = useState(false);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [activeRide, setActiveRide] = useState<ActiveRide | null>(null);
  const [driverProfile, setDriverProfile] = useState<DriverProfile | null>(null);
  const [driverStats, setDriverStats] = useState<{
    total_solo_rides: number;
    total_shared_rides: number;
    most_frequent_student: { name: string; count: number; phone?: string } | null;
    most_frequent_from: { location: string; count: number } | null;
    most_frequent_to: { location: string; count: number } | null;
    pending_rides: number;
    rides_needing_action: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedActivity, setSelectedActivity] = useState<'solo' | 'shared' | 'pending' | 'bookings' | null>(null);
  const [selectedStat, setSelectedStat] = useState<'from' | 'to' | 'student' | null>(null);
  const [activityDetails, setActivityDetails] = useState<any[]>([]);
  const [statDetails, setStatDetails] = useState<any[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);
  // OTP input removed - no longer needed



  // Fetch active ride (accepted, arrived, started) - defined early so fetchDriverProfile can use it
  const fetchActiveRide = useCallback(async () => {
    if (!user) return;

    try {
      console.log('🔍 DriverDashboard: Fetching active ride for driver:', user.id);

      // Fetch active solo ride
      const { data: soloRide, error: soloError } = await supabase
        .from('on_demand_cabs')
        .select(`
          id,
          student_id,
          pickup_location,
          drop_location,
          price,
          status,
          scheduled_time,
          accepted_at,
          arrived_at,
          started_at,
          created_at
        `)
        .eq('driver_id', user.id)
        .in('status', ['accepted', 'on_the_way', 'in_progress']) // Database enum values
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (soloError) {
        console.error('❌ Error fetching active solo ride:', soloError);
      } else {
        console.log('🔍 DriverDashboard: Active solo ride query result:', soloRide ? 'Found' : 'Not found');
        if (soloRide) {
          console.log('   - Ride ID:', soloRide.id);
          console.log('   - Status:', soloRide.status);
        }
      }

      if (soloRide) {
        console.log('✅ DriverDashboard: Found active solo ride:', {
          id: soloRide.id,
          status: soloRide.status,
          student_id: soloRide.student_id
        });

        // Fetch student profile
        const { data: studentProfile } = await supabase
          .from('profiles')
          .select('user_id, name, phone')
          .eq('user_id', soloRide.student_id)
          .single();

        const activeRideData = {
          id: soloRide.id,
          type: 'solo' as const,
          student_name: studentProfile?.name || 'Student',
          student_phone: studentProfile?.phone || undefined,
          pickup_location: soloRide.pickup_location,
          drop_location: soloRide.drop_location,
          status: soloRide.status as 'accepted' | 'on_the_way' | 'in_progress', // Database enum values
          price: soloRide.price,
          scheduled_time: soloRide.scheduled_time || undefined,
          // otp_code removed
          created_at: soloRide.created_at,
          accepted_at: soloRide.accepted_at || undefined,
          arrived_at: soloRide.arrived_at || undefined,
          started_at: soloRide.started_at || undefined,
        };

        console.log('✅ DriverDashboard: Setting active ride:', activeRideData);
        setActiveRide(activeRideData);
        return;
      } else {
        console.log('⚠️ DriverDashboard: No active solo ride found');
      }

      // No active solo ride, check for shared ride
      // Use LEFT JOIN (not inner) so it works even if no bookings yet
      const { data: sharedRide, error: sharedError } = await supabase
        .from('cab_rides')
        .select(`
          id,
          route_from,
          route_to,
          price_per_seat,
          total_seats,
          available_seats,
          status,
          created_at,
          departure_time,
          cab_bookings(
            id,
            student_id,
            seats_booked,
            pickup_location,
            dropoff_location,
            pickup_lat,
            pickup_lng,
            dropoff_lat,
            dropoff_lng,
            created_at
          )
        `)
        .eq('driver_id', user.id)
        .in('status', ['accepted', 'on_the_way', 'in_progress']) // Database enum values
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (sharedError) {
        console.error('Error fetching active shared ride:', sharedError);
      }

      if (sharedRide) {
        console.log('✅ DriverDashboard: Found active shared ride:', {
          id: sharedRide.id,
          status: sharedRide.status,
          total_seats: sharedRide.total_seats,
          available_seats: sharedRide.available_seats
        });

        // Calculate total booked seats by summing seats_booked from all bookings
        // This is more accurate than relying on available_seats which might not be updated correctly
        const bookings = sharedRide.cab_bookings || [];
        const totalBooked = bookings.reduce((sum: number, booking: any) => sum + (booking.seats_booked || 1), 0);

        // CRITICAL: Ensure booked never exceeds total seats
        const actualBooked = Math.min(totalBooked, sharedRide.total_seats);

        // CRITICAL: Calculate available seats correctly: available = total - booked
        const actualAvailable = Math.max(0, sharedRide.total_seats - actualBooked);

        // Fetch all student profiles who joined this ride with their individual locations
        const studentIds = bookings.map((b: any) => b.student_id).filter(Boolean);
        let allStudents: Array<{
          name: string;
          phone?: string;
          seats_booked: number;
          pickup_location?: string;
          dropoff_location?: string;
        }> = [];

        if (studentIds.length > 0) {
          const { data: studentProfiles } = await supabase
            .from('profiles')
            .select('user_id, name, phone')
            .in('user_id', studentIds);

          if (studentProfiles) {
            // Map bookings to students with their individual locations
            allStudents = bookings.map((booking: any) => {
              const profile = studentProfiles.find(p => p.user_id === booking.student_id);
              return {
                name: profile?.name || 'Student',
                phone: profile?.phone || undefined,
                seats_booked: booking.seats_booked || 1,
                pickup_location: booking.pickup_location || sharedRide.route_from, // Fallback to ride route
                dropoff_location: booking.dropoff_location || sharedRide.route_to, // Fallback to ride route
              };
            });
          }
        }

        setActiveRide({
          id: sharedRide.id,
          type: 'sharing',
          student_name: actualBooked > 0
            ? `${actualBooked} passenger${actualBooked !== 1 ? 's' : ''}`
            : 'Shared ride',
          pickup_location: sharedRide.route_from,
          drop_location: sharedRide.route_to,
          status: sharedRide.status as 'accepted' | 'on_the_way' | 'in_progress', // Database enum values
          price: sharedRide.price_per_seat,
          created_at: sharedRide.created_at,
          sharing_details: {
            total_passengers: actualBooked, // Use capped booked seats
            destinations: [sharedRide.route_to],
            departure_time: sharedRide.departure_time,
            all_students: allStudents, // Show all students who joined
            available_seats: actualAvailable, // Calculate: total - booked
          },
        });
        console.log('✅ DriverDashboard: Active shared ride set with', actualBooked, 'passengers (total:', sharedRide.total_seats, ', available:', actualAvailable, ')');
        return;
      }

      // No active ride
      setActiveRide(null);
    } catch (error) {
      console.error('Error fetching active ride:', error);
      setActiveRide(null);
    }
  }, [user]);

  // Helper function to check and clean up stuck vehicle states
  const checkAndCleanupVehicleState = useCallback(async () => {
    if (!user) return;

    const { data: driverState } = await supabase
      .from('driver_profiles')
      .select('current_vehicle_state, current_ride_id, current_ride_type')
      .eq('user_id', user.id)
      .single();

    if (driverState?.current_vehicle_state &&
      driverState.current_vehicle_state !== 'available' &&
      driverState.current_ride_id) {
      // Vehicle is locked - check if the ride is still active
      const { data: activeRide } = await supabase
        .from('on_demand_cabs')
        .select('id, status')
        .eq('id', driverState.current_ride_id)
        .in('status', ['accepted', 'on_the_way', 'in_progress'])
        .single();

      // Also check shared rides
      const { data: activeSharedRide } = await supabase
        .from('cab_rides')
        .select('id, status')
        .eq('id', driverState.current_ride_id)
        .in('status', ['accepted', 'on_the_way', 'in_progress'])
        .single();

      // If no active ride found, release the lock (stuck state)
      if (!activeRide && !activeSharedRide) {
        console.log('⚠️ DriverDashboard: Found stuck vehicle state, releasing...');
        await supabase.rpc('release_vehicle', { p_driver_id: user.id });
        console.log('✅ Vehicle state cleaned up');
      }
    }
  }, [user]);

  const fetchDriverProfile = useCallback(async () => {
    if (!user) return;

    // First, check and clean up any stuck vehicle states
    await checkAndCleanupVehicleState();

    const { data } = await supabase
      .from('driver_profiles')
      .select('*, current_vehicle_state, current_ride_id, current_ride_type')
      .eq('user_id', user.id)
      .maybeSingle();

    if (data) {
      // Calculate total completed rides (solo + shared)
      const { data: totalRidesData } = await supabase.rpc('calculate_driver_total_rides', {
        p_driver_id: user.id
      });

      // Use rating from driver_profiles (updated automatically by trigger)
      // This is the average of all ratings calculated by update_driver_rating function
      const avgRating = (data.rating || 4.5).toFixed(1);

      // Optional: Verify rating matches calculated average (for debugging)
      const { data: ratingData } = await supabase
        .from('driver_ratings')
        .select('rating')
        .eq('driver_id', user.id);

      if (ratingData && ratingData.length > 0) {
        const calculatedAvg = (ratingData.reduce((sum: number, r: any) => sum + r.rating, 0) / ratingData.length).toFixed(1);
        if (Math.abs(parseFloat(avgRating) - parseFloat(calculatedAvg)) > 0.1) {
          console.warn('⚠️ Driver rating mismatch:', {
            stored: avgRating,
            calculated: calculatedAvg,
            note: 'This should not happen if trigger is working'
          });
        }
      }

      // Calculate today's earnings (completed rides today)
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayStart = today.toISOString();
      const todayEnd = new Date(today);
      todayEnd.setHours(23, 59, 59, 999);
      const todayEndISO = todayEnd.toISOString();

      // Get today's completed solo rides
      const { data: todaySoloRides } = await supabase
        .from('on_demand_cabs')
        .select('price, completed_at')
        .eq('driver_id', user.id)
        .eq('status', 'completed')
        .gte('completed_at', todayStart)
        .lte('completed_at', todayEndISO);

      // Get today's completed shared rides
      const { data: todaySharedRides } = await supabase
        .from('cab_rides')
        .select('id, price_per_seat, completed_at')
        .eq('driver_id', user.id)
        .eq('status', 'completed')
        .not('completed_at', 'is', null)
        .gte('completed_at', todayStart)
        .lte('completed_at', todayEndISO);

      // Calculate today's earnings from shared rides
      let todaySharedEarnings = 0;
      if (todaySharedRides && todaySharedRides.length > 0) {
        const sharedRideIds = todaySharedRides.map(r => r.id);
        const { data: todaySharedBookings } = await supabase
          .from('cab_bookings')
          .select('ride_id, seats_booked')
          .in('ride_id', sharedRideIds);

        // Calculate earnings: sum(price_per_seat * seats_booked) for each ride
        todaySharedEarnings = todaySharedRides.reduce((sum, ride) => {
          const bookings = todaySharedBookings?.filter(b => b.ride_id === ride.id) || [];
          const seatsBooked = bookings.reduce((seatSum, b) => seatSum + (b.seats_booked || 0), 0);
          return sum + (parseFloat(ride.price_per_seat.toString()) * seatsBooked);
        }, 0);
      }

      // Calculate today's total earnings
      const todaySoloEarnings = todaySoloRides?.reduce((sum, ride) => sum + parseFloat(ride.price.toString()), 0) || 0;
      const todayTotalEarnings = todaySoloEarnings + todaySharedEarnings;

      // Calculate total earnings (all time)
      // Get all completed solo rides
      const { data: allSoloRides } = await supabase
        .from('on_demand_cabs')
        .select('price')
        .eq('driver_id', user.id)
        .eq('status', 'completed');

      // Get all completed shared rides
      const { data: allSharedRides } = await supabase
        .from('cab_rides')
        .select('id, price_per_seat')
        .eq('driver_id', user.id)
        .eq('status', 'completed');

      // Calculate total earnings from shared rides
      let totalSharedEarnings = 0;
      if (allSharedRides && allSharedRides.length > 0) {
        const allSharedRideIds = allSharedRides.map(r => r.id);
        const { data: allSharedBookings } = await supabase
          .from('cab_bookings')
          .select('ride_id, seats_booked')
          .in('ride_id', allSharedRideIds);

        // Calculate earnings: sum(price_per_seat * seats_booked) for each ride
        totalSharedEarnings = allSharedRides.reduce((sum, ride) => {
          const bookings = allSharedBookings?.filter(b => b.ride_id === ride.id) || [];
          const seatsBooked = bookings.reduce((seatSum, b) => seatSum + (b.seats_booked || 0), 0);
          return sum + (parseFloat(ride.price_per_seat.toString()) * seatsBooked);
        }, 0);
      }

      // Calculate total earnings (all time)
      const totalSoloEarnings = allSoloRides?.reduce((sum, ride) => sum + parseFloat(ride.price.toString()), 0) || 0;
      const totalEarnings = totalSoloEarnings + totalSharedEarnings;

      // Update driver profile with calculated values
      const updatedProfile = {
        ...data,
        total_rides: totalRidesData || 0,
        rating: parseFloat(avgRating),
        today_earnings: todayTotalEarnings,
        total_earnings: totalEarnings
      };

      setDriverProfile(updatedProfile);
      setIsOnline(data.is_online);
      console.log('🚗 Driver profile state:', {
        vehicle_state: data.current_vehicle_state,
        ride_id: data.current_ride_id,
        ride_type: data.current_ride_type,
        total_rides: totalRidesData,
        rating: avgRating
      });

      // CRITICAL: Validate vehicle state on login - check if ride actually exists
      if (data.current_vehicle_state && data.current_vehicle_state !== 'available') {
        console.log('🔍 DriverDashboard: Vehicle state is not available, validating ride exists...');

        if (data.current_ride_type === 'solo_ride' && data.current_ride_id) {
          // Check if solo ride actually exists and is active
          const { data: soloRide } = await supabase
            .from('on_demand_cabs')
            .select('id, status')
            .eq('id', data.current_ride_id)
            .eq('driver_id', user.id)
            .in('status', ['accepted', 'on_the_way', 'in_progress'])
            .maybeSingle();

          if (!soloRide) {
            console.log('⚠️ DriverDashboard: Vehicle state shows solo_ride but no active ride found. Releasing vehicle...');
            // Release stuck vehicle state
            await supabase.rpc('release_vehicle', { p_driver_id: user.id });
            // Also manually update
            await supabase
              .from('driver_profiles')
              .update({
                current_vehicle_state: 'available',
                current_ride_id: null,
                current_ride_type: null
              })
              .eq('user_id', user.id);
          } else {
            console.log('✅ DriverDashboard: Active solo ride found, fetching details...');
            // Ride exists, fetch it
            fetchActiveRide();
          }
        } else if (data.current_ride_type === 'shared_ride' && data.current_ride_id) {
          // Check if shared ride actually exists and is active
          const { data: sharedRide } = await supabase
            .from('cab_rides')
            .select('id, status')
            .eq('id', data.current_ride_id)
            .eq('driver_id', user.id)
            .in('status', ['accepted', 'on_the_way', 'in_progress'])
            .maybeSingle();

          if (!sharedRide) {
            console.log('⚠️ DriverDashboard: Vehicle state shows shared_ride but no active ride found. Releasing vehicle...');
            // Release stuck vehicle state
            await supabase.rpc('release_vehicle', { p_driver_id: user.id });
            // Also manually update
            await supabase
              .from('driver_profiles')
              .update({
                current_vehicle_state: 'available',
                current_ride_id: null,
                current_ride_type: null
              })
              .eq('user_id', user.id);
          } else {
            console.log('✅ DriverDashboard: Active shared ride found, fetching details...');
            // Ride exists, fetch it
            fetchActiveRide();
          }
        } else {
          // Invalid state - no ride ID but state is not available
          console.log('⚠️ DriverDashboard: Invalid vehicle state (no ride_id). Releasing vehicle...');
          await supabase.rpc('release_vehicle', { p_driver_id: user.id });
        }
      }
    }
  }, [user, fetchActiveRide, checkAndCleanupVehicleState]);

  // Fetch enhanced driver statistics
  const fetchDriverStats = useCallback(async () => {
    if (!user) return;

    try {
      // Fetch all completed solo rides
      const { data: soloRides } = await supabase
        .from('on_demand_cabs')
        .select('id, student_id, pickup_location, drop_location, status')
        .eq('driver_id', user.id)
        .eq('status', 'completed');

      // Fetch all completed shared rides
      const { data: sharedRides } = await supabase
        .from('cab_rides')
        .select('id, route_from, route_to, status, cab_bookings(student_id)')
        .eq('driver_id', user.id)
        .eq('status', 'completed');

      // Fetch pending rides (accepted but not completed)
      const { data: pendingRides } = await supabase
        .from('on_demand_cabs')
        .select('id')
        .eq('driver_id', user.id)
        .in('status', ['accepted', 'on_the_way', 'in_progress']);

      const { data: pendingSharedRides } = await supabase
        .from('cab_rides')
        .select('id')
        .eq('driver_id', user.id)
        .in('status', ['accepted', 'on_the_way', 'in_progress']);

      // Fetch rides needing action (pending/requested)
      const { data: actionNeededSolo } = await supabase
        .from('on_demand_cabs')
        .select('id')
        .eq('driver_id', user.id)
        .in('status', ['pending', 'requested']);

      const { data: actionNeededShared } = await supabase
        .from('cab_rides')
        .select('id')
        .eq('driver_id', user.id)
        .in('status', ['pending', 'requested']);

      // Get student IDs from solo rides
      const soloStudentIds = soloRides?.map(r => r.student_id).filter(Boolean) || [];
      const sharedStudentIds = sharedRides?.flatMap((r: any) =>
        r.cab_bookings?.map((b: any) => b.student_id) || []
      ).filter(Boolean) || [];
      const allStudentIds = [...new Set([...soloStudentIds, ...sharedStudentIds])];

      // Fetch student profiles
      let studentProfiles: Record<string, { name: string; phone?: string }> = {};
      if (allStudentIds.length > 0) {
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('user_id, name, phone')
          .in('user_id', allStudentIds);

        if (profilesData) {
          profilesData.forEach(p => {
            studentProfiles[p.user_id] = { name: p.name, phone: p.phone || undefined };
          });
        }
      }

      // Calculate most frequent student
      const studentCounts: Record<string, number> = {};
      soloRides?.forEach(ride => {
        if (ride.student_id) {
          studentCounts[ride.student_id] = (studentCounts[ride.student_id] || 0) + 1;
        }
      });
      sharedRides?.forEach((ride: any) => {
        ride.cab_bookings?.forEach((booking: any) => {
          if (booking.student_id) {
            studentCounts[booking.student_id] = (studentCounts[booking.student_id] || 0) + 1;
          }
        });
      });

      const mostFrequentStudentId = Object.keys(studentCounts).length > 0
        ? Object.keys(studentCounts).reduce((a, b) =>
          studentCounts[a] > studentCounts[b] ? a : b, ''
        )
        : '';

      // Calculate most frequent locations
      const fromCounts: Record<string, number> = {};
      const toCounts: Record<string, number> = {};

      soloRides?.forEach(ride => {
        fromCounts[ride.pickup_location] = (fromCounts[ride.pickup_location] || 0) + 1;
        toCounts[ride.drop_location] = (toCounts[ride.drop_location] || 0) + 1;
      });

      sharedRides?.forEach((ride: any) => {
        fromCounts[ride.route_from] = (fromCounts[ride.route_from] || 0) + 1;
        toCounts[ride.route_to] = (toCounts[ride.route_to] || 0) + 1;
      });

      const mostFrequentFrom = Object.keys(fromCounts).length > 0
        ? Object.keys(fromCounts).reduce((a, b) =>
          fromCounts[a] > fromCounts[b] ? a : b, ''
        )
        : '';

      const mostFrequentTo = Object.keys(toCounts).length > 0
        ? Object.keys(toCounts).reduce((a, b) =>
          toCounts[a] > toCounts[b] ? a : b, ''
        )
        : '';

      setDriverStats({
        total_solo_rides: soloRides?.length || 0,
        total_shared_rides: sharedRides?.length || 0,
        most_frequent_student: mostFrequentStudentId ? {
          name: studentProfiles[mostFrequentStudentId]?.name || 'Unknown',
          count: studentCounts[mostFrequentStudentId],
          phone: studentProfiles[mostFrequentStudentId]?.phone
        } : null,
        most_frequent_from: mostFrequentFrom ? {
          location: mostFrequentFrom,
          count: fromCounts[mostFrequentFrom]
        } : null,
        most_frequent_to: mostFrequentTo ? {
          location: mostFrequentTo,
          count: toCounts[mostFrequentTo]
        } : null,
        pending_rides: (pendingRides?.length || 0) + (pendingSharedRides?.length || 0),
        rides_needing_action: (actionNeededSolo?.length || 0) + (actionNeededShared?.length || 0)
      });
    } catch (error) {
      console.error('Error fetching driver stats:', error);
    }
  }, [user]);

  // Fetch activity details when a card is clicked
  const fetchActivityDetails = useCallback(async (activityType: 'solo' | 'shared' | 'pending' | 'bookings') => {
    if (!user) return;

    setLoadingDetails(true);
    try {
      if (activityType === 'solo') {
        // Fetch all completed solo rides
        const { data: soloRides, error } = await supabase
          .from('on_demand_cabs')
          .select(`
            id,
            student_id,
            pickup_location,
            drop_location,
            pickup_lat,
            pickup_lng,
            drop_lat,
            drop_lng,
            price,
            status,
            scheduled_time,
            created_at,
            accepted_at,
            completed_at,
            distance_km
          `)
          .eq('driver_id', user.id)
          .eq('status', 'completed')
          .order('completed_at', { ascending: false });

        if (error) throw error;

        // Fetch student profiles
        const studentIds = soloRides?.map(r => r.student_id).filter(Boolean) || [];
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

        const formatted = (soloRides || []).map(ride => ({
          ...ride,
          student_name: studentProfiles[ride.student_id]?.name || 'Student',
          student_phone: studentProfiles[ride.student_id]?.phone,
          type: 'solo' as const
        }));

        setActivityDetails(formatted);
      } else if (activityType === 'shared') {
        // Fetch all completed shared rides
        const { data: sharedRides, error } = await supabase
          .from('cab_rides')
          .select(`
            id,
            route_from,
            route_to,
            price_per_seat,
            total_seats,
            available_seats,
            status,
            departure_time,
            created_at,
            completed_at,
            cab_bookings(
              student_id,
              seats_booked,
              pickup_location,
              dropoff_location
            )
          `)
          .eq('driver_id', user.id)
          .eq('status', 'completed')
          .order('completed_at', { ascending: false });

        if (error) throw error;

        // Fetch student profiles
        const studentIds = sharedRides?.flatMap((r: any) =>
          r.cab_bookings?.map((b: any) => b.student_id) || []
        ).filter(Boolean) || [];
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

        const formatted = (sharedRides || []).map((ride: any) => ({
          ...ride,
          type: 'shared' as const,
          all_students: ride.cab_bookings?.map((b: any) => ({
            name: studentProfiles[b.student_id]?.name || 'Student',
            phone: studentProfiles[b.student_id]?.phone,
            seats_booked: b.seats_booked,
            pickup_location: b.pickup_location,
            dropoff_location: b.dropoff_location
          })) || []
        }));

        setActivityDetails(formatted);
      } else if (activityType === 'pending') {
        // Fetch pending rides (accepted but not completed)
        const [soloPending, sharedPending] = await Promise.all([
          supabase
            .from('on_demand_cabs')
            .select(`
              id,
              student_id,
              pickup_location,
              drop_location,
              pickup_lat,
              pickup_lng,
              drop_lat,
              drop_lng,
              price,
              status,
              scheduled_time,
              created_at,
              accepted_at
            `)
            .eq('driver_id', user.id)
            .in('status', ['accepted', 'on_the_way', 'in_progress'])
            .order('accepted_at', { ascending: false }),
          supabase
            .from('cab_rides')
            .select(`
              id,
              route_from,
              route_to,
              price_per_seat,
              status,
              departure_time,
              created_at,
              accepted_at,
              cab_bookings(
                student_id,
                seats_booked,
                pickup_location,
                dropoff_location
              )
            `)
            .eq('driver_id', user.id)
            .in('status', ['accepted', 'on_the_way', 'in_progress'])
            .order('accepted_at', { ascending: false })
        ]);

        const allStudentIds = [
          ...(soloPending.data?.map(r => r.student_id).filter(Boolean) || []),
          ...(sharedPending.data?.flatMap((r: any) => r.cab_bookings?.map((b: any) => b.student_id) || []).filter(Boolean) || [])
        ];
        const uniqueStudentIds = [...new Set(allStudentIds)];

        let studentProfiles: Record<string, { name: string; phone?: string }> = {};
        if (uniqueStudentIds.length > 0) {
          const { data: profilesData } = await supabase
            .from('profiles')
            .select('user_id, name, phone')
            .in('user_id', uniqueStudentIds);
          if (profilesData) {
            profilesData.forEach(p => {
              studentProfiles[p.user_id] = { name: p.name, phone: p.phone || undefined };
            });
          }
        }

        const formatted: any[] = [];
        soloPending.data?.forEach(ride => {
          formatted.push({
            ...ride,
            type: 'solo' as const,
            student_name: studentProfiles[ride.student_id]?.name || 'Student',
            student_phone: studentProfiles[ride.student_id]?.phone
          });
        });
        sharedPending.data?.forEach((ride: any) => {
          formatted.push({
            ...ride,
            type: 'shared' as const,
            all_students: ride.cab_bookings?.map((b: any) => ({
              name: studentProfiles[b.student_id]?.name || 'Student',
              phone: studentProfiles[b.student_id]?.phone,
              seats_booked: b.seats_booked,
              pickup_location: b.pickup_location,
              dropoff_location: b.dropoff_location
            })) || []
          });
        });

        setActivityDetails(formatted);
      } else if (activityType === 'bookings') {
        // Fetch pending bookings (not yet accepted/rejected)
        const [soloBookings, sharedBookings] = await Promise.all([
          supabase
            .from('on_demand_cabs')
            .select(`
              id,
              student_id,
              pickup_location,
              drop_location,
              pickup_lat,
              pickup_lng,
              drop_lat,
              drop_lng,
              price,
              status,
              scheduled_time,
              created_at
            `)
            .eq('driver_id', user.id)
            .in('status', ['pending', 'requested'])
            .order('created_at', { ascending: false }),
          supabase
            .from('cab_rides')
            .select(`
              id,
              route_from,
              route_to,
              price_per_seat,
              status,
              departure_time,
              created_at,
              cab_bookings(
                student_id,
                seats_booked,
                pickup_location,
                dropoff_location
              )
            `)
            .eq('driver_id', user.id)
            .in('status', ['pending', 'requested'])
            .order('created_at', { ascending: false })
        ]);

        const allStudentIds = [
          ...(soloBookings.data?.map(r => r.student_id).filter(Boolean) || []),
          ...(sharedBookings.data?.flatMap((r: any) => r.cab_bookings?.map((b: any) => b.student_id) || []).filter(Boolean) || [])
        ];
        const uniqueStudentIds = [...new Set(allStudentIds)];

        let studentProfiles: Record<string, { name: string; phone?: string }> = {};
        if (uniqueStudentIds.length > 0) {
          const { data: profilesData } = await supabase
            .from('profiles')
            .select('user_id, name, phone')
            .in('user_id', uniqueStudentIds);
          if (profilesData) {
            profilesData.forEach(p => {
              studentProfiles[p.user_id] = { name: p.name, phone: p.phone || undefined };
            });
          }
        }

        const formatted: any[] = [];
        soloBookings.data?.forEach(ride => {
          formatted.push({
            ...ride,
            type: 'solo' as const,
            student_name: studentProfiles[ride.student_id]?.name || 'Student',
            student_phone: studentProfiles[ride.student_id]?.phone
          });
        });
        sharedBookings.data?.forEach((ride: any) => {
          formatted.push({
            ...ride,
            type: 'shared' as const,
            all_students: ride.cab_bookings?.map((b: any) => ({
              name: studentProfiles[b.student_id]?.name || 'Student',
              phone: studentProfiles[b.student_id]?.phone,
              seats_booked: b.seats_booked,
              pickup_location: b.pickup_location,
              dropoff_location: b.dropoff_location
            })) || []
          });
        });

        setActivityDetails(formatted);
      }
    } catch (error) {
      console.error('Error fetching activity details:', error);
      toast.error('Failed to load details');
    } finally {
      setLoadingDetails(false);
    }
  }, [user]);

  // Fetch stat details when a stat card is clicked
  const fetchStatDetails = useCallback(async (statType: 'from' | 'to' | 'student') => {
    if (!user || !driverStats) return;

    setLoadingDetails(true);
    try {
      if (statType === 'from' && driverStats.most_frequent_from) {
        const location = driverStats.most_frequent_from.location;
        // Fetch all rides from this location
        const [soloRides, sharedRides] = await Promise.all([
          supabase
            .from('on_demand_cabs')
            .select('*, student_id')
            .eq('driver_id', user.id)
            .eq('pickup_location', location)
            .eq('status', 'completed')
            .order('completed_at', { ascending: false }),
          supabase
            .from('cab_rides')
            .select('*, cab_bookings(student_id, seats_booked)')
            .eq('driver_id', user.id)
            .eq('route_from', location)
            .eq('status', 'completed')
            .order('completed_at', { ascending: false })
        ]);

        // Combine and format
        const allRides: any[] = [];
        soloRides.data?.forEach(r => allRides.push({ ...r, type: 'solo' }));
        sharedRides.data?.forEach(r => allRides.push({ ...r, type: 'shared' }));
        setStatDetails(allRides);
      } else if (statType === 'to' && driverStats.most_frequent_to) {
        const location = driverStats.most_frequent_to.location;
        // Fetch all rides to this location
        const [soloRides, sharedRides] = await Promise.all([
          supabase
            .from('on_demand_cabs')
            .select('*, student_id')
            .eq('driver_id', user.id)
            .eq('drop_location', location)
            .eq('status', 'completed')
            .order('completed_at', { ascending: false }),
          supabase
            .from('cab_rides')
            .select('*, cab_bookings(student_id, seats_booked)')
            .eq('driver_id', user.id)
            .eq('route_to', location)
            .eq('status', 'completed')
            .order('completed_at', { ascending: false })
        ]);

        // Combine and format
        const allRides: any[] = [];
        soloRides.data?.forEach(r => allRides.push({ ...r, type: 'solo' }));
        sharedRides.data?.forEach(r => allRides.push({ ...r, type: 'shared' }));
        setStatDetails(allRides);
      } else if (statType === 'student' && driverStats.most_frequent_student) {
        // Need to get student ID from name
        const { data: studentProfile } = await supabase
          .from('profiles')
          .select('user_id')
          .eq('name', driverStats.most_frequent_student.name)
          .limit(1)
          .maybeSingle();

        if (studentProfile) {
          const studentId = studentProfile.user_id;
          // Fetch all rides with this student
          const [soloRides, sharedRides] = await Promise.all([
            supabase
              .from('on_demand_cabs')
              .select('*')
              .eq('driver_id', user.id)
              .eq('student_id', studentId)
              .eq('status', 'completed')
              .order('completed_at', { ascending: false }),
            supabase
              .from('cab_rides')
              .select('*, cab_bookings!inner(student_id, seats_booked)')
              .eq('driver_id', user.id)
              .eq('cab_bookings.student_id', studentId)
              .eq('status', 'completed')
              .order('completed_at', { ascending: false })
          ]);

          // Combine and format
          const allRides: any[] = [];
          soloRides.data?.forEach(r => allRides.push({ ...r, type: 'solo' }));
          sharedRides.data?.forEach(r => allRides.push({ ...r, type: 'shared' }));
          setStatDetails(allRides);
        }
      }
    } catch (error) {
      console.error('Error fetching stat details:', error);
      toast.error('Failed to load details');
    } finally {
      setLoadingDetails(false);
    }
  }, [user, driverStats]);

  // Function to release vehicle if stuck
  const releaseVehicle = async () => {
    if (!user) return;

    try {
      console.log('🔓 DriverDashboard: Releasing vehicle state...');

      // Check if there's actually an active ride
      const { data: activeRideCheck } = await supabase
        .from('on_demand_cabs')
        .select('id, status')
        .eq('driver_id', user.id)
        .in('status', ['accepted', 'on_the_way', 'in_progress']) // Database enum values
        .limit(1)
        .maybeSingle();

      const { data: activeSharedRide } = await supabase
        .from('cab_rides')
        .select('id, status')
        .eq('driver_id', user.id)
        .in('status', ['accepted', 'in_progress'])
        .limit(1)
        .maybeSingle();

      if (activeRideCheck || activeSharedRide) {
        toast.error('You have an active ride. Please complete it first.');
        return;
      }

      // Release vehicle state
      const { error } = await supabase.rpc('release_vehicle', { p_driver_id: user.id });

      if (error) {
        console.error('❌ Error releasing vehicle:', error);
        toast.error('Failed to release vehicle. Please try again.');
        return;
      }

      // Also manually update if RPC fails
      await supabase
        .from('driver_profiles')
        .update({
          current_vehicle_state: 'available',
          current_ride_id: null,
          current_ride_type: null
        })
        .eq('user_id', user.id);

      console.log('✅ Vehicle released successfully');
      toast.success('Vehicle state reset. You can now accept rides.');

      // Refresh profile and rides
      fetchDriverProfile();
      fetchPendingRides();
    } catch (error) {
      console.error('Error releasing vehicle:', error);
      toast.error('Failed to release vehicle');
    }
  };

  const fetchPendingRides = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      console.log('🔍 DriverDashboard: Fetching ALL rides (pending + active) for driver:', user.id);
      console.log('   - Driver user_id:', user.id);
      console.log('   - Current time:', new Date().toISOString());

      // TEST: First, check if driver can query the table at all (RLS test)
      const { data: testData, error: testError } = await supabase
        .from('on_demand_cabs')
        .select('id, status, driver_id')
        .limit(1);

      if (testError) {
        console.error('❌ RLS POLICY ERROR: Driver cannot query on_demand_cabs table:', testError);
        console.error('   - This is likely an RLS (Row Level Security) policy issue');
        console.error('   - Error code:', testError.code);
        console.error('   - Error message:', testError.message);
      } else {
        console.log('✅ RLS test passed - driver can query on_demand_cabs table');
        console.log('   - Sample data:', testData);
      }

      // Fetch ALL bookings (both solo and sharing) - includes pending, requested, accepted, on_the_way, in_progress
      // This function fetches everything, and the UI filters them into "Accepted Rides" vs "Incoming Bookings"
      const [soloBookings, sharedBookings] = await Promise.all([
        // Solo bookings (on_demand_cabs) - show:
        // 1. Pending rides assigned to this driver (driver_id = user.id)
        // 2. Pending rides available for any driver (driver_id IS NULL)
        supabase
          .from('on_demand_cabs')
          .select(`
            id,
            student_id,
            pickup_location,
            drop_location,
            pickup_lat,
            pickup_lng,
            drop_lat,
            drop_lng,
            price,
            status,
            scheduled_time,
            driver_id,
            created_at
          `)
          .eq('driver_id', user.id) // Only show rides assigned to THIS driver
          .in('status', ['pending', 'requested', 'accepted', 'on_the_way', 'in_progress']), // Show ALL active statuses

        // NEW FLOW: Show shared ride requests AND accepted rides
        // 1. Rides assigned to this specific driver (driver_id = user.id) with status IN ['requested', 'pending', 'accepted', 'on_the_way', 'in_progress']
        // 2. Rides with driver_id IS NULL (status = 'pending') - visible to ALL drivers (fallback after rejection)
        // IMPORTANT: After driver accepts, status = 'accepted' and driver_id = user.id, so other drivers won't see it
        supabase
          .from('cab_rides')
          .select(`
            id,
            driver_id,
            route_from,
            route_to,
            price_per_seat,
            total_seats,
            available_seats,
            status,
            created_at,
            departure_time,
            cab_bookings(
              id,
              student_id,
              status,
              created_at,
              seats_booked,
              pickup_location,
              dropoff_location,
              pickup_lat,
              pickup_lng,
              dropoff_lat,
              dropoff_lng
            )
          `)
          .or(`driver_id.eq.${user.id},driver_id.is.null`) // Show rides assigned to THIS driver OR unassigned (visible to all)
          .in('status', ['pending', 'requested', 'accepted', 'on_the_way', 'in_progress']) // Show ALL active statuses (UI will filter)
          .neq('status', 'cancelled') // Exclude cancelled/rejected rides
          // Remove available_seats filter - show all assigned rides regardless of seats
          .order('created_at', { ascending: false }) // Newest first
      ]);

      // Fetch student profiles for solo bookings
      const soloStudentIds = soloBookings.data?.map(b => b.student_id).filter(Boolean) || [];
      let soloStudentProfiles: Record<string, { name: string; phone?: string }> = {};

      if (soloStudentIds.length > 0) {
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('user_id, name, phone')
          .in('user_id', soloStudentIds);

        if (profilesData) {
          profilesData.forEach(p => {
            soloStudentProfiles[p.user_id] = { name: p.name, phone: p.phone || undefined };
          });
        }
      }

      const formattedBookings: Booking[] = [];

      // Log query results for debugging
      if (soloBookings.error) {
        console.error('❌ Error fetching solo bookings:', soloBookings.error);
        console.error('   - Error code:', soloBookings.error.code);
        console.error('   - Error message:', soloBookings.error.message);
        console.error('   - Error details:', soloBookings.error.details);
        console.error('   - Error hint:', soloBookings.error.hint);
      } else {
        console.log('✅ Solo bookings query successful');
        console.log('   - Total bookings found:', soloBookings.data?.length || 0);
        console.log('   - Query filter: status=pending AND driver_id IS NULL');

        if (soloBookings.data && soloBookings.data.length > 0) {
          console.log('   - Bookings:', soloBookings.data.map(b => ({
            id: b.id,
            student_id: b.student_id,
            pickup: b.pickup_location,
            dropoff: b.drop_location,
            status: b.status,
            driver_id: b.driver_id,
            price: b.price,
            created_at: b.created_at
          })));
        } else {
          console.warn('⚠️ No bookings found. Checking if there are any bookings at all...');
          // Debug: Check all bookings (without filters) to see if any exist
          const { data: allBookings, error: allError } = await supabase
            .from('on_demand_cabs')
            .select('id, status, driver_id, student_id, created_at')
            .order('created_at', { ascending: false })
            .limit(10);

          if (allError) {
            console.error('❌ Error fetching all bookings:', allError);
          } else {
            console.log('🔍 All recent bookings (last 10):', allBookings?.map(b => ({
              id: b.id,
              status: b.status,
              driver_id: b.driver_id,
              student_id: b.student_id,
              created_at: b.created_at
            })));

            // Check if there are pending bookings with driver_id
            const pendingWithDriver = allBookings?.filter(b => b.status === 'pending' && b.driver_id !== null) || [];
            const pendingWithoutDriver = allBookings?.filter(b => b.status === 'pending' && b.driver_id === null) || [];
            const nonPending = allBookings?.filter(b => b.status !== 'pending') || [];

            console.log('   - Pending bookings WITH driver_id:', pendingWithDriver.length);
            console.log('   - Pending bookings WITHOUT driver_id (should show):', pendingWithoutDriver.length);
            console.log('   - Non-pending bookings:', nonPending.length);
          }
        }
      }

      // Format solo bookings
      // CRITICAL: Filter out bookings assigned to other drivers - only show bookings where driver_id is NULL or equals current user
      if (soloBookings.data) {
        // Log all bookings before filtering for debugging
        const bookingsWithOtherDrivers = soloBookings.data.filter(booking =>
          booking.driver_id !== null && booking.driver_id !== user.id
        );
        if (bookingsWithOtherDrivers.length > 0) {
          console.warn('⚠️ DriverDashboard: Found solo bookings assigned to other drivers (will be filtered out):',
            bookingsWithOtherDrivers.map(b => ({ id: b.id, driver_id: b.driver_id, student_id: b.student_id }))
          );
        }

        const filteredSoloBookings = soloBookings.data.filter(booking => {
          // Only show bookings where driver_id is NULL (unassigned) OR driver_id equals current user's ID
          // Explicitly exclude bookings assigned to other drivers
          return booking.driver_id === null || booking.driver_id === user.id;
        });

        console.log('🔒 DriverDashboard: Solo bookings filtering -', {
          total: soloBookings.data.length,
          filtered: filteredSoloBookings.length,
          excluded: bookingsWithOtherDrivers.length,
          current_user_id: user.id
        });

        filteredSoloBookings.forEach(booking => {
          const studentProfile = soloStudentProfiles[booking.student_id];
          formattedBookings.push({
            id: booking.id,
            type: 'solo',
            student_name: studentProfile?.name || 'Student',
            student_phone: studentProfile?.phone || null,
            pickup_location: booking.pickup_location,
            drop_location: booking.drop_location,
            pickup_lat: booking.pickup_lat || undefined,
            pickup_lng: booking.pickup_lng || undefined,
            drop_lat: booking.drop_lat || undefined,
            drop_lng: booking.drop_lng || undefined,
            status: booking.status,
            price: booking.price,
            scheduled_time: booking.scheduled_time || undefined,
            created_at: booking.created_at,
          });
        });
      }

      // Fetch student profiles for shared bookings
      const sharedStudentIds = sharedBookings.data?.flatMap(r => r.cab_bookings?.map((b: any) => b.student_id) || []).filter(Boolean) || [];
      let sharedStudentProfiles: Record<string, { name: string; phone?: string }> = {};

      if (sharedStudentIds.length > 0) {
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('user_id, name, phone')
          .in('user_id', sharedStudentIds);

        if (profilesData) {
          profilesData.forEach(p => {
            sharedStudentProfiles[p.user_id] = { name: p.name, phone: p.phone || undefined };
          });
        }
      }

      // Format shared bookings - show student-initiated rides (driver_id IS NULL or assigned to this driver) as requests
      // CRITICAL: Filter out rides assigned to other drivers - only show rides where driver_id is NULL or equals current user
      if (sharedBookings.data) {
        // Log all rides before filtering for debugging
        const ridesWithOtherDrivers = sharedBookings.data.filter(ride =>
          ride.driver_id !== null && ride.driver_id !== user.id
        );
        if (ridesWithOtherDrivers.length > 0) {
          console.warn('⚠️ DriverDashboard: Found shared rides assigned to other drivers (will be filtered out):',
            ridesWithOtherDrivers.map(r => ({ id: r.id, driver_id: r.driver_id, route_from: r.route_from, route_to: r.route_to }))
          );
        }

        const filteredSharedRides = sharedBookings.data.filter(ride => {
          // Only show rides where driver_id is NULL (unassigned) OR driver_id equals current user's ID
          // Explicitly exclude rides assigned to other drivers
          return ride.driver_id === null || ride.driver_id === user.id;
        });

        console.log('🔒 DriverDashboard: Shared rides filtering -', {
          total: sharedBookings.data.length,
          filtered: filteredSharedRides.length,
          excluded: ridesWithOtherDrivers.length,
          current_user_id: user.id
        });

        filteredSharedRides.forEach(ride => {
          const isStudentInitiated = ride.driver_id === null || ride.driver_id === user.id;
          const passengers = ride.cab_bookings || [];
          // Calculate total booked seats by summing seats_booked from all bookings
          // This is more accurate than relying on available_seats which might not be updated correctly
          const totalBooked = passengers.reduce((sum: number, booking: any) => sum + (booking.seats_booked || 1), 0);

          // CRITICAL: Ensure booked never exceeds total seats
          const actualBooked = Math.min(totalBooked, ride.total_seats);

          // CRITICAL: Calculate available seats correctly: available = total - booked
          const actualAvailable = Math.max(0, ride.total_seats - actualBooked);

          // Get student profiles for the passengers who created this ride
          const passengerIds = passengers.map((b: any) => b.student_id).filter(Boolean);
          const passengerProfiles: Record<string, { name: string; phone?: string }> = {};

          if (passengerIds.length > 0) {
            // Fetch profiles for passengers (already fetched in sharedStudentProfiles, but ensure we have them)
            passengerIds.forEach((pid: string) => {
              if (sharedStudentProfiles[pid]) {
                passengerProfiles[pid] = sharedStudentProfiles[pid];
              }
            });
          }

          // Get primary student (first passenger) for display
          const primaryStudentId = passengerIds[0];
          const primaryStudent = primaryStudentId ? sharedStudentProfiles[primaryStudentId] : null;

          // UNIFIED FLOW: Show ALL shared rides assigned to this driver (all statuses) in ONE card
          // Build all_students array with complete information
          const allStudents = passengers.map((booking: any) => {
            const studentProfile = sharedStudentProfiles[booking.student_id];
            return {
              name: studentProfile?.name || 'Student',
              phone: studentProfile?.phone || undefined,
              seats_booked: booking.seats_booked || 1,
              pickup_location: booking.pickup_location || ride.route_from,
              dropoff_location: booking.dropoff_location || ride.route_to,
              pickup_lat: booking.pickup_lat || undefined,
              pickup_lng: booking.pickup_lng || undefined,
              dropoff_lat: booking.dropoff_lat || undefined,
              dropoff_lng: booking.dropoff_lng || undefined,
            };
          });

          // Show as ONE unified card with all students (for all statuses)
          formattedBookings.push({
            id: ride.id,
            type: 'sharing',
            student_name: primaryStudent?.name || `${actualBooked} passenger${actualBooked !== 1 ? 's' : ''}`,
            student_phone: primaryStudent?.phone || null,
            pickup_location: ride.route_from,
            drop_location: ride.route_to,
            status: ride.status, // Can be: pending, requested, accepted, on_the_way, in_progress
            price: ride.price_per_seat,
            created_at: ride.created_at,
            sharing_details: {
              total_passengers: actualBooked, // Use capped booked seats
              destinations: [ride.route_to],
              departure_time: ride.departure_time,
              all_students: allStudents, // Show all students who booked in ONE card
              available_seats: actualAvailable, // Calculate: total - booked
            },
          });
        });
      }

      // Sort by creation time (newest first)
      formattedBookings.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      setBookings(formattedBookings);
      console.log('✅ DriverDashboard: Total formatted bookings:', formattedBookings.length);
      console.log('   - Solo:', formattedBookings.filter(b => b.type === 'solo').length);
      console.log('   - Shared:', formattedBookings.filter(b => b.type === 'sharing').length);
    } catch (err: unknown) {
      console.error('❌ Error fetching pending rides:', err);
      toast.error('Failed to load pending rides');
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Continuous location tracking when online (Uber/Ola style)
  useEffect(() => {
    if (!isOnline || !user) return;

    let watchId: number | null = null;
    let updateInterval: NodeJS.Timeout | null = null;

    const updateLocation = async (position: GeolocationPosition) => {
      try {
        const { error } = await supabase
          .from('driver_profiles')
          .update({
            current_latitude: position.coords.latitude,
            current_longitude: position.coords.longitude,
            location_updated_at: new Date().toISOString()
          })
          .eq('user_id', user.id);

        if (error) {
          console.warn('⚠️ DriverDashboard: Failed to update location:', error);
        } else {
          console.log('📍 DriverDashboard: Location updated:', {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        }
      } catch (error) {
        console.warn('⚠️ DriverDashboard: Error updating location:', error);
      }
    };

    // Watch position continuously (updates every 30 seconds)
    if (navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition(
        updateLocation,
        (error) => {
          console.warn('⚠️ DriverDashboard: Geolocation error:', error);
          if (error.code === error.PERMISSION_DENIED) {
            toast.error('Location permission denied. Please enable location services.');
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 30000 // Accept cached position up to 30 seconds old
        }
      );
    }

    return () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }
      if (updateInterval) {
        clearInterval(updateInterval);
      }
    };
  }, [isOnline, user]);

  const toggleOnline = async () => {
    if (!user) return;
    const newStatus = !isOnline;

    console.log('🚗 DriverDashboard: Toggling online status to', newStatus);

    // When going online, get driver's current location (Uber/Ola style)
    let locationData: { current_latitude?: number; current_longitude?: number; location_updated_at?: string } = {};

    if (newStatus) {
      // Driver is going online - get their current location
      try {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          if (!navigator.geolocation) {
            reject(new Error('Geolocation is not supported by your browser'));
            return;
          }

          navigator.geolocation.getCurrentPosition(
            resolve,
            reject,
            {
              enableHighAccuracy: true,
              timeout: 10000,
              maximumAge: 0
            }
          );
        });

        locationData = {
          current_latitude: position.coords.latitude,
          current_longitude: position.coords.longitude,
          location_updated_at: new Date().toISOString()
        };

        console.log('📍 DriverDashboard: Initial location obtained:', {
          lat: locationData.current_latitude,
          lng: locationData.current_longitude
        });
      } catch (error) {
        console.warn('⚠️ DriverDashboard: Could not get location:', error);
        toast.error('Could not get your location. Please enable location services.');
        // Still allow going online without location
      }
    } else {
      // Driver is going offline - clear location
      locationData = {
        current_latitude: null,
        current_longitude: null,
        location_updated_at: null
      };
    }

    // When going online, also ensure accepting_rides is true
    const updateData: {
      is_online: boolean;
      accepting_rides?: boolean;
      current_latitude?: number | null;
      current_longitude?: number | null;
      location_updated_at?: string | null;
    } = {
      is_online: newStatus,
      ...locationData
    };

    // If going online, also set accepting_rides to true
    if (newStatus) {
      updateData.accepting_rides = true;
    }

    const { error } = await supabase
      .from('driver_profiles')
      .update(updateData)
      .eq('user_id', user.id);

    if (error) {
      console.error('❌ DriverDashboard: Error updating online status:', error);
      toast.error('Failed to update status');
      return;
    }

    console.log('✅ DriverDashboard: Successfully updated online status to', newStatus);
    setIsOnline(newStatus);
    toast.success(newStatus ? 'You are now online! Students can see you.' : 'You are now offline');

    // Verify the update
    const { data: verifyData } = await supabase
      .from('driver_profiles')
      .select('is_online, accepting_rides')
      .eq('user_id', user.id)
      .single();

    console.log('🔍 DriverDashboard: Verification - is_online:', verifyData?.is_online, 'accepting_rides:', verifyData?.accepting_rides);

    // Refresh profile to get updated state
    fetchDriverProfile();
  };

  const handleBookingAction = async (bookingId: string, action: 'accept' | 'reject', type: 'solo' | 'sharing') => {
    if (!user) {
      toast.error('Please log in to perform this action');
      return;
    }

    try {
      console.log('🔘 DriverDashboard: Booking action triggered:', { bookingId, action, type });

      if (type === 'solo') {
        // For solo rides, use the acceptRide/rejectRide functions
        if (action === 'accept') {
          await acceptRide(bookingId);
        } else {
          await rejectRide(bookingId);
        }
      } else {
        // For shared rides: Check if this is a student-initiated ride (bookingId = ride.id)
        // If driver_id is NULL, this is a student-initiated ride request
        const { data: rideData } = await supabase
          .from('cab_rides')
          .select('id, driver_id, status')
          .eq('id', bookingId) // bookingId might be ride.id for student-initiated
          .maybeSingle();

        // NEW FLOW: Driver accepts shared ride assigned to them (driver_id = user.id, status = 'requested')
        if (rideData && rideData.driver_id === user.id && (rideData.status === 'requested' || rideData.status === 'pending') && action === 'accept') {
          // ATOMIC VEHICLE STATE LOCKING: Lock vehicle for shared ride
          console.log('🔒 DriverDashboard: Locking vehicle for shared ride');

          const { data: lockResult, error: lockError } = await supabase.rpc('lock_vehicle_for_ride', {
            p_driver_id: user.id,
            p_ride_id: bookingId,
            p_ride_type: 'shared',
            p_vehicle_state: 'shared_ride'
          });

          if (lockError || !lockResult) {
            console.error('❌ Vehicle state lock failed:', lockError);
            toast.error('Vehicle is currently in use. Please complete your current ride first.');
            return;
          }

          // Get current ride data to check available_seats
          const { data: currentRide } = await supabase
            .from('cab_rides')
            .select('total_seats, available_seats, cab_bookings(seats_booked)')
            .eq('id', bookingId)
            .single();

          // Calculate total booked seats
          const totalBooked = currentRide?.cab_bookings?.reduce((sum: number, b: any) => sum + (b.seats_booked || 1), 0) || 0;
          const correctAvailableSeats = (currentRide?.total_seats || 4) - totalBooked;

          // Driver accepts the shared ride (already assigned to them)
          // NOTE: available_seats should already be correct (reduced when students book)
          // We just update status to 'accepted', driver_id stays the same
          const { error } = await supabase
            .from('cab_rides')
            .update({
              vehicle_id: user.id, // Track which vehicle
              status: 'accepted', // Driver accepted
              // Ensure available_seats is correct (should already be, but double-check)
              available_seats: correctAvailableSeats
            })
            .eq('id', bookingId)
            .eq('driver_id', user.id) // Only accept if assigned to this driver
            .in('status', ['requested', 'pending']); // Accept if requested or pending

          if (error) {
            // Release lock on error
            await supabase.rpc('release_vehicle', { p_driver_id: user.id });
            console.error('❌ Error accepting shared ride:', error);
            throw error;
          }

          console.log('✅ Shared ride accepted with vehicle state locked');
          console.log('   - Total seats:', currentRide?.total_seats);
          console.log('   - Seats booked:', totalBooked);
          console.log('   - Available seats:', correctAvailableSeats);
          toast.success('Shared ride accepted! You are now the driver for this ride.');

          // Auto-close: Remove booking from state immediately
          setBookings(prev => prev.filter(b => b.id !== bookingId));

          // CRITICAL: Fetch active ride IMMEDIATELY after acceptance
          console.log('🔄 DriverDashboard: Fetching active ride immediately after shared ride acceptance...');
          fetchPendingRides(); // Remove from "Incoming Bookings"
          setTimeout(() => {
            fetchActiveRide(); // Show Active Ride section
          }, 100);
        } else if (rideData && action === 'reject') {
          // REJECT: Set driver_id = NULL (fallback to all drivers) - NEW FLOW
          console.log('❌ DriverDashboard: Rejecting shared ride:', bookingId);
          console.log('   - Current ride status:', rideData.status);
          console.log('   - Current driver_id:', rideData.driver_id);

          // Update local state immediately to remove from UI (optimistic update)
          setBookings(prev => prev.filter(b => b.id !== bookingId));

          // NEW FLOW: If driver rejects, set driver_id = NULL (makes it visible to all drivers as fallback)
          // This allows other drivers to potentially accept it
          // Status stays as 'requested' or 'pending', but driver_id becomes NULL
          const { data: updateResult, error } = await supabase
            .from('cab_rides')
            .update({
              driver_id: null, // Remove driver assignment - makes it visible to all drivers again
              status: 'pending' // Reset to pending (waiting for any driver)
            })
            .eq('id', bookingId)
            .eq('driver_id', user.id) // Only reject if assigned to this driver
            .in('status', ['requested', 'pending']) // Can reject if requested or pending
            .select('id, status, driver_id'); // Return updated row to verify

          if (error) {
            console.error('❌ Error rejecting shared ride:', error);
            toast.error('Failed to reject ride: ' + error.message);
            // Re-fetch to restore state if update failed
            fetchPendingRides();
            return;
          }

          if (!updateResult || updateResult.length === 0) {
            console.warn('⚠️ No rows updated - ride might already be cancelled or status changed');
            console.log('   - Attempted to update ride ID:', bookingId);
            console.log('   - Current ride status:', rideData.status);
            // Still show success since we removed from UI
            toast.success('Shared ride rejected');
            // Don't refresh - local state already updated
            return;
          }

          console.log('✅ Shared ride rejected successfully:', updateResult);
          toast.success('Shared ride rejected');
          // Don't call fetchPendingRides() - local state already updated and query excludes cancelled rides
        } else if (rideData && action === 'accept') {
          // Regular shared ride booking update (for already assigned rides)
          const { error } = await supabase
            .from('cab_rides')
            .update({ status: 'accepted' })
            .eq('id', bookingId);

          if (error) throw error;
          toast.success('Shared ride accepted successfully');
        } else {
          // Fallback: try booking table
          const { data: booking } = await supabase
            .from('cab_bookings')
            .select('ride_id')
            .eq('id', bookingId)
            .maybeSingle();

          if (booking) {
            if (action === 'reject') {
              // Update local state immediately (optimistic update)
              setBookings(prev => prev.filter(b => b.id !== bookingId));

              const { error } = await supabase
                .from('cab_rides')
                .update({ status: 'cancelled' })
                .eq('id', booking.ride_id)
                .in('status', ['pending', 'accepted']);

              if (error) {
                console.error('❌ Error rejecting shared ride:', error);
                toast.error('Failed to reject ride: ' + error.message);
                fetchPendingRides(); // Restore state if failed
                throw error;
              }

              console.log('✅ Shared ride rejected successfully');
              toast.success('Shared ride rejected');
            } else {
              const { error } = await supabase
                .from('cab_rides')
                .update({ status: 'accepted' })
                .eq('id', booking.ride_id);

              if (error) throw error;
              toast.success('Shared ride accepted');
            }
          } else {
            console.error('❌ Could not find shared ride or booking:', bookingId);
            toast.error('Ride not found');
            return;
          }
        }
      }

      // Refresh bookings only if not rejected (rejected rides already removed from local state)
      // For reject actions, we've already updated local state, so only refresh if needed
      if (action !== 'reject' || type === 'solo') {
        fetchPendingRides();
      }

    } catch (error) {
      console.error('Error updating booking:', error);
      toast.error('Failed to update booking');
    }
  };

  const acceptRide = async (rideId: string) => {
    if (!user) return;

    console.log('🚗 DriverDashboard: Accepting ride:', rideId);

    // First, check if this is an instant or scheduled ride
    const { data: rideInfo } = await supabase
      .from('on_demand_cabs')
      .select('scheduled_time, status')
      .eq('id', rideId)
      .single();

    const isInstantRide = !rideInfo?.scheduled_time || new Date(rideInfo.scheduled_time) <= new Date();

    // ATOMIC VEHICLE STATE LOCKING:
    // - Instant rides: Lock immediately when driver accepts (driver becomes hidden)
    // - Scheduled rides: DON'T lock yet (driver stays visible, can take other rides until they click "Arrived")
    if (isInstantRide) {
      // CRITICAL FIX: Check if vehicle is stuck in a locked state from a previous incomplete ride
      // If stuck, check if the previous ride is actually completed/cancelled, and release if needed
      const { data: driverState } = await supabase
        .from('driver_profiles')
        .select('current_vehicle_state, current_ride_id, current_ride_type')
        .eq('user_id', user.id)
        .single();

      if (driverState?.current_vehicle_state &&
        driverState.current_vehicle_state !== 'available' &&
        driverState.current_ride_id &&
        driverState.current_ride_id !== rideId) {
        // Vehicle is locked for a different ride - check if that ride is still active
        const { data: previousRide } = await supabase
          .from('on_demand_cabs')
          .select('id, status')
          .eq('id', driverState.current_ride_id)
          .single();

        // If previous ride is completed/cancelled/rejected, release the lock
        if (previousRide && ['completed', 'cancelled', 'rejected'].includes(previousRide.status)) {
          console.log('⚠️ DriverDashboard: Previous ride is completed, releasing vehicle lock...');
          await supabase.rpc('release_vehicle', { p_driver_id: user.id });
        } else if (previousRide && ['accepted', 'on_the_way', 'in_progress'].includes(previousRide.status)) {
          // Previous ride is still active - can't accept new ride
          console.error('❌ DriverDashboard: Vehicle is locked for active ride:', driverState.current_ride_id);
          toast.error('Vehicle is currently in use. Please complete your current ride first.');
          fetchPendingRides();
          return;
        } else {
          // Previous ride doesn't exist or is in an invalid state - release lock
          console.log('⚠️ DriverDashboard: Previous ride not found or invalid, releasing vehicle lock...');
          await supabase.rpc('release_vehicle', { p_driver_id: user.id });
        }
      }

      // Now try to lock for this ride
      const { data: lockResult, error: lockError } = await supabase.rpc('lock_vehicle_for_ride', {
        p_driver_id: user.id,
        p_ride_id: rideId,
        p_ride_type: 'solo',
        p_vehicle_state: 'solo_ride'
      });

      if (lockError || !lockResult) {
        console.error('❌ Vehicle state lock failed:', lockError);
        console.error('   - Lock result:', lockResult);
        console.error('   - Driver ID:', user.id);
        console.error('   - Ride ID:', rideId);
        toast.error('Vehicle is currently in use. Please complete your current ride first.');
        fetchPendingRides();
        return;
      }

      console.log('✅ Vehicle locked successfully for ride:', rideId);
    }
    // For scheduled rides: Don't lock vehicle yet - driver stays visible and can take other rides
    // Lock will happen when driver clicks "Arrived" (in markAsArrived function)

    // OTP removed - no longer generating OTP

    // Use a transaction-like approach: check and update atomically
    const { data: rideData, error: fetchError } = await supabase
      .from('on_demand_cabs')
      .select('id, status, driver_id, student_id')
      .eq('id', rideId)
      .in('status', ['requested', 'pending']) // Accept both 'requested' (new) and 'pending' (legacy)
      .or(`driver_id.is.null,driver_id.eq.${user.id}`) // Can accept if unassigned or already assigned to this driver
      .single();

    if (fetchError || !rideData) {
      // Release lock on error
      await supabase.rpc('release_vehicle', { p_driver_id: user.id });
      toast.error('This ride is no longer available. It may have been accepted by another driver.');
      fetchPendingRides();
      return;
    }

    // Update ride status to 'accepted' (Uber-style: requested → accepted)
    const { error } = await supabase
      .from('on_demand_cabs')
      .update({
        driver_id: user.id,
        vehicle_id: user.id, // Track which vehicle
        status: 'accepted', // Flow: requested → accepted → on_the_way → in_progress → completed
        accepted_at: new Date().toISOString()
        // OTP removed - no longer storing OTP
      })
      .eq('id', rideId)
      .in('status', ['requested', 'pending']);

    if (error) {
      // Release lock on error
      if (isInstantRide) {
        await supabase.rpc('release_vehicle', { p_driver_id: user.id });
      }
      console.error('❌ Error accepting ride:', error);
      toast.error('Failed to accept ride: ' + error.message);
    } else {
      console.log('✅ Ride accepted successfully');
      toast.success('Ride accepted! You can now mark as arrived when you reach the pickup location.');
      fetchPendingRides(); // Remove accepted ride from "Incoming Bookings"

      // Auto-close any open dialogs/modals by removing the booking from state immediately
      setBookings(prev => prev.filter(b => b.id !== rideId));

      // CRITICAL FIX: Wait for database to update, then fetch active ride
      // Use a longer delay to ensure the status update has propagated
      console.log('🔄 DriverDashboard: Waiting for DB update, then fetching active ride...');

      // Wait for the status update to complete, then fetch active ride
      setTimeout(async () => {
        await fetchActiveRide();

        // Double-check: If active ride is still null, try once more after a short delay
        setTimeout(async () => {
          const { data: verifyRide } = await supabase
            .from('on_demand_cabs')
            .select('id, status')
            .eq('id', rideId)
            .eq('driver_id', user.id)
            .single();

          if (verifyRide && verifyRide.status === 'accepted') {
            console.log('🔄 DriverDashboard: Ride confirmed in DB, fetching active ride again...');
            await fetchActiveRide();
          }
        }, 200);
      }, 500);
    }
  };

  const rejectRide = async (rideId: string) => {
    if (!user) return;

    const { error } = await supabase
      .from('on_demand_cabs')
      .update({
        status: 'cancelled'
      })
      .eq('id', rideId)
      .in('status', ['requested', 'pending']);

    if (error) {
      toast.error('Failed to reject ride: ' + error.message);
    } else {
      toast.success('Ride rejected');
      fetchPendingRides();
    }
  };

  // Mark as arrived (works for both solo and shared rides)
  const markAsArrived = async (rideId: string, rideType: 'solo' | 'sharing' = 'solo') => {
    if (!user) return;

    try {
      if (rideType === 'solo') {
        // Solo ride - for scheduled rides, lock vehicle now when driver arrives
        const { data: rideData } = await supabase
          .from('on_demand_cabs')
          .select('scheduled_time')
          .eq('id', rideId)
          .single();

        const isScheduled = rideData?.scheduled_time && new Date(rideData.scheduled_time) > new Date();

        // For scheduled rides, lock vehicle now when driver arrives
        if (isScheduled) {
          await supabase.rpc('lock_scheduled_ride_now', {
            p_driver_id: user.id,
            p_ride_id: rideId
          });
        }

        const { error } = await supabase
          .from('on_demand_cabs')
          .update({
            status: 'on_the_way', // Database enum: 'on_the_way' (not 'arrived')
            arrived_at: new Date().toISOString()
          })
          .eq('id', rideId)
          .eq('driver_id', user.id)
          .eq('status', 'accepted');

        if (error) {
          toast.error('Failed to mark as arrived: ' + error.message);
          return;
        }
      } else {
        // Shared ride
        const { error } = await supabase
          .from('cab_rides')
          .update({
            status: 'on_the_way' // Database enum: 'on_the_way'
          })
          .eq('id', rideId)
          .eq('driver_id', user.id)
          .eq('status', 'accepted');

        if (error) {
          toast.error('Failed to mark as arrived: ' + error.message);
          return;
        }
      }

      toast.success('Marked as arrived! Students will be notified.');
      fetchActiveRide();
      fetchPendingRides();
    } catch (error: any) {
      console.error('Error marking as arrived:', error);
      toast.error('Failed to mark as arrived');
    }
  };

  // Start ride (works for both solo and shared rides, OTP removed)
  const startRide = async (rideId: string, rideType: 'solo' | 'sharing' = 'solo') => {
    if (!user) return;

    try {
      if (rideType === 'solo') {
        // Solo ride
        const { error } = await supabase
          .from('on_demand_cabs')
          .update({
            status: 'in_progress', // Database enum: 'in_progress' (not 'started')
            started_at: new Date().toISOString()
          })
          .eq('id', rideId)
          .eq('driver_id', user.id)
          .in('status', ['accepted', 'on_the_way']); // Can start from accepted or on_the_way

        if (error) {
          toast.error('Failed to start ride: ' + error.message);
          return;
        }
      } else {
        // Shared ride
        const { error } = await supabase
          .from('cab_rides')
          .update({
            status: 'in_progress' // Database enum: 'in_progress'
          })
          .eq('id', rideId)
          .eq('driver_id', user.id)
          .in('status', ['accepted', 'on_the_way']); // Can start from accepted or on_the_way

        if (error) {
          toast.error('Failed to start shared ride: ' + error.message);
          return;
        }
      }

      toast.success('Ride started! Have a safe journey.');
      fetchActiveRide();
      fetchPendingRides();
    } catch (error: any) {
      console.error('Error starting ride:', error);
      toast.error('Failed to start ride');
    }
  };

  // Complete ride
  const completeRide = async (rideId: string) => {
    if (!user) return;

    try {
      // Check if it's a solo or shared ride
      const { data: soloRide } = await supabase
        .from('on_demand_cabs')
        .select('id, status')
        .eq('id', rideId)
        .eq('driver_id', user.id)
        .eq('status', 'in_progress') // Database enum: 'in_progress' (not 'started')
        .maybeSingle();

      if (soloRide) {
        // Complete solo ride
        const { error } = await supabase
          .from('on_demand_cabs')
          .update({
            status: 'completed',
            completed_at: new Date().toISOString()
          })
          .eq('id', rideId)
          .eq('driver_id', user.id)
          .eq('status', 'in_progress'); // Database enum: 'in_progress' (not 'started')

        if (error) {
          toast.error('Failed to complete ride: ' + error.message);
          return;
        }
      } else {
        // Complete shared ride
        const { error } = await supabase
          .from('cab_rides')
          .update({
            status: 'completed',
            completed_at: new Date().toISOString()
          })
          .eq('id', rideId)
          .eq('driver_id', user.id)
          .eq('status', 'in_progress'); // Database enum: only 'in_progress' (not 'started')

        if (error) {
          toast.error('Failed to complete shared ride: ' + error.message);
          return;
        }
      }

      // Release vehicle state after completion
      const { error: releaseError } = await supabase.rpc('release_vehicle', { p_driver_id: user.id });

      if (releaseError) {
        console.warn('⚠️ Failed to release vehicle via RPC, trying direct update:', releaseError);
        // Fallback: Direct update
        await supabase
          .from('driver_profiles')
          .update({
            current_vehicle_state: 'available',
            current_ride_id: null,
            current_ride_type: null
          })
          .eq('user_id', user.id);
      }

      toast.success('Ride completed! Vehicle is now available.');
      setActiveRide(null);
      fetchPendingRides();
      fetchDriverProfile(); // Refresh stats
      fetchActiveRide(); // Refresh active ride (should be null now)
    } catch (error: any) {
      console.error('Error completing ride:', error);
      toast.error('Failed to complete ride');
    }
  };

  useEffect(() => {
    if (!user) return;

    fetchDriverProfile();
    fetchPendingRides();
    fetchActiveRide();
    fetchDriverStats();

    // Subscribe to realtime ride updates for solo bookings
    // Listen for INSERT events specifically (new bookings) and UPDATE events (status changes)
    const soloChannel = supabase
      .channel('solo-ride-requests')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'on_demand_cabs'
        },
        (payload) => {
          // Process if:
          // 1. Status is 'requested' or 'pending' AND driver_id = user.id (assigned to this driver) - INSTANT RIDE
          // 2. Status is 'requested' or 'pending' AND driver_id is null (available for any driver)
          const isForThisDriver = payload.new.driver_id === user.id;
          const isAvailableForAnyDriver = !payload.new.driver_id;
          const isRelevantStatus = payload.new.status === 'requested' || payload.new.status === 'pending';

          if (isRelevantStatus && (isForThisDriver || isAvailableForAnyDriver)) {
            console.log('🔔 DriverDashboard: NEW solo ride request INSERTED:', payload);
            console.log('   - Booking ID:', payload.new.id);
            console.log('   - Student ID:', payload.new.student_id);
            console.log('   - Status:', payload.new.status);
            console.log('   - Driver ID:', payload.new.driver_id, isForThisDriver ? '(assigned to this driver)' : '(available for any driver)');

            // Show toast notification
            const message = isForThisDriver
              ? 'New ride request assigned to you! 🚗'
              : 'New ride request received! 🚗';
            toast.success(message, {
              description: `Pickup: ${payload.new.pickup_location || 'Location'}`,
              duration: 5000,
            });

            // Refresh pending rides immediately
            fetchPendingRides();
          } else {
            console.log('🔔 DriverDashboard: Solo ride INSERTED but filtered out:', {
              status: payload.new.status,
              driver_id: payload.new.driver_id,
              isForThisDriver,
              isAvailableForAnyDriver,
              isRelevantStatus
            });
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'on_demand_cabs'
        },
        (payload: any) => {
          console.log('🔔 DriverDashboard: Solo ride UPDATED:', payload);
          const oldStatus = payload.old?.status;
          const newStatus = payload.new?.status;
          const newDriverId = payload.new?.driver_id;

          // Refresh if status changed or driver_id changed
          if (oldStatus !== newStatus || payload.old?.driver_id !== newDriverId) {
            fetchPendingRides(); // Remove from "Incoming Bookings" if accepted

            // CRITICAL: If this ride is assigned to current driver and status is active, refresh active ride IMMEDIATELY
            if (newDriverId === user.id && ['accepted', 'on_the_way', 'in_progress'].includes(newStatus)) {
              console.log('🔄 DriverDashboard: Status changed to active ride status, refreshing active ride immediately');
              // Fetch immediately - real-time update means DB is already updated
              fetchActiveRide();
            }
          }
        }
      )
      .subscribe();

    // Subscribe to realtime ride updates for shared rides (INSERT and UPDATE)
    const sharedChannel = supabase
      .channel('shared-ride-requests')
      .on(
        'postgres_changes',
        {
          event: '*', // Listen to INSERT and UPDATE
          schema: 'public',
          table: 'cab_rides'
        },
        (payload: any) => {
          // Process INSERT events:
          // 1. Status is 'requested' or 'pending' AND driver_id = user.id (assigned to this driver) - NEW FLOW
          // 2. Status is 'pending' AND driver_id is null (available for any driver - legacy/fallback)
          const isForThisDriver = payload.new?.driver_id === user.id;
          const isAvailableForAnyDriver = !payload.new?.driver_id;
          const isRelevantStatus = payload.new?.status === 'requested' || payload.new?.status === 'pending';

          if (isRelevantStatus && (isForThisDriver || isAvailableForAnyDriver)) {
            console.log('🔔 DriverDashboard: NEW shared ride request INSERTED:', payload);
            console.log('   - Ride ID:', payload.new?.id);
            console.log('   - Status:', payload.new?.status);
            console.log('   - Driver ID:', payload.new?.driver_id, isForThisDriver ? '(assigned to this driver)' : '(available for any driver)');

            const message = isForThisDriver
              ? 'New shared ride request assigned to you! 👥'
              : 'New shared ride request received! 👥';
            toast.success(message, {
              description: `${payload.new?.route_from || 'From'} → ${payload.new?.route_to || 'To'}`,
              duration: 5000,
            });
            fetchPendingRides();
          } else {
            console.log('🔔 DriverDashboard: Shared ride INSERTED but filtered out:', {
              status: payload.new?.status,
              driver_id: payload.new?.driver_id,
              isForThisDriver,
              isAvailableForAnyDriver,
              isRelevantStatus
            });
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'cab_rides'
        },
        (payload: any) => {
          console.log('🔔 DriverDashboard: Shared ride UPDATED:', payload);
          const oldStatus = payload.old?.status;
          const newStatus = payload.new?.status;
          const newDriverId = payload.new?.driver_id;
          const oldDriverId = payload.old?.driver_id;

          // Refresh if status changed, driver_id changed, or available_seats changed
          if (oldStatus !== newStatus ||
            oldDriverId !== newDriverId ||
            payload.old?.available_seats !== payload.new?.available_seats) {
            // If ride was cancelled/rejected, remove from local state immediately
            if (newStatus === 'cancelled') {
              console.log('🗑️ Removing cancelled shared ride from UI:', payload.new.id);
              setBookings(prev => prev.filter(b => b.id !== payload.new.id));
            }

            fetchPendingRides();

            // CRITICAL: If this ride is assigned to current driver and status is active, refresh active ride IMMEDIATELY
            if (newDriverId === user.id && ['accepted', 'on_the_way', 'in_progress'].includes(newStatus)) {
              console.log('🔄 DriverDashboard: Shared ride status changed to active, refreshing active ride immediately');
              fetchActiveRide(); // Show Active Ride section with Arrived/Start/End buttons
            } else if (oldDriverId === user.id && newDriverId !== user.id) {
              // Driver was removed (rejected), clear active ride
              setActiveRide(null);
            }
          }
        }
      )
      .subscribe();

    // CRITICAL: Subscribe to cab_bookings for real-time seat availability updates
    const seatBookingChannel = supabase
      .channel('seat-booking-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'cab_bookings'
        },
        (payload: any) => {
          console.log('🔄 DriverDashboard: Seat booking changed, updating available seats...', payload);
          // Refresh pending rides to show updated seat availability
          fetchPendingRides();

          // If there's an active shared ride, refresh it to show new students who joined
          // fetchActiveRide() will check if there's an active shared ride and update accordingly
          console.log('🔄 DriverDashboard: Refreshing active ride to show new students...');
          fetchActiveRide();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(soloChannel);
      supabase.removeChannel(sharedChannel);
      supabase.removeChannel(seatBookingChannel);
    };
  }, [user, fetchPendingRides, fetchActiveRide]);

  const stats = [
    { icon: Car, label: 'Total Rides', value: driverProfile?.total_rides || 0 },
    { icon: Star, label: 'Rating', value: driverProfile?.rating?.toFixed(1) || '4.5' },
    { icon: IndianRupee, label: "Today's Earning", value: `₹${(driverProfile?.today_earnings || 0).toFixed(2)}` },
    { icon: IndianRupee, label: 'Total Earnings', value: `₹${(driverProfile?.total_earnings || 0).toFixed(2)}` },
  ];

  // Activity cards (completed rides and pending)
  const activityCards = [
    {
      icon: Car,
      label: 'Solo Rides',
      value: driverStats?.total_solo_rides || 0,
      subtitle: 'Completed'
    },
    {
      icon: Users,
      label: 'Shared Rides',
      value: driverStats?.total_shared_rides || 0,
      subtitle: 'Completed'
    },
    {
      icon: Clock,
      label: 'Pending Rides',
      value: driverStats?.pending_rides || 0,
      subtitle: 'In line bookings'
    },
    {
      icon: CheckCircle,
      label: 'Pending Bookings',
      value: driverStats?.rides_needing_action || 0,
      subtitle: 'Not yet accepted/rejected'
    },
  ];

  // Stats cards (most frequent locations and student)
  const statsCards = [
    {
      icon: MapPin,
      label: 'Most Frequent From',
      value: driverStats?.most_frequent_from?.location || 'N/A',
      subtitle: driverStats?.most_frequent_from ? `${driverStats.most_frequent_from.count} times` : ''
    },
    {
      icon: Navigation,
      label: 'Most Frequent To',
      value: driverStats?.most_frequent_to?.location || 'N/A',
      subtitle: driverStats?.most_frequent_to ? `${driverStats.most_frequent_to.count} times` : ''
    },
    {
      icon: User,
      label: 'Most Frequent Student',
      value: driverStats?.most_frequent_student?.name || 'N/A',
      subtitle: driverStats?.most_frequent_student ? `${driverStats.most_frequent_student.count} rides` : '',
      phone: driverStats?.most_frequent_student?.phone
    },
  ];

  return (
    <div className="p-3 sm:p-4 space-y-2 animate-fade-in bg-[#F6F7F8] min-h-screen">
      {/* Back to Move */}
      <div className="flex items-center gap-2 mb-1">
        <Link to="/move" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back to Move
        </Link>
      </div>
      {/* Status Toggle - compact */}
      <Card
        className={`border border-[#E5E7EB] overflow-hidden rounded-[10px] shadow-[0_1px_4px_rgba(15,23,42,0.06)] transition-colors ${isOnline ? 'bg-emerald-50 border-emerald-200' : 'bg-white'
          }`}
      >
        <CardContent className="p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <div
                className={`w-8 h-8 rounded-md flex items-center justify-center flex-shrink-0 ${isOnline ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-500'
                  }`}
              >
                <Car className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-700 truncate">
                  {isOnline ? 'Online' : 'Offline'}
                </p>
                <p className="text-[10px] text-slate-500 truncate">
                  {isOnline ? 'Receiving requests' : 'Switch on to drive'}
                </p>
                {driverProfile?.current_vehicle_state && driverProfile.current_vehicle_state !== 'available' && (
                  <div className="mt-1 p-1.5 bg-yellow-50 border border-yellow-200 rounded-md">
                    <p className="text-[10px] text-yellow-800 font-medium truncate">
                      Vehicle: {driverProfile.current_vehicle_state}
                    </p>
                    {driverProfile.current_ride_id && (
                      <p className="text-[10px] text-yellow-700 mt-0.5 truncate">
                        Ride: {driverProfile.current_ride_id.slice(0, 8)}...
                      </p>
                    )}
                    <Button
                      size="xs"
                      variant="outline"
                      onClick={releaseVehicle}
                      className="mt-1 h-6 px-2 text-[10px] text-yellow-700 border-yellow-300 hover:bg-yellow-100"
                    >
                      Release
                    </Button>
                  </div>
                )}
              </div>
            </div>
            <Switch checked={isOnline} onCheckedChange={toggleOnline} />
          </div>
        </CardContent>
      </Card>

      {/* Basic Stats - Compact Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {stats.map((stat) => (
          <Card key={stat.label} className="border border-[#E5E7EB] shadow-[0_1px_4px_rgba(15,23,42,0.06)] bg-white rounded-[10px] hover:shadow-[0_2px_8px_rgba(15,23,42,0.12)] transition-all">
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <stat.icon className="w-4 h-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-lg font-bold text-foreground truncate">{stat.value}</p>
                  <p className="text-[10px] text-muted-foreground truncate">{stat.label}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Activity & Insights Section - Compact */}
      {driverStats && (
        <div className="space-y-2">
          {/* Activity Section - Compact Grid */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-foreground">Activity</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {activityCards.map((card) => {
                const activityType = card.label === 'Solo Rides' ? 'solo' :
                  card.label === 'Shared Rides' ? 'shared' :
                    card.label === 'Pending Rides' ? 'pending' : 'bookings';

                return (
                  <Card
                    key={card.label}
                    className="border border-[#E5E7EB] shadow-[0_1px_4px_rgba(15,23,42,0.06)] bg-white rounded-[10px] hover:shadow-[0_2px_8px_rgba(15,23,42,0.12)] transition-all cursor-pointer"
                    onClick={() => {
                      setSelectedActivity(activityType);
                      fetchActivityDetails(activityType);
                    }}
                  >
                    <CardContent className="p-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <card.icon className="w-4 h-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-lg font-bold text-foreground truncate">{card.value}</p>
                          <p className="text-[10px] text-muted-foreground truncate">{card.label}</p>
                          {card.subtitle && (
                            <p className="text-[10px] text-muted-foreground/70 truncate">{card.subtitle}</p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Stats Section - Compact Grid */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-foreground">Insights</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {statsCards.map((card) => {
                const statType = card.label === 'Most Frequent From' ? 'from' :
                  card.label === 'Most Frequent To' ? 'to' : 'student';

                return (
                  <Card
                    key={card.label}
                    className="border border-[#E5E7EB] shadow-[0_1px_4px_rgba(15,23,42,0.06)] bg-white rounded-[10px] hover:shadow-[0_2px_8px_rgba(15,23,42,0.12)] transition-all cursor-pointer"
                    onClick={() => {
                      setSelectedStat(statType);
                      fetchStatDetails(statType);
                    }}
                  >
                    <CardContent className="p-3">
                      <div className="flex items-start gap-2">
                        <div className="w-6 h-6 rounded-md bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <card.icon className="w-3.5 h-3.5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[10px] text-muted-foreground truncate mb-0.5">{card.label}</p>
                          <p className="text-sm font-bold text-foreground truncate">{card.value}</p>
                          {card.subtitle && (
                            <p className="text-[10px] text-muted-foreground/70 truncate">{card.subtitle}</p>
                          )}
                          {card.phone && (
                            <div className="flex items-center gap-1 mt-1 text-[10px] text-muted-foreground truncate">
                              <Phone className="w-3 h-3 flex-shrink-0" />
                              <span className="truncate">{card.phone}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Activity Details Dialog */}
      <Dialog open={selectedActivity !== null} onOpenChange={(open) => {
        if (!open) {
          setSelectedActivity(null);
          setActivityDetails([]);
        }
      }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedActivity === 'solo' && 'Solo Rides'}
              {selectedActivity === 'shared' && 'Shared Rides'}
              {selectedActivity === 'pending' && 'Pending Rides'}
              {selectedActivity === 'bookings' && 'Pending Bookings'}
            </DialogTitle>
            <DialogDescription>
              {selectedActivity === 'solo' && 'All completed solo rides'}
              {selectedActivity === 'shared' && 'All completed shared rides'}
              {selectedActivity === 'pending' && 'Rides accepted but not yet completed'}
              {selectedActivity === 'bookings' && 'Bookings awaiting your response'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            {loadingDetails ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                <p className="text-muted-foreground">Loading details...</p>
              </div>
            ) : activityDetails.length === 0 ? (
              <Card className="border-0 shadow-md">
                <CardContent className="p-6 text-center">
                  <Car className="w-12 h-12 text-muted-foreground/50 mx-auto mb-3" />
                  <p className="text-muted-foreground">No rides found</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activityDetails.map((ride: any) => (
                  <Card key={ride.id} className="border-2 border-border shadow-lg">
                    <CardContent className="p-6">
                      {/* Header: Type Badge */}
                      <div className="flex items-center justify-between mb-4">
                        <Badge
                          variant={ride.type === 'shared' ? 'secondary' : 'default'}
                          className="text-sm px-3 py-1"
                        >
                          {ride.type === 'shared' ? (
                            <>
                              <Users className="w-4 h-4 mr-1" />
                              Shared
                            </>
                          ) : (
                            <>
                              <User className="w-4 h-4 mr-1" />
                              Solo
                            </>
                          )}
                        </Badge>
                        {ride.status && (
                          <Badge
                            variant={
                              ride.status === 'pending' || ride.status === 'requested' ? 'outline' :
                                ride.status === 'accepted' ? 'default' :
                                  ride.status === 'on_the_way' ? 'secondary' :
                                    ride.status === 'completed' ? 'default' : 'default'
                            }
                            className="text-xs px-2 py-0.5"
                          >
                            {ride.status === 'on_the_way' ? 'Arrived' : ride.status}
                          </Badge>
                        )}
                      </div>

                      {/* Student Info */}
                      {ride.type === 'solo' ? (
                        <div className="space-y-4">
                          <div className="bg-muted/30 rounded-lg p-3 border border-border">
                            <div className="flex items-center gap-2 mb-1">
                              <User className="w-5 h-5 text-primary" />
                              <span className="font-semibold text-base">{ride.student_name || 'Student'}</span>
                            </div>
                            {ride.student_phone && (
                              <div className="flex items-center gap-2 text-sm text-muted-foreground ml-7">
                                <Phone className="w-3.5 h-3.5" />
                                <span>{ride.student_phone}</span>
                              </div>
                            )}
                          </div>

                          {/* Route Info */}
                          <div className="space-y-2">
                            <div className="flex items-start gap-2">
                              <div className="p-1.5 bg-green-100 rounded border border-green-300 mt-0.5">
                                <MapPin className="w-4 h-4 text-green-700" />
                              </div>
                              <div className="flex-1">
                                <p className="text-xs text-muted-foreground mb-0.5">FROM</p>
                                <p className="text-sm font-medium text-foreground">{ride.pickup_location || ride.route_from}</p>
                              </div>
                            </div>
                            <div className="flex items-start gap-2">
                              <div className="p-1.5 bg-red-100 rounded border border-red-300 mt-0.5">
                                <Navigation className="w-4 h-4 text-red-700" />
                              </div>
                              <div className="flex-1">
                                <p className="text-xs text-muted-foreground mb-0.5">TO</p>
                                <p className="text-sm font-medium text-foreground">{ride.drop_location || ride.route_to}</p>
                              </div>
                            </div>
                          </div>

                          {/* When */}
                          {(ride.scheduled_time || ride.departure_time || ride.created_at) && (
                            <div className="flex items-start gap-2">
                              <div className="p-1.5 bg-blue-100 rounded border border-blue-300 mt-0.5">
                                <Clock className="w-4 h-4 text-blue-700" />
                              </div>
                              <div className="flex-1">
                                <p className="text-xs text-muted-foreground mb-0.5">WHEN</p>
                                <p className="text-sm font-medium text-foreground">
                                  {ride.scheduled_time || ride.departure_time
                                    ? new Date(ride.scheduled_time || ride.departure_time).toLocaleString('en-IN', {
                                      weekday: 'short',
                                      day: '2-digit',
                                      month: 'short',
                                      year: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })
                                    : new Date(ride.created_at).toLocaleString('en-IN', {
                                      weekday: 'short',
                                      day: '2-digit',
                                      month: 'short',
                                      year: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })}
                                </p>
                              </div>
                            </div>
                          )}

                          {/* Price */}
                          <div className="flex items-start gap-2">
                            <div className="p-1.5 bg-green-100 rounded border border-green-300 mt-0.5">
                              <IndianRupee className="w-4 h-4 text-green-700" />
                            </div>
                            <div className="flex-1">
                              <p className="text-xs text-muted-foreground mb-0.5">PRICE</p>
                              <p className="text-sm font-medium text-foreground">
                                ₹{ride.price?.toFixed(2) || ride.price_per_seat?.toFixed(2) || '0.00'}
                              </p>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {/* Shared Ride - All Students */}
                          {ride.all_students && ride.all_students.length > 0 && (
                            <div className="space-y-3">
                              <div className="flex items-center gap-2 mb-2">
                                <Users className="w-5 h-5 text-primary" />
                                <span className="font-semibold text-base">
                                  {ride.all_students.reduce((sum: number, s: any) => sum + (s.seats_booked || 1), 0)} Passengers
                                  {ride.available_seats !== undefined && ride.available_seats > 0 && (
                                    <span className="text-sm text-muted-foreground ml-2">
                                      ({ride.available_seats} seat{ride.available_seats !== 1 ? 's' : ''} remaining)
                                    </span>
                                  )}
                                </span>
                              </div>
                              {ride.all_students.map((student: any, idx: number) => (
                                <div key={idx} className="bg-muted/30 rounded-lg p-3 border border-border">
                                  <div className="flex items-center gap-2 mb-2">
                                    <User className="w-4 h-4 text-primary" />
                                    <span className="font-medium text-sm">{student.name || 'User'}</span>
                                    {student.seats_booked && (
                                      <Badge variant="secondary" className="text-xs px-2 py-0">
                                        {student.seats_booked} seat{student.seats_booked !== 1 ? 's' : ''}
                                      </Badge>
                                    )}
                                  </div>
                                  {student.phone && (
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground ml-6 mb-2">
                                      <Phone className="w-3 h-3" />
                                      <span>{student.phone}</span>
                                    </div>
                                  )}
                                  <div className="space-y-1.5 ml-6">
                                    <div className="flex items-start gap-2">
                                      <div className="p-1 bg-green-100 rounded border border-green-300 mt-0.5">
                                        <MapPin className="w-3 h-3 text-green-700" />
                                      </div>
                                      <div className="flex-1">
                                        <p className="text-xs text-muted-foreground">Pickup</p>
                                        <p className="text-xs font-medium text-foreground">{student.pickup_location || ride.route_from}</p>
                                      </div>
                                    </div>
                                    <div className="flex items-start gap-2">
                                      <div className="p-1 bg-red-100 rounded border border-red-300 mt-0.5">
                                        <Navigation className="w-3 h-3 text-red-700" />
                                      </div>
                                      <div className="flex-1">
                                        <p className="text-xs text-muted-foreground">Dropoff</p>
                                        <p className="text-xs font-medium text-foreground">{student.dropoff_location || ride.route_to}</p>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* When */}
                          {(ride.departure_time || ride.created_at) && (
                            <div className="flex items-start gap-2">
                              <div className="p-1.5 bg-blue-100 rounded border border-blue-300 mt-0.5">
                                <Clock className="w-4 h-4 text-blue-700" />
                              </div>
                              <div className="flex-1">
                                <p className="text-xs text-muted-foreground mb-0.5">WHEN</p>
                                <p className="text-sm font-medium text-foreground">
                                  {ride.departure_time
                                    ? new Date(ride.departure_time).toLocaleString('en-IN', {
                                      weekday: 'short',
                                      day: '2-digit',
                                      month: 'short',
                                      year: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })
                                    : new Date(ride.created_at).toLocaleString('en-IN', {
                                      weekday: 'short',
                                      day: '2-digit',
                                      month: 'short',
                                      year: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })}
                                </p>
                              </div>
                            </div>
                          )}

                          {/* Price */}
                          <div className="flex items-start gap-2">
                            <div className="p-1.5 bg-green-100 rounded border border-green-300 mt-0.5">
                              <IndianRupee className="w-4 h-4 text-green-700" />
                            </div>
                            <div className="flex-1">
                              <p className="text-xs text-muted-foreground mb-0.5">PRICE</p>
                              <p className="text-sm font-medium text-foreground">
                                ₹{ride.price_per_seat?.toFixed(2) || ride.price?.toFixed(2) || '0.00'} per seat
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Stats Details Dialog */}
      <Dialog open={selectedStat !== null} onOpenChange={(open) => {
        if (!open) {
          setSelectedStat(null);
          setStatDetails([]);
        }
      }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedStat === 'from' && `Rides from ${driverStats?.most_frequent_from?.location || 'Location'}`}
              {selectedStat === 'to' && `Rides to ${driverStats?.most_frequent_to?.location || 'Location'}`}
              {selectedStat === 'student' && `Rides with ${driverStats?.most_frequent_student?.name || 'Student'}`}
            </DialogTitle>
            <DialogDescription>
              {selectedStat === 'from' && `${driverStats?.most_frequent_from?.count || 0} total rides`}
              {selectedStat === 'to' && `${driverStats?.most_frequent_to?.count || 0} total rides`}
              {selectedStat === 'student' && `${driverStats?.most_frequent_student?.count || 0} total rides`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            {loadingDetails ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                <p className="text-muted-foreground">Loading details...</p>
              </div>
            ) : statDetails.length === 0 ? (
              <Card className="border-0 shadow-md">
                <CardContent className="p-6 text-center">
                  <Car className="w-12 h-12 text-muted-foreground/50 mx-auto mb-3" />
                  <p className="text-muted-foreground">No rides found</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {statDetails.map((ride: any, idx: number) => (
                  <Card key={ride.id || idx} className="border-2 border-border shadow-lg">
                    <CardContent className="p-6">
                      <Badge
                        variant={ride.type === 'shared' ? 'secondary' : 'default'}
                        className="text-sm px-3 py-1 mb-4"
                      >
                        {ride.type === 'shared' ? (
                          <>
                            <Users className="w-4 h-4 mr-1" />
                            Shared
                          </>
                        ) : (
                          <>
                            <User className="w-4 h-4 mr-1" />
                            Solo
                          </>
                        )}
                      </Badge>
                      <div className="space-y-3">
                        <div className="flex items-start gap-2">
                          <div className="p-1.5 bg-green-100 rounded border border-green-300 mt-0.5">
                            <MapPin className="w-4 h-4 text-green-700" />
                          </div>
                          <div className="flex-1">
                            <p className="text-xs text-muted-foreground mb-0.5">FROM</p>
                            <p className="text-sm font-medium text-foreground">{ride.pickup_location || ride.route_from}</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <div className="p-1.5 bg-red-100 rounded border border-red-300 mt-0.5">
                            <Navigation className="w-4 h-4 text-red-700" />
                          </div>
                          <div className="flex-1">
                            <p className="text-xs text-muted-foreground mb-0.5">TO</p>
                            <p className="text-sm font-medium text-foreground">{ride.drop_location || ride.route_to}</p>
                          </div>
                        </div>
                        {ride.completed_at && (
                          <div className="flex items-start gap-2">
                            <div className="p-1.5 bg-blue-100 rounded border border-blue-300 mt-0.5">
                              <Clock className="w-4 h-4 text-blue-700" />
                            </div>
                            <div className="flex-1">
                              <p className="text-xs text-muted-foreground mb-0.5">COMPLETED</p>
                              <p className="text-sm font-medium text-foreground">
                                {new Date(ride.completed_at).toLocaleString('en-IN', {
                                  weekday: 'short',
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </p>
                            </div>
                          </div>
                        )}
                        <div className="flex items-start gap-2">
                          <div className="p-1.5 bg-green-100 rounded border border-green-300 mt-0.5">
                            <IndianRupee className="w-4 h-4 text-green-700" />
                          </div>
                          <div className="flex-1">
                            <p className="text-xs text-muted-foreground mb-0.5">PRICE</p>
                            <p className="text-sm font-medium text-foreground">
                              ₹{ride.price?.toFixed(2) || ride.price_per_seat?.toFixed(2) || '0.00'}
                              {ride.type === 'shared' && ' per seat'}
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Accepted Rides Section */}
      <div className="space-y-3 sm:space-y-4">
        {loading ? (
          <div className="text-center py-4 sm:py-6">
            <div className="animate-spin rounded-full h-6 w-6 sm:h-8 sm:w-8 border-b-2 border-primary mx-auto mb-2"></div>
            <p className="text-sm text-muted-foreground">Loading bookings...</p>
          </div>
        ) : !isOnline ? (
          <Card className="border-0 shadow-md">
            <CardContent className="p-3 sm:p-4 text-center">
              <Navigation className="w-8 h-8 sm:w-10 sm:h-10 text-muted-foreground/50 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Go online to see booking requests</p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Active Ride - Compact */}
            {bookings.filter(b => ['accepted', 'on_the_way', 'in_progress'].includes(b.status)).length > 0 && (
              <div className="space-y-2 mt-2">
                <div className="flex items-center gap-2">
                  <Badge className="bg-[#10B981] text-white border-0 font-semibold px-2 py-1 rounded-md text-xs">
                    Active Ride
                  </Badge>
                  <h3 className="text-sm font-semibold text-foreground">Current Ride</h3>
                </div>
                <div className="space-y-2">
                  {bookings
                    .filter(b => ['accepted', 'on_the_way', 'in_progress'].includes(b.status))
                    .map((booking) => (
                      <Card key={booking.id} className="border border-[#E5E7EB] shadow-[0_1px_4px_rgba(15,23,42,0.06)] bg-white rounded-[10px]">
                        <CardContent className="p-3">
                          {/* Header: Type Badge (Solo/Shared) and Status */}
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-1.5">
                              <Badge
                                variant={booking.type === 'sharing' ? 'secondary' : 'default'}
                                className="text-[10px] px-1.5 py-0.5 rounded-md"
                              >
                                {booking.type === 'sharing' ? (
                                  <>
                                    <Users className="w-3 h-3 mr-0.5" />
                                    Shared
                                  </>
                                ) : (
                                  <>
                                    <User className="w-3 h-3 mr-0.5" />
                                    Solo
                                  </>
                                )}
                              </Badge>
                              <Badge
                                variant={
                                  booking.status === 'pending' || booking.status === 'requested' ? 'outline' :
                                    booking.status === 'accepted' ? 'default' :
                                      booking.status === 'on_the_way' ? 'secondary' :
                                        'default'
                                }
                                className="text-[10px] px-1.5 py-0.5 rounded-md"
                              >
                                {booking.status === 'on_the_way' ? 'Arrived' : booking.status}
                              </Badge>
                            </div>
                            <span className="text-[10px] text-muted-foreground">
                              {new Date(booking.created_at).toLocaleTimeString('en-IN', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </div>

                          <div className="space-y-1.5">

                            {/* Compact Student Info - Inline */}
                            <div className="flex items-center gap-1.5 text-xs flex-wrap">
                              <User className="w-3 h-3 text-primary flex-shrink-0" />
                              <span className="font-semibold">{booking.student_name}</span>
                              <span className="text-muted-foreground">•</span>
                              <Phone className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                              <span className="text-muted-foreground">{booking.student_phone || 'Not available'}</span>
                              {booking.type === 'sharing' && booking.sharing_details ? (
                                <>
                                  <span className="text-muted-foreground">•</span>
                                  <Users className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                                  <span className="text-muted-foreground font-semibold">
                                    {booking.sharing_details.total_passengers} pax
                                  </span>
                                </>
                              ) : (
                                <>
                                  <span className="text-muted-foreground">•</span>
                                  <Users className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                                  <span className="text-muted-foreground font-semibold">1 pax</span>
                                </>
                              )}
                            </div>

                            {/* Compact Route Info - Inline */}
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1.5 text-xs">
                                <MapPin className="w-3 h-3 text-green-600 flex-shrink-0" />
                                <span className="text-[10px] text-green-700 font-medium">FROM:</span>
                                <span className="text-foreground flex-1 truncate text-xs">{booking.pickup_location}</span>
                                {(booking.pickup_lat && booking.pickup_lng) && (
                                  <a
                                    href={`https://www.google.com/maps/search/?api=1&query=${booking.pickup_lat},${booking.pickup_lng}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:text-blue-800 flex-shrink-0"
                                  >
                                    <Navigation className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 text-xs">
                                <Navigation className="w-3 h-3 text-red-600 flex-shrink-0" />
                                <span className="text-[10px] text-red-700 font-medium">TO:</span>
                                <span className="text-foreground flex-1 truncate text-xs">{booking.drop_location}</span>
                                {(booking.drop_lat && booking.drop_lng) && (
                                  <a
                                    href={`https://www.google.com/maps/search/?api=1&query=${booking.drop_lat},${booking.drop_lng}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:text-blue-800 flex-shrink-0"
                                  >
                                    <Navigation className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            </div>

                            {/* Compact When/Time - Inline */}
                            <div className="flex items-center gap-1.5 text-xs">
                              <Clock className="w-3 h-3 text-blue-600 flex-shrink-0" />
                              <span className="text-[10px] text-blue-700 font-medium">WHEN:</span>
                              <span className="text-foreground text-xs">
                                {(booking.type === 'solo' && booking.scheduled_time) ||
                                  (booking.type === 'sharing' && booking.sharing_details?.departure_time) ? (
                                  new Date(
                                    booking.scheduled_time || booking.sharing_details?.departure_time || ''
                                  ).toLocaleString('en-IN', {
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })
                                ) : (
                                  'Instant'
                                )}
                              </span>
                            </div>

                            {/* Shared Ride: All Students - Compact */}
                            {booking.type === 'sharing' && booking.sharing_details && (
                              <div className="p-2 bg-blue-50 border border-blue-200 rounded-md">
                                <div className="flex items-center gap-1.5 mb-1">
                                  <Users className="w-3 h-3 text-blue-600 flex-shrink-0" />
                                  <span className="text-xs font-semibold text-blue-800">
                                    {booking.sharing_details.total_passengers} Passenger{booking.sharing_details.total_passengers !== 1 ? 's' : ''}
                                  </span>
                                  {booking.sharing_details.available_seats !== undefined && booking.sharing_details.available_seats > 0 && (
                                    <span className="text-[10px] text-muted-foreground">
                                      ({booking.sharing_details.available_seats} left)
                                    </span>
                                  )}
                                </div>

                                {/* Show all students - compact list */}
                                {booking.sharing_details.all_students && booking.sharing_details.all_students.length > 0 && (
                                  <div className="space-y-1 mt-1">
                                    {booking.sharing_details.all_students.map((student, idx) => (
                                      <div key={idx} className="p-1.5 bg-white rounded border border-blue-100">
                                        <div className="flex items-center gap-1.5 mb-0.5">
                                          <User className="w-3 h-3 text-blue-600 flex-shrink-0" />
                                          <span className="font-medium text-xs">{student.name}</span>
                                          {student.seats_booked && student.seats_booked > 1 && (
                                            <Badge variant="secondary" className="text-[10px] px-1 py-0 h-4">
                                              {student.seats_booked}
                                            </Badge>
                                          )}
                                          {student.phone && (
                                            <>
                                              <span className="text-muted-foreground">•</span>
                                              <Phone className="w-2.5 h-2.5 text-muted-foreground flex-shrink-0" />
                                              <span className="text-[10px] text-muted-foreground">{student.phone}</span>
                                            </>
                                          )}
                                        </div>
                                        <div className="flex items-center gap-1 text-[10px] text-muted-foreground ml-4">
                                          {student.pickup_location && (
                                            <>
                                              <MapPin className="w-2.5 h-2.5 text-green-600 flex-shrink-0" />
                                              <span className="truncate">{student.pickup_location}</span>
                                            </>
                                          )}
                                          {student.dropoff_location && (
                                            <>
                                              <span className="mx-1">→</span>
                                              <Navigation className="w-2.5 h-2.5 text-red-600 flex-shrink-0" />
                                              <span className="truncate">{student.dropoff_location}</span>
                                            </>
                                          )}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Price - Compact */}
                            <div className="flex items-center gap-1.5 p-1.5 bg-green-50 border border-green-200 rounded-md">
                              <IndianRupee className="w-3.5 h-3.5 text-green-600 flex-shrink-0" />
                              <div>
                                <p className="text-[10px] text-green-700 font-medium">PRICE</p>
                                <p className="text-sm font-bold text-foreground">
                                  ₹{booking.price.toFixed(2)}
                                  {booking.type === 'sharing' && ' /seat'}
                                </p>
                              </div>
                            </div>

                            {/* Progressive Action Buttons - Compact */}
                            <div className="pt-2 mt-2 border-t border-[#E5E7EB]">
                              {booking.status === 'accepted' && (
                                <Button
                                  onClick={() => markAsArrived(booking.id, booking.type)}
                                  className="w-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold py-2.5 text-sm rounded-md"
                                >
                                  <Flag className="w-4 h-4 mr-2" />
                                  Mark as Arrived
                                </Button>
                              )}

                              {booking.status === 'on_the_way' && (
                                <Button
                                  onClick={() => startRide(booking.id, booking.type)}
                                  className="w-full bg-[#10B981] hover:bg-[#059669] text-white font-semibold py-2.5 text-sm rounded-md"
                                >
                                  <Play className="w-4 h-4 mr-2" />
                                  Start Ride
                                </Button>
                              )}

                              {booking.status === 'in_progress' && (
                                <Button
                                  onClick={() => completeRide(booking.id)}
                                  className="w-full bg-[#F37A24] hover:bg-[#E06A1A] text-white font-semibold py-2.5 text-sm rounded-md"
                                >
                                  <CheckCircle2 className="w-4 h-4 mr-2" />
                                  End Ride
                                </Button>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                </div>
              </div>
            )}

            {/* Incoming Bookings - Compact */}
            {bookings.filter(b => ['pending', 'requested'].includes(b.status)).length > 0 && (
              <div className="space-y-2 mt-2">
                <div className="flex items-center gap-2">
                  <Badge className="bg-[#F59E0B] text-white border-0 font-semibold px-2 py-1 rounded-md text-xs">
                    New
                  </Badge>
                  <h3 className="text-sm font-semibold text-foreground">Incoming Bookings</h3>
                </div>
                <div className="space-y-2">
                  {bookings
                    .filter(b => ['pending', 'requested'].includes(b.status))
                    .map((booking) => (
                      <Card key={booking.id} className="border border-[#E5E7EB] shadow-[0_1px_4px_rgba(15,23,42,0.06)] bg-white rounded-[10px] hover:shadow-[0_2px_8px_rgba(15,23,42,0.12)] transition-all">
                        <CardContent className="p-3">
                          {/* Header: Type Badge and Status */}
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-1.5">
                              <Badge
                                variant={booking.type === 'sharing' ? 'secondary' : 'default'}
                                className="text-[10px] px-1.5 py-0.5 rounded-md"
                              >
                                {booking.type === 'sharing' ? (
                                  <>
                                    <Users className="w-3 h-3 mr-0.5" />
                                    Shared
                                  </>
                                ) : (
                                  <>
                                    <User className="w-3 h-3 mr-0.5" />
                                    Solo
                                  </>
                                )}
                              </Badge>
                              <Badge className="bg-[#F59E0B] text-white border-0 text-[10px] px-1.5 py-0.5 rounded-md">
                                Pending
                              </Badge>
                            </div>
                            <span className="text-[10px] text-muted-foreground">
                              {new Date(booking.created_at).toLocaleTimeString('en-IN', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </div>

                          <div className="space-y-1.5">
                            {/* Compact Student Info - Inline */}
                            <div className="flex items-center gap-1.5 text-xs flex-wrap">
                              <User className="w-3 h-3 text-primary flex-shrink-0" />
                              <span className="font-semibold">{booking.student_name}</span>
                              {booking.student_phone && (
                                <>
                                  <span className="text-muted-foreground">•</span>
                                  <Phone className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                                  <span className="text-muted-foreground">{booking.student_phone}</span>
                                </>
                              )}
                              {booking.type === 'sharing' && booking.sharing_details && (
                                <>
                                  <span className="text-muted-foreground">•</span>
                                  <Users className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                                  <span className="text-muted-foreground">
                                    {booking.sharing_details.total_passengers} pax
                                  </span>
                                </>
                              )}
                            </div>

                            {/* Compact Route Info - Inline */}
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1.5 text-xs">
                                <MapPin className="w-3 h-3 text-green-600 flex-shrink-0" />
                                <span className="text-[10px] text-green-700 font-medium">FROM:</span>
                                <span className="text-foreground flex-1 truncate text-xs">{booking.pickup_location}</span>
                                {(booking.pickup_lat && booking.pickup_lng) && (
                                  <a
                                    href={`https://www.google.com/maps/search/?api=1&query=${booking.pickup_lat},${booking.pickup_lng}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:text-blue-800 flex-shrink-0"
                                  >
                                    <Navigation className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 text-xs">
                                <Navigation className="w-3 h-3 text-red-600 flex-shrink-0" />
                                <span className="text-[10px] text-red-700 font-medium">TO:</span>
                                <span className="text-foreground flex-1 truncate text-xs">{booking.drop_location}</span>
                                {(booking.drop_lat && booking.drop_lng) && (
                                  <a
                                    href={`https://www.google.com/maps/search/?api=1&query=${booking.drop_lat},${booking.drop_lng}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:text-blue-800 flex-shrink-0"
                                  >
                                    <Navigation className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            </div>

                            {/* Compact When/Time - Inline */}
                            <div className="flex items-center gap-1.5 text-xs">
                              <Clock className="w-3 h-3 text-blue-600 flex-shrink-0" />
                              <span className="text-[10px] text-blue-700 font-medium">WHEN:</span>
                              <span className="text-foreground text-xs">
                                {(booking.type === 'solo' && booking.scheduled_time) ||
                                  (booking.type === 'sharing' && booking.sharing_details?.departure_time) ? (
                                  new Date(
                                    booking.scheduled_time || booking.sharing_details?.departure_time || ''
                                  ).toLocaleString('en-IN', {
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })
                                ) : (
                                  'Instant'
                                )}
                              </span>
                            </div>

                            {/* Compact Price - Inline */}
                            <div className="flex items-center gap-1.5 text-xs">
                              <IndianRupee className="w-3 h-3 text-green-600 flex-shrink-0" />
                              <span className="text-[10px] text-green-700 font-medium">PRICE:</span>
                              <span className="text-sm font-bold text-foreground">
                                ₹{booking.price.toFixed(2)}
                                {booking.type === 'sharing' && ' /seat'}
                              </span>
                            </div>

                            {/* Shared Ride: All Students - Compact */}
                            {booking.type === 'sharing' && booking.sharing_details && booking.sharing_details.all_students && booking.sharing_details.all_students.length > 0 && (
                              <div className="pt-1.5 border-t border-border">
                                <div className="flex items-center gap-1.5 mb-1">
                                  <Users className="w-3 h-3 text-blue-600 flex-shrink-0" />
                                  <span className="text-xs font-semibold text-blue-800">
                                    {booking.sharing_details.total_passengers} Passenger{booking.sharing_details.total_passengers !== 1 ? 's' : ''}
                                    {booking.sharing_details.available_seats !== undefined && booking.sharing_details.available_seats > 0 && (
                                      <span className="text-muted-foreground font-normal ml-1">
                                        ({booking.sharing_details.available_seats} left)
                                      </span>
                                    )}
                                  </span>
                                </div>
                                <div className="space-y-1 pl-4">
                                  {booking.sharing_details.all_students.map((student, idx) => (
                                    <div key={idx} className="text-xs space-y-0.5">
                                      <div className="flex items-center gap-1.5">
                                        <User className="w-2.5 h-2.5 text-blue-600 flex-shrink-0" />
                                        <span className="font-medium">{student.name || 'User'}</span>
                                        {student.seats_booked && student.seats_booked > 1 && (
                                          <Badge variant="secondary" className="text-[10px] px-1 py-0 h-3.5">
                                            {student.seats_booked}
                                          </Badge>
                                        )}
                                        {student.phone && (
                                          <>
                                            <span className="text-muted-foreground">•</span>
                                            <Phone className="w-2.5 h-2.5 text-muted-foreground flex-shrink-0" />
                                            <span className="text-muted-foreground text-[10px]">{student.phone}</span>
                                          </>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-1 text-muted-foreground ml-3">
                                        {student.pickup_location && (
                                          <>
                                            <MapPin className="w-2.5 h-2.5 text-green-600 flex-shrink-0" />
                                            <span className="truncate text-[10px]">{student.pickup_location}</span>
                                          </>
                                        )}
                                        {student.dropoff_location && (
                                          <>
                                            <span className="mx-1">→</span>
                                            <Navigation className="w-2.5 h-2.5 text-red-600 flex-shrink-0" />
                                            <span className="truncate text-[10px]">{student.dropoff_location}</span>
                                          </>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Action Buttons - Compact */}
                            <div className="pt-2 mt-2 border-t border-[#E5E7EB]">
                              <div className="flex gap-2">
                                <Button
                                  onClick={() => handleBookingAction(booking.id, 'accept', booking.type)}
                                  className="flex-1 bg-[#10B981] hover:bg-[#059669] text-white font-semibold py-2 text-sm rounded-md"
                                >
                                  <CheckCircle className="w-4 h-4 mr-1.5" />
                                  Accept
                                </Button>
                                <Button
                                  variant="outline"
                                  onClick={() => handleBookingAction(booking.id, 'reject', booking.type)}
                                  className="flex-1 border-2 border-[#EF4444] text-[#EF4444] hover:bg-[#EF4444]/10 font-semibold py-2 text-sm rounded-md"
                                >
                                  <XCircle className="w-4 h-4 mr-1.5" />
                                  Reject
                                </Button>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                </div>
              </div>
            )}

            {/* Show message if no bookings at all */}
            {bookings.length === 0 && (
              <Card className="border-0 shadow-md">
                <CardContent className="p-3 sm:p-4 text-center">
                  <Car className="w-8 h-8 sm:w-10 sm:h-10 text-muted-foreground/50 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No pending bookings</p>
                  <p className="text-xs text-muted-foreground/70">New bookings will appear here when students request rides</p>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default DriverDashboard;
