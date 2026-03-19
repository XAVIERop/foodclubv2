import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { moveDb as supabase } from '@/lib/moveSupabase';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Bike, Car, Plus, Edit, Trash2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface Vehicle {
  id: string;
  vehicle_type: string;
  model: string;
  daily_rate: number;
  hourly_rate: number | null;
  availability: string;
}

const vehicleIcons: Record<string, React.ElementType> = {
  bike: Bike,
  scooty: Bike,
  car: Car,
  default: Car,
};

const MyVehicles: React.FC = () => {
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [shopId, setShopId] = useState<string | null>(null);

  const fetchVehicles = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      
      const { data: shop, error: shopError } = await supabase
        .from('rental_shops')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (shopError) {
        console.error('Error fetching shop:', shopError);
        toast.error('Failed to load shop data');
        setLoading(false);
        return;
      }

      if (!shop) {
        console.warn('No shop found for user');
        setLoading(false);
        return;
      }

      setShopId(shop.id);

      const { data, error } = await supabase
        .from('rental_vehicles')
        .select('*')
        .eq('shop_id', shop.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching vehicles:', error);
        toast.error('Failed to load vehicles');
        setVehicles([]);
      } else {
        setVehicles(data || []);
      }
    } catch (err) {
      console.error('Unexpected error fetching vehicles:', err);
      toast.error('An unexpected error occurred');
      setVehicles([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchVehicles();
  }, [fetchVehicles]);

  const toggleAvailability = async (vehicleId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'available' ? 'maintenance' : 'available';
    
    const { error } = await supabase
      .from('rental_vehicles')
      .update({ availability: newStatus })
      .eq('id', vehicleId);

    if (error) {
      toast.error('Failed to update status');
    } else {
      toast.success(`Vehicle marked as ${newStatus}`);
      fetchVehicles();
    }
  };

  const deleteVehicle = async (vehicleId: string) => {
    const { error } = await supabase
      .from('rental_vehicles')
      .delete()
      .eq('id', vehicleId);

    if (error) {
      toast.error('Failed to delete vehicle');
    } else {
      toast.success('Vehicle deleted');
      fetchVehicles();
    }
  };

  const getAvailabilityColor = (status: string) => {
    switch (status) {
      case 'available': return 'bg-success text-success-foreground';
      case 'booked': return 'bg-primary text-primary-foreground';
      case 'in_use': return 'bg-warning text-warning-foreground';
      case 'maintenance': return 'bg-muted text-muted-foreground';
      default: return 'bg-muted text-muted-foreground';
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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">My Vehicles</h2>
          <p className="text-muted-foreground">Manage your fleet</p>
        </div>
        <Link to="/move/add-vehicle">
          <Button variant="gradient">
            <Plus className="w-4 h-4 mr-1" />
            Add
          </Button>
        </Link>
      </div>

      {vehicles.length === 0 ? (
        <Card className="border-0 shadow-md">
          <CardContent className="p-8 text-center">
            <Bike className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="font-semibold text-foreground mb-2">No vehicles yet</h3>
            <p className="text-muted-foreground text-sm mb-4">
              Add your first vehicle to start renting
            </p>
            <Link to="/move/add-vehicle">
              <Button variant="gradient">
                <Plus className="w-4 h-4 mr-2" />
                Add Vehicle
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {vehicles.map((vehicle) => {
            const VehicleIcon = vehicleIcons[vehicle.vehicle_type.toLowerCase()] || vehicleIcons.default;
            
            return (
              <Card key={vehicle.id} className="border-0 shadow-md">
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-accent flex items-center justify-center">
                      <VehicleIcon className="w-8 h-8 text-primary" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge className={getAvailabilityColor(vehicle.availability)}>
                          {vehicle.availability}
                        </Badge>
                      </div>
                      <h3 className="font-semibold text-foreground">{vehicle.model}</h3>
                      <p className="text-sm text-muted-foreground">
                        {vehicle.vehicle_type} • ₹{vehicle.daily_rate}/day
                      </p>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleAvailability(vehicle.id, vehicle.availability)}
                      >
                        {vehicle.availability === 'available' ? 'Pause' : 'Activate'}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        onClick={() => deleteVehicle(vehicle.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyVehicles;
