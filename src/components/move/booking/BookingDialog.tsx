import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { moveDb as supabase } from '@/lib/moveSupabase';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { CalendarIcon, Clock, MapPin, Users, IndianRupee, Loader2, Car, ArrowRight, Bike } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { calculateDistance, calculatePrice } from '@/utils/distanceCalculator';
import { AutoIcon, SedanIcon, SUVIcon, MiniIcon, BikeIcon as CustomBikeIcon } from './VehicleIcons';
import {
  bookSoloRideAtomically,
  bookSharedRideSeatAtomically,
  checkRentalAvailability
} from '@/utils/atomicBooking';
import GooglePlacesInput from './GooglePlacesInput';

type BookingType = 'solo_cab' | 'shared_ride' | 'rental';

interface BookingDialogProps {
  isOpen: boolean;
  onClose: () => void;
  bookingType: BookingType;
  driverId?: string;
  vehicleId?: string;
  sharedRideId?: string;
  sharedRideAvailableSeats?: number; // Available seats when joining existing shared ride
  basePrice?: number;
  pricePerKm?: number; // Driver's price per km for distance-based calculation
  baseFare?: number; // Driver's base fare (fixed amount)
  isInstant?: boolean; // If true, hide scheduling (instant ride like Uber)
  prefillPickup?: string; // Pre-fill pickup location from main dashboard
  prefillDropoff?: string; // Pre-fill dropoff location from main dashboard
  prefillPickupLat?: number; // Pre-fill pickup latitude
  prefillPickupLng?: number; // Pre-fill pickup longitude
  prefillDropoffLat?: number; // Pre-fill dropoff latitude
  prefillDropoffLng?: number; // Pre-fill dropoff longitude
  onSuccess: () => void;
}

const BookingDialog: React.FC<BookingDialogProps> = ({
  isOpen,
  onClose,
  bookingType,
  driverId,
  vehicleId,
  sharedRideId,
  sharedRideAvailableSeats,
  basePrice = 0,
  pricePerKm,
  baseFare = 0,
  isInstant = false, // Default to false (show scheduling)
  prefillPickup,
  prefillDropoff,
  prefillPickupLat,
  prefillPickupLng,
  prefillDropoffLat,
  prefillDropoffLng,
  onSuccess,
}) => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [vehicleDetails, setVehicleDetails] = useState<{
    vehicle_type: string;
    model: string;
    hourly_rate: number;
    daily_rate: number;
  } | null>(null);

  // Unified flow state
  const [selectedDriverId, setSelectedDriverId] = useState<string | undefined>(driverId);
  const [availableDrivers, setAvailableDrivers] = useState<Array<{
    user_id: string;
    name: string;
    vehicle_type: string;
    vehicle_model: string;
    vehicle_number: string;
    rating: number;
    price_per_km: number;
    base_fare?: number;
    distance_km?: number;
    shared_ride_seats?: number;
  }>>([]);
  const [showDriverSelection, setShowDriverSelection] = useState(false);
  const [bookingMode, setBookingMode] = useState<'instant' | 'scheduled'>(
    isInstant ? 'instant' : 'scheduled'
  );

  // Update bookingMode when isInstant prop changes
  useEffect(() => {
    setBookingMode(isInstant ? 'instant' : 'scheduled');
  }, [isInstant]);

  // Form state
  const [formData, setFormData] = useState({
    pickupLocation: '',
    dropoffLocation: '',
    pickupLat: undefined as number | undefined,
    pickupLng: undefined as number | undefined,
    dropoffLat: undefined as number | undefined,
    dropoffLng: undefined as number | undefined,
    scheduledDate: undefined as Date | undefined,
    scheduledTime: '',
    passengerCount: 1,
    rentalType: 'hourly' as 'hourly' | 'daily',
    rentalDuration: 1,
    notes: '',
  });

  // Pricing state - Initialize to 0 for solo/shared rides (only show price after driver selection)
  const [calculatedPrice, setCalculatedPrice] = useState(bookingType === 'rental' ? basePrice : 0);
  const [distance, setDistance] = useState(0);

  // Fetch vehicle details when vehicleId is provided
  useEffect(() => {
    const fetchVehicleDetails = async () => {
      if (bookingType === 'rental' && vehicleId) {
        const { data, error } = await supabase
          .from('rental_vehicles')
          .select('vehicle_type, model, hourly_rate, daily_rate')
          .eq('id', vehicleId)
          .single();

        if (error) {
          console.error('Error fetching vehicle details:', error);
          toast.error('Failed to load vehicle details');
        } else if (data) {
          setVehicleDetails(data);
          // Set base price based on rental type
          const price = formData.rentalType === 'daily' ? data.daily_rate : data.hourly_rate;
          setCalculatedPrice(price * formData.rentalDuration);
        }
      }
    };

    if (isOpen && bookingType === 'rental' && vehicleId) {
      fetchVehicleDetails();
    }
  }, [isOpen, bookingType, vehicleId, formData.rentalType, formData.rentalDuration]);

  // Initialize selected driver from props
  useEffect(() => {
    if (driverId) {
      setSelectedDriverId(driverId);
      setShowDriverSelection(false);
    } else if (isInstant && bookingType === 'solo_cab') {
      // For instant rides without driver, show driver selection after locations entered
      setShowDriverSelection(false);
    }
    setBookingMode(isInstant ? 'instant' : 'scheduled');
  }, [driverId, isInstant, bookingType]);

  // Fetch available drivers when locations are entered and driver not selected
  // FIX: Wait for formData to be set (not prefill props directly)
  // This ensures locations are properly initialized before fetching
  useEffect(() => {
    const fetchAvailableDrivers = async () => {
      // Show driver selection when both locations are set in formData
      // For BOTH solo_cab AND shared_ride
      if (
        !selectedDriverId &&
        (bookingType === 'solo_cab' || bookingType === 'shared_ride') &&
        formData.pickupLocation &&
        formData.dropoffLocation
      ) {
        try {
          console.log('🔍 BookingDialog: Fetching available drivers...');

          // Fetch all online drivers (same logic as StudentDashboard)
          // First, get all online drivers
          const { data: driversData, error: driversError } = await supabase
            .from('driver_profiles')
            .select(`
              user_id,
              vehicle_type,
              vehicle_model,
              vehicle_number,
              rating,
              price_per_km,
              base_fare,
              current_latitude,
              current_longitude,
              is_online,
              current_vehicle_state,
              current_ride_id,
              current_ride_type,
              accepting_rides,
              shared_ride_seats
            `)
            .eq('is_online', true)
            .eq('accepting_rides', true);

          if (driversError) {
            console.error('Error fetching drivers:', driversError);
            setAvailableDrivers([]);
            setShowDriverSelection(false);
            return;
          }

          console.log('✅ Found all online drivers:', driversData?.length || 0);

          // CRITICAL: Apply same visibility filtering logic as StudentDashboard
          // 1. Get locked drivers from vehicle_state
          const driverIds = driversData?.map(d => d.user_id) || [];
          const lockedDriverIds = new Set(
            driversData
              ?.filter(ds => {
                const isLocked = ds.current_vehicle_state &&
                  ds.current_vehicle_state !== 'available' &&
                  ds.current_vehicle_state !== null &&
                  ds.current_ride_id;
                return isLocked;
              })
              .map(ds => ds.user_id) || []
          );

          // 2. Get active rides to check for busy drivers
          const { data: activeRides } = await supabase
            .from('on_demand_cabs')
            .select('driver_id, status, scheduled_time')
            .in('driver_id', driverIds)
            .in('status', ['accepted', 'on_the_way', 'in_progress']);

          const { data: activeSharedRides } = await supabase
            .from('cab_rides')
            .select('driver_id, status')
            .in('driver_id', driverIds)
            .in('status', ['accepted', 'on_the_way', 'in_progress']);

          // 3. Build busy driver IDs (same logic as StudentDashboard)
          // CRITICAL: For instant ride booking, only block drivers with:
          // - Instant rides (no scheduled_time) that are accepted/on_the_way/in_progress
          // - Scheduled rides that have already started (scheduled_time <= now)
          // - Any ride with status 'on_the_way' or 'in_progress'
          const now = new Date();
          const busyDriverIdsFromRides = new Set([
            ...(activeRides
              ?.filter(r => {
                // Always hide if in_progress or on_the_way (regardless of scheduled_time)
                if (r.status === 'in_progress' || r.status === 'on_the_way') {
                  return true;
                }
                // For instant rides (no scheduled_time): Hide immediately when accepted
                if (!r.scheduled_time && r.status === 'accepted') {
                  return true;
                }
                // For scheduled rides: Only hide if they have already started
                // (scheduled_time is in the past)
                if (r.scheduled_time && r.status === 'accepted') {
                  const scheduledTime = new Date(r.scheduled_time);
                  return scheduledTime <= now;
                }
                // For scheduled rides in the future: Don't hide (driver can take instant rides)
                return false;
              })
              .map(r => r.driver_id) || []),
            ...(activeSharedRides
              ?.filter(r => {
                // Always hide if in_progress or on_the_way
                if (r.status === 'in_progress' || r.status === 'on_the_way') {
                  return true;
                }
                // For shared rides: Show until driver clicks "Arrived"
                return false;
              })
              .map(r => r.driver_id) || [])
          ]);

          // Combine locked + busy drivers
          const busyDriverIds = new Set([
            ...Array.from(lockedDriverIds),
            ...Array.from(busyDriverIdsFromRides)
          ]);

          console.log('🚫 BookingDialog: Filtering out busy drivers:', busyDriverIds.size);

          // Filter out busy drivers
          const availableDriversData = driversData?.filter(driver => {
            // Skip if driver is busy
            if (busyDriverIds.has(driver.user_id)) {
              return false;
            }
            // Skip if no pricing
            if (!driver.price_per_km || driver.price_per_km <= 0) {
              return false;
            }
            return true;
          }) || [];

          if (driversError) {
            console.error('Error fetching drivers:', driversError);
            setAvailableDrivers([]);
            setShowDriverSelection(false);
            return;
          }

          console.log('✅ Available drivers after filtering:', availableDriversData.length);

          if (availableDriversData.length === 0) {
            setAvailableDrivers([]);
            setShowDriverSelection(false);
            return;
          }

          // Fetch driver names
          const availableDriverIds = availableDriversData.map(d => d.user_id);
          const { data: profilesData } = await supabase
            .from('profiles')
            .select('user_id, name')
            .in('user_id', availableDriverIds);

          // Calculate distance and format drivers
          const formattedDrivers = availableDriversData.map(driver => {
            const profile = profilesData?.find(p => p.user_id === driver.user_id);
            let distance_km: number | undefined = undefined;

            // Calculate distance if we have coordinates for both pickup and driver
            if (driver.current_latitude && driver.current_longitude && formData.pickupLat && formData.pickupLng) {
              // Haversine distance calculation
              const R = 6371;
              const dLat = (formData.pickupLat - driver.current_latitude) * Math.PI / 180;
              const dLon = (formData.pickupLng - driver.current_longitude) * Math.PI / 180;
              const a =
                Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(driver.current_latitude * Math.PI / 180) * Math.cos(formData.pickupLat * Math.PI / 180) *
                Math.sin(dLon / 2) * Math.sin(dLon / 2);
              const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
              distance_km = R * c;
            }

            // Determine vehicle capacity if shared_ride_seats not set
            let vehicleCapacity = driver.shared_ride_seats || 4; // Default fallback
            if (!driver.shared_ride_seats && driver.vehicle_type) {
              const vehicleType = driver.vehicle_type.toLowerCase();
              if (vehicleType.includes('suv')) {
                vehicleCapacity = 5; // SUV typically has 5 seats
              } else if (vehicleType.includes('auto') || vehicleType.includes('rickshaw')) {
                vehicleCapacity = 3; // Auto typically has 3 seats
              } else if (vehicleType.includes('car') || vehicleType.includes('sedan')) {
                vehicleCapacity = 4; // Car/Sedan typically has 4 seats
              }
            }

            return {
              user_id: driver.user_id,
              name: profile?.name || 'Driver',
              vehicle_type: driver.vehicle_type,
              vehicle_model: driver.vehicle_model,
              vehicle_number: driver.vehicle_number,
              rating: driver.rating,
              price_per_km: driver.price_per_km || 15,
              base_fare: driver.base_fare,
              distance_km,
              shared_ride_seats: vehicleCapacity
            };
          })
            // Don't filter out drivers without distance - show all available drivers
            .sort((a, b) => {
              // Sort by distance if available, otherwise by rating
              if (a.distance_km !== undefined && b.distance_km !== undefined) {
                return a.distance_km - b.distance_km;
              }
              if (a.distance_km !== undefined) return -1;
              if (b.distance_km !== undefined) return 1;
              return (b.rating || 0) - (a.rating || 0); // Higher rating first
            });

          console.log('✅ Formatted drivers:', formattedDrivers.length);
          setAvailableDrivers(formattedDrivers);
          setShowDriverSelection(formattedDrivers.length > 0);
        } catch (error) {
          console.error('Error fetching available drivers:', error);
          setAvailableDrivers([]);
          setShowDriverSelection(false);
        }
      } else if (selectedDriverId) {
        // Hide driver selection if a driver is already selected
        setShowDriverSelection(false);
      }
    };

    fetchAvailableDrivers();
  }, [formData.pickupLat, formData.pickupLng, formData.pickupLocation, formData.dropoffLocation, selectedDriverId, bookingType]);

  // Pre-fill locations: Use provided prefill values, or default campus routes
  useEffect(() => {
    if (bookingType === 'solo_cab' || bookingType === 'shared_ride') {
      setFormData(prev => ({
        ...prev,
        pickupLocation: prefillPickup || prev.pickupLocation || 'Manipal University Jaipur',
        dropoffLocation: prefillDropoff || prev.dropoffLocation || 'Jaipur City Center',
        pickupLat: prefillPickupLat || prev.pickupLat,
        pickupLng: prefillPickupLng || prev.pickupLng,
        dropoffLat: prefillDropoffLat || prev.dropoffLat,
        dropoffLng: prefillDropoffLng || prev.dropoffLng,
      }));
    }
  }, [bookingType, prefillPickup, prefillDropoff, prefillPickupLat, prefillPickupLng, prefillDropoffLat, prefillDropoffLng]);

  // Calculate distance using Google Maps Distance Matrix API or fallback
  const calculateDistanceWithGoogle = async (
    origin: string,
    destination: string,
    originLat?: number,
    originLng?: number,
    destLat?: number,
    destLng?: number
  ): Promise<number> => {
    // If we have coordinates, use Google Maps Distance Matrix API
    if (originLat && originLng && destLat && destLng) {
      const { calculateDistanceWithGoogleMaps } = await import('@/utils/googleMaps');
      const result = await calculateDistanceWithGoogleMaps(originLat, originLng, destLat, destLng);
      if (result.error) {
        console.warn('Google Maps distance calculation:', result.error);
      }
      return result.distance;
    }

    // Fallback to our distance calculator
    return await calculateDistance(
      { address: origin, lat: originLat, lng: originLng },
      { address: destination, lat: destLat, lng: destLng }
    );
  };

  // Calculate distance and price when locations change (for solo/shared rides with pricePerKm)
  useEffect(() => {
    const calculateDistanceAndPrice = async () => {
      // Only calculate distance for solo/shared rides when locations are provided
      if ((bookingType === 'solo_cab' || bookingType === 'shared_ride') && formData.pickupLocation && formData.dropoffLocation) {
        try {
          const distanceKm = await calculateDistanceWithGoogle(
            formData.pickupLocation,
            formData.dropoffLocation,
            formData.pickupLat,
            formData.pickupLng,
            formData.dropoffLat,
            formData.dropoffLng
          );
          setDistance(distanceKm);

          // Only calculate price if driver is selected
          if (selectedDriverId || driverId) {
            // Get driver's rates - either from selected driver in availableDrivers or from props
            let driverPricePerKm = pricePerKm;
            let driverBaseFare = baseFare;

            // If driver is selected from availableDrivers, use their rates
            if (selectedDriverId) {
              const selectedDriver = availableDrivers.find(d => d.user_id === selectedDriverId);
              if (selectedDriver) {
                driverPricePerKm = selectedDriver.price_per_km;
                driverBaseFare = selectedDriver.base_fare || 0;
              }
            }

            // Calculate price: base_fare + (distance × price_per_km)
            if (driverPricePerKm && distanceKm > 0) {
              const distancePrice = calculatePrice(distanceKm, driverPricePerKm);
              const totalPrice = distancePrice + (driverBaseFare || 0);

              // For shared rides, divide by passenger count (price per seat)
              if (bookingType === 'shared_ride') {
                setCalculatedPrice(Math.round((totalPrice / formData.passengerCount) * 100) / 100);
              } else {
                setCalculatedPrice(totalPrice);
              }
            } else if (driverBaseFare) {
              // If no distance or price_per_km, use base fare only
              setCalculatedPrice(driverBaseFare);
            } else {
              setCalculatedPrice(0);
            }
          } else {
            // Reset to 0 if no driver selected
            setCalculatedPrice(0);
          }
        } catch (error) {
          console.error('Error calculating distance:', error);
          // Reset to 0 if calculation fails (no driver selected yet)
          if (!selectedDriverId && !driverId) {
            setCalculatedPrice(0);
          } else {
            // Use baseFare if available, otherwise 0
            setCalculatedPrice(baseFare || 0);
          }
        }
      } else if (bookingType === 'rental' && vehicleDetails) {
        // For rentals, calculate based on type and duration using vehicle rates
        const rate = formData.rentalType === 'daily'
          ? vehicleDetails.daily_rate
          : vehicleDetails.hourly_rate;
        setCalculatedPrice(rate * formData.rentalDuration);
      } else if (sharedRideId) {
        // For existing shared rides, use basePrice (already set by driver)
        setCalculatedPrice(basePrice * formData.passengerCount);
      } else {
        // Fallback to basePrice
        setCalculatedPrice(basePrice);
      }
    };

    calculateDistanceAndPrice();
  }, [formData.pickupLocation, formData.dropoffLocation, formData.pickupLat, formData.pickupLng, formData.dropoffLat, formData.dropoffLng, bookingType, pricePerKm, baseFare, selectedDriverId, driverId, formData.passengerCount, availableDrivers, vehicleDetails, sharedRideId, basePrice, formData.rentalType, formData.rentalDuration]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsLoading(true);

    try {
      const scheduledDateTime = formData.scheduledDate && formData.scheduledTime
        ? new Date(`${format(formData.scheduledDate, 'yyyy-MM-dd')}T${formData.scheduledTime}`)
        : new Date();

      if (bookingType === 'shared_ride' && sharedRideId) {
        // ATOMIC SEAT BOOKING: Join existing shared ride with seat-level locking
        console.log('🔒 BookingDialog: Joining shared ride with atomic seat booking');

        // Validate passenger count
        if (!formData.passengerCount || formData.passengerCount < 1) {
          toast.error('Please select number of passengers');
          setIsLoading(false);
          return;
        }

        const seatBookingResult = await bookSharedRideSeatAtomically(
          sharedRideId,
          user.id,
          formData.passengerCount,
          formData.pickupLocation,
          formData.dropoffLocation,
          formData.pickupLat,
          formData.pickupLng,
          formData.dropoffLat,
          formData.dropoffLng
        );

        if (!seatBookingResult.success) {
          toast.error(seatBookingResult.error || 'Failed to book seats. They may have been taken by another student.');
          setIsLoading(false);
          return;
        }

        toast.success(`Successfully booked ${formData.passengerCount} seat(s)!`);
        onSuccess();
        onClose();

      } else if (bookingType === 'shared_ride' && !sharedRideId) {
        // STUDENT-FIRST: Student creates shared ride
        // Shared rides ALWAYS require scheduling (cannot be instant)
        if (!formData.scheduledDate || !formData.scheduledTime) {
          toast.error('Please select date and time for shared ride');
          return;
        }

        // If driverId is provided, assign to that specific driver (only that driver can see it)
        // If no driverId, leave as NULL (available for any driver)
        // Calculate price using driver's pricing or default
        const avgPricePerKm = pricePerKm || 15.00; // Use provided or default
        const totalPrice = distance > 0
          ? calculatePrice(distance, avgPricePerKm)
          : basePrice * formData.passengerCount;

        const pricePerSeat = totalPrice / formData.passengerCount;

        // NEW FLOW: Student selects driver for shared ride (like solo rides)
        // If driver rejects, driver_id will be set to NULL (fallback to all drivers)
        const finalDriverId = selectedDriverId || driverId;

        if (!finalDriverId) {
          toast.error('Please select a driver for the shared ride');
          return;
        }

        // Get driver's vehicle capacity (shared_ride_seats)
        // Fetch driver profile to get shared_ride_seats
        let driverCapacity = 4; // Default fallback
        if (finalDriverId) {
          const { data: driverProfile } = await supabase
            .from('driver_profiles')
            .select('shared_ride_seats, vehicle_type')
            .eq('user_id', finalDriverId)
            .maybeSingle();

          if (driverProfile?.shared_ride_seats) {
            driverCapacity = driverProfile.shared_ride_seats;
          } else if (driverProfile?.vehicle_type) {
            // Fallback: Determine capacity from vehicle type if shared_ride_seats not set
            const vehicleType = driverProfile.vehicle_type.toLowerCase();
            if (vehicleType.includes('suv')) {
              driverCapacity = 5; // SUV typically has 5 seats
            } else if (vehicleType.includes('auto') || vehicleType.includes('rickshaw')) {
              driverCapacity = 3; // Auto typically has 3 seats
            } else if (vehicleType.includes('car') || vehicleType.includes('sedan')) {
              driverCapacity = 4; // Car/Sedan typically has 4 seats
            }
          }
        }

        // Build insert object
        // NOTE: available_seats starts at driverCapacity (all available)
        // The atomic booking function will reduce it when student books seats
        // NEW: Shared rides are created with driver_id = selected driver (status = 'requested')
        // Driver can Accept/Reject. If rejected, driver_id becomes NULL (visible to all drivers)

        const rideInsertData: any = {
          driver_id: finalDriverId, // NEW: Use selected driver (not NULL)
          route_from: formData.pickupLocation,
          route_to: formData.dropoffLocation,
          departure_time: scheduledDateTime,
          total_seats: driverCapacity, // Use driver's vehicle capacity
          available_seats: driverCapacity, // Start with all seats available - will be reduced by bookSharedRideSeatAtomically
          price_per_seat: Math.round(pricePerSeat * 100) / 100,
          status: 'requested', // NEW: Use 'requested' status (like solo rides) - waiting for driver to accept
        };

        console.log('🔍 BookingDialog: Creating shared ride (student-selected driver, waiting for acceptance)', {
          driver_id: finalDriverId,
          route_from: formData.pickupLocation,
          route_to: formData.dropoffLocation,
          departure_time: scheduledDateTime,
          seats: formData.passengerCount,
          status: 'requested'
        });

        // Only add distance_km if we have a value
        if (distance && distance > 0) {
          rideInsertData.distance_km = distance;
        }

        const { data: rideData, error: rideError } = await supabase
          .from('cab_rides')
          .insert(rideInsertData)
          .select()
          .single();

        if (rideError) {
          // If error is due to NOT NULL constraint, inform user about migration
          if (rideError.message?.includes('driver_id') || rideError.message?.includes('NOT NULL')) {
            toast.error('Database migration required. Please run: make_driver_id_nullable_for_shared_rides.sql');
            throw new Error('Database schema needs to be updated for student-initiated shared rides');
          }
          throw rideError;
        }

        // ATOMIC SEAT BOOKING: Use atomic function to prevent overbooking
        // Even though we're the creator, use atomic booking for consistency
        // IMPORTANT: Pass location parameters so individual student locations are stored
        const seatBookingResult = await bookSharedRideSeatAtomically(
          rideData.id,
          user.id,
          formData.passengerCount,
          formData.pickupLocation,
          formData.dropoffLocation,
          formData.pickupLat,
          formData.pickupLng,
          formData.dropoffLat,
          formData.dropoffLng
        );

        if (!seatBookingResult.success) {
          // Rollback: delete the ride if seat booking failed
          await supabase.from('cab_rides').delete().eq('id', rideData.id);
          toast.error(seatBookingResult.error || 'Failed to book seats');
          return;
        }

        toast.success('Shared ride request sent to driver! They will be notified and can accept or reject it.');

      } else if (bookingType === 'rental' && vehicleId) {
        // Calculate start and end dates for rental
        if (!formData.scheduledDate || !formData.scheduledTime) {
          toast.error('Please select date and time for rental');
          return;
        }

        const startDateTime = new Date(formData.scheduledDate);
        const [hours, minutes] = formData.scheduledTime.split(':').map(Number);
        startDateTime.setHours(hours, minutes, 0, 0);

        const endDateTime = new Date(startDateTime);
        if (formData.rentalType === 'hourly') {
          endDateTime.setHours(endDateTime.getHours() + formData.rentalDuration);
        } else {
          endDateTime.setDate(endDateTime.getDate() + formData.rentalDuration);
        }

        // ATOMIC AVAILABILITY CHECK: Use database function for time-window blocking
        console.log('🔍 BookingDialog: Checking availability for vehicle:', vehicleId);
        console.log('   - Requested start:', startDateTime.toISOString());
        console.log('   - Requested end:', endDateTime.toISOString());

        const availabilityResult = await checkRentalAvailability(
          vehicleId,
          startDateTime,
          endDateTime
        );

        if (!availabilityResult.available) {
          toast.error(
            availabilityResult.error ||
            'Vehicle is already booked during this time. Please choose a different time window.'
          );
          return;
        }

        console.log('✅ Vehicle is available for booking (time-window verified)');

        // Create rental booking using rental_bookings table
        console.log('🔍 BookingDialog: Creating rental booking');
        console.log('   - vehicle_id:', vehicleId);
        console.log('   - student_id:', user.id);
        console.log('   - start_date:', startDateTime.toISOString());
        console.log('   - end_date:', endDateTime.toISOString());
        console.log('   - total_price:', calculatedPrice);

        const { data: bookingData, error } = await supabase
          .from('rental_bookings')
          .insert({
            student_id: user.id,
            vehicle_id: vehicleId,
            start_date: startDateTime.toISOString(),
            end_date: endDateTime.toISOString(),
            total_price: calculatedPrice,
            status: 'pending',
          })
          .select()
          .single();

        if (error) {
          console.error('❌ Rental booking error:', error);
          throw error;
        }

        console.log('✅ Rental booking created successfully:', bookingData);

      } else if (bookingType === 'solo_cab') {
        // UNIFIED FLOW: Use selectedDriverId (from driver selection or pre-selected)
        const finalDriverId = selectedDriverId || driverId;

        if (!finalDriverId) {
          toast.error('Please select a driver');
          return;
        }

        // CRITICAL: For scheduled rides, date/time is MANDATORY
        if (bookingMode === 'scheduled') {
          if (!formData.scheduledDate || !formData.scheduledTime) {
            toast.error('Please select date and time for scheduled ride');
            return;
          }
        }

        // CHECK DRIVER AVAILABILITY: Only check when driver is actually selected (not on dialog open)
        // This prevents showing warnings before user selects a driver
        if (finalDriverId) {
          console.log('🔍 BookingDialog: Checking driver availability:', finalDriverId);

          // CRITICAL: Check for active SOLO rides where driver_id = finalDriverId
          // Include 'accepted' status to catch scheduled rides that haven't started yet
          const { data: activeSoloRides, error: soloAvailabilityError } = await supabase
            .from('on_demand_cabs')
            .select('id, status, driver_id, student_id, scheduled_time, created_at')
            .eq('driver_id', finalDriverId)
            .in('status', ['accepted', 'on_the_way', 'in_progress']); // Check active rides including scheduled ones not started yet

          // CRITICAL: Also check for active SHARED rides where driver_id = finalDriverId
          // Include 'accepted' status to catch scheduled rides that haven't started yet
          const { data: activeSharedRides, error: sharedAvailabilityError } = await supabase
            .from('cab_rides')
            .select('id, status, driver_id, departure_time')
            .eq('driver_id', finalDriverId)
            .in('status', ['accepted', 'on_the_way', 'in_progress']); // Check active rides including scheduled ones not started yet

          if (soloAvailabilityError || sharedAvailabilityError) {
            console.error('❌ Error checking driver availability:', soloAvailabilityError || sharedAvailabilityError);
            toast.error('Failed to check driver availability');
            return;
          }

          const now = new Date();
          let hasConflict = false;
          let conflictMessage = '';

          // Check solo rides for conflicts
          if (activeSoloRides && activeSoloRides.length > 0) {
            const conflictingSoloRides = activeSoloRides.filter(ride => {
              // Always block if ride is in progress or driver is on the way
              if (ride.status === 'in_progress' || ride.status === 'on_the_way') {
                return true;
              }

              // For instant rides (bookingMode === 'instant'):
              // Block if it's an instant ride (no scheduled_time) OR if scheduled ride has started
              if (bookingMode === 'instant') {
                if (!ride.scheduled_time) {
                  // Instant ride - always block
                  return true;
                } else {
                  // Scheduled ride - only block if it has already started
                  const scheduledTime = new Date(ride.scheduled_time);
                  return scheduledTime <= now;
                }
              }

              // For scheduled rides (bookingMode === 'scheduled'):
              // Check for time conflicts with the requested scheduled time
              if (bookingMode === 'scheduled' && formData.scheduledDate && formData.scheduledTime) {
                const requestedTime = new Date(`${formData.scheduledDate}T${formData.scheduledTime}`);
                if (ride.scheduled_time) {
                  const rideScheduledTime = new Date(ride.scheduled_time);
                  // CRITICAL: Normalize times to minutes for comparison (ignore seconds/milliseconds)
                  const requestedMinutes = Math.floor(requestedTime.getTime() / (60 * 1000));
                  const rideMinutes = Math.floor(rideScheduledTime.getTime() / (60 * 1000));
                  
                  // Block EXACT same time (same minute)
                  if (requestedMinutes === rideMinutes) {
                    // Exact same time - ALWAYS block
                    return true;
                  }
                  // Also block if there's a time overlap (within 2 hours of each other)
                  const timeDiff = Math.abs(requestedTime.getTime() - rideScheduledTime.getTime());
                  const twoHours = 2 * 60 * 60 * 1000; // 2 hours in milliseconds
                  return timeDiff < twoHours;
                } else {
                  // Driver has an instant ride - check if it conflicts with scheduled time
                  // If instant ride is in progress or on the way, block
                  return ride.status === 'in_progress' || ride.status === 'on_the_way';
                }
              }

              return false;
            });

            if (conflictingSoloRides.length > 0) {
              hasConflict = true;
              if (bookingMode === 'instant') {
                conflictMessage = 'This driver is currently on a solo ride. Please choose another driver or wait for them to complete their current ride.';
              } else {
                // Check if it's an exact time conflict
                const exactConflict = conflictingSoloRides.some(ride => {
                  if (!ride.scheduled_time || !formData.scheduledDate || !formData.scheduledTime) return false;
                  const requestedTime = new Date(`${formData.scheduledDate}T${formData.scheduledTime}`);
                  const rideScheduledTime = new Date(ride.scheduled_time);
                  const requestedMinutes = Math.floor(requestedTime.getTime() / (60 * 1000));
                  const rideMinutes = Math.floor(rideScheduledTime.getTime() / (60 * 1000));
                  return requestedMinutes === rideMinutes;
                });
                
                if (exactConflict) {
                  conflictMessage = 'This driver is busy at the time of your booking. Please select a different time or choose a different driver.';
                } else {
                  conflictMessage = 'This driver has a conflicting scheduled solo ride. Please choose another driver or select a different time.';
                }
              }
            }
          }

          // Check shared rides for conflicts
          if (!hasConflict && activeSharedRides && activeSharedRides.length > 0) {
            const conflictingSharedRides = activeSharedRides.filter(ride => {
              // Always block if ride is in progress or driver is on the way
              if (ride.status === 'in_progress' || ride.status === 'on_the_way') {
                return true;
              }

              // For instant rides (bookingMode === 'instant'):
              // Block if shared ride has already started (departure_time is in the past)
              if (bookingMode === 'instant') {
                const departureTime = new Date(ride.departure_time);
                return departureTime <= now;
              }

              // For scheduled rides (bookingMode === 'scheduled'):
              // Check for time conflicts with the requested scheduled time
              // Note: Shared rides are always scheduled, so this covers both solo scheduled and shared ride bookings
              const isScheduledBooking = bookingMode === 'scheduled';
              if (isScheduledBooking && formData.scheduledDate && formData.scheduledTime) {
                const requestedTime = new Date(`${formData.scheduledDate}T${formData.scheduledTime}`);
                const departureTime = new Date(ride.departure_time);
                // CRITICAL: Normalize times to minutes for comparison (ignore seconds/milliseconds)
                const requestedMinutes = Math.floor(requestedTime.getTime() / (60 * 1000));
                const departureMinutes = Math.floor(departureTime.getTime() / (60 * 1000));
                
                // Block EXACT same time (same minute)
                if (requestedMinutes === departureMinutes) {
                  // Exact same time - ALWAYS block
                  return true;
                }
                // Also block if there's a time overlap (within 2 hours of each other)
                const timeDiff = Math.abs(requestedTime.getTime() - departureTime.getTime());
                const twoHours = 2 * 60 * 60 * 1000; // 2 hours in milliseconds
                return timeDiff < twoHours;
              }

              return false;
            });

            if (conflictingSharedRides.length > 0) {
              hasConflict = true;
              if (bookingMode === 'instant') {
                conflictMessage = 'This driver is currently on a shared ride. Please choose another driver or wait for them to complete their current ride.';
              } else {
                // Check if it's an exact time conflict
                const exactConflict = conflictingSharedRides.some(ride => {
                  if (!ride.departure_time || !formData.scheduledDate || !formData.scheduledTime) return false;
                  const requestedTime = new Date(`${formData.scheduledDate}T${formData.scheduledTime}`);
                  const departureTime = new Date(ride.departure_time);
                  const requestedMinutes = Math.floor(requestedTime.getTime() / (60 * 1000));
                  const departureMinutes = Math.floor(departureTime.getTime() / (60 * 1000));
                  return requestedMinutes === departureMinutes;
                });
                
                if (exactConflict) {
                  conflictMessage = 'This driver is busy at the time of your booking. Please select a different time or choose a different driver.';
                } else {
                  conflictMessage = 'This driver has a conflicting scheduled shared ride. Please choose another driver or select a different time.';
                }
              }
            }
          }

          if (hasConflict) {
            console.warn('⚠️ Driver has conflicting ride:', { solo: activeSoloRides, shared: activeSharedRides });
            toast.error(conflictMessage);
            return;
          }
        }

        // CRITICAL: Also check for pending bookings that this student has already created for this driver
        // This prevents double booking the same driver by the same student
        const { data: existingPendingBookings, error: pendingError } = await supabase
          .from('on_demand_cabs')
          .select('id, status, driver_id, student_id, created_at')
          .eq('student_id', user.id)
          .eq('status', 'pending')
          .is('driver_id', null)
          .order('created_at', { ascending: false })
          .limit(5);

        if (pendingError) {
          console.error('❌ Error checking existing pending bookings:', pendingError);
        } else if (existingPendingBookings && existingPendingBookings.length > 0) {
          console.warn('⚠️ Student already has pending bookings:', existingPendingBookings);
          // Check if any of these pending bookings are recent (within last 5 minutes)
          const recentPending = existingPendingBookings.filter(booking => {
            const bookingTime = new Date(booking.created_at).getTime();
            const now = new Date().getTime();
            return (now - bookingTime) < 5 * 60 * 1000; // 5 minutes
          });

          if (recentPending.length > 0) {
            console.warn('⚠️ Student has recent pending bookings - preventing double booking');
            toast.error('You already have a pending booking. Please wait for a driver to accept it or cancel it first.');
            return;
          }
        }

        // Also check if driver is online and accepting rides
        const { data: driverProfile } = await supabase
          .from('driver_profiles')
          .select('is_online, accepting_rides')
          .eq('user_id', finalDriverId)
          .single();

        if (!driverProfile?.is_online || !driverProfile?.accepting_rides) {
          toast.error('This driver is currently offline or not accepting rides. Please choose another driver.');
          return;
        }

        console.log('✅ Driver is available for booking');

        // ATOMIC BOOKING: Use atomic function to prevent conflicts
        // This ensures: one vehicle = one state at a time
        // For scheduled rides: Vehicle is NOT locked until ride actually starts
        // Determine if scheduled based on bookingMode and form data
        const isScheduled = bookingMode === 'scheduled' && formData.scheduledDate && formData.scheduledTime;
        console.log('🔒 BookingDialog: Creating atomic solo booking', isScheduled ? '(scheduled - vehicle not locked yet)' : '(immediate - vehicle locked)');

        const bookingResult = await bookSoloRideAtomically(
          user.id,
          finalDriverId, // Use selected driver
          formData.pickupLocation,
          formData.dropoffLocation,
          calculatedPrice,
          formData.pickupLat,
          formData.pickupLng,
          formData.dropoffLat,
          formData.dropoffLng,
          distance > 0 ? distance : undefined,
          isScheduled ? scheduledDateTime : undefined
        );

        if (!bookingResult.success) {
          toast.error(bookingResult.error || 'Failed to create booking');
          return;
        }

        const bookingData = { id: bookingResult.bookingId };

        console.log('✅ Atomic booking successful:', bookingData);
        console.log('   - Booking ID:', bookingData?.id);
        console.log('   - Status: requested (Uber-style lifecycle)');
        console.log('   - Vehicle locked for solo ride');
        console.log('   - OTP generated for verification');
      }

      toast.success('Booking created successfully!');
      onSuccess();
      onClose();

      // Reset form
      setFormData({
        pickupLocation: '',
        dropoffLocation: '',
        pickupLat: undefined,
        pickupLng: undefined,
        dropoffLat: undefined,
        dropoffLng: undefined,
        scheduledDate: undefined,
        scheduledTime: '',
        passengerCount: 1,
        rentalType: 'hourly',
        rentalDuration: 1,
        notes: '',
      });

    } catch (err: any) {
      console.error('Booking error:', err);
      toast.error(err.message || 'Failed to create booking');
    } finally {
      setIsLoading(false);
    }
  };

  const getDialogTitle = () => {
    switch (bookingType) {
      case 'solo_cab':
        return 'Book Solo Cab';
      case 'shared_ride':
        // If sharedRideId exists, we're joining an existing ride
        return sharedRideId ? 'Join Shared Ride' : 'Create Shared Ride';
      case 'rental':
        return 'Book Vehicle Rental';
      default:
        return 'Create Booking';
    }
  };

  const getDialogDescription = () => {
    switch (bookingType) {
      case 'solo_cab':
        return 'Book a private cab for your journey';
      case 'shared_ride':
        // If sharedRideId exists, we're joining an existing ride
        return sharedRideId
          ? 'Enter your dropoff location to join this shared ride'
          : 'Create a new shared ride and invite others to join';
      case 'rental':
        return 'Rent a vehicle for your needs';
      default:
        return 'Complete your booking details';
    }
  };

  // When joining existing shared ride, pickup is locked (same for everyone)
  const isJoiningExistingRide = bookingType === 'shared_ride' && !!sharedRideId;

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent
        side="bottom"
        className="w-full sm:max-w-xl h-[70vh] max-h-[85vh] p-0 bg-white rounded-t-3xl rounded-b-none shadow-[0_-8px_30px_rgba(15,23,42,0.22)] border-0 mx-auto flex flex-col"
      >
        <div className="flex flex-col h-full">
          {/* Handle + title area */}
          <div className="px-4 pt-3 pb-2 border-b border-[#E5E7EB]/70">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#D1D5DB]" />
            <SheetHeader className="space-y-1 text-left">
              <SheetTitle className="text-sm md:text-base font-semibold text-[#111827]">
                {getDialogTitle()}
              </SheetTitle>
              <SheetDescription className="text-xs md:text-sm text-[#6B7280]">
                {getDialogDescription()}
              </SheetDescription>
            </SheetHeader>
          </div>

          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto space-y-0">
            {/* Clean FROM/TO/WHEN Section - Only for rides */}
            {(bookingType === 'solo_cab' || bookingType === 'shared_ride') && (
              <div className="p-8 space-y-6 border-b border-[#E5E7EB]">
                {/* FROM Field */}
                <div className="space-y-2.5">
                  <Label className="text-xs font-medium text-[#6B7280] uppercase tracking-wide">From</Label>
                  <div className="relative">
                    {isJoiningExistingRide ? (
                      // When joining existing ride, pickup is locked (read-only)
                      <div className="h-12 px-4 border border-[#E5E7EB] rounded-xl bg-[#F7F8FC] flex items-center text-base text-[#1F2937]">
                        {formData.pickupLocation || 'Loading...'}
                      </div>
                    ) : (
                      <GooglePlacesInput
                        label=""
                        value={formData.pickupLocation}
                        onChange={(address, lat, lng) => {
                          setFormData(prev => ({
                            ...prev,
                            pickupLocation: address,
                            pickupLat: lat,
                            pickupLng: lng
                          }));
                        }}
                        placeholder="Start typing a place…"
                        required
                      />
                    )}
                  </div>
                  {isJoiningExistingRide && (
                    <p className="text-xs text-[#6B7280] mt-1">
                      Pickup location is same for all passengers in this shared ride
                    </p>
                  )}
                </div>

                {/* TO Field */}
                <div className="space-y-2.5">
                  <Label className="text-xs font-medium text-[#6B7280] uppercase tracking-wide">To</Label>
                  <div className="relative">
                    {isJoiningExistingRide ? (
                      // When joining existing ride, dropoff is also locked (same destination for everyone)
                      <div className="h-12 px-4 border border-[#E5E7EB] rounded-xl bg-[#F7F8FC] flex items-center text-base text-[#1F2937]">
                        {formData.dropoffLocation || 'Loading...'}
                      </div>
                    ) : (
                      <GooglePlacesInput
                        label=""
                        value={formData.dropoffLocation}
                        onChange={(address, lat, lng) => {
                          setFormData(prev => ({
                            ...prev,
                            dropoffLocation: address,
                            dropoffLat: lat,
                            dropoffLng: lng
                          }));
                        }}
                        placeholder="Start typing a place…"
                        required
                      />
                    )}
                  </div>
                  {isJoiningExistingRide && (
                    <p className="text-xs text-[#6B7280] mt-1">
                      Dropoff location is same for all passengers in this shared ride
                    </p>
                  )}
                </div>

                {/* WHEN Field - Only show when opened from Daily Rides "Book Ride" (driverId provided) */}
                {/* Hide when opened from "See prices" (already selected on dashboard) */}
                {!isJoiningExistingRide && driverId && bookingType === 'solo_cab' && (
                  <div className="space-y-2.5">
                    <Label className="text-xs font-medium text-[#6B7280] uppercase tracking-wide">When</Label>
                    <Select
                      value={bookingMode === 'instant' ? 'now' : 'schedule'}
                      onValueChange={(value) => {
                        if (value === 'now') {
                          setBookingMode('instant');
                          setFormData(prev => ({ ...prev, scheduledDate: undefined, scheduledTime: '' }));
                        } else {
                          setBookingMode('scheduled');
                        }
                      }}
                    >
                      <SelectTrigger className="w-full h-12 border border-[#E5E7EB] rounded-xl bg-white hover:border-primary focus:border-primary transition-colors">
                        <SelectValue placeholder="Select time">
                          {bookingMode === 'instant' ? 'Now' : 'Schedule a ride'}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="now">Now</SelectItem>
                        <SelectItem value="schedule">Schedule a ride</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            )}

            {/* Vehicle Details Section - For Rentals */}
            {bookingType === 'rental' && vehicleDetails && (
              <div className="p-6 md:p-8 space-y-4 border-b border-[#E5E7EB]">
                <h3 className="text-base font-semibold text-[#1F2937] flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#10B981]" />
                  Vehicle Details
                </h3>
                <Card className="bg-[#10B981]/5 border border-[#10B981]/20 rounded-xl">
                  <CardContent className="p-5">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-[#6B7280]">Vehicle Type:</span>
                        <span className="font-semibold text-[#1F2937]">{vehicleDetails.vehicle_type}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-[#6B7280]">Model:</span>
                        <span className="font-semibold text-[#1F2937]">{vehicleDetails.model}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-[#6B7280]">Hourly Rate:</span>
                        <span className="font-semibold text-[#10B981]">₹{vehicleDetails.hourly_rate}/hr</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-[#6B7280]">Daily Rate:</span>
                        <span className="font-semibold text-[#10B981]">₹{vehicleDetails.daily_rate}/day</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* AVAILABLE RIDES Section - Clean design, show when locations entered */}
            {/* Hide when joining existing shared ride (driver already assigned) */}
            {!isJoiningExistingRide && !selectedDriverId && !driverId && (bookingType === 'solo_cab' || bookingType === 'shared_ride') && formData.pickupLocation && formData.dropoffLocation && (
              <div className="p-6 md:p-8 space-y-0 border-b border-[#E5E7EB]">
                <h3 className="text-sm font-semibold text-[#6B7280] uppercase tracking-wide mb-5">Available Rides</h3>
                {availableDrivers.length > 0 ? (
                  <div className="space-y-0">
                    {(() => {
                      // Group drivers by vehicle category
                      const categoryMap = new Map<string, typeof availableDrivers>();

                      availableDrivers.forEach((driver) => {
                        const type = driver.vehicle_type?.toLowerCase() || '';
                        let category = 'Mini';

                        if (type.includes('bike') || type.includes('motorcycle')) {
                          category = 'Bike';
                        } else if (type.includes('auto') || type.includes('rickshaw')) {
                          category = 'Auto';
                        } else if (type.includes('suv')) {
                          category = 'Prime SUV';
                        } else if (type.includes('sedan') || type.includes('prime')) {
                          category = 'Prime Sedan';
                        }

                        if (!categoryMap.has(category)) {
                          categoryMap.set(category, []);
                        }
                        categoryMap.get(category)!.push(driver);
                      });

                      // Category configurations with custom styled icons
                      const categoryConfig: Record<string, { icon: JSX.Element; description: string; color: string }> = {
                        'Auto': {
                          icon: <AutoIcon className="w-12 h-12" />,
                          description: 'Get an auto at your doorstep',
                          color: 'text-green-600'
                        },
                        'Mini': {
                          icon: <MiniIcon className="w-12 h-12" />,
                          description: 'Comfy hatchbacks at pocket-friendly fares',
                          color: 'text-gray-600'
                        },
                        'Bike': {
                          icon: <CustomBikeIcon className="w-12 h-12" />,
                          description: 'Zip through traffic at affordable fares',
                          color: 'text-gray-600'
                        },
                        'Prime Sedan': {
                          icon: <SedanIcon className="w-12 h-12" />,
                          description: 'Sedans with free wifi and top drivers',
                          color: 'text-gray-600'
                        },
                        'Prime SUV': {
                          icon: <SUVIcon className="w-12 h-12" />,
                          description: 'SUVs with free wifi and top drivers',
                          color: 'text-gray-600'
                        }
                      };

                      // Get average estimated time for category
                      const getCategoryTime = (drivers: typeof availableDrivers) => {
                        const times = drivers
                          .filter(d => d.distance_km !== undefined)
                          .map(d => Math.max(2, Math.ceil((d.distance_km || 0) * 1.5)));
                        if (times.length === 0) return null;
                        const avgTime = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
                        return avgTime;
                      };

                      // Render each category
                      return Array.from(categoryMap.entries()).map(([category, drivers]) => {
                        const config = categoryConfig[category] || categoryConfig['Mini'];
                        const avgTime = getCategoryTime(drivers);
                        const firstDriver = drivers[0];

                        return (
                          <div
                            key={category}
                            className="flex items-center gap-4 p-4 cursor-pointer transition-all border-b border-[#E5E7EB] last:border-b-0 hover:bg-[#F7F8FC] rounded-lg"
                            onClick={() => {
                              // Select the first available driver from this category
                              setSelectedDriverId(firstDriver.user_id);
                              setShowDriverSelection(false);
                              // Update price calculation with selected driver's rates
                              if (distance > 0 && firstDriver.price_per_km && formData.pickupLocation && formData.dropoffLocation) {
                                const calculated = calculatePrice(distance, firstDriver.price_per_km) + (firstDriver.base_fare || 0);
                                setCalculatedPrice(calculated);
                              } else if (firstDriver.base_fare) {
                                setCalculatedPrice(firstDriver.base_fare);
                              } else {
                                setCalculatedPrice(0);
                              }
                            }}
                          >
                            {/* Vehicle Icon - Styled like Uber/Ola with time below */}
                            <div className="flex-shrink-0 flex flex-col items-center">
                              {config.icon}
                              {/* Time indicator below icon (if available) */}
                              {avgTime && (
                                <span className="text-[10px] font-medium text-gray-600 mt-0.5">
                                  {avgTime} min
                                </span>
                              )}
                            </div>

                            {/* Category Info */}
                            <div className="flex-1 min-w-0">
                              <div className="mb-0.5">
                                <p className="font-semibold text-base text-gray-900">{category}</p>
                              </div>
                              <p className="text-sm text-gray-500 leading-tight">
                                {config.description}
                              </p>
                            </div>

                            {/* Arrow */}
                            <div className="flex-shrink-0">
                              <ArrowRight className="w-5 h-5 text-gray-400" />
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                ) : (
                  <div className="p-8 text-center">
                    <p className="text-gray-600">No drivers available right now</p>
                    <p className="text-sm text-gray-500 mt-2">
                      Please check back later or try scheduling a ride
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Selected Driver Info - Show when driver is selected */}
            {selectedDriverId && bookingType === 'solo_cab' && (
              <div className="p-4 bg-orange-50 border-t border-b border-orange-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm text-gray-500 uppercase tracking-wide">Selected Driver</p>
                    <p className="font-semibold mt-1 text-gray-900">{availableDrivers.find(d => d.user_id === selectedDriverId)?.name || 'Driver'}</p>
                    <p className="text-sm text-gray-600">
                      {availableDrivers.find(d => d.user_id === selectedDriverId)?.vehicle_type} • {availableDrivers.find(d => d.user_id === selectedDriverId)?.vehicle_model}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-primary hover:text-primary/80"
                    onClick={() => {
                      setSelectedDriverId(undefined);
                      setCalculatedPrice(0);
                    }}
                  >
                    Change
                  </Button>
                </div>
              </div>
            )}

            {/* Date & Time Section - Show when scheduled ride is selected, or for rentals/shared rides */}
            {/* Hide when instant ride (bookingMode === 'instant') */}
            {/* Hide when joining existing shared ride (time already set) */}
            {!isJoiningExistingRide &&
              bookingMode !== 'instant' &&
              ((bookingType === 'solo_cab' && bookingMode === 'scheduled') ||
                (bookingType === 'rental') ||
                (bookingType === 'shared_ride')) && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold flex items-center gap-2">
                      <CalendarIcon className="w-5 h-5" />
                      Schedule Your Ride
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label>Date <span className="text-red-500">*</span></Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className={cn(
                              "w-full justify-start text-left font-normal",
                              !formData.scheduledDate && "text-muted-foreground"
                            )}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {formData.scheduledDate ? format(formData.scheduledDate, "PPP") : "Pick a date"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                          <Calendar
                            mode="single"
                            selected={formData.scheduledDate}
                            onSelect={(date) => setFormData(prev => ({ ...prev, scheduledDate: date }))}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    </div>

                    <div>
                      <Label htmlFor="time">Time <span className="text-red-500">*</span></Label>
                      <Input
                        id="time"
                        type="time"
                        value={formData.scheduledTime}
                        onChange={(e) => setFormData(prev => ({ ...prev, scheduledTime: e.target.value }))}
                        required
                      />
                    </div>
                  </div>
                </div>
              )}

            {/* Passenger Count Section - Only for Shared Rides */}
            {bookingType === 'shared_ride' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Passengers
                </h3>

                <div>
                  <Label htmlFor="passengers">Number of Passengers <span className="text-red-500">*</span></Label>
                  <Select
                    value={formData.passengerCount.toString()}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, passengerCount: parseInt(value) }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(() => {
                        // CRITICAL: When joining existing shared ride, limit to available seats
                        // When creating new ride, use driver's total capacity
                        if (sharedRideId && sharedRideAvailableSeats !== undefined) {
                          // Joining existing ride: limit to available seats
                          const maxAvailable = Math.max(1, sharedRideAvailableSeats);
                          const options = [];
                          for (let i = 1; i <= maxAvailable; i++) {
                            options.push(
                              <SelectItem key={i} value={i.toString()}>
                                {i} Passenger{i !== 1 ? 's' : ''}
                              </SelectItem>
                            );
                          }
                          return options;
                        } else {
                          // Creating new ride: use driver's total capacity
                          const finalDriverId = selectedDriverId || driverId;
                          let maxCapacity = 4; // Default fallback

                          if (finalDriverId) {
                            const selectedDriver = availableDrivers.find(d => d.user_id === finalDriverId);
                            if (selectedDriver?.shared_ride_seats) {
                              maxCapacity = selectedDriver.shared_ride_seats;
                            } else if (selectedDriver?.vehicle_type) {
                              // Fallback: determine from vehicle type if shared_ride_seats not set
                              const vehicleType = selectedDriver.vehicle_type.toLowerCase();
                              if (vehicleType.includes('suv')) {
                                maxCapacity = 5; // SUV typically has 5 seats
                              } else if (vehicleType.includes('auto') || vehicleType.includes('rickshaw')) {
                                maxCapacity = 3; // Auto typically has 3 seats
                              } else if (vehicleType.includes('car') || vehicleType.includes('sedan')) {
                                maxCapacity = 4; // Car/Sedan typically has 4 seats
                              }
                            }
                          }

                          // Generate options based on driver's capacity (1 to maxCapacity inclusive)
                          const options = [];
                          for (let i = 1; i <= maxCapacity; i++) {
                            options.push(
                              <SelectItem key={i} value={i.toString()}>
                                {i} Passenger{i !== 1 ? 's' : ''}
                              </SelectItem>
                            );
                          }
                          return options;
                        }
                      })()}
                    </SelectContent>
                  </Select>
                  {(() => {
                    if (sharedRideId && sharedRideAvailableSeats !== undefined) {
                      // Joining existing ride: show available seats
                      return (
                        <p className="text-xs text-muted-foreground mt-1">
                          Available seats: {sharedRideAvailableSeats} (you can book up to {sharedRideAvailableSeats})
                        </p>
                      );
                    } else {
                      // Creating new ride: show vehicle capacity
                      const finalDriverId = selectedDriverId || driverId;
                      const selectedDriver = availableDrivers.find(d => d.user_id === finalDriverId);
                      if (selectedDriver?.shared_ride_seats) {
                        return (
                          <p className="text-xs text-muted-foreground mt-1">
                            Vehicle capacity: {selectedDriver.shared_ride_seats} seats
                          </p>
                        );
                      }
                      return null;
                    }
                  })()}
                </div>
              </div>
            )}

            {/* Rental Options */}
            {bookingType === 'rental' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Rental Options</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Rental Type</Label>
                    <Select
                      value={formData.rentalType}
                      onValueChange={(value: 'hourly' | 'daily') => setFormData(prev => ({ ...prev, rentalType: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hourly">Hourly</SelectItem>
                        <SelectItem value="daily">Daily</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="duration">Duration ({formData.rentalType})</Label>
                    <Input
                      id="duration"
                      type="number"
                      min="1"
                      max={formData.rentalType === 'daily' ? '30' : '24'}
                      value={formData.rentalDuration}
                      onChange={(e) => setFormData(prev => ({ ...prev, rentalDuration: parseInt(e.target.value) || 1 }))}
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Notes Section - Hide when joining existing shared ride (simplified flow) */}
            {!isJoiningExistingRide && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Additional Notes</h3>
                <Textarea
                  placeholder="Any special instructions or requirements..."
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  rows={3}
                />
              </div>
            )}

            {/* Price Summary - Prominent Hero Section */}
            {((bookingType === 'solo_cab' || bookingType === 'shared_ride') && selectedDriverId) || bookingType === 'rental' ? (
              <div className="p-8 border-t-2 border-[#E5E7EB] bg-gradient-to-br from-[#F7F8FC] to-white">
                <div className="space-y-4 p-6 bg-white border border-[#E5E7EB] rounded-2xl shadow-sm">
                  {(bookingType === 'solo_cab' || bookingType === 'shared_ride') && selectedDriverId && distance > 0 && pricePerKm ? (
                    <>
                      <div className="flex justify-between items-center text-sm text-[#6B7280] font-medium">
                        <span>Distance</span>
                        <span className="font-semibold text-[#1F2937]">{distance.toFixed(2)} km</span>
                      </div>
                      <div className="flex justify-between items-center text-sm text-[#6B7280] font-medium">
                        <span>Price per km</span>
                        <span className="font-semibold text-[#1F2937]">₹{pricePerKm}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm text-[#6B7280] font-medium">
                        <span>Base Fare</span>
                        <span className="font-semibold text-[#1F2937]">₹{calculatePrice(distance, pricePerKm).toFixed(2)}</span>
                      </div>
                      {bookingType === 'shared_ride' && formData.passengerCount > 1 && (
                        <div className="flex justify-between items-center text-sm text-[#6B7280] font-medium">
                          <span>Per seat ({formData.passengerCount} passengers)</span>
                          <span className="font-semibold text-[#1F2937]">÷ {formData.passengerCount}</span>
                        </div>
                      )}
                    </>
                  ) : bookingType === 'rental' && vehicleDetails ? (
                    <>
                      <div className="flex justify-between items-center text-sm text-[#6B7280] font-medium">
                        <span>Rate ({formData.rentalType === 'daily' ? 'Daily' : 'Hourly'})</span>
                        <span className="font-semibold text-[#1F2937]">₹{formData.rentalType === 'daily' ? vehicleDetails.daily_rate : vehicleDetails.hourly_rate}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm text-[#6B7280] font-medium">
                        <span>Duration</span>
                        <span className="font-semibold text-[#1F2937]">{formData.rentalDuration} {formData.rentalType === 'daily' ? 'day(s)' : 'hour(s)'}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm text-[#6B7280] font-medium">
                        <span>Calculation</span>
                        <span className="font-semibold text-[#1F2937]">₹{formData.rentalType === 'daily' ? vehicleDetails.daily_rate : vehicleDetails.hourly_rate} × {formData.rentalDuration}</span>
                      </div>
                    </>
                  ) : null}

                  <div className="border-t-2 border-[#E5E7EB] pt-5 mt-5">
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-bold text-[#1F2937]">Total Price</span>
                      <span className="text-3xl font-bold text-primary">
                        {calculatedPrice > 0 ? `₹${calculatedPrice.toFixed(2)}` : 'Select driver to see price'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {/* Action Buttons - Clear Hierarchy */}
            <div className="p-8 border-t border-[#E5E7EB] bg-white">
              <div className="flex gap-4">
                <Button type="button" variant="outline" onClick={onClose} className="flex-1 border-2 border-[#E5E7EB] rounded-2xl h-14 font-semibold hover:bg-[#F7F8FC] text-[#6B7280] text-base transition-all duration-200">
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={
                    isLoading ||
                    !formData.pickupLocation ||
                    !formData.dropoffLocation ||
                    // For joining existing shared ride, we don't need driverId
                    // For creating new shared ride or solo ride, we need driverId
                    ((bookingType === 'solo_cab' || (bookingType === 'shared_ride' && !sharedRideId)) && !selectedDriverId && !driverId) ||
                    // Validate passenger count for shared rides
                    (bookingType === 'shared_ride' && (!formData.passengerCount || formData.passengerCount < 1))
                  }
                  className="flex-1 bg-primary hover:bg-primary/90 text-white rounded-2xl h-14 font-bold text-base shadow-lg hover:shadow-xl transition-all duration-200 active:scale-[0.98] disabled:opacity-50"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Creating Booking...
                    </>
                  ) : (
                    'Confirm Booking'
                  )}
                </Button>
              </div>
            </div>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default BookingDialog;
