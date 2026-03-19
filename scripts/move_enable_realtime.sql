-- =============================================
-- Enable Supabase Realtime on Move tables
-- Run this in the Supabase SQL Editor
-- =============================================

-- These tables need realtime for live ride tracking and booking updates
ALTER PUBLICATION supabase_realtime ADD TABLE public.on_demand_cabs;
ALTER PUBLICATION supabase_realtime ADD TABLE public.cab_rides;
ALTER PUBLICATION supabase_realtime ADD TABLE public.cab_bookings;
ALTER PUBLICATION supabase_realtime ADD TABLE public.rental_bookings;
ALTER PUBLICATION supabase_realtime ADD TABLE public.driver_profiles;
