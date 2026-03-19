import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, Package, MapPin, DollarSign, Clock, CheckCircle, X, Navigation, Phone, User, Truck, AlertCircle, TrendingUp, Zap, Award, Star, Receipt } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useDeliveryRider } from '@/hooks/useDeliveryRider';
import { useToast } from '@/hooks/use-toast';
import Header from '@/components/Header';
import ProtectedRoute from '@/components/ProtectedRoute';

interface DeliveryAssignment {
  id: string;
  order_id: string;
  rider_id: string;
  status: 'assigned' | 'accepted' | 'picked_up' | 'in_transit' | 'delivered' | 'failed' | 'cancelled';
  assigned_at: string;
  accepted_at?: string;
  picked_up_at?: string;
  in_transit_at?: string;
  delivered_at?: string;
  distance_km?: number;
  total_earnings: number;
  order: {
    id: string;
    order_number: string;
    status: string;
    total_amount: number;
    original_total_amount?: number | null;
    discount_amount?: number | null;
    delivery_block: string;
    delivery_address?: string | null;
    delivery_latitude?: number | null;
    delivery_longitude?: number | null;
    delivery_maps_link?: string | null;
    delivery_notes?: string;
    phone_number?: string | null;
    customer_name?: string | null;
    created_at: string;
    cafe: {
      id: string;
      name: string;
      location: string;
      latitude?: number;
      longitude?: number;
      location_scope?: 'ghs' | 'off_campus' | null;
    };
    applied_offers?: Array<{
      id: string;
      offer_name: string;
      discount_amount: number;
    }>;
    user: {
      full_name: string;
      phone?: string;
      block: string;
    } | null;
    order_items?: Array<{
      id: string;
      quantity: number;
      unit_price: number;
      total_price: number;
      special_instructions?: string | null;
      menu_item: {
        name: string;
      } | null;
    }>;
  } | null;
}

const RiderPortal = () => {
  const { user, loading: authLoading } = useAuth();
  const { rider, loading: riderLoading, updateStatus, refreshRider } = useDeliveryRider();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [assignments, setAssignments] = useState<DeliveryAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('active');
  const [orderItemsMap, setOrderItemsMap] = useState<{[orderId: string]: any[]}>({});

  // Fetch assignments
  const fetchAssignments = async () => {
    if (!rider) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      
      // Fetch all assignments for this rider
      const { data, error } = await supabase
        .from('delivery_assignments')
        .select(`
          *,
          order:orders(
            id,
            order_number,
            status,
            total_amount,
            original_total_amount,
            discount_amount,
            delivery_block,
            delivery_address,
            delivery_latitude,
            delivery_longitude,
            delivery_maps_link,
            delivery_notes,
            phone_number,
            customer_name,
            created_at,
            cafe:cafes(
              id,
              name,
              location,
              latitude,
              longitude,
              location_scope
            ),
            applied_offers:order_applied_offers(
              id,
              offer_name,
              discount_amount
            ),
            user:profiles!orders_user_id_fkey(
              full_name,
              phone,
              block
            ),
            order_items:order_items(
              id,
              quantity,
              unit_price,
              total_price,
              special_instructions,
              menu_item:menu_items(
                name
              )
            )
          )
        `)
        .eq('rider_id', rider.id)
        .order('assigned_at', { ascending: false });

      if (error) {
        console.error('Supabase query error:', error);
        console.error('Error details:', JSON.stringify(error, null, 2));
        throw error;
      }

      // Debug: Log order items data
      if (data) {
        console.log('📦 Rider Portal - Fetched assignments:', data.length);
        data.forEach((assignment: any) => {
          if (assignment.order) {
            console.log(`Order #${assignment.order.order_number}:`, {
              hasOrderItems: !!assignment.order.order_items,
              itemsCount: assignment.order.order_items?.length || 0,
              items: assignment.order.order_items
            });
          }
        });
      }

      console.log('Fetched assignments:', data);
      console.log('Rider ID:', rider.id);
      console.log('Number of assignments:', data?.length || 0);
      
      const assignmentsData = (data || []) as DeliveryAssignment[];
      setAssignments(assignmentsData);
      
      // Fetch order items separately for orders that don't have them
      const itemsToFetch: {orderId: string, orderNumber: string}[] = [];
      assignmentsData.forEach((assignment) => {
        if (assignment.order?.id && (!assignment.order.order_items || assignment.order.order_items.length === 0)) {
          itemsToFetch.push({
            orderId: assignment.order.id,
            orderNumber: assignment.order.order_number || 'N/A'
          });
        }
      });
      
      // Fetch missing order items
      if (itemsToFetch.length > 0) {
        console.log(`📦 Fetching order items for ${itemsToFetch.length} orders...`);
        const itemsMap: {[orderId: string]: any[]} = {};
        
        await Promise.all(
          itemsToFetch.map(async ({ orderId, orderNumber }) => {
            try {
              const { data: items, error: itemsError } = await supabase
                .from('order_items')
                .select(`
                  id,
                  quantity,
                  unit_price,
                  total_price,
                  special_instructions,
                  menu_item:menu_items(
                    name
                  )
                `)
                .eq('order_id', orderId);
              
              if (itemsError) {
                console.error(`Error fetching items for order ${orderNumber}:`, itemsError);
              } else if (items && items.length > 0) {
                console.log(`✅ Fetched ${items.length} items for order ${orderNumber}`);
                itemsMap[orderId] = items;
              } else {
                console.warn(`⚠️ No items found for order ${orderNumber}`);
                itemsMap[orderId] = [];
              }
            } catch (error) {
              console.error(`Error fetching items for order ${orderNumber}:`, error);
              itemsMap[orderId] = [];
            }
          })
        );
        
        // Update assignments with fetched items
        setAssignments(prevAssignments => 
          prevAssignments.map(assignment => {
            if (assignment.order?.id && itemsMap[assignment.order.id]) {
              return {
                ...assignment,
                order: {
                  ...assignment.order,
                  order_items: itemsMap[assignment.order.id]
                }
              };
            }
            return assignment;
          })
        );
      }
    } catch (error) {
      console.error('Error fetching assignments:', error);
      console.error('Full error object:', error);
      toast({
        title: 'Error',
        description: 'Failed to load assignments. Check console for details.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (rider) {
      fetchAssignments();
      
      // Set up real-time subscription for new assignments
      const subscription = supabase
        .channel('delivery_assignments')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'delivery_assignments',
            filter: `rider_id=eq.${rider.id}`,
          },
          () => {
            fetchAssignments();
          }
        )
        .subscribe();

      return () => {
        subscription.unsubscribe();
      };
    }
  }, [rider]);

  // Handle status change
  const handleStatusChange = async (newStatus: 'available' | 'busy' | 'offline') => {
    const { error } = await updateStatus(newStatus);
    if (error) {
      toast({
        title: 'Error',
        description: 'Failed to update status',
        variant: 'destructive',
      });
    } else {
      toast({
        title: 'Success',
        description: `Status updated to ${newStatus}`,
      });
    }
  };

  // Handle assignment acceptance
  const handleAcceptAssignment = async (assignmentId: string) => {
    try {
      const { error } = await supabase
        .from('delivery_assignments')
        .update({
          status: 'accepted',
          accepted_at: new Date().toISOString(),
        })
        .eq('id', assignmentId);

      if (error) throw error;

      // Update rider status to busy
      await updateStatus('busy');

      toast({
        title: 'Assignment Accepted',
        description: 'You have accepted this delivery assignment',
      });

      fetchAssignments();
    } catch (error) {
      console.error('Error accepting assignment:', error);
      toast({
        title: 'Error',
        description: 'Failed to accept assignment',
        variant: 'destructive',
      });
    }
  };

  // Handle assignment rejection
  const handleRejectAssignment = async (assignmentId: string) => {
    try {
      const { error } = await supabase
        .from('delivery_assignments')
        .update({
          status: 'cancelled',
        })
        .eq('id', assignmentId);

      if (error) throw error;

      toast({
        title: 'Assignment Rejected',
        description: 'You have rejected this delivery assignment',
      });

      fetchAssignments();
    } catch (error) {
      console.error('Error rejecting assignment:', error);
      toast({
        title: 'Error',
        description: 'Failed to reject assignment',
        variant: 'destructive',
      });
    }
  };

  // Handle status update (delivered)
  const handleUpdateStatus = async (assignmentId: string, newStatus: 'delivered') => {
    try {
      // First, get the assignment to find the order_id
      const { data: assignment, error: assignmentError } = await supabase
        .from('delivery_assignments')
        .select('order_id')
        .eq('id', assignmentId)
        .single();

      if (assignmentError) throw assignmentError;
      if (!assignment?.order_id) {
        throw new Error('Order ID not found for this assignment');
      }

      const updateData: any = {
        status: newStatus,
        updated_at: new Date().toISOString(),
        delivered_at: new Date().toISOString(),
      };

      // Update delivery assignment status
      const { error: assignmentUpdateError } = await supabase
        .from('delivery_assignments')
        .update(updateData)
        .eq('id', assignmentId);

      if (assignmentUpdateError) throw assignmentUpdateError;

      // CRITICAL FIX: Also update the order status to 'completed'
      const { error: orderUpdateError } = await supabase
        .from('orders')
        .update({ 
          status: 'completed',
          updated_at: new Date().toISOString()
        })
        .eq('id', assignment.order_id);

      if (orderUpdateError) {
        console.error('Error updating order status:', orderUpdateError);
        // Don't throw - assignment is updated, order status update is secondary
      toast({
          title: 'Warning',
          description: 'Assignment updated but order status update failed',
          variant: 'destructive',
        });
      }

      // Update rider status back to available when order is delivered
      await updateStatus('available');

      toast({
        title: 'Order Delivered',
        description: 'Order has been marked as delivered and completed',
      });

      fetchAssignments();
    } catch (error) {
      console.error('Error updating status:', error);
      toast({
        title: 'Error',
        description: 'Failed to update status',
        variant: 'destructive',
      });
    }
  };

  // Loading states
  if (authLoading || riderLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-orange-500 mx-auto mb-4" />
          <p className="text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  // Check if user is authenticated
  if (!user) {
    return (
      <ProtectedRoute>
        <div></div>
      </ProtectedRoute>
    );
  }

  // Check if user is a delivery rider
  if (!rider) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <Card className="max-w-md mx-auto shadow-xl border-0">
            <CardContent className="p-8 text-center">
              <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="w-10 h-10 text-orange-500" />
              </div>
              <h2 className="text-2xl font-bold mb-4">Access Denied</h2>
              <p className="text-muted-foreground mb-6">
                You are not registered as a delivery rider.
              </p>
              <Button onClick={() => navigate('/')} className="bg-orange-500 hover:bg-orange-600">
                Go Home
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Filter out assignments with null orders and filter by status
  const validAssignments = assignments.filter((a) => a.order !== null && a.order !== undefined);
  const activeAssignments = validAssignments.filter(
    (a) => a.status === 'assigned' || a.status === 'accepted' || a.status === 'picked_up' || a.status === 'in_transit'
  );
  const completedAssignments = validAssignments.filter((a) => a.status === 'delivered');
  const pendingAssignments = validAssignments.filter((a) => a.status === 'assigned');

  // Calculate today's stats
  const today = new Date().toISOString().split('T')[0];
  const todayAssignments = validAssignments.filter(
    (a) => a.assigned_at.startsWith(today) && a.status === 'delivered'
  );
  const todayEarnings = todayAssignments.reduce((sum, a) => sum + Number(a.total_earnings || 0), 0);
  const todayDeliveries = todayAssignments.length;

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available':
        return 'bg-green-500';
      case 'busy':
        return 'bg-orange-500';
      case 'offline':
        return 'bg-gray-400';
      default:
        return 'bg-gray-400';
    }
  };

  // Get status badge color
  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'assigned':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'accepted':
        return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'picked_up':
        return 'bg-purple-100 text-purple-700 border-purple-200';
      case 'in_transit':
        return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'delivered':
        return 'bg-green-100 text-green-700 border-green-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50 pt-16 pb-24 lg:pb-8">
      <Header />
      <div className="container mx-auto px-4 py-6 max-w-7xl">
        {/* Modern Header with Gradient */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent mb-2">
                Rider Dashboard
              </h1>
              <p className="text-gray-600 text-lg">Welcome back, <span className="font-semibold text-gray-900">{rider.full_name}</span> 👋</p>
        </div>
            <div className={`px-4 py-2 rounded-full ${getStatusColor(rider.status)} text-white font-semibold shadow-lg flex items-center gap-2`}>
              <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                {rider.status.toUpperCase()}
            </div>
          </div>
        </div>

        {/* Modern Status Toggle Card */}
        <Card className="mb-6 shadow-xl border-0 bg-white/80 backdrop-blur-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Current Status</p>
                <p className="text-2xl font-bold text-gray-900">Update Your Availability</p>
              </div>
              <div className="flex gap-3">
              <Button
                variant={rider.status === 'available' ? 'default' : 'outline'}
                onClick={() => handleStatusChange('available')}
                disabled={rider.status === 'available'}
                  className={`${rider.status === 'available' ? 'bg-green-500 hover:bg-green-600 text-white shadow-lg' : 'border-2'} font-semibold px-6 py-3 transition-all duration-200`}
              >
                  <Zap className="w-4 h-4 mr-2" />
                Available
              </Button>
              <Button
                variant={rider.status === 'busy' ? 'default' : 'outline'}
                onClick={() => handleStatusChange('busy')}
                disabled={rider.status === 'busy'}
                  className={`${rider.status === 'busy' ? 'bg-orange-500 hover:bg-orange-600 text-white shadow-lg' : 'border-2'} font-semibold px-6 py-3 transition-all duration-200`}
              >
                  <Package className="w-4 h-4 mr-2" />
                Busy
              </Button>
              <Button
                variant={rider.status === 'offline' ? 'default' : 'outline'}
                onClick={() => handleStatusChange('offline')}
                disabled={rider.status === 'offline'}
                  className={`${rider.status === 'offline' ? 'bg-gray-500 hover:bg-gray-600 text-white shadow-lg' : 'border-2'} font-semibold px-6 py-3 transition-all duration-200`}
              >
                  <X className="w-4 h-4 mr-2" />
                Offline
              </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Modern Stats Cards with Gradients */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="shadow-xl border-0 bg-gradient-to-br from-blue-500 to-blue-600 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full -ml-12 -mb-12"></div>
            <CardContent className="p-6 relative z-10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100 text-sm font-medium mb-1">Today's Deliveries</p>
                  <p className="text-4xl font-bold">{todayDeliveries}</p>
                  <p className="text-blue-100 text-xs mt-1">Keep it up! 🚀</p>
                </div>
                <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
                  <Package className="w-8 h-8" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-xl border-0 bg-gradient-to-br from-green-500 to-green-600 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full -ml-12 -mb-12"></div>
            <CardContent className="p-6 relative z-10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-100 text-sm font-medium mb-1">Today's Earnings</p>
                  <p className="text-4xl font-bold">₹{todayEarnings.toFixed(2)}</p>
                  <p className="text-green-100 text-xs mt-1 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" />
                    Great day!
                  </p>
                </div>
                <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
                  <DollarSign className="w-8 h-8" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-xl border-0 bg-gradient-to-br from-orange-500 to-red-500 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full -ml-12 -mb-12"></div>
            <CardContent className="p-6 relative z-10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-orange-100 text-sm font-medium mb-1">Active Orders</p>
                  <p className="text-4xl font-bold">{activeAssignments.length}</p>
                  <p className="text-orange-100 text-xs mt-1 flex items-center gap-1">
                    <Truck className="w-3 h-3" />
                    In progress
                  </p>
                </div>
                <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
                  <Truck className="w-8 h-8" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Modern Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
          <TabsList className="bg-white/80 backdrop-blur-sm border-2 shadow-lg p-1 rounded-xl">
            <TabsTrigger 
              value="pending" 
              className="data-[state=active]:bg-orange-500 data-[state=active]:text-white font-semibold rounded-lg px-6 py-2 transition-all"
            >
              Pending <Badge className="ml-2 bg-orange-100 text-orange-700">{pendingAssignments.length}</Badge>
            </TabsTrigger>
            <TabsTrigger 
              value="active" 
              className="data-[state=active]:bg-orange-500 data-[state=active]:text-white font-semibold rounded-lg px-6 py-2 transition-all"
            >
              Active <Badge className="ml-2 bg-orange-100 text-orange-700">{activeAssignments.length}</Badge>
            </TabsTrigger>
            <TabsTrigger 
              value="completed" 
              className="data-[state=active]:bg-orange-500 data-[state=active]:text-white font-semibold rounded-lg px-6 py-2 transition-all"
            >
              Completed <Badge className="ml-2 bg-orange-100 text-orange-700">{completedAssignments.length}</Badge>
            </TabsTrigger>
          </TabsList>

          {/* Pending Assignments */}
          <TabsContent value="pending" className="mt-6">
            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
              </div>
            ) : pendingAssignments.length === 0 ? (
              <Card className="shadow-xl border-0 bg-white/80 backdrop-blur-sm">
                <CardContent className="p-12 text-center">
                  <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Package className="w-10 h-10 text-orange-500" />
                  </div>
                  <h3 className="text-xl font-bold mb-2">No Pending Orders</h3>
                  <p className="text-muted-foreground">New assignments will appear here</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {pendingAssignments.map((assignment) => (
                  <Card key={assignment.id} className="shadow-xl border-0 bg-white hover:shadow-2xl transition-all duration-300 overflow-hidden">
                    <div className="bg-gradient-to-r from-blue-500 to-blue-600 h-2"></div>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-xl font-bold text-gray-900">Order #{assignment.order?.order_number || 'N/A'}</CardTitle>
                          <p className="text-sm text-gray-500 mt-1">
                            Order Time: {assignment.order?.created_at ? new Date(assignment.order.created_at).toLocaleString() : 'N/A'}
                          </p>
                          <p className="text-xs text-gray-400 mt-1">Assigned {new Date(assignment.assigned_at).toLocaleTimeString()}</p>
                        </div>
                        <Badge className={`${getStatusBadgeColor('assigned')} border-2 font-semibold px-3 py-1`}>
                          NEW
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-3">
                          <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                            <MapPin className="w-5 h-5 text-orange-500 mt-0.5 flex-shrink-0" />
                            <div className="flex-1">
                              <p className="text-xs text-gray-500 mb-1">Pickup</p>
                              <p className="font-semibold text-gray-900">{assignment.order?.cafe?.name || 'Unknown'}</p>
                              {assignment.order?.cafe?.latitude && assignment.order?.cafe?.longitude ? (
                                <a
                                  href={`https://www.google.com/maps?q=${assignment.order.cafe.latitude},${assignment.order.cafe.longitude}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:text-blue-700 hover:underline text-xs mt-1 inline-flex items-center gap-1 font-medium"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <Navigation className="w-3 h-3" />
                                  Navigate to Pickup
                                </a>
                              ) : (
                                <p className="text-xs text-gray-400 mt-1">Location not available</p>
                              )}
                        </div>
                          </div>
                          <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                            <MapPin className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
                            <div className="flex-1">
                              <p className="text-xs text-gray-500 mb-1">Delivery</p>
                              <p className="font-semibold text-gray-900">
                                {(() => {
                                  const block = assignment.order?.delivery_block;
                                  const isSWJOrder = block?.startsWith('CLASS') || false;
                                  if (isSWJOrder) {
                                    return `Class ${block.replace('CLASS', '')}`;
                                  }
                                  if (block === 'OFF_CAMPUS' && assignment.order?.delivery_address) {
                                    return assignment.order.delivery_address;
                                  }
                                  if (block === 'OFF_CAMPUS') {
                                    return 'Address not provided';
                                  }
                                  return block || 'N/A';
                                })()}
                              </p>
                              {assignment.order?.delivery_maps_link ? (
                                <a
                                  href={assignment.order.delivery_maps_link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:text-blue-700 hover:underline text-xs mt-1 inline-flex items-center gap-1 font-medium"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <Navigation className="w-3 h-3" />
                                  Open Google Maps
                                </a>
                              ) : assignment.order?.delivery_latitude && assignment.order?.delivery_longitude ? (
                                <a
                                  href={`https://www.google.com/maps?q=${assignment.order.delivery_latitude},${assignment.order.delivery_longitude}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:text-blue-700 hover:underline text-xs mt-1 inline-flex items-center gap-1 font-medium"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <Navigation className="w-3 h-3" />
                                  Navigate to Delivery
                                </a>
                              ) : assignment.order?.delivery_block !== 'OFF_CAMPUS' ? (
                                <a
                                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(assignment.order?.delivery_block || '')}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:text-blue-700 hover:underline text-xs mt-1 inline-flex items-center gap-1 font-medium"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <Navigation className="w-3 h-3" />
                                  Navigate to {assignment.order?.delivery_block}
                                </a>
                              ) : (
                                <p className="text-xs text-gray-400 mt-1">Location not available</p>
                              )}
                            </div>
                          </div>
                        </div>
                      <div className="space-y-3">
                          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                            <User className="w-5 h-5 text-blue-500 flex-shrink-0" />
                            <div className="flex-1">
                              <p className="text-xs text-gray-500 mb-1">Customer</p>
                              <p className="font-semibold text-gray-900">{assignment.order?.customer_name || assignment.order?.user?.full_name || 'Unknown'}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                            <Phone className="w-5 h-5 text-green-500 flex-shrink-0" />
                            <div className="flex-1">
                              <p className="text-xs text-gray-500 mb-1">Phone</p>
                              {(assignment.order?.phone_number || assignment.order?.user?.phone) ? (
                                <a
                                  href={`tel:${assignment.order?.phone_number || assignment.order?.user?.phone}`}
                                  className="font-semibold text-green-600 hover:text-green-700 hover:underline"
                                >
                                  {assignment.order?.phone_number || assignment.order?.user?.phone}
                                </a>
                              ) : (
                                <span className="text-gray-400">Not available</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      {/* Order Items - Always visible */}
                      <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <p className="text-xs font-semibold text-gray-700 mb-2 flex items-center gap-2">
                          <Package className="w-4 h-4" />
                          Order Items
                          {assignment.order?.order_items && assignment.order.order_items.length > 0 && (
                            <span className="text-gray-500">({assignment.order.order_items.length})</span>
                          )}
                        </p>
                        {assignment.order?.order_items && assignment.order.order_items.length > 0 ? (
                          <div className="space-y-2">
                            {assignment.order.order_items.map((item) => (
                              <div key={item.id} className="flex items-start justify-between text-sm bg-white p-2 rounded border border-gray-100">
                                <div className="flex-1">
                                  <p className="font-medium text-gray-900">{item.menu_item?.name || 'Unknown Item'}</p>
                                  <p className="text-xs text-gray-500 mt-0.5">
                                    Qty: {item.quantity} × ₹{item.unit_price.toFixed(2)}
                                  </p>
                                  {item.special_instructions && (
                                    <p className="text-xs text-blue-600 italic mt-1">
                                      Note: {item.special_instructions}
                                    </p>
                                  )}
                                </div>
                                <p className="font-semibold text-gray-900 ml-2">
                                  ₹{item.total_price.toFixed(2)}
                                </p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-gray-400 italic py-2">No items found. Items may still be loading...</p>
                        )}
                      </div>
                      
                      {/* Order Bill Summary */}
                      {assignment.order && (() => {
                        const originalTotal = assignment.order.original_total_amount || assignment.order.total_amount;
                        const discountAmount = assignment.order.discount_amount || 0;
                        
                        // Calculate delivery charge based on location_scope
                        let deliveryCharge = 0;
                        if (assignment.order.delivery_block === 'OFF_CAMPUS' || assignment.order.delivery_block === 'TAKEAWAY') {
                          deliveryCharge = assignment.order.cafe?.location_scope === 'off_campus' ? 25 : 10;
                        }
                        
                        // Calculate final amount: original total - discounts + delivery charge
                        const finalAmount = originalTotal - discountAmount + deliveryCharge;
                        
                        return (
                          <div className="p-4 bg-white rounded-lg border-2 border-gray-200">
                            <p className="text-xs font-semibold text-gray-700 mb-3 flex items-center gap-2">
                              <Receipt className="w-4 h-4" />
                              Order Bill Summary
                            </p>
                            <div className="space-y-2 text-sm">
                              {/* Original Total */}
                              <div className="flex justify-between items-center">
                                <span className="text-gray-600">Subtotal</span>
                                <span className="font-medium text-gray-900">₹{originalTotal.toFixed(2)}</span>
                              </div>
                              
                              {/* Discounts */}
                              {discountAmount > 0 && (
                                <div className="space-y-1">
                                  {assignment.order.applied_offers && assignment.order.applied_offers.length > 0 ? (
                                    assignment.order.applied_offers.map((offer) => (
                                      <div key={offer.id} className="flex justify-between items-center text-green-600">
                                        <span className="text-xs font-medium">{offer.offer_name}</span>
                                        <span className="text-xs font-semibold">-₹{offer.discount_amount.toFixed(2)}</span>
                                      </div>
                                    ))
                                  ) : (
                                    <div className="flex justify-between items-center text-green-600">
                                      <span className="text-xs font-medium">Discount</span>
                                      <span className="text-xs font-semibold">-₹{discountAmount.toFixed(2)}</span>
                                    </div>
                                  )}
                                </div>
                              )}
                              
                              {/* Delivery Charge */}
                              {deliveryCharge > 0 && (
                                <div className="flex justify-between items-center">
                                  <span className="text-gray-600">Delivery Charge</span>
                                  <span className="font-medium text-gray-900">+₹{deliveryCharge.toFixed(2)}</span>
                                </div>
                              )}
                              
                              {/* Final Total */}
                              <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                                <span className="font-semibold text-gray-900">Final Amount</span>
                                <span className="text-lg font-bold text-green-600">₹{finalAmount.toFixed(2)}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                      
                      <div className="flex items-center justify-between p-4 bg-gradient-to-r from-orange-50 to-red-50 rounded-lg border-2 border-orange-200">
                        <div>
                          <p className="text-xs text-gray-600 mb-1">Your Earnings</p>
                          <p className="text-2xl font-bold text-orange-600">₹{assignment.total_earnings.toFixed(2)}</p>
                          {assignment.distance_km && (
                            <p className="text-xs text-gray-500 mt-1">{assignment.distance_km.toFixed(2)} km away</p>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <Button
                            onClick={() => handleAcceptAssignment(assignment.id)}
                            className="bg-green-500 hover:bg-green-600 text-white font-semibold px-6 shadow-lg"
                          >
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Accept
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => handleRejectAssignment(assignment.id)}
                            className="border-2 border-red-300 text-red-600 hover:bg-red-50 font-semibold px-6"
                          >
                            <X className="w-4 h-4 mr-2" />
                            Reject
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Active Assignments */}
          <TabsContent value="active" className="mt-6">
            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
              </div>
            ) : activeAssignments.length === 0 ? (
              <Card className="shadow-xl border-0 bg-white/80 backdrop-blur-sm">
                <CardContent className="p-12 text-center">
                  <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Truck className="w-10 h-10 text-orange-500" />
                  </div>
                  <h3 className="text-xl font-bold mb-2">No Active Orders</h3>
                  <p className="text-muted-foreground">You're all caught up! 🎉</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {activeAssignments.map((assignment) => (
                  <Card key={assignment.id} className="shadow-xl border-0 bg-white hover:shadow-2xl transition-all duration-300 overflow-hidden">
                    <div className={`h-2 ${assignment.status === 'accepted' ? 'bg-gradient-to-r from-orange-500 to-orange-600' : assignment.status === 'picked_up' ? 'bg-gradient-to-r from-purple-500 to-purple-600' : 'bg-gradient-to-r from-yellow-500 to-yellow-600'}`}></div>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-xl font-bold text-gray-900">Order #{assignment.order?.order_number || 'N/A'}</CardTitle>
                          <p className="text-sm text-gray-500 mt-1">
                            Order Time: {assignment.order?.created_at ? new Date(assignment.order.created_at).toLocaleString() : 'N/A'}
                          </p>
                          <p className="text-xs text-gray-400 mt-1">
                            {assignment.status === 'accepted' && assignment.accepted_at && `Accepted ${new Date(assignment.accepted_at).toLocaleTimeString()}`}
                            {assignment.status === 'picked_up' && assignment.picked_up_at && `Picked up ${new Date(assignment.picked_up_at).toLocaleTimeString()}`}
                            {assignment.status === 'in_transit' && assignment.in_transit_at && `In transit since ${new Date(assignment.in_transit_at).toLocaleTimeString()}`}
                          </p>
                        </div>
                        <Badge className={`${getStatusBadgeColor(assignment.status)} border-2 font-semibold px-3 py-1`}>
                          {assignment.status.replace('_', ' ').toUpperCase()}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-3">
                          <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                            <MapPin className="w-5 h-5 text-orange-500 mt-0.5 flex-shrink-0" />
                            <div className="flex-1">
                              <p className="text-xs text-gray-500 mb-1">Pickup</p>
                              <p className="font-semibold text-gray-900">{assignment.order?.cafe?.name || 'Unknown'}</p>
                              {assignment.order?.cafe?.latitude && assignment.order?.cafe?.longitude ? (
                                <a
                                  href={`https://www.google.com/maps?q=${assignment.order.cafe.latitude},${assignment.order.cafe.longitude}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:text-blue-700 hover:underline text-xs mt-1 inline-flex items-center gap-1 font-medium"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <Navigation className="w-3 h-3" />
                                  Navigate to Pickup
                                </a>
                              ) : (
                                <p className="text-xs text-gray-400 mt-1">Location not available</p>
                              )}
                        </div>
                          </div>
                          <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                            <MapPin className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
                            <div className="flex-1">
                              <p className="text-xs text-gray-500 mb-1">Delivery</p>
                              <p className="font-semibold text-gray-900">
                                {(() => {
                                  const block = assignment.order?.delivery_block;
                                  const isSWJOrder = block?.startsWith('CLASS') || false;
                                  if (isSWJOrder) {
                                    return `Class ${block.replace('CLASS', '')}`;
                                  }
                                  if (block === 'OFF_CAMPUS' && assignment.order?.delivery_address) {
                                    return assignment.order.delivery_address;
                                  }
                                  if (block === 'OFF_CAMPUS') {
                                    return 'Address not provided';
                                  }
                                  return block || 'N/A';
                                })()}
                              </p>
                              {assignment.order?.delivery_maps_link ? (
                                <a
                                  href={assignment.order.delivery_maps_link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:text-blue-700 hover:underline text-xs mt-1 inline-flex items-center gap-1 font-medium"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <Navigation className="w-3 h-3" />
                                  Open Google Maps
                                </a>
                              ) : assignment.order?.delivery_latitude && assignment.order?.delivery_longitude ? (
                                <a
                                  href={`https://www.google.com/maps?q=${assignment.order.delivery_latitude},${assignment.order.delivery_longitude}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:text-blue-700 hover:underline text-xs mt-1 inline-flex items-center gap-1 font-medium"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <Navigation className="w-3 h-3" />
                                  Navigate to Delivery
                                </a>
                              ) : assignment.order?.delivery_block !== 'OFF_CAMPUS' ? (
                                <a
                                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(assignment.order?.delivery_block || '')}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:text-blue-700 hover:underline text-xs mt-1 inline-flex items-center gap-1 font-medium"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <Navigation className="w-3 h-3" />
                                  Navigate to {assignment.order?.delivery_block}
                                </a>
                              ) : (
                                <p className="text-xs text-gray-400 mt-1">Location not available</p>
                          )}
                        </div>
                          </div>
                        </div>
                        <div className="space-y-3">
                          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                            <User className="w-5 h-5 text-blue-500 flex-shrink-0" />
                            <div className="flex-1">
                              <p className="text-xs text-gray-500 mb-1">Customer</p>
                              <p className="font-semibold text-gray-900">{assignment.order?.customer_name || assignment.order?.user?.full_name || 'Unknown'}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                            <Phone className="w-5 h-5 text-green-500 flex-shrink-0" />
                            <div className="flex-1">
                              <p className="text-xs text-gray-500 mb-1">Phone</p>
                              {(assignment.order?.phone_number || assignment.order?.user?.phone) ? (
                                <a
                                  href={`tel:${assignment.order?.phone_number || assignment.order?.user?.phone}`}
                                  className="font-semibold text-green-600 hover:text-green-700 hover:underline"
                                >
                                  {assignment.order?.phone_number || assignment.order?.user?.phone}
                                </a>
                              ) : (
                                <span className="text-gray-400">Not available</span>
                              )}
                            </div>
                        </div>
                        {assignment.order?.delivery_notes && (
                            <div className="p-3 bg-yellow-50 border-l-4 border-yellow-400 rounded-lg">
                              <p className="text-xs text-yellow-700 font-medium">Special Note</p>
                              <p className="text-sm text-yellow-900 mt-1">{assignment.order.delivery_notes}</p>
                          </div>
                        )}
                        </div>
                      </div>
                      
                      {/* Order Items - Always visible */}
                      <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <p className="text-xs font-semibold text-gray-700 mb-2 flex items-center gap-2">
                          <Package className="w-4 h-4" />
                          Order Items
                          {assignment.order?.order_items && assignment.order.order_items.length > 0 && (
                            <span className="text-gray-500">({assignment.order.order_items.length})</span>
                          )}
                        </p>
                        {assignment.order?.order_items && assignment.order.order_items.length > 0 ? (
                          <div className="space-y-2">
                            {assignment.order.order_items.map((item) => (
                              <div key={item.id} className="flex items-start justify-between text-sm bg-white p-2 rounded border border-gray-100">
                                <div className="flex-1">
                                  <p className="font-medium text-gray-900">{item.menu_item?.name || 'Unknown Item'}</p>
                                  <p className="text-xs text-gray-500 mt-0.5">
                                    Qty: {item.quantity} × ₹{item.unit_price.toFixed(2)}
                                  </p>
                                  {item.special_instructions && (
                                    <p className="text-xs text-blue-600 italic mt-1">
                                      Note: {item.special_instructions}
                                    </p>
                                  )}
                                </div>
                                <p className="font-semibold text-gray-900 ml-2">
                                  ₹{item.total_price.toFixed(2)}
                                </p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-gray-400 italic py-2">No items found. Items may still be loading...</p>
                        )}
                      </div>
                      
                      {/* Order Bill Summary */}
                      {assignment.order && (() => {
                        const originalTotal = assignment.order.original_total_amount || assignment.order.total_amount;
                        const discountAmount = assignment.order.discount_amount || 0;
                        
                        // Calculate delivery charge based on location_scope
                        let deliveryCharge = 0;
                        if (assignment.order.delivery_block === 'OFF_CAMPUS' || assignment.order.delivery_block === 'TAKEAWAY') {
                          deliveryCharge = assignment.order.cafe?.location_scope === 'off_campus' ? 25 : 10;
                        }
                        
                        // Calculate final amount: original total - discounts + delivery charge
                        const finalAmount = originalTotal - discountAmount + deliveryCharge;
                        
                        return (
                          <div className="p-4 bg-white rounded-lg border-2 border-gray-200">
                            <p className="text-xs font-semibold text-gray-700 mb-3 flex items-center gap-2">
                              <Receipt className="w-4 h-4" />
                              Order Bill Summary
                            </p>
                            <div className="space-y-2 text-sm">
                              {/* Original Total */}
                              <div className="flex justify-between items-center">
                                <span className="text-gray-600">Subtotal</span>
                                <span className="font-medium text-gray-900">₹{originalTotal.toFixed(2)}</span>
                              </div>
                              
                              {/* Discounts */}
                              {discountAmount > 0 && (
                                <div className="space-y-1">
                                  {assignment.order.applied_offers && assignment.order.applied_offers.length > 0 ? (
                                    assignment.order.applied_offers.map((offer) => (
                                      <div key={offer.id} className="flex justify-between items-center text-green-600">
                                        <span className="text-xs font-medium">{offer.offer_name}</span>
                                        <span className="text-xs font-semibold">-₹{offer.discount_amount.toFixed(2)}</span>
                                      </div>
                                    ))
                                  ) : (
                                    <div className="flex justify-between items-center text-green-600">
                                      <span className="text-xs font-medium">Discount</span>
                                      <span className="text-xs font-semibold">-₹{discountAmount.toFixed(2)}</span>
                                    </div>
                                  )}
                                </div>
                              )}
                              
                              {/* Delivery Charge */}
                              {deliveryCharge > 0 && (
                                <div className="flex justify-between items-center">
                                  <span className="text-gray-600">Delivery Charge</span>
                                  <span className="font-medium text-gray-900">+₹{deliveryCharge.toFixed(2)}</span>
                                </div>
                              )}
                              
                              {/* Final Total */}
                              <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                                <span className="font-semibold text-gray-900">Final Amount</span>
                                <span className="text-lg font-bold text-green-600">₹{finalAmount.toFixed(2)}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                      
                      <div className="flex items-center justify-between p-4 bg-gradient-to-r from-green-50 to-blue-50 rounded-lg border-2 border-green-200">
                        <div>
                          <p className="text-xs text-gray-600 mb-1">Your Earnings</p>
                          <p className="text-2xl font-bold text-green-600">₹{assignment.total_earnings.toFixed(2)}</p>
                        </div>
                        <div className="flex gap-2">
                          {(assignment.status === 'assigned' || assignment.status === 'accepted' || assignment.status === 'picked_up' || assignment.status === 'in_transit') && (
                            <Button
                              onClick={() => handleUpdateStatus(assignment.id, 'delivered')}
                              className="bg-green-500 hover:bg-green-600 text-white font-semibold px-6 shadow-lg"
                            >
                              <CheckCircle className="w-4 h-4 mr-2" />
                              Mark Delivered
                            </Button>
                          )}
                          <div className="flex gap-2">
                            {assignment.order?.cafe?.latitude && assignment.order?.cafe?.longitude && (
                            <Button
                                variant="outline" 
                                className="border-2 border-orange-300 text-orange-600 hover:bg-orange-50 font-semibold px-4"
                                onClick={() => {
                                  window.open(`https://www.google.com/maps?q=${assignment.order.cafe.latitude},${assignment.order.cafe.longitude}`, '_blank');
                                }}
                              >
                                <Navigation className="w-4 h-4 mr-2" />
                                Pickup
                            </Button>
                          )}
                            {assignment.order?.delivery_maps_link || (assignment.order?.delivery_latitude && assignment.order?.delivery_longitude) || assignment.order?.delivery_block ? (
                            <Button
                                variant="outline" 
                                className="border-2 border-blue-300 text-blue-600 hover:bg-blue-50 font-semibold px-4"
                                onClick={() => {
                                  if (assignment.order?.delivery_maps_link) {
                                    window.open(assignment.order.delivery_maps_link, '_blank');
                                  } else if (assignment.order?.delivery_latitude && assignment.order?.delivery_longitude) {
                                    window.open(`https://www.google.com/maps?q=${assignment.order.delivery_latitude},${assignment.order.delivery_longitude}`, '_blank');
                                  } else if (assignment.order?.delivery_block) {
                                    window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(assignment.order.delivery_block)}`, '_blank');
                                  }
                                }}
                              >
                            <Navigation className="w-4 h-4 mr-2" />
                                Delivery
                          </Button>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Completed Assignments */}
          <TabsContent value="completed" className="mt-6">
            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
              </div>
            ) : completedAssignments.length === 0 ? (
              <Card className="shadow-xl border-0 bg-white/80 backdrop-blur-sm">
                <CardContent className="p-12 text-center">
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Award className="w-10 h-10 text-green-500" />
                  </div>
                  <h3 className="text-xl font-bold mb-2">No Completed Orders</h3>
                  <p className="text-muted-foreground">Your completed deliveries will appear here</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {completedAssignments.map((assignment) => (
                  <Card key={assignment.id} className="shadow-lg border-0 bg-white hover:shadow-xl transition-all duration-300 overflow-hidden">
                    <div className="bg-gradient-to-r from-green-500 to-green-600 h-2"></div>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-lg font-bold text-gray-900">Order #{assignment.order?.order_number || 'N/A'}</CardTitle>
                          <p className="text-sm text-gray-500 mt-1">
                            Order Time: {assignment.order?.created_at ? new Date(assignment.order.created_at).toLocaleString() : 'N/A'}
                          </p>
                          {assignment.delivered_at && (
                            <p className="text-xs text-gray-400 mt-1">Delivered {new Date(assignment.delivered_at).toLocaleString()}</p>
                          )}
                        </div>
                        <Badge className="bg-green-100 text-green-700 border-2 border-green-200 font-semibold px-3 py-1">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          DELIVERED
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {/* Order Items */}
                      {assignment.order?.order_items && assignment.order.order_items.length > 0 && (
                        <div className="mb-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
                          <p className="text-xs font-semibold text-gray-700 mb-2 flex items-center gap-2">
                            <Package className="w-4 h-4" />
                            Order Items ({assignment.order.order_items.length})
                          </p>
                          <div className="space-y-2">
                            {assignment.order.order_items.map((item) => (
                              <div key={item.id} className="flex items-start justify-between text-sm bg-white p-2 rounded border border-gray-100">
                                <div className="flex-1">
                                  <p className="font-medium text-gray-900">{item.menu_item?.name || 'Unknown Item'}</p>
                                  <p className="text-xs text-gray-500 mt-0.5">
                                    Qty: {item.quantity} × ₹{item.unit_price.toFixed(2)}
                                  </p>
                                  {item.special_instructions && (
                                    <p className="text-xs text-blue-600 italic mt-1">
                                      Note: {item.special_instructions}
                                    </p>
                                  )}
                                </div>
                                <p className="font-semibold text-gray-900 ml-2">
                                  ₹{item.total_price.toFixed(2)}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        <div className="flex items-start gap-2">
                          <MapPin className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                          <div className="flex-1">
                            <span className="text-gray-600">
                              {assignment.order?.cafe?.name || 'Unknown'} → {
                                assignment.order?.delivery_block === 'OFF_CAMPUS' && assignment.order?.delivery_address
                                  ? assignment.order.delivery_address
                                  : assignment.order?.delivery_block === 'OFF_CAMPUS'
                                  ? 'Address not provided'
                                  : assignment.order?.delivery_block || 'N/A'
                              }
                          </span>
                            <div className="flex gap-2 mt-2">
                              {assignment.order?.cafe?.latitude && assignment.order?.cafe?.longitude && (
                                <a
                                  href={`https://www.google.com/maps?q=${assignment.order.cafe.latitude},${assignment.order.cafe.longitude}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:underline text-xs inline-flex items-center gap-1"
                                >
                                  <Navigation className="w-3 h-3" />
                                  Pickup
                                </a>
                              )}
                              {(assignment.order?.delivery_latitude && assignment.order?.delivery_longitude) ? (
                                <a
                                  href={`https://www.google.com/maps?q=${assignment.order.delivery_latitude},${assignment.order.delivery_longitude}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:underline text-xs inline-flex items-center gap-1"
                                >
                                  <Navigation className="w-3 h-3" />
                                  Delivery
                                </a>
                              ) : assignment.order?.delivery_block && assignment.order?.delivery_block !== 'OFF_CAMPUS' ? (
                                <a
                                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(assignment.order.delivery_block)}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:underline text-xs inline-flex items-center gap-1"
                                >
                                  <Navigation className="w-3 h-3" />
                                  Delivery
                                </a>
                              ) : null}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-gray-400" />
                          <span className="text-gray-600">{assignment.order?.user?.full_name || assignment.order?.customer_name || 'Unknown'}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Phone className="w-4 h-4 text-gray-400" />
                          {(assignment.order?.phone_number || assignment.order?.user?.phone) ? (
                            <a
                              href={`tel:${assignment.order?.phone_number || assignment.order?.user?.phone}`}
                              className="text-blue-600 hover:underline"
                            >
                              {assignment.order?.phone_number || assignment.order?.user?.phone}
                            </a>
                          ) : (
                            <span className="text-gray-400">Not available</span>
                          )}
                        </div>
                      </div>
                      <div className="mt-4 pt-4 border-t flex items-center justify-between">
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Earnings</p>
                          <p className="text-xl font-bold text-green-600">₹{assignment.total_earnings.toFixed(2)}</p>
                        </div>
                        {assignment.distance_km && (
                          <div className="text-right">
                            <p className="text-xs text-gray-500 mb-1">Distance</p>
                            <p className="text-sm font-semibold text-gray-700">{assignment.distance_km.toFixed(2)} km</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default RiderPortal;
