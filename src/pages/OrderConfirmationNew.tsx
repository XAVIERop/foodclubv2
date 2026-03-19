import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, Clock, MapPin, Trophy, Home, ShoppingCart, Receipt, ChefHat, Truck, Star } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import Header from '@/components/Header';
import OrderRating from '@/components/OrderRating';
import { RatingPopup } from '@/components/RatingPopup';
import { ORDER_CONSTANTS } from '@/lib/constants';
import { shouldShowGST, calculateGSTFromOrder } from '@/utils/gstUtils';

interface Order {
  id: string;
  cafe_id: string;
  order_number: string;
  status: 'received' | 'confirmed' | 'preparing' | 'on_the_way' | 'completed' | 'cancelled';
  total_amount: number;
  order_type?: string;
  delivery_block: string;
  delivery_address?: string | null;
  delivery_notes?: string;
  payment_method: string;
  points_earned: number;
  estimated_delivery: string;
  created_at: string;
  status_updated_at: string;
  points_credited: boolean;
  has_rating?: boolean;
  cafe: {
    id: string;
    name: string;
    location: string;
    slug?: string;
    location_scope?: string | null;
  };
}

const OrderConfirmationNew = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, profile, refreshProfile } = useAuth();
  const { toast } = useToast();
  
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [showRatingPopup, setShowRatingPopup] = useState(false);
  const [showTaxBreakdown, setShowTaxBreakdown] = useState(false);
  const [cafeRating, setCafeRating] = useState<{ average: number; total: number } | null>(null);
  const previousStatusRef = useRef<string | null>(null);

  const { orderId } = useParams();
  const orderNumber = orderId || location.state?.orderNumber || new URLSearchParams(window.location.search).get('order');

  const statusSteps = [
    { key: 'received', label: 'Order Received', icon: Receipt, color: 'bg-blue-500' },
    { key: 'confirmed', label: 'Order Confirmed', icon: CheckCircle, color: 'bg-green-500' },
    { key: 'preparing', label: 'Preparing', icon: ChefHat, color: 'bg-yellow-500' },
    { key: 'on_the_way', label: 'Out for Delivery', icon: Truck, color: 'bg-purple-500' },
    { key: 'completed', label: 'Delivered', icon: CheckCircle, color: 'bg-green-600' }
  ];

  const fetchOrder = async () => {
    if (!orderNumber) {
      console.log('No order number provided');
      navigate('/');
      return;
    }

    console.log('🔄 Fetching order:', orderNumber);

    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          id,
          order_number,
          order_type,
          status,
          total_amount,
          original_total_amount,
          discount_amount,
          points_redeemed,
          points_earned,
          referral_code_used,
          team_member_credit,
          delivery_block,
          delivery_address,
          delivery_notes,
          payment_method,
          payment_status,
          estimated_delivery,
          created_at,
          status_updated_at,
          points_credited,
          has_rating,
          rating_submitted_at,
          order_applied_offers(id, offer_id, discount_amount, offer_name),
          cafe_id,
          cafe:cafes(name, location, id, slug, location_scope, delivery_charge, enable_gst, gst_rate, gstin),
          order_items(
            id,
            quantity,
            unit_price,
            total_price,
            special_instructions,
            menu_item:menu_items(name, description)
          )
        `)
        .eq('order_number', orderNumber)
        .eq('user_id', user?.id)
        .single();

      if (error) throw error;
      
      console.log('📥 Order fetched:', data);
      setOrder(data);
      setLastRefresh(new Date());
    } catch (error) {
      console.error('Error fetching order:', error);
      toast({
        title: "Error",
        description: "Failed to fetch order details",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Fetch cafe rating when order has cafe info
  useEffect(() => {
    const fetchCafeRating = async () => {
      if (order && order.cafe?.id) {
        try {
          const { data, error } = await supabase
            .from('cafes')
            .select('average_rating, total_ratings')
            .eq('id', order.cafe.id)
            .single();

          if (!error && data) {
            setCafeRating({
              average: data.average_rating || 0,
              total: data.total_ratings || 0
            });
          }
        } catch (error) {
          console.error('Error fetching cafe rating:', error);
        }
      }
    };

    fetchCafeRating();
  }, [order]);

  useEffect(() => {
    fetchOrder();

    // Set up polling for all devices (no real-time subscriptions)
    const pollInterval = setInterval(() => {
      console.log('🔄 Polling for order updates...');
      fetchOrder();
    }, 10000); // Poll every 10 seconds

    // Also refresh when page becomes visible
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        console.log('👁️ Page became visible, refreshing...');
        fetchOrder();
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(pollInterval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [orderNumber, user?.id]);

  // Check if order just became completed and show rating popup
  useEffect(() => {
    if (order) {
      const previousStatus = previousStatusRef.current;
      const currentStatus = order.status;
      const hasRating = order.has_rating === true;
      const isManualOrder = order.order_number?.startsWith('MO-') === true;
      const isCafeOwnerOrStaff = profile?.user_type === 'cafe_owner' || profile?.user_type === 'cafe_staff';

      // Don't show rating popup for manual orders or cafe owners/staff
      if (isManualOrder || isCafeOwnerOrStaff) {
        console.log('🔔 OrderConfirmationNew: Skipping rating popup - manual order or cafe owner/staff');
        previousStatusRef.current = currentStatus;
        return;
      }

      // Show popup if order just became completed
      if (
        currentStatus === 'completed' && 
        previousStatus !== 'completed' && 
        !hasRating
      ) {
        console.log('🎉 Order just completed, showing rating popup');
        setTimeout(() => {
          if (!showRatingPopup) {
            setShowRatingPopup(true);
          }
        }, 1500);
      }

      // Also show popup if order is already completed when page loads
      if (
        currentStatus === 'completed' && 
        previousStatus === null && 
        !hasRating &&
        !showRatingPopup
      ) {
        console.log('🎉 Order already completed on page load, showing rating popup');
        setTimeout(() => {
          setShowRatingPopup(true);
        }, 1000);
      }

      previousStatusRef.current = currentStatus;
    }
  }, [order, showRatingPopup, profile]);

  const getCurrentStepIndex = () => {
    if (!order) return -1;
    return statusSteps.findIndex(step => step.key === order.status);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'received': return 'bg-blue-500';
      case 'confirmed': return 'bg-green-500';
      case 'preparing': return 'bg-yellow-500';
      case 'on_the_way': return 'bg-purple-500';
      case 'completed': return 'bg-green-600';
      case 'cancelled': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'received': return Receipt;
      case 'confirmed': return CheckCircle;
      case 'preparing': return ChefHat;
      case 'on_the_way': return Truck;
      case 'completed': return CheckCircle;
      case 'cancelled': return Clock;
      default: return Clock;
    }
  };

  const formatTime = (timeString: string) => {
    return new Date(timeString).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDate = (timeString: string) => {
    return new Date(timeString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center py-16">
            <h1 className="text-2xl font-bold mb-4">Order Not Found</h1>
            <p className="text-muted-foreground mb-6">The order you're looking for doesn't exist.</p>
            <Button onClick={() => navigate('/')}>
              <Home className="w-4 h-4 mr-2" />
              Go Home
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const currentStepIndex = getCurrentStepIndex();
  const StatusIcon = getStatusIcon(order.status);

  return (
    <div className="min-h-screen bg-background pt-16 pb-24 lg:pb-8">
      <Header />
      
      {/* Rating Popup - DISABLED: GlobalRatingPopup handles this globally */}
      {/* {order && order.cafe && (
        <RatingPopup
          orderId={order.id}
          orderNumber={order.order_number}
          cafeId={order.cafe.id}
          cafeName={order.cafe.name || 'Cafe'}
          averageRating={cafeRating?.average || 0}
          totalRatings={cafeRating?.total || 0}
          open={showRatingPopup}
          onClose={() => setShowRatingPopup(false)}
          onRatingSubmitted={() => {
            fetchOrder();
            setShowRatingPopup(false);
          }}
        />
      )} */}
      
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center mb-4">
              <CheckCircle className="w-12 h-12 text-green-500 mr-4" />
              <div className="text-left">
                <h1 className="text-3xl font-bold">Order Confirmed!</h1>
                <p className="text-muted-foreground">Order #{order.order_number}</p>
              </div>
            </div>
            <Badge className={`text-white ${getStatusColor(order.status)}`}>
              <StatusIcon className="w-4 h-4 mr-2" />
              {order.status.replace('_', ' ').toUpperCase()}
            </Badge>
            
            {/* Refresh Controls */}
            <div className="mt-4 space-y-2">
              <div className="flex gap-2 justify-center">
                <Button 
                  onClick={fetchOrder} 
                  variant="outline" 
                  size="sm"
                  className="text-xs"
                >
                  <Clock className="w-3 h-3 mr-1" />
                  Refresh Status
                </Button>
                <Button 
                  onClick={() => window.location.reload()} 
                  variant="destructive" 
                  size="sm"
                  className="text-xs"
                >
                  Force Refresh
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Last updated: {lastRefresh.toLocaleTimeString()}
              </p>
              <p className="text-xs text-blue-600">
                Auto-refresh every 10 seconds
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Order Status Timeline */}
            <Card className="food-card">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Clock className="w-5 h-5 mr-2" />
                  Order Progress
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {statusSteps.map((step, index) => {
                    const StepIcon = step.icon;
                    const isActive = index <= currentStepIndex;
                    const isCurrent = index === currentStepIndex;
                    
                    return (
                      <div key={step.key} className="flex items-center space-x-4">
                        <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
                          isActive ? step.color : 'bg-gray-200'
                        }`}>
                          <StepIcon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-gray-500'}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium ${isActive ? 'text-gray-900' : 'text-gray-500'}`}>
                            {step.label}
                          </p>
                          {isCurrent && order.status_updated_at && (
                            <p className="text-xs text-gray-500">
                              Estimated time: {formatTime(order.estimated_delivery)}
                            </p>
                          )}
                        </div>
                        {isActive && (
                          <CheckCircle className="w-5 h-5 text-green-500" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Order Details */}
            <Card className="food-card">
              <CardHeader>
                <CardTitle>Order Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Order Number:</span>
                  <span className="font-medium">{order.order_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Cafe:</span>
                  <span className="font-medium">{order.cafe?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Location:</span>
                  <span className="font-medium">
                    {(() => {
                      return order.delivery_address 
                        ? order.delivery_address 
                        : order.delivery_block === 'OFF_CAMPUS' 
                          ? 'Off Campus / PG' 
                          : order.delivery_block === 'TAKEAWAY'
                            ? 'Takeaway'
                            : order.delivery_block === 'DINE_IN'
                              ? 'Dine In'
                              : order.delivery_block;
                    })()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Payment:</span>
                  <span className="font-medium">{order.payment_method}</span>
                </div>
                {/* Price Breakdown */}
                {(() => {
                  const itemsSubtotal = order.order_items?.reduce((sum: number, item: any) => sum + (item.total_price || 0), 0) || 0;
                  const discountAmount = order.discount_amount || 0;
                  const pointsRedeemed = order.points_redeemed || 0;
                  const teamMemberCredit = order.team_member_credit || 0;
                  const appliedOffers = order.order_applied_offers || [];
                  
                  // Delivery charge — match Checkout.tsx logic exactly
                  // Priority: DB override (including 0 for free) → GHS fixed ₹10 → off-campus default ₹25
                  let deliveryCharge = 0;
                  if (order.order_type === 'delivery') {
                    const cafeDeliveryCharge = order.cafe?.delivery_charge;
                    if (cafeDeliveryCharge !== null && cafeDeliveryCharge !== undefined) {
                      deliveryCharge = Number(cafeDeliveryCharge);
                    } else if (order.cafe?.location_scope !== 'off_campus') {
                      deliveryCharge = 10; // GHS cafes
                    } else {
                      deliveryCharge = 25; // Off-campus fallback
                    }
                  }
                  
                  // GST (includes delivery charge — composite supply)
                  const { cgst, sgst, totalTax } = calculateGSTFromOrder(order, order.cafe?.name, order.cafe?.enable_gst, order.cafe?.gst_rate, deliveryCharge);
                  const showGST = shouldShowGST(order.cafe?.name, order.cafe?.enable_gst, order.order_type) && totalTax > 0;
                  
                  return (
                    <>
                      {/* Subtotal */}
                      {itemsSubtotal > 0 && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Subtotal:</span>
                          <span className="font-medium">₹{itemsSubtotal.toFixed(2)}</span>
                        </div>
                      )}
                      
                      {/* Offer Discounts */}
                      {appliedOffers.length > 0 && appliedOffers.map((offer: any, idx: number) => (
                        <div key={idx} className="flex justify-between">
                          <span className="text-green-600">{offer.offer_name || 'Offer Discount'}:</span>
                          <span className="font-medium text-green-600">-₹{(offer.discount_amount || 0).toFixed(2)}</span>
                        </div>
                      ))}
                      
                      {/* Generic Discount */}
                      {discountAmount > 0 && appliedOffers.length === 0 && (
                        <div className="flex justify-between">
                          <span className="text-green-600">Discount:</span>
                          <span className="font-medium text-green-600">-₹{discountAmount.toFixed(2)}</span>
                        </div>
                      )}
                      
                      {/* Points Redeemed */}
                      {pointsRedeemed > 0 && (
                        <div className="flex justify-between">
                          <span className="text-purple-600">Points Redeemed:</span>
                          <span className="font-medium text-purple-600">-₹{pointsRedeemed.toFixed(2)}</span>
                        </div>
                      )}
                      
                      {/* Team Member Credit */}
                      {teamMemberCredit > 0 && (
                        <div className="flex justify-between">
                          <span className="text-blue-600">Team Credit:</span>
                          <span className="font-medium text-blue-600">-₹{teamMemberCredit.toFixed(2)}</span>
                        </div>
                      )}
                      
                      {/* Referral Code */}
                      {order.referral_code_used && (
                        <div className="flex justify-between">
                          <span className="text-orange-600">Referral ({order.referral_code_used}):</span>
                          <span className="font-medium text-orange-600">Applied ✓</span>
                        </div>
                      )}
                      
                      {/* Govt. Taxes — clickable to expand breakdown */}
                      {showGST && (
                        <div>
                          <div
                            className="flex justify-between cursor-pointer"
                            onClick={() => setShowTaxBreakdown(!showTaxBreakdown)}
                          >
                            <span className="text-muted-foreground flex items-center gap-1">
                              Govt. Taxes
                              <svg className={`w-3 h-3 transition-transform ${showTaxBreakdown ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                              </svg>
                            </span>
                            <span className="font-medium">+₹{totalTax.toFixed(2)}</span>
                          </div>
                          {showTaxBreakdown && (
                            <div className="ml-4 mt-1 space-y-1 text-xs text-muted-foreground">
                              <div className="flex justify-between">
                                <span>CGST @{((order.cafe?.gst_rate || 5) / 2).toFixed(1)}%</span>
                                <span>₹{cgst.toFixed(2)}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>SGST @{((order.cafe?.gst_rate || 5) / 2).toFixed(1)}%</span>
                                <span>₹{sgst.toFixed(2)}</span>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                      
                      {/* Delivery Charge */}
                      {order.order_type === 'delivery' && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Delivery Charge:</span>
                          {deliveryCharge > 0 ? (
                            <span className="font-medium">+₹{deliveryCharge.toFixed(2)}</span>
                          ) : (
                            <span className="font-medium text-green-600">Free</span>
                          )}
                        </div>
                      )}
                    </>
                  );
                })()}
                
                <div className="flex justify-between pt-2 border-t">
                  <span className="text-muted-foreground font-semibold">Total Amount:</span>
                  <span className="font-bold text-lg">₹{order.total_amount}</span>
                </div>
                {order.points_earned > 0 && (
                  <div className="flex justify-between">
                    <span className="text-amber-600">Points Earned:</span>
                    <span className="font-medium text-amber-600">+{order.points_earned} pts 🌟</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Order Time:</span>
                  <span className="font-medium">{formatDate(order.created_at)}</span>
                </div>
                {order.delivery_notes && (
                  <div className="pt-4 border-t">
                    <p className="text-sm text-muted-foreground">Delivery Notes:</p>
                    <p className="text-sm">{order.delivery_notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Rating Section */}
          {order.status === 'completed' && !order.has_rating && (
            <div className="mt-8">
              <OrderRating
                orderId={order.id}
                orderNumber={order.order_number}
                cafeName={order.cafe?.name || 'Cafe'}
                onRatingSubmitted={() => {
                  fetchOrder();
                }}
              />
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
            <Button onClick={() => navigate('/')} variant="outline">
              <Home className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
            <Button onClick={() => {
              const cafe = order?.cafe;
              if (cafe) {
                // Check if it's Grabit - navigate to /grabit (keep special UI)
                if (cafe.slug === 'grabit' || cafe.name?.toLowerCase().includes('grabit')) {
                  navigate('/grabit');
                } else {
                  // Navigate to cafe menu using slug or id
                  const identifier = cafe.slug || cafe.id;
                  navigate(`/menu/${identifier}`);
                }
              } else {
                // Fallback to cafes page if cafe data not available
                navigate('/cafes');
              }
            }}>
              <ShoppingCart className="w-4 h-4 mr-2" />
              Order Again
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderConfirmationNew;
