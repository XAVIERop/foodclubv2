import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Truck, Phone, MapPin, CheckCircle, AlertCircle, Link as LinkIcon, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface DeliveryRider {
  id: string;
  full_name: string;
  phone: string;
  email?: string;
  vehicle_type: string;
  status: 'available' | 'busy' | 'offline';
  current_latitude?: number;
  current_longitude?: number;
  total_deliveries: number;
  total_earnings: number;
}

interface RiderAssignmentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: string;
  orderNumber: string;
  onAssignmentComplete?: () => void;
}

const RiderAssignmentModal: React.FC<RiderAssignmentModalProps> = ({
  open,
  onOpenChange,
  orderId,
  orderNumber,
  onAssignmentComplete
}) => {
  const { toast } = useToast();
  const [riders, setRiders] = useState<DeliveryRider[]>([]);
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);
  const [selectedRiderId, setSelectedRiderId] = useState<string | null>(null);
  const [deliveryMapsLink, setDeliveryMapsLink] = useState<string>('');

  // Fetch all active riders and order details
  useEffect(() => {
    if (open) {
      fetchRiders();
      fetchOrderDetails();
    } else {
      // Reset form when modal closes
      setDeliveryMapsLink('');
      setSelectedRiderId(null);
    }
  }, [open, orderId]);

  const fetchOrderDetails = async () => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('delivery_maps_link, delivery_address')
        .eq('id', orderId)
        .single();

      if (error) throw error;

      // Pre-fill with existing Google Maps link or delivery address if it's a link
      if (data?.delivery_maps_link) {
        setDeliveryMapsLink(data.delivery_maps_link);
      } else if (data?.delivery_address && (data.delivery_address.startsWith('http') || data.delivery_address.includes('maps.google'))) {
        setDeliveryMapsLink(data.delivery_address);
      }
    } catch (error) {
      console.error('Error fetching order details:', error);
    }
  };

  const fetchRiders = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('delivery_riders')
        .select('*')
        .eq('is_active', true)
        .order('status', { ascending: true }) // Available first, then busy, then offline
        .order('full_name', { ascending: true });

      if (error) throw error;

      setRiders((data || []) as DeliveryRider[]);
    } catch (error: any) {
      console.error('Error fetching riders:', error);
      toast({
        title: "Error",
        description: "Failed to load riders. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAssignRider = async () => {
    if (!selectedRiderId) {
      toast({
        title: "No Rider Selected",
        description: "Please select a rider to assign",
        variant: "destructive"
      });
      return;
    }

    if (!deliveryMapsLink || !deliveryMapsLink.trim()) {
      toast({
        title: "Google Maps Link Required",
        description: "Please enter the Google Maps link for the customer's delivery location",
        variant: "destructive"
      });
      return;
    }

    try {
      setAssigning(true);

      const { data, error } = await supabase
        .rpc('manual_assign_delivery_rider', {
          p_order_id: orderId,
          p_rider_id: selectedRiderId,
          p_delivery_maps_link: deliveryMapsLink.trim() || null
        });

      if (error) throw error;

      if (data && (data as any).success) {
        const result = data as any;
        toast({
          title: "Rider Assigned",
          description: `${result.rider_name} has been assigned to order ${orderNumber}`,
        });

        // Close modal and trigger callback
        onOpenChange(false);
        if (onAssignmentComplete) {
          onAssignmentComplete();
        }
      } else {
        throw new Error((data as any)?.message || 'Failed to assign rider');
      }
    } catch (error: any) {
      console.error('Error assigning rider:', error);
      toast({
        title: "Assignment Failed",
        description: error.message || "Failed to assign rider. Please try again.",
        variant: "destructive"
      });
    } finally {
      setAssigning(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'available':
        return <Badge className="bg-green-500">Available</Badge>;
      case 'busy':
        return <Badge className="bg-yellow-500">Busy</Badge>;
      case 'offline':
        return <Badge variant="secondary">Offline</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getVehicleIcon = (vehicleType: string) => {
    switch (vehicleType?.toLowerCase()) {
      case 'bike':
        return '🏍️';
      case 'scooter':
        return '🛵';
      case 'bicycle':
        return '🚲';
      default:
        return '🚚';
    }
  };

  // Group riders by status
  const availableRiders = riders.filter(r => r.status === 'available');
  const busyRiders = riders.filter(r => r.status === 'busy');
  const offlineRiders = riders.filter(r => r.status === 'offline');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <DialogTitle className="flex items-center gap-2">
                <Truck className="h-5 w-5" />
                Assign Rider to Order {orderNumber}
              </DialogTitle>
              <DialogDescription className="mt-2">
                Select a delivery rider to assign to this order. The rider will receive a notification and the order will appear in their dashboard.
              </DialogDescription>
            </div>
            <Button
              variant="outline"
              size="icon"
              onClick={fetchRiders}
              disabled={loading}
              className="flex-shrink-0"
              title="Refresh riders list"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-2">Loading riders...</span>
          </div>
        ) : riders.length === 0 ? (
          <div className="text-center py-8">
            <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No active riders found</p>
            <p className="text-sm text-gray-500 mt-2">Please ensure riders are registered and active in the system.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Available Riders */}
            {availableRiders.length > 0 && (
              <div>
                <h3 className="font-semibold text-sm text-gray-700 mb-2 flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  Available Riders ({availableRiders.length})
                </h3>
                <div className="space-y-2">
                  {availableRiders.map((rider) => (
                    <div
                      key={rider.id}
                      onClick={() => setSelectedRiderId(rider.id)}
                      className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                        selectedRiderId === rider.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 flex-1">
                          <div className="text-2xl">{getVehicleIcon(rider.vehicle_type)}</div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <p className="font-semibold">{rider.full_name}</p>
                              {getStatusBadge(rider.status)}
                            </div>
                            <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                              <span className="flex items-center gap-1">
                                <Phone className="h-3 w-3" />
                                {rider.phone}
                              </span>
                              <span className="capitalize">{rider.vehicle_type}</span>
                              {rider.total_deliveries > 0 && (
                                <span>{rider.total_deliveries} deliveries</span>
                              )}
                            </div>
                          </div>
                        </div>
                        {selectedRiderId === rider.id && (
                          <CheckCircle className="h-5 w-5 text-blue-500" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Busy Riders */}
            {busyRiders.length > 0 && (
              <div>
                <h3 className="font-semibold text-sm text-gray-700 mb-2 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-yellow-500" />
                  Busy Riders ({busyRiders.length})
                </h3>
                <div className="space-y-2">
                  {busyRiders.map((rider) => (
                    <div
                      key={rider.id}
                      onClick={() => setSelectedRiderId(rider.id)}
                      className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                        selectedRiderId === rider.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50 opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 flex-1">
                          <div className="text-2xl">{getVehicleIcon(rider.vehicle_type)}</div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <p className="font-semibold">{rider.full_name}</p>
                              {getStatusBadge(rider.status)}
                            </div>
                            <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                              <span className="flex items-center gap-1">
                                <Phone className="h-3 w-3" />
                                {rider.phone}
                              </span>
                              <span className="capitalize">{rider.vehicle_type}</span>
                              <span className="text-yellow-600">Currently on delivery</span>
                            </div>
                          </div>
                        </div>
                        {selectedRiderId === rider.id && (
                          <CheckCircle className="h-5 w-5 text-blue-500" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Offline Riders */}
            {offlineRiders.length > 0 && (
              <div>
                <h3 className="font-semibold text-sm text-gray-700 mb-2 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-gray-400" />
                  Offline Riders ({offlineRiders.length})
                </h3>
                <div className="space-y-2">
                  {offlineRiders.map((rider) => (
                    <div
                      key={rider.id}
                      onClick={() => setSelectedRiderId(rider.id)}
                      className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                        selectedRiderId === rider.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 flex-1">
                          <div className="text-2xl">{getVehicleIcon(rider.vehicle_type)}</div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <p className="font-semibold">{rider.full_name}</p>
                              {getStatusBadge(rider.status)}
                            </div>
                            <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                              <span className="flex items-center gap-1">
                                <Phone className="h-3 w-3" />
                                {rider.phone}
                              </span>
                              <span className="capitalize">{rider.vehicle_type}</span>
                              <span className="text-gray-500">Not available</span>
                            </div>
                          </div>
                        </div>
                        {selectedRiderId === rider.id && (
                          <CheckCircle className="h-5 w-5 text-blue-500" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Google Maps Link Input */}
        <div className="space-y-2 pt-4 border-t">
          <Label htmlFor="maps-link" className="flex items-center gap-2">
            <LinkIcon className="w-4 h-4 text-orange-500" />
            Customer Delivery Location (Google Maps Link) <span className="text-red-500">*</span>
          </Label>
          <Input
            id="maps-link"
            type="url"
            placeholder="https://maps.google.com/... (Required)"
            value={deliveryMapsLink}
            onChange={(e) => setDeliveryMapsLink(e.target.value)}
            className={`w-full ${!deliveryMapsLink || !deliveryMapsLink.trim() ? 'border-red-500' : ''}`}
            required
          />
          <p className="text-xs text-muted-foreground">
            Paste the Google Maps link for the customer's delivery location. This will be shown to the rider. <span className="text-red-500 font-medium">Required.</span>
          </p>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={assigning}
          >
            Cancel
          </Button>
          <Button
            onClick={handleAssignRider}
            disabled={!selectedRiderId || assigning || loading}
          >
            {assigning ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Assigning...
              </>
            ) : (
              <>
                <Truck className="h-4 w-4 mr-2" />
                Assign Rider
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default RiderAssignmentModal;

