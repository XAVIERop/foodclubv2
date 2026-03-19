import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { moveDb as supabase } from '@/lib/moveSupabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Bike, DollarSign, Calendar, Plus, ArrowLeft, ArrowRight, Package, Edit, Trash2, Car, Truck, CheckCircle, XCircle, Clock, User } from 'lucide-react';
import { toast } from 'sonner';

interface RentalShop {
  id: string;
  user_id: string;
  shop_name: string;
  created_at: string;
}

interface RentalVehicle {
  id: string;
  vehicle_type: string;
  model: string;
  hourly_rate: number;
  daily_rate: number;
  availability: string;
  image_url?: string;
  created_at: string;
}

interface VehicleBooking {
  id: string;
  vehicle_id: string;
  student_name: string;
  student_id?: string;
  start_date: string;
  end_date: string;
  total_price: number;
  status: string;
  vehicle_model?: string;
  vehicle_type?: string;
}

interface BookingWithProfile {
  id: string;
  vehicle_id: string;
  start_date: string;
  end_date: string;
  total_price: number;
  status: string;
  profiles: {
    name: string;
  };
}

interface PendingBooking {
  id: string;
  vehicle_id: string;
  student_id: string;
  student_name: string;
  start_date: string;
  end_date: string;
  total_price: number;
  vehicle_model: string;
  vehicle_type: string;
}

const RentalOwnerDashboard: React.FC = () => {
  const { user } = useAuth();
  const [shop, setShop] = useState<RentalShop | null>(null);
  const [vehicles, setVehicles] = useState<RentalVehicle[]>([]);
  const [bookings, setBookings] = useState<VehicleBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingBooking, setPendingBooking] = useState<PendingBooking | null>(null);
  const [shownBookingIds, setShownBookingIds] = useState<Set<string>>(new Set());
  const [approvedBookingConfirmation, setApprovedBookingConfirmation] = useState<{
    open: boolean;
    studentName: string;
    vehicleModel: string;
    pickupTime: string;
  } | null>(null);
  const [editingVehicle, setEditingVehicle] = useState<RentalVehicle | null>(null);
  const [editVehicleData, setEditVehicleData] = useState({
    vehicle_type: '',
    model: '',
    year: new Date().getFullYear().toString(),
    hourly_rate: '',
    daily_rate: '',
    weekly_rate: '',
  });

  const fetchShopData = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);

      const { data: shopData } = await supabase
        .from('rental_shops')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (shopData) {
        setShop(shopData);

        // Fetch vehicles
        const { data: vehiclesData } = await supabase
          .from('rental_vehicles')
          .select('*')
          .eq('shop_id', shopData.id);

        setVehicles(vehiclesData || []);

        // Fetch bookings - fixed query to properly join with vehicles
        const vehicleIds = vehiclesData?.map(v => v.id) || [];
        let formattedBookings: VehicleBooking[] = [];

        if (vehicleIds.length > 0) {
          const { data: bookingsData, error: bookingsError } = await supabase
            .from('rental_bookings')
            .select(`
              id,
              vehicle_id,
              start_date,
              end_date,
              total_price,
              status,
              student_id,
              rental_vehicles!rental_bookings_vehicle_id_fkey(model, vehicle_type)
            `)
            .in('vehicle_id', vehicleIds);

          if (bookingsError) {
            console.error('Error fetching bookings:', bookingsError);
            // Don't fail the whole request if bookings fail
          } else if (bookingsData) {
            // Fetch student profiles separately since student_id references auth.users, not profiles directly
            const studentIds = bookingsData?.map((b: any) => b.student_id).filter(Boolean) || [];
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

            // Filter out rejected bookings - they shouldn't be displayed
            formattedBookings = bookingsData
              .filter((booking: any) => booking.status !== 'rejected')
              .map((booking: any) => ({
                id: booking.id,
                vehicle_id: booking.vehicle_id,
                student_name: studentProfiles[booking.student_id]?.name || 'Unknown',
                student_id: booking.student_id,
                start_date: booking.start_date,
                end_date: booking.end_date,
                total_price: booking.total_price,
                status: booking.status,
                vehicle_model: booking.rental_vehicles?.model,
                vehicle_type: booking.rental_vehicles?.vehicle_type,
              }));
          }
        }

        // Double-check: filter out any rejected bookings that might have slipped through
        const finalBookings = formattedBookings.filter(b => b.status !== 'rejected');
        console.log('✅ RentalOwnerDashboard: Setting bookings. Total:', finalBookings.length, 'Filtered out rejected:', formattedBookings.length - finalBookings.length);
        setBookings(finalBookings);
      }
    } catch (error) {
      console.error('Error fetching shop data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchShopData();
  }, [user]); // Remove fetchShopData from dependencies to prevent infinite loops

  // Check for existing pending bookings when dashboard loads (only once)
  useEffect(() => {
    if (!shop || !user || vehicles.length === 0) return;

    const checkPendingBookings = async () => {
      const vehicleIds = vehicles.map(v => v.id);
      if (vehicleIds.length === 0) return;

      // Check if there are any pending bookings that haven't been shown yet
      const { data: pendingBookings, error } = await supabase
        .from('rental_bookings')
        .select(`
          id,
          vehicle_id,
          student_id,
          start_date,
          end_date,
          total_price,
          status,
          rental_vehicles!rental_bookings_vehicle_id_fkey(model, vehicle_type)
        `)
        .in('vehicle_id', vehicleIds)
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
        .limit(1);

      if (error) {
        console.error('Error checking pending bookings:', error);
        return;
      }

      // Fetch student profile separately
      let studentName = 'Unknown';
      if (pendingBookings && pendingBookings.length > 0 && pendingBookings[0].student_id) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('name')
          .eq('user_id', pendingBookings[0].student_id)
          .single();
        if (profileData) {
          studentName = profileData.name;
        }
      }

      // Show the most recent pending booking if one exists AND we haven't shown it yet
      if (pendingBookings && pendingBookings.length > 0 && !pendingBooking) {
        const booking = pendingBookings[0];

        // Don't show if we've already shown this booking
        if (shownBookingIds.has(booking.id)) {
          console.log('⚠️ RentalOwnerDashboard: Booking already shown, skipping');
          return;
        }

        const pendingBookingData: PendingBooking = {
          id: booking.id,
          vehicle_id: booking.vehicle_id,
          student_id: booking.student_id,
          student_name: studentName,
          start_date: booking.start_date,
          end_date: booking.end_date,
          total_price: booking.total_price,
          vehicle_model: booking.rental_vehicles?.model || 'Unknown',
          vehicle_type: booking.rental_vehicles?.vehicle_type || 'Unknown',
        };
        setPendingBooking(pendingBookingData);
        setShownBookingIds(prev => new Set([...prev, booking.id]));
        toast.success('New rental booking request!', {
          description: `${pendingBookingData.student_name} wants to rent ${pendingBookingData.vehicle_model}`,
          duration: 5000,
        });
      }
    };

    checkPendingBookings();
  }, [shop, user, vehicles, pendingBooking, shownBookingIds]);

  // Real-time subscription for new pending bookings
  useEffect(() => {
    if (!shop || !user) return;

    // Get vehicle IDs for this shop
    const vehicleIds = vehicles.map(v => v.id);
    if (vehicleIds.length === 0) {
      console.log('⚠️ RentalOwnerDashboard: No vehicles found, skipping subscription');
      return;
    }

    console.log('🔔 RentalOwnerDashboard: Setting up real-time subscription for vehicles:', vehicleIds);

    const channel = supabase
      .channel('rental-bookings-updates')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'rental_bookings',
        },
        async (payload: any) => {
          console.log('🔔 RentalOwnerDashboard: Booking INSERT event received:', payload.new);

          // Check if this booking is for one of our vehicles and is pending
          const bookingVehicleId = payload.new.vehicle_id;
          const bookingStatus = payload.new.status;

          if (!vehicleIds.includes(bookingVehicleId)) {
            console.log('⚠️ RentalOwnerDashboard: Booking is not for our vehicles, ignoring');
            return;
          }

          // Only show INSERT events for pending bookings (not rejected or confirmed)
          if (bookingStatus !== 'pending') {
            console.log('⚠️ RentalOwnerDashboard: Booking status is not pending, ignoring');
            return;
          }

          console.log('✅ RentalOwnerDashboard: New pending booking received for our vehicle:', payload.new);

          // Fetch full booking details with student and vehicle info
          const { data: bookingData, error } = await supabase
            .from('rental_bookings')
            .select(`
              id,
              vehicle_id,
              student_id,
              start_date,
              end_date,
              total_price,
              status,
              rental_vehicles!rental_bookings_vehicle_id_fkey(model, vehicle_type)
            `)
            .eq('id', payload.new.id)
            .single();

          if (error || !bookingData) {
            console.error('❌ Error fetching booking details:', error);
            return;
          }

          // Fetch student profile separately
          let studentName = 'Unknown';
          if (bookingData.student_id) {
            const { data: profileData } = await supabase
              .from('profiles')
              .select('name')
              .eq('user_id', bookingData.student_id)
              .single();
            if (profileData) {
              studentName = profileData.name;
            }
          }

          const pendingBookingData: PendingBooking = {
            id: bookingData.id,
            vehicle_id: bookingData.vehicle_id,
            student_id: bookingData.student_id,
            student_name: studentName,
            start_date: bookingData.start_date,
            end_date: bookingData.end_date,
            total_price: bookingData.total_price,
            vehicle_model: bookingData.rental_vehicles?.model || 'Unknown',
            vehicle_type: bookingData.rental_vehicles?.vehicle_type || 'Unknown',
          };

          // Don't show if we've already shown this booking OR if dialog is already open
          if (shownBookingIds.has(pendingBookingData.id) || pendingBooking !== null) {
            console.log('⚠️ RentalOwnerDashboard: Booking already shown or dialog open, skipping');
            return;
          }

          console.log('✅ RentalOwnerDashboard: Setting pending booking dialog:', pendingBookingData);
          setPendingBooking(pendingBookingData);
          setShownBookingIds(prev => new Set([...prev, pendingBookingData.id]));
          toast.success('New rental booking request!', {
            description: `${pendingBookingData.student_name} wants to rent ${pendingBookingData.vehicle_model}`,
            duration: 5000,
          });
        }
      )
      .subscribe();

    console.log('✅ RentalOwnerDashboard: Real-time subscription active');

    return () => {
      console.log('🔔 RentalOwnerDashboard: Cleaning up subscription');
      supabase.removeChannel(channel);
    };
  }, [shop, user, vehicles, pendingBooking]);

  const handleApproveBooking = async (bookingId: string) => {
    try {
      // Get booking details before updating - check both bookings array and pendingBooking
      let booking = bookings.find(b => b.id === bookingId);
      if (!booking && pendingBooking && pendingBooking.id === bookingId) {
        booking = {
          id: pendingBooking.id,
          vehicle_id: pendingBooking.vehicle_id,
          student_name: pendingBooking.student_name,
          student_id: pendingBooking.student_id,
          start_date: pendingBooking.start_date,
          end_date: pendingBooking.end_date,
          total_price: pendingBooking.total_price,
          status: 'pending',
          vehicle_model: pendingBooking.vehicle_model,
          vehicle_type: pendingBooking.vehicle_type || 'Unknown',
        };
      }

      if (!booking) {
        console.error('❌ Booking not found:', bookingId);
        toast.error('Booking not found');
        return;
      }

      console.log('✅ RentalOwnerDashboard: Approving booking:', bookingId, booking);

      const { data: updateData, error } = await supabase
        .from('rental_bookings')
        .update({ status: 'confirmed' })
        .eq('id', bookingId)
        .eq('status', 'pending')
        .select();

      if (error) {
        console.error('❌ RentalOwnerDashboard: Error updating booking status:', error);
        throw error;
      }

      if (!updateData || updateData.length === 0) {
        console.error('❌ RentalOwnerDashboard: No rows updated - booking might already be confirmed/rejected or not found');
        toast.error('Booking status update failed - booking may have already been processed');
        return;
      }

      console.log('✅ RentalOwnerDashboard: Database update successful. Updated booking:', updateData[0]);

      // Close pending booking dialog
      setPendingBooking(null);

      // Update local state immediately
      setBookings(prev => prev.map(b =>
        b.id === bookingId ? { ...b, status: 'confirmed' } : b
      ));

      // Show confirmation dialog with student name and pickup time
      // Store booking data before any async operations
      const confirmationData = {
        open: true,
        studentName: booking.student_name,
        vehicleModel: booking.vehicle_model || 'vehicle',
        pickupTime: new Date(booking.start_date).toLocaleString('en-IN', {
          weekday: 'long',
          day: '2-digit',
          month: 'long',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }),
      };

      console.log('✅ RentalOwnerDashboard: Showing approval confirmation dialog', confirmationData);

      // Set the dialog state immediately
      console.log('✅ RentalOwnerDashboard: Setting approval confirmation dialog state NOW');
      setApprovedBookingConfirmation(confirmationData);

      // Also show a toast to ensure user sees feedback
      toast.success('Booking approved!', {
        description: `${booking.student_name} will come on ${confirmationData.pickupTime}`,
        duration: 3000,
      });

      // Don't call fetchShopData() - it will reset the dialog state
      // The local state update is enough, and real-time will handle new bookings
    } catch (error: any) {
      console.error('Error approving booking:', error);
      toast.error('Failed to approve booking: ' + error.message);
    }
  };

  const handleRejectBooking = async (bookingId: string) => {
    try {
      console.log('❌ RentalOwnerDashboard: Rejecting booking:', bookingId);

      const { data: updateData, error } = await supabase
        .from('rental_bookings')
        .update({ status: 'rejected' })
        .eq('id', bookingId)
        .eq('status', 'pending')
        .select();

      if (error) {
        console.error('❌ RentalOwnerDashboard: Error rejecting booking:', error);
        throw error;
      }

      if (!updateData || updateData.length === 0) {
        console.error('❌ RentalOwnerDashboard: No rows updated - booking might already be confirmed/rejected or not found');
        toast.error('Booking rejection failed - booking may have already been processed');
        return;
      }

      console.log('✅ RentalOwnerDashboard: Database update successful. Rejected booking:', updateData[0]);

      toast.success('Booking rejected');
      // Close dialog immediately
      setPendingBooking(null);

      // Immediately remove from local state (rejected bookings should not be shown)
      setBookings(prev => {
        const filtered = prev.filter(b => b.id !== bookingId);
        console.log('✅ RentalOwnerDashboard: Booking rejected and removed. Remaining bookings:', filtered.length);
        return filtered;
      });

      // Also remove from shownBookingIds to prevent it from reappearing
      setShownBookingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(bookingId);
        return newSet;
      });

      // Don't refresh - we've already removed it from state
      // fetchShopData() would bring it back if filtering isn't working
      console.log('✅ RentalOwnerDashboard: Booking rejected and removed from display');
    } catch (error: any) {
      console.error('Error rejecting booking:', error);
      toast.error('Failed to reject booking: ' + error.message);
    }
  };

  // Calculate stats for compact summary strip
  const totalVehicles = vehicles.length;
  const activeRentals = bookings.filter(b => b.status === 'confirmed').length;
  const todayRevenue = bookings
    .filter(b => {
      const bookingDate = new Date(b.start_date);
      const today = new Date();
      return b.status === 'completed' && 
             bookingDate.toDateString() === today.toDateString();
    })
    .reduce((sum, b) => sum + b.total_price, 0);
  const pendingBookings = bookings.filter(b => b.status === 'pending').length;
  const futureBookings = bookings.filter(b => {
    const bookingDate = new Date(b.start_date);
    return b.status === 'confirmed' && bookingDate > new Date();
  }).length;

  const stats = [
    { icon: Bike, label: 'Total Vehicles', value: totalVehicles },
    { icon: Calendar, label: 'Active Rentals', value: activeRentals },
    { icon: DollarSign, label: "Today's Revenue", value: `₹${todayRevenue.toFixed(2)}` },
    { icon: Clock, label: 'Pending/Future', value: `${pendingBookings}/${futureBookings}` },
  ];

  const handleAddVehicle = async (vehicleData: { vehicle_type: string; model: string; hourly_rate: number; daily_rate: number }) => {
    if (!shop) return;

    try {
      const { error } = await supabase
        .from('rental_vehicles')
        .insert({
          shop_id: shop.id,
          vehicle_type: vehicleData.vehicle_type,
          model: vehicleData.model,
          hourly_rate: vehicleData.hourly_rate,
          daily_rate: vehicleData.daily_rate,
          availability: 'available',
        });

      if (error) throw error;

      toast.success('Vehicle added successfully');
      fetchShopData();
    } catch (error) {
      console.error('Error adding vehicle:', error);
      toast.error('Failed to add vehicle');
    }
  };

  const handleDeleteVehicle = async (vehicleId: string) => {
    try {
      const { error } = await supabase
        .from('rental_vehicles')
        .delete()
        .eq('id', vehicleId);

      if (error) throw error;

      toast.success('Vehicle deleted successfully');
      fetchShopData();
    } catch (error) {
      console.error('Error deleting vehicle:', error);
      toast.error('Failed to delete vehicle');
    }
  };

  const handleEditVehicle = (vehicle: RentalVehicle) => {
    setEditingVehicle(vehicle);
    setEditVehicleData({
      vehicle_type: vehicle.vehicle_type,
      model: vehicle.model,
      year: (vehicle as any).year?.toString() || new Date().getFullYear().toString(),
      hourly_rate: vehicle.hourly_rate?.toString() || '',
      daily_rate: vehicle.daily_rate?.toString() || '',
      weekly_rate: vehicle.weekly_rate?.toString() || '',
    });
  };

  const handleUpdateVehicle = async () => {
    if (!editingVehicle) return;

    if (!editVehicleData.vehicle_type || !editVehicleData.model || !editVehicleData.daily_rate) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      const { error } = await supabase
        .from('rental_vehicles')
        .update({
          vehicle_type: editVehicleData.vehicle_type,
          model: editVehicleData.model,
          year: editVehicleData.year ? parseInt(editVehicleData.year) : new Date().getFullYear(),
          hourly_rate: editVehicleData.hourly_rate ? parseFloat(editVehicleData.hourly_rate) : null,
          daily_rate: parseFloat(editVehicleData.daily_rate),
          weekly_rate: editVehicleData.weekly_rate ? parseFloat(editVehicleData.weekly_rate) : null,
        })
        .eq('id', editingVehicle.id);

      if (error) throw error;

      toast.success('Vehicle updated successfully');
      setEditingVehicle(null);
      fetchShopData();
    } catch (error) {
      console.error('Error updating vehicle:', error);
      toast.error('Failed to update vehicle');
    }
  };

  const getVehicleIcon = (type: string) => {
    switch (type) {
      case 'car': return Car;
      case 'bike': return Bike;
      case 'scooty': return Bike;
      default: return Car;
    }
  };

  const quickActions = [
    {
      icon: Plus,
      title: 'Add Vehicle',
      description: 'List a new vehicle',
      path: '/move/add-vehicle',
    },
    {
      icon: Bike,
      title: 'My Vehicles',
      description: 'Manage your fleet',
      path: '/move/my-vehicles',
    },
    {
      icon: Calendar,
      title: 'Bookings',
      description: 'View all bookings',
      path: '/move/rental-bookings',
    },
  ];

  return (
    <div className="p-3 sm:p-4 space-y-3 animate-fade-in bg-[#F6F7F8] min-h-screen">
      {/* Back to Move */}
      <div className="flex items-center gap-2 mb-1">
        <Link to="/move" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back to Move
        </Link>
      </div>
      {/* Compact Summary Strip - Owner Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {stats.map((stat) => (
          <Card key={stat.label} className="border border-[#E5E7EB] shadow-[0_1px_4px_rgba(15,23,42,0.06)] bg-white rounded-[10px]">
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-md bg-slate-100 flex items-center justify-center flex-shrink-0">
                  <stat.icon className="w-4 h-4 text-slate-600" />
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

      {/* Quick Actions - Compact Row */}
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-foreground">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          {quickActions.map((action) => (
            <Link key={action.path} to={action.path}>
              <Card className="border border-[#E5E7EB] shadow-[0_1px_4px_rgba(15,23,42,0.06)] bg-white rounded-[10px] hover:shadow-[0_2px_8px_rgba(15,23,42,0.12)] transition-all">
                <CardContent className="p-3">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md bg-slate-100 flex items-center justify-center flex-shrink-0">
                      <action.icon className="w-3.5 h-3.5 text-slate-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-semibold text-foreground truncate">{action.title}</h4>
                      <p className="text-[10px] text-muted-foreground truncate">{action.description}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      {/* Vehicles Section - List/Table Style */}
      {vehicles.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Vehicles</h3>
            <Link to="/move/my-vehicles">
              <Button variant="ghost" size="sm" className="text-xs h-7 px-2">
                View All
                <ArrowRight className="w-3 h-3 ml-1" />
              </Button>
            </Link>
          </div>
          <div className="space-y-1">
            {vehicles.slice(0, 5).map((vehicle) => {
              const IconComponent = getVehicleIcon(vehicle.vehicle_type);
              // Calculate today's earnings for this vehicle
              const vehicleTodayEarnings = bookings
                .filter(b => {
                  const bookingDate = new Date(b.start_date);
                  const today = new Date();
                  return b.vehicle_id === vehicle.id && 
                         b.status === 'completed' && 
                         bookingDate.toDateString() === today.toDateString();
                })
                .reduce((sum, b) => sum + b.total_price, 0);
              
              return (
                <Card key={vehicle.id} className="border border-[#E5E7EB] shadow-[0_1px_4px_rgba(15,23,42,0.06)] bg-white rounded-[10px] hover:shadow-[0_2px_8px_rgba(15,23,42,0.12)] transition-all">
                  <CardContent className="p-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-md bg-slate-100 flex items-center justify-center flex-shrink-0">
                        <IconComponent className="w-4 h-4 text-slate-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <h4 className="text-sm font-semibold text-foreground truncate">{vehicle.model}</h4>
                          <Badge className={`text-[10px] px-1.5 py-0.5 rounded-md ${
                            vehicle.availability === 'available' 
                              ? 'bg-green-50 text-green-700 border border-green-200' 
                              : vehicle.availability === 'booked'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}>
                            {vehicle.availability}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span>{vehicle.vehicle_type}</span>
                          <span>•</span>
                          <span>₹{vehicle.daily_rate}/day</span>
                          {vehicleTodayEarnings > 0 && (
                            <>
                              <span>•</span>
                              <span className="text-green-600 font-medium">₹{vehicleTodayEarnings.toFixed(2)} today</span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          className="h-7 w-7 p-0 hover:bg-blue-50 hover:text-blue-600"
                          onClick={() => handleEditVehicle(vehicle)}
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDeleteVehicle(vehicle.id)}
                          className="h-7 w-7 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Empty State for Vehicles - Compact */}
      {vehicles.length === 0 && (
        <Card className="border border-[#E5E7EB] shadow-[0_1px_4px_rgba(15,23,42,0.06)] bg-white rounded-[10px]">
          <CardContent className="p-6 text-center">
            <Package className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm font-medium text-foreground mb-1">No vehicles listed yet</p>
            <p className="text-xs text-muted-foreground mb-4">Start by adding your first vehicle</p>
            <Link to="/move/add-vehicle">
              <Button size="sm" className="bg-primary hover:bg-primary/90 text-white rounded-md">
                <Plus className="w-3.5 h-3.5 mr-1.5" />
                Add Vehicle
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Earnings Section - Compact Today/Week/Month */}
      {bookings.filter(b => b.status === 'completed').length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-foreground">Earnings</h3>
          <Card className="border border-[#E5E7EB] shadow-[0_1px_4px_rgba(15,23,42,0.06)] bg-white rounded-[10px]">
            <CardContent className="p-3">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <p className="text-[10px] text-muted-foreground mb-1">Today</p>
                  <p className="text-base font-bold text-foreground">₹{todayRevenue.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground mb-1">This Week</p>
                  <p className="text-base font-bold text-foreground">
                    ₹{bookings
                      .filter(b => {
                        const bookingDate = new Date(b.start_date);
                        const weekAgo = new Date();
                        weekAgo.setDate(weekAgo.getDate() - 7);
                        return b.status === 'completed' && bookingDate >= weekAgo;
                      })
                      .reduce((sum, b) => sum + b.total_price, 0)
                      .toFixed(2)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground mb-1">This Month</p>
                  <p className="text-base font-bold text-foreground">
                    ₹{bookings
                      .filter(b => {
                        const bookingDate = new Date(b.start_date);
                        const monthAgo = new Date();
                        monthAgo.setMonth(monthAgo.getMonth() - 1);
                        return b.status === 'completed' && bookingDate >= monthAgo;
                      })
                      .reduce((sum, b) => sum + b.total_price, 0)
                      .toFixed(2)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Pending Bookings Section - Compact List */}
      {bookings.filter(b => b.status === 'pending' && b.status !== 'rejected').length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-foreground">Pending Bookings</h3>
          <div className="space-y-1">
            {bookings
              .filter(b => b.status === 'pending' && b.status !== 'rejected')
              .map((booking) => (
                <Card key={booking.id} className="border border-[#F59E0B]/30 shadow-[0_1px_4px_rgba(15,23,42,0.06)] bg-white rounded-[10px]">
                  <CardContent className="p-3">
                    <div className="space-y-2">
                      {/* Header - Compact */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-[#F59E0B] flex-shrink-0" />
                          <span className="text-sm font-semibold text-foreground">{booking.student_name}</span>
                          <Badge className="bg-[#F59E0B] text-white border-0 text-[10px] px-1.5 py-0.5 rounded-md">
                            Pending
                          </Badge>
                        </div>
                      </div>

                      {/* Vehicle, Period, Price - Inline */}
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs">
                          <Car className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                          <span className="text-muted-foreground">{booking.vehicle_model || 'Unknown'}</span>
                          <span className="text-muted-foreground">•</span>
                          <span className="text-muted-foreground">{booking.vehicle_type || 'Unknown'}</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <Clock className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                          <span className="text-muted-foreground">
                            {new Date(booking.start_date).toLocaleDateString('en-IN', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                          <span className="text-muted-foreground">→</span>
                          <span className="text-muted-foreground">
                            {new Date(booking.end_date).toLocaleDateString('en-IN', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <DollarSign className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                          <span className="text-sm font-bold text-foreground">₹{booking.total_price.toFixed(2)}</span>
                        </div>
                      </div>

                      {/* Action Buttons - Compact */}
                      <div className="flex gap-2 pt-2 mt-2 border-t border-[#E5E7EB]">
                        <Button
                          variant="outline"
                          onClick={() => handleRejectBooking(booking.id)}
                          className="flex-1 border border-red-300 text-red-600 hover:bg-red-50 text-xs h-8 rounded-md"
                        >
                          <XCircle className="w-3.5 h-3.5 mr-1.5" />
                          Reject
                        </Button>
                        <Button
                          onClick={() => handleApproveBooking(booking.id)}
                          className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs h-8 rounded-md"
                        >
                          <CheckCircle className="w-3.5 h-3.5 mr-1.5" />
                          Approve
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
          </div>
        </div>
      )}

      {/* Pending Booking Approval Dialog */}
      <Dialog open={pendingBooking !== null} onOpenChange={(open) => {
        if (!open) setPendingBooking(null);
      }}>
        <DialogContent className="sm:max-w-[500px] max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold flex items-center gap-2">
              <Package className="w-5 h-5 text-primary" />
              New Rental Booking Request
            </DialogTitle>
            <DialogDescription>
              A student has requested to rent a vehicle from your shop
            </DialogDescription>
          </DialogHeader>
          {pendingBooking && (
            <div className="space-y-4 mt-4">
              {/* Student Info */}
              <div className="bg-muted/30 rounded-lg p-4 border border-border">
                <div className="flex items-center gap-2 mb-2">
                  <User className="w-5 h-5 text-primary" />
                  <span className="font-semibold text-base">{pendingBooking.student_name}</span>
                </div>
              </div>

              {/* Vehicle Info */}
              <div className="space-y-2">
                <div className="flex items-start gap-2">
                  <Car className="w-5 h-5 text-primary mt-0.5" />
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground mb-0.5">VEHICLE</p>
                    <p className="text-sm font-medium text-foreground">
                      {pendingBooking.vehicle_model} ({pendingBooking.vehicle_type})
                    </p>
                  </div>
                </div>

                {/* Rental Period */}
                <div className="flex items-start gap-2">
                  <Clock className="w-5 h-5 text-primary mt-0.5" />
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground mb-0.5">RENTAL PERIOD</p>
                    <p className="text-sm font-medium text-foreground">
                      {new Date(pendingBooking.start_date).toLocaleString('en-IN', {
                        weekday: 'short',
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      to {new Date(pendingBooking.end_date).toLocaleString('en-IN', {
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

                {/* Price */}
                <div className="flex items-start gap-2">
                  <DollarSign className="w-5 h-5 text-primary mt-0.5" />
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground mb-0.5">TOTAL PRICE</p>
                    <p className="text-lg font-bold text-foreground">₹{pendingBooking.total_price.toFixed(2)}</p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4">
                <Button
                  variant="outline"
                  onClick={() => handleRejectBooking(pendingBooking.id)}
                  className="flex-1 border-red-300 text-red-600 hover:bg-red-50"
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Reject
                </Button>
                <Button
                  onClick={() => handleApproveBooking(pendingBooking.id)}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Approve
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Approval Confirmation Dialog */}
      <Dialog
        open={approvedBookingConfirmation !== null && approvedBookingConfirmation.open === true}
        onOpenChange={(open) => {
          console.log('🔔 Approval dialog onOpenChange:', open);
          if (!open) {
            console.log('🔔 Closing approval dialog');
            setApprovedBookingConfirmation(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              Booking Approved!
            </DialogTitle>
            <DialogDescription>
              The rental booking has been confirmed
            </DialogDescription>
          </DialogHeader>
          {approvedBookingConfirmation && (
            <div className="space-y-4 mt-4">
              <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                <p className="text-sm font-medium text-foreground text-center">
                  <span className="font-semibold">{approvedBookingConfirmation.studentName}</span> will come to pick up{' '}
                  <span className="font-semibold">{approvedBookingConfirmation.vehicleModel}</span> on{' '}
                  <span className="font-semibold text-primary">{approvedBookingConfirmation.pickupTime}</span>
                </p>
              </div>
              <Button
                onClick={() => setApprovedBookingConfirmation(null)}
                className="w-full bg-primary hover:bg-primary/90"
              >
                Got it!
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Vehicle Dialog */}
      <Dialog open={editingVehicle !== null} onOpenChange={(open) => {
        if (!open) setEditingVehicle(null);
      }}>
        <DialogContent className="sm:max-w-[500px] max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Vehicle</DialogTitle>
            <DialogDescription>
              Update vehicle details and pricing
            </DialogDescription>
          </DialogHeader>
          {editingVehicle && (
            <div className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Vehicle Type *</Label>
                <Select
                  value={editVehicleData.vehicle_type}
                  onValueChange={(value) => setEditVehicleData({ ...editVehicleData, vehicle_type: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Bike">Bike</SelectItem>
                    <SelectItem value="Scooty">Scooty</SelectItem>
                    <SelectItem value="Car">Car</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-model">Model / Name *</Label>
                <Input
                  id="edit-model"
                  placeholder="e.g., Honda Activa, Royal Enfield Classic"
                  value={editVehicleData.model}
                  onChange={(e) => setEditVehicleData({ ...editVehicleData, model: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-year">Year *</Label>
                <Input
                  id="edit-year"
                  type="number"
                  placeholder="2024"
                  min="1900"
                  max={new Date().getFullYear() + 1}
                  value={editVehicleData.year}
                  onChange={(e) => setEditVehicleData({ ...editVehicleData, year: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-hourly">Hourly (₹)</Label>
                  <Input
                    id="edit-hourly"
                    type="number"
                    placeholder="50"
                    value={editVehicleData.hourly_rate}
                    onChange={(e) => setEditVehicleData({ ...editVehicleData, hourly_rate: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-daily">Daily (₹) *</Label>
                  <Input
                    id="edit-daily"
                    type="number"
                    placeholder="300"
                    value={editVehicleData.daily_rate}
                    onChange={(e) => setEditVehicleData({ ...editVehicleData, daily_rate: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-weekly">Weekly (₹)</Label>
                  <Input
                    id="edit-weekly"
                    type="number"
                    placeholder="1500"
                    value={editVehicleData.weekly_rate}
                    onChange={(e) => setEditVehicleData({ ...editVehicleData, weekly_rate: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setEditingVehicle(null)}
                  className="flex-1 rounded-md"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleUpdateVehicle}
                  className="flex-1 bg-primary hover:bg-primary/90 text-white rounded-md"
                >
                  Save Changes
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default RentalOwnerDashboard;
