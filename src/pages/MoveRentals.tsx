import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { moveDb as supabase } from '@/lib/moveSupabase';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Bike, Car, Search, Star, DollarSign, Loader2, Calendar, Clock, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { checkRentalAvailability } from '@/utils/atomicBooking';

interface RentalVehicle {
  id: string;
  vehicle_type: string;
  model: string;
  image_url: string | null;
  hourly_rate: number | null;
  daily_rate: number;
  weekly_rate: number | null;
  availability: string;
  features: string[] | null;
  shop?: {
    shop_name: string;
    rating: number;
  };
}

const vehicleIcons: Record<string, React.ElementType> = {
  bike: Bike,
  scooty: Bike,
  car: Car,
  default: Car,
};

const Rentals: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [vehicles, setVehicles] = useState<RentalVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<RentalVehicle | null>(null);
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [bookingData, setBookingData] = useState({
    start_date: '',
    end_date: '',
    rental_type: 'daily' as 'hourly' | 'daily',
  });
  const [isBooking, setIsBooking] = useState(false);

  const vehicleTypes = ['All', 'Bike', 'Scooty', 'Car'];

  useEffect(() => {
    fetchVehicles();

    // Set up real-time subscription for vehicle availability changes
    const subscription = supabase
      .channel('rentals-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'rental_vehicles',
        },
        () => {
          console.log('🔄 Real-time: Rental vehicle changed, refreshing...');
          fetchVehicles();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'rental_bookings',
        },
        () => {
          console.log('🔄 Real-time: Rental booking changed, refreshing vehicles...');
          fetchVehicles();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, []);

  const handleBooking = async () => {
    if (!user || !selectedVehicle || !bookingData.start_date || !bookingData.end_date) return;

    setIsBooking(true);

    try {
      const start = new Date(bookingData.start_date);
      const end = new Date(bookingData.end_date);

      // Validate dates
      if (start >= end) {
        toast.error('End date must be after start date');
        setIsBooking(false);
        return;
      }

      // Check for time conflicts BEFORE booking
      console.log('🔍 Rentals: Checking availability for vehicle:', selectedVehicle.id);
      console.log('   - Requested start:', start.toISOString());
      console.log('   - Requested end:', end.toISOString());

      const availabilityResult = await checkRentalAvailability(
        selectedVehicle.id,
        start,
        end
      );

      if (!availabilityResult.available) {
        toast.error(
          availabilityResult.error ||
          'Vehicle is already booked during this time. Please choose a different time window.'
        );
        setIsBooking(false);
        return;
      }

      console.log('✅ Vehicle is available for booking (time-window verified)');

      let totalPrice = 0;
      if (bookingData.rental_type === 'hourly' && selectedVehicle.hourly_rate) {
        const hours = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60));
        totalPrice = hours * selectedVehicle.hourly_rate;
      } else {
        const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
        totalPrice = days * selectedVehicle.daily_rate;
      }

      const { error } = await supabase.from('rental_bookings').insert({
        vehicle_id: selectedVehicle.id,
        student_id: user.id,
        start_date: start.toISOString(),
        end_date: end.toISOString(),
        total_price: totalPrice,
        status: 'pending',
      });

      if (error) {
        console.error('Booking error:', error);
        toast.error('Failed to book vehicle: ' + error.message);
      } else {
        toast.success('Booking request sent! Rental owner will confirm.');
        setBookingDialogOpen(false);
        setBookingData({
          start_date: '',
          end_date: '',
          rental_type: 'daily',
        });
        setSelectedVehicle(null);
      }
    } catch (error) {
      console.error('Error booking vehicle:', error);
      toast.error('Failed to book vehicle');
    } finally {
      setIsBooking(false);
    }
  };

  const fetchVehicles = async () => {
    try {
      const { data, error } = await supabase
        .from('rental_vehicles')
        .select(`
          *,
          shop:rental_shops(shop_name, rating)
        `)
        .eq('availability', 'available')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching vehicles:', error);
        setVehicles([]);
        setLoading(false);
        return;
      }

      // NOTE: Show ALL vehicles - time conflict checking happens during booking
      // The check_rental_availability function will prevent double-booking for specific time windows
      // This allows vehicles to be visible even when booked, as long as the requested time doesn't conflict
      // Example: Vehicle booked 26 Jan 10 AM - 4 PM, still visible for booking 26 Jan 8 AM or 26 Jan 5 PM
      if (data && data.length > 0) {
        setVehicles(data);
      } else {
        setVehicles([]);
      }
    } catch (error) {
      console.error('Error in fetchVehicles:', error);
      setVehicles([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredVehicles = vehicles.filter((vehicle) => {
    const matchesSearch = vehicle.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
      vehicle.vehicle_type.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = !selectedType || selectedType === 'All' ||
      vehicle.vehicle_type.toLowerCase() === selectedType.toLowerCase();
    return matchesSearch && matchesType;
  });

  // Group filtered vehicles by shop for shop-based sections
  const vehiclesByShop = filteredVehicles.reduce<Record<string, typeof vehicles>>((acc, vehicle) => {
    const shopName = (vehicle as any).shop?.shop_name || 'Other rentals';
    if (!acc[shopName]) acc[shopName] = [];
    acc[shopName].push(vehicle);
    return acc;
  }, {});

  if (loading) {
    return (
      <div className="min-h-screen bg-white md:bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#0f53fa] border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white md:bg-gray-50">
      {/* Desktop header */}
      <div className="hidden md:block sticky top-16 z-30 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center h-14 gap-4">
            <button onClick={() => navigate('/move')} className="flex items-center gap-2 text-gray-500 hover:text-gray-700 text-sm">
              <ArrowLeft className="h-4 w-4" />
              Back to Move
            </button>
            <span className="text-gray-900 font-semibold">Vehicle Rentals</span>
          </div>
        </div>
      </div>

      {/* Mobile header */}
      <div className="md:hidden sticky top-0 z-40 bg-white border-b border-gray-200">
        <div className="flex items-center gap-3 px-4 py-3">
          <button onClick={() => navigate('/move')} className="p-1">
            <ArrowLeft className="h-5 w-5 text-gray-900" />
          </button>
          <span className="text-gray-900 text-sm font-medium">Vehicle Rentals</span>
        </div>
      </div>

      <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6 animate-fade-in">
      {/* Page header */}
      <div className="space-y-1">
        <h2 className="text-xl md:text-2xl font-semibold text-foreground">Rent a vehicle</h2>
        <p className="text-sm md:text-base text-muted-foreground">Bikes, scooters and cars from campus rental partners.</p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
        <Input
          placeholder="Search vehicles..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Filters */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {vehicleTypes.map((type) => (
          <Button
            key={type}
            variant={selectedType === type || (!selectedType && type === 'All') ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedType(type === 'All' ? null : type)}
            className="whitespace-nowrap"
          >
            {type}
          </Button>
        ))}
      </div>

      {/* Vehicle List - Shop-based horizontal sliders */}
      {filteredVehicles.length === 0 ? (
        <Card className="border-0 shadow-md">
          <CardContent className="p-8 text-center">
            <Bike className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="font-semibold text-foreground mb-2">No vehicles available</h3>
            <p className="text-muted-foreground text-sm">
              Try changing your search filters
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {Object.entries(vehiclesByShop).map(([shopName, shopVehicles]) => (
            <section key={shopName} className="space-y-3">
              {/* Shop header */}
              <div className="space-y-1">
                <h3 className="text-base md:text-lg font-semibold text-foreground">{shopName}</h3>
                {shopVehicles[0]?.shop && (
                  <div className="flex items-center gap-3 text-xs md:text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-warning fill-warning" />
                      <span>{shopVehicles[0].shop.rating?.toFixed(1) ?? 'New'}</span>
                    </span>
                    <span>•</span>
                    <span>{shopVehicles.length} vehicles</span>
                    <span>•</span>
                    <span>Near campus</span>
                  </div>
                )}
              </div>

              {/* Horizontal vehicle slider */}
              <div className="-mx-4 px-4 pb-2 overflow-x-auto scrollbar-thin scrollbar-thumb-muted/60 scrollbar-track-transparent">
                <div className="flex gap-4 md:gap-5 snap-x snap-mandatory">
                  {shopVehicles.map((vehicle) => {
                    const VehicleIcon = vehicleIcons[vehicle.vehicle_type.toLowerCase()] || vehicleIcons.default;

                    return (
                      <div
                        key={vehicle.id}
                        className="snap-start shrink-0 w-[220px] sm:w-[240px] md:w-[260px]"
                      >
                        <Card className="border-0 bg-white rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.08)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.10)] transition-all duration-200">
                          <CardContent className="p-0">
                            {/* Image or Icon */}
                            <div className="h-32 md:h-36 bg-gradient-to-br from-muted to-muted/60 flex items-center justify-center overflow-hidden rounded-t-2xl">
                              {vehicle.image_url ? (
                                <img
                                  src={vehicle.image_url}
                                  alt={vehicle.model}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <VehicleIcon className="w-14 h-14 text-primary/40" />
                              )}
                            </div>

                            <div className="p-3 md:p-4 space-y-2">
                              <div className="space-y-1">
                                <p className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">
                                  {vehicle.vehicle_type}
                                </p>
                                <h4 className="text-sm md:text-base font-semibold text-foreground truncate">
                                  {vehicle.model}
                                </h4>
                              </div>

                              {/* Pricing */}
                              <div className="flex items-center justify-between text-[11px] md:text-xs text-muted-foreground">
                                {vehicle.hourly_rate && (
                                  <div className="flex flex-col">
                                    <span className="font-medium text-foreground">
                                      ₹{vehicle.hourly_rate}/hr
                                    </span>
                                    <span>Hourly</span>
                                  </div>
                                )}
                                <div className="flex flex-col text-right ml-auto">
                                  <span className="font-medium text-foreground">
                                    ₹{vehicle.daily_rate}/day
                                  </span>
                                  <span>Daily</span>
                                </div>
                              </div>

                              {/* Features */}
                              {vehicle.features && vehicle.features.length > 0 && (
                                <div className="flex flex-wrap gap-1 pt-1">
                                  {vehicle.features.slice(0, 3).map((feature, index) => (
                                    <Badge key={index} variant="outline" className="text-[10px] px-1.5 py-0">
                                      {feature}
                                    </Badge>
                                  ))}
                                </div>
                              )}

                              <Button
                                variant="gradient"
                                size="sm"
                                className="w-full h-8 text-xs mt-2"
                                onClick={() => {
                                  setSelectedVehicle(vehicle);
                                  setBookingDialogOpen(true);
                                }}
                              >
                                Book now
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Booking Dialog */}
      <Dialog open={bookingDialogOpen} onOpenChange={setBookingDialogOpen}>
        <DialogContent className="sm:max-w-[500px] max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Book {selectedVehicle?.model}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Rental Type</Label>
              <div className="flex gap-2">
                <Button
                  variant={bookingData.rental_type === 'hourly' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setBookingData({ ...bookingData, rental_type: 'hourly' })}
                  disabled={!selectedVehicle?.hourly_rate}
                >
                  Hourly
                </Button>
                <Button
                  variant={bookingData.rental_type === 'daily' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setBookingData({ ...bookingData, rental_type: 'daily' })}
                >
                  Daily
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Start Date & Time</Label>
              <Input
                type="datetime-local"
                value={bookingData.start_date}
                onChange={(e) => setBookingData({ ...bookingData, start_date: e.target.value })}
                min={new Date().toISOString().slice(0, 16)}
              />
            </div>

            <div className="space-y-2">
              <Label>End Date & Time</Label>
              <Input
                type="datetime-local"
                value={bookingData.end_date}
                onChange={(e) => setBookingData({ ...bookingData, end_date: e.target.value })}
                min={bookingData.start_date || new Date().toISOString().slice(0, 16)}
              />
            </div>

            {selectedVehicle && bookingData.start_date && bookingData.end_date && (
              <div className="p-3 bg-accent rounded-lg">
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground">Duration:</span>
                  <span className="font-medium">
                    {bookingData.rental_type === 'hourly'
                      ? `${Math.ceil((new Date(bookingData.end_date).getTime() - new Date(bookingData.start_date).getTime()) / (1000 * 60 * 60))} hours`
                      : `${Math.ceil((new Date(bookingData.end_date).getTime() - new Date(bookingData.start_date).getTime()) / (1000 * 60 * 60 * 24))} days`
                    }
                  </span>
                </div>
                <div className="flex justify-between text-lg font-bold">
                  <span>Total Price:</span>
                  <span>
                    ₹{(() => {
                      const start = new Date(bookingData.start_date);
                      const end = new Date(bookingData.end_date);
                      if (bookingData.rental_type === 'hourly' && selectedVehicle.hourly_rate) {
                        const hours = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60));
                        return hours * selectedVehicle.hourly_rate;
                      } else {
                        const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
                        return days * selectedVehicle.daily_rate;
                      }
                    })()}
                  </span>
                </div>
              </div>
            )}

            <Button
              variant="hero"
              className="w-full"
              onClick={handleBooking}
              disabled={isBooking || !bookingData.start_date || !bookingData.end_date}
            >
              {isBooking ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Booking...
                </>
              ) : (
                'Confirm Booking'
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
    </div>
  );
};

export default Rentals;
