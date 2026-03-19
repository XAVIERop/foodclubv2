import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { moveDb as supabase } from '@/lib/moveSupabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, IndianRupee, User, Car, Loader2, CheckCircle, XCircle } from 'lucide-react';
import { toast } from 'sonner';

interface BookingWithVehicle {
  id: string;
  vehicle_id: string;
  start_date: string;
  end_date: string;
  total_price: number;
  status: string;
  student_name: string;
  vehicle_type: string;
  vehicle_model: string;
}

const RentalBookings: React.FC = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<BookingWithVehicle[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchBookings = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      console.log('🔍 RentalBookings: Fetching bookings for user:', user.id, user.email);

      // First, get the rental shop for this user - STRICT shop filtering
      const { data: shopData, error: shopError } = await supabase
        .from('rental_shops')
        .select('id, shop_name, user_id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (shopError) {
        console.error('❌ Error fetching shop:', shopError);
        toast.error('Failed to load shop information.');
        setLoading(false);
        return;
      }

      if (!shopData) {
        console.warn('⚠️ No shop found for user:', user.id);
        setBookings([]);
        setLoading(false);
        return;
      }

      console.log('✅ Shop found:', shopData.shop_name, 'Shop ID:', shopData.id);

      // Get all vehicles for this shop - STRICT shop filtering
      const { data: vehiclesData, error: vehiclesError } = await supabase
        .from('rental_vehicles')
        .select('id, vehicle_type, model, shop_id')
        .eq('shop_id', shopData.id); // Only vehicles from THIS shop

      if (vehiclesError) {
        console.error('❌ Error fetching vehicles:', vehiclesError);
        toast.error('Failed to load vehicles.');
        setLoading(false);
        return;
      }

      console.log('✅ Vehicles found for shop:', vehiclesData?.length || 0);
      if (vehiclesData) {
        vehiclesData.forEach(v => {
          console.log(`   - Vehicle ${v.id}: ${v.vehicle_type} ${v.model} (shop_id: ${v.shop_id})`);
        });
      }

      const vehicleIds = vehiclesData?.map(v => v.id) || [];

      if (vehicleIds.length === 0) {
        console.warn('⚠️ No vehicles found for shop');
        setBookings([]);
        setLoading(false);
        return;
      }

      console.log('🔍 Fetching bookings for vehicle IDs:', vehicleIds);

      // Fetch bookings for these vehicles - STRICT vehicle filtering
      // Note: student_id references auth.users, so we need to manually join with profiles
      const { data: bookingsData, error: bookingsError } = await supabase
        .from('rental_bookings')
        .select(`
          id,
          vehicle_id,
          student_id,
          start_date,
          end_date,
          total_price,
          status,
          created_at
        `)
        .in('vehicle_id', vehicleIds) // Only bookings for vehicles from THIS shop
        .order('created_at', { ascending: false });

      if (bookingsError) {
        console.error('❌ Error fetching bookings:', bookingsError);
        toast.error('Failed to load bookings.');
        setLoading(false);
        return;
      }

      console.log('✅ Bookings found:', bookingsData?.length || 0);
      
      // Fetch student profiles separately since student_id references auth.users
      const studentIds = bookingsData?.map(b => b.student_id).filter(Boolean) || [];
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
      
      if (bookingsData) {
        bookingsData.forEach(b => {
          const studentName = studentProfiles[b.student_id]?.name || 'Unknown';
          console.log(`   - Booking ${b.id}: vehicle_id=${b.vehicle_id}, student=${studentName}, status=${b.status}, created=${b.created_at}`);
        });
      }

      // Combine booking data with vehicle info and filter out rejected bookings
      const formattedBookings: BookingWithVehicle[] = (bookingsData || [])
        .filter(booking => booking.status !== 'rejected') // Don't show rejected bookings
        .map(booking => {
          const vehicle = vehiclesData?.find(v => v.id === booking.vehicle_id);
          return {
            id: booking.id,
            vehicle_id: booking.vehicle_id,
            start_date: booking.start_date,
            end_date: booking.end_date,
            total_price: booking.total_price,
            status: booking.status,
            student_name: studentProfiles[booking.student_id]?.name || 'Unknown',
            vehicle_type: vehicle?.vehicle_type || 'Unknown',
            vehicle_model: vehicle?.model || 'Unknown',
          };
        });

      console.log('✅ Formatted bookings count:', formattedBookings.length);
      setBookings(formattedBookings);
    } catch (error) {
      console.error('Unexpected error fetching bookings:', error);
      toast.error('An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchBookings();
    
    // Set up comprehensive real-time subscription for instant updates
    const subscription = supabase
      .channel('rental-bookings-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'rental_bookings',
        },
        (payload) => {
          console.log('🔄 Real-time: Rental booking changed:', payload.eventType, payload.new?.id, 'Status:', payload.new?.status);
          
          // If this is an UPDATE and status changed, update local state immediately
          if (payload.eventType === 'UPDATE' && payload.new && payload.old) {
            const bookingId = payload.new.id;
            const newStatus = payload.new.status;
            const oldStatus = payload.old.status;
            
            if (newStatus !== oldStatus) {
              console.log('✅ RentalBookings: Status changed from', oldStatus, 'to', newStatus, 'for booking', bookingId);
              // Update local state immediately
              setBookings(prev => prev.map(b => 
                b.id === bookingId ? { ...b, status: newStatus } : b
              ));
              // Don't call fetchBookings() - local state update is enough
              return;
            }
          }
          
          // For INSERT or other changes, refresh from server
          fetchBookings();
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
          console.log('🔄 Real-time: Rental vehicle changed, refreshing bookings...');
          fetchBookings();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, [fetchBookings]);

  const getStatusBadge = (status: string) => {
    const statusColors: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      confirmed: 'bg-green-100 text-green-800',
      completed: 'bg-blue-100 text-blue-800',
      cancelled: 'bg-red-100 text-red-800',
    };

    return (
      <Badge className={statusColors[status] || 'bg-gray-100 text-gray-800'}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleApproveBooking = async (bookingId: string) => {
    try {
      console.log('✅ RentalBookings: Approving booking:', bookingId);
      const { error, data } = await supabase
        .from('rental_bookings')
        .update({ status: 'confirmed' })
        .eq('id', bookingId)
        .eq('status', 'pending')
        .select();

      if (error) {
        console.error('❌ RentalBookings: Error updating booking status:', error);
        throw error;
      }

      if (!data || data.length === 0) {
        console.error('❌ RentalBookings: No rows updated - booking might already be confirmed/rejected');
        toast.error('Booking status update failed - booking may have already been processed');
        return;
      }

      console.log('✅ RentalBookings: Database update successful. Updated booking:', data[0]);

      console.log('✅ RentalBookings: Booking approved successfully', data);
      toast.success('Booking approved!');
      
      // Immediately update local state to change status and hide buttons
      setBookings(prev => {
        const updated = prev.map(b => 
          b.id === bookingId ? { ...b, status: 'confirmed' } : b
        );
        console.log('✅ RentalBookings: Updated local state. Booking status:', updated.find(b => b.id === bookingId)?.status);
        return updated;
      });
      
      // Don't call fetchBookings() immediately - it might fetch stale data
      // The local state update is sufficient, and real-time subscription will handle updates
    } catch (error: any) {
      console.error('❌ Error approving booking:', error);
      toast.error('Failed to approve booking: ' + error.message);
    }
  };

  const handleRejectBooking = async (bookingId: string) => {
    try {
      console.log('❌ RentalBookings: Rejecting booking:', bookingId);
      const { error, data } = await supabase
        .from('rental_bookings')
        .update({ status: 'rejected' })
        .eq('id', bookingId)
        .eq('status', 'pending')
        .select();

      if (error) throw error;

      console.log('✅ RentalBookings: Booking rejected successfully', data);
      toast.success('Booking rejected');
      
      // Immediately remove from local state (rejected bookings should not be shown)
      setBookings(prev => prev.filter(b => b.id !== bookingId));
    } catch (error: any) {
      console.error('❌ Error rejecting booking:', error);
      toast.error('Failed to reject booking: ' + error.message);
    }
  };

  if (loading) {
    return (
      <div className="p-4 flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6 animate-fade-in">
      <div className="space-y-2">
        <h2 className="text-2xl font-bold text-foreground">Rental Bookings</h2>
        <p className="text-muted-foreground">View all bookings for your vehicles</p>
      </div>

      {bookings.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center">
            <Calendar className="w-12 h-12 text-muted-foreground/50 mx-auto mb-3" />
            <p className="text-muted-foreground">No bookings yet</p>
            <p className="text-sm text-muted-foreground/70">Bookings will appear here when students rent your vehicles</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <Card key={booking.id} className="border-0 shadow-md">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Car className="w-5 h-5 text-primary" />
                      {booking.vehicle_type} - {booking.vehicle_model}
                    </CardTitle>
                    <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
                      <User className="w-4 h-4" />
                      {booking.student_name}
                    </p>
                  </div>
                  {getStatusBadge(booking.status)}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="w-4 h-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Start:</span>
                  <span className="font-medium">{formatDate(booking.start_date)}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Clock className="w-4 h-4 text-muted-foreground" />
                  <span className="text-muted-foreground">End:</span>
                  <span className="font-medium">{formatDate(booking.end_date)}</span>
                </div>
                <div className="flex items-center gap-2 text-sm pt-2 border-t">
                  <IndianRupee className="w-4 h-4 text-primary" />
                  <span className="text-muted-foreground">Total:</span>
                  <span className="font-bold text-lg text-primary">₹{booking.total_price.toFixed(2)}</span>
                </div>

                {/* Approve/Reject Buttons for Pending Bookings */}
                {booking.status === 'pending' && (
                  <div className="flex gap-3 pt-3 border-t">
                    <Button
                      variant="outline"
                      onClick={() => handleRejectBooking(booking.id)}
                      className="flex-1 border-red-300 text-red-600 hover:bg-red-50"
                    >
                      <XCircle className="w-4 h-4 mr-2" />
                      Reject
                    </Button>
                    <Button
                      onClick={() => handleApproveBooking(booking.id)}
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Approve
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default RentalBookings;

