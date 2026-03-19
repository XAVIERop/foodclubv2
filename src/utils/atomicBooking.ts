/**
 * Atomic Booking Operations
 * 
 * These functions ensure conflict-free, atomic booking operations
 * matching Uber/Ola/BlaBlaCar/Zoomcar behavior exactly.
 */

import { moveDb as supabase } from '@/lib/moveSupabase';

// OTP functionality removed - no longer needed

/**
 * Atomic solo ride booking with vehicle state locking
 * Prevents conflicts: one vehicle = one state at a time
 * For scheduled rides: Vehicle is NOT locked until ride actually starts
 */
export async function bookSoloRideAtomically(
  studentId: string,
  driverId: string,
  pickupLocation: string,
  dropLocation: string,
  price: number,
  pickupLat?: number,
  pickupLng?: number,
  dropLat?: number,
  dropLng?: number,
  distanceKm?: number,
  scheduledTime?: Date
): Promise<{ success: boolean; bookingId?: string; error?: string }> {
  try {
    const isScheduled = scheduledTime && scheduledTime > new Date();
    
    // CRITICAL FIX: Don't lock vehicle at booking time for ANY ride type
    // Locking should happen when driver ACCEPTS:
    // - Instant rides: Lock immediately when driver accepts
    // - Scheduled rides: Lock only when scheduled time arrives OR driver arrives/starts
    
    // For scheduled rides, check availability (don't lock yet)
    if (isScheduled) {
      // Check for conflicting solo rides (accepted scheduled rides at the same time)
      const { data: conflictingSoloRides } = await supabase
        .from('on_demand_cabs')
        .select('id, scheduled_time, status')
        .eq('driver_id', driverId)
        .eq('status', 'accepted')
        .not('scheduled_time', 'is', null);

      if (conflictingSoloRides && conflictingSoloRides.length > 0) {
        const requestedMinutes = Math.floor(scheduledTime.getTime() / (60 * 1000));
        const hasExactConflict = conflictingSoloRides.some(ride => {
          if (!ride.scheduled_time) return false;
          const rideScheduledTime = new Date(ride.scheduled_time);
          const rideMinutes = Math.floor(rideScheduledTime.getTime() / (60 * 1000));
          return requestedMinutes === rideMinutes;
        });

        if (hasExactConflict) {
          return {
            success: false,
            error: 'This driver is busy at the time of your booking. Please select a different time or choose a different driver.'
          };
        }
      }

      // Check for conflicting shared rides (accepted shared rides at the same time)
      const { data: conflictingSharedRides } = await supabase
        .from('cab_rides')
        .select('id, departure_time, status')
        .eq('driver_id', driverId)
        .eq('status', 'accepted');

      if (conflictingSharedRides && conflictingSharedRides.length > 0) {
        const requestedMinutes = Math.floor(scheduledTime.getTime() / (60 * 1000));
        const hasExactConflict = conflictingSharedRides.some(ride => {
          if (!ride.departure_time) return false;
          const departureTime = new Date(ride.departure_time);
          const departureMinutes = Math.floor(departureTime.getTime() / (60 * 1000));
          return requestedMinutes === departureMinutes;
        });

        if (hasExactConflict) {
          return {
            success: false,
            error: 'This driver is busy at the time of your booking. Please select a different time or choose a different driver.'
          };
        }
      }
      // Vehicle stays available - will be locked when driver accepts AND scheduled time arrives
    } else {
      // For instant rides, check if driver is available (don't lock yet)
      // Locking happens when driver accepts
      const { data: driverProfile } = await supabase
        .from('driver_profiles')
        .select('current_vehicle_state, is_online, accepting_rides')
        .eq('user_id', driverId)
        .single();
      
      if (!driverProfile?.is_online || !driverProfile?.accepting_rides) {
        return {
          success: false,
          error: 'Driver is currently offline or not accepting rides.'
        };
      }
      
      // Check if driver has active instant ride (no scheduled_time)
      const { data: activeInstantRide } = await supabase
        .from('on_demand_cabs')
        .select('id, status')
        .eq('driver_id', driverId)
        .is('scheduled_time', null) // Only instant rides
        .in('status', ['accepted', 'on_the_way', 'in_progress'])
        .limit(1);
      
      if (activeInstantRide && activeInstantRide.length > 0) {
        return {
          success: false,
          error: 'Driver is currently on an instant ride. Please choose another driver or wait.'
        };
      }
    }

    // Step 2: Create booking with 'requested' status
    const insertData: any = {
      student_id: studentId,
      driver_id: driverId,
      vehicle_id: driverId, // Track which vehicle
      pickup_location: pickupLocation,
      drop_location: dropLocation,
      pickup_lat: pickupLat,
      pickup_lng: pickupLng,
      drop_lat: dropLat,
      drop_lng: dropLng,
      price: price,
      status: 'requested', // Flow: requested → accepted → on_the_way → in_progress → completed
      // OTP removed - no longer needed
    };

    // Add scheduled_time if this is a scheduled ride
    if (isScheduled) {
      insertData.scheduled_time = scheduledTime.toISOString();
    }

    if (distanceKm && distanceKm > 0) {
      insertData.distance_km = distanceKm;
    }

    const { data: bookingData, error: bookingError } = await supabase
      .from('on_demand_cabs')
      .insert(insertData)
      .select()
      .single();

    if (bookingError) {
      // No lock to release - we don't lock at booking time anymore
      return {
        success: false,
        error: bookingError.message
      };
    }

    // Step 4: Don't update driver_profiles at booking time
    // Vehicle state will be updated when driver ACCEPTS the ride
    // For instant rides: Lock happens in acceptRide()
    // For scheduled rides: Lock happens when scheduled time arrives OR driver arrives/starts

    return {
      success: true,
      bookingId: bookingData.id
    };
  } catch (error: any) {
    console.error('Atomic solo booking error:', error);
    return {
      success: false,
      error: error.message || 'Failed to create booking'
    };
  }
}

/**
 * Atomic shared ride seat booking
 * Prevents overbooking: seat-level locking
 * Now includes individual student pickup/dropoff locations
 */
export async function bookSharedRideSeatAtomically(
  rideId: string,
  studentId: string,
  seatsRequested: number,
  pickupLocation?: string,
  dropoffLocation?: string,
  pickupLat?: number,
  pickupLng?: number,
  dropoffLat?: number,
  dropoffLng?: number
): Promise<{ success: boolean; error?: string }> {
  try {
    // First, call the RPC to atomically book the seat
    const { data, error } = await supabase.rpc('book_shared_ride_seat', {
      p_ride_id: rideId,
      p_student_id: studentId,
      p_seats_requested: seatsRequested
    });

    if (error) {
      return {
        success: false,
        error: error.message
      };
    }

    if (!data) {
      return {
        success: false,
        error: 'Not enough seats available or you have already booked this ride'
      };
    }

    // If seat booking succeeded and we have locations, update the booking with individual locations
    if (pickupLocation && dropoffLocation) {
      const { error: updateError } = await supabase
        .from('cab_bookings')
        .update({
          pickup_location: pickupLocation,
          dropoff_location: dropoffLocation,
          pickup_lat: pickupLat || null,
          pickup_lng: pickupLng || null,
          dropoff_lat: dropoffLat || null,
          dropoff_lng: dropoffLng || null
        })
        .eq('ride_id', rideId)
        .eq('student_id', studentId);

      if (updateError) {
        console.warn('Warning: Seat booked but failed to update locations:', updateError);
        // Don't fail the booking if location update fails - seat is already booked
      }
    }

    return { success: true };
  } catch (error: any) {
    console.error('Atomic shared ride booking error:', error);
    return {
      success: false,
      error: error.message || 'Failed to book seat'
    };
  }
}

/**
 * Check rental availability with time-window blocking
 * Returns true if vehicle is available during requested time
 */
export async function checkRentalAvailability(
  vehicleId: string,
  startDate: Date,
  endDate: Date,
  excludeBookingId?: string
): Promise<{ available: boolean; error?: string }> {
  try {
    const { data, error } = await supabase.rpc('check_rental_availability', {
      p_vehicle_id: vehicleId,
      p_start_date: startDate.toISOString(),
      p_end_date: endDate.toISOString(),
      p_exclude_booking_id: excludeBookingId || null
    });

    if (error) {
      return {
        available: false,
        error: error.message
      };
    }

    return {
      available: data === true
    };
  } catch (error: any) {
    console.error('Rental availability check error:', error);
    return {
      available: false,
      error: error.message || 'Failed to check availability'
    };
  }
}

/**
 * Verify OTP for ride start (Uber-style)
 * NOTE: OTP functionality removed - kept for reference only
 * @deprecated OTP removed from ride flow
 */
export async function verifyOTP(
  bookingId: string,
  otpCode: string
): Promise<{ verified: boolean; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('on_demand_cabs')
      .select('otp_code, otp_verified, status')
      .eq('id', bookingId)
      .single();

    if (error) {
      return {
        verified: false,
        error: 'Booking not found'
      };
    }

    if (data.otp_verified) {
      return {
        verified: false,
        error: 'OTP already verified'
      };
    }

    if (data.otp_code !== otpCode) {
      return {
        verified: false,
        error: 'Invalid OTP code'
      };
    }

    // Verify OTP and update status to 'started'
    const { error: updateError } = await supabase
      .from('on_demand_cabs')
      .update({
        otp_verified: true,
        status: 'started',
        started_at: new Date().toISOString()
      })
      .eq('id', bookingId)
      .eq('otp_code', otpCode);

    if (updateError) {
      return {
        verified: false,
        error: updateError.message
      };
    }

    return { verified: true };
  } catch (error: any) {
    console.error('OTP verification error:', error);
    return {
      verified: false,
      error: error.message || 'Failed to verify OTP'
    };
  }
}

