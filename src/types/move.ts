export type MoveRole = 'student' | 'driver' | 'rental_owner' | 'admin';

export interface Driver {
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
  price_per_km: number;
  base_fare?: number;
  distance_km?: number;
  current_latitude?: number;
  current_longitude?: number;
}

export interface RentalVehicle {
  id: string;
  vehicle_type: string;
  model: string;
  hourly_rate: number;
  daily_rate: number;
  weekly_rate?: number;
  availability: string;
  shop_name: string;
  image_url?: string;
  features?: string;
}

export interface SharedRide {
  id: string;
  driver_id: string | null;
  route_from: string;
  route_to: string;
  departure_time: string;
  total_seats: number;
  available_seats: number;
  booked_seats?: number;
  price_per_seat: number;
  status: string;
  created_by_student?: boolean;
  student_has_booked?: boolean;
  created_at?: string;
  driver_name?: string;
  driver_photo_url?: string;
  driver_rating?: number;
  vehicle_model?: string;
  vehicle_type?: string;
  vehicle_number?: string;
}

export interface ActiveRide {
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
  status: 'accepted' | 'on_the_way' | 'in_progress';
  price: number;
  scheduled_time?: string;
  otp_code?: string;
  created_at: string;
  accepted_at?: string;
  arrived_at?: string;
  started_at?: string;
}

export interface SoloBooking {
  id: string;
  student_id: string;
  driver_id?: string;
  pickup_location: string;
  drop_location: string;
  pickup_lat?: number;
  pickup_lng?: number;
  drop_lat?: number;
  drop_lng?: number;
  price: number;
  status: string;
  scheduled_time?: string;
  distance_km?: number;
  created_at: string;
}

export interface RentalBooking {
  id: string;
  vehicle_id: string;
  student_id: string;
  start_date: string;
  end_date: string;
  total_price: number;
  status: string;
}

export interface DriverProfile {
  user_id: string;
  vehicle_type: string;
  vehicle_model: string;
  vehicle_number: string;
  rating: number;
  total_rides: number;
  is_online: boolean;
  accepting_rides: boolean;
  price_per_km: number;
  base_fare: number;
  shared_ride_seats: number;
}
