import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, Clock, MapPin, Trophy, Home, ShoppingCart, Receipt, ChefHat, Truck, Star, X, AlertTriangle, CreditCard, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { useOrderByNumberQuery } from '@/hooks/useOrdersQuery';
import { useQueryClient } from '@tanstack/react-query';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import OrderRating from '@/components/OrderRating';
import { RatingPopup } from '@/components/RatingPopup';
import { ORDER_CONSTANTS } from '@/lib/constants';
import { shouldShowGST, calculateGSTFromOrder } from '@/utils/gstUtils';
import { razorpayService } from '@/services/razorpayService';

const OrderConfirmation = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, profile, refreshProfile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [timeLeft, setTimeLeft] = useState<number>(120); // 2 minutes in seconds
  const [showCancelButton, setShowCancelButton] = useState<boolean>(false);
  const [isCancelling, setIsCancelling] = useState<boolean>(false);
  const [showRatingPopup, setShowRatingPopup] = useState(false);
  const [cafeRating, setCafeRating] = useState<{ average: number; total: number } | null>(null);
  const previousStatusRef = useRef<string | null>(null);
  const [isRetryingPayment, setIsRetryingPayment] = useState(false);
  const [showTaxBreakdown, setShowTaxBreakdown] = useState(false);

  const { orderId } = useParams();
  const orderNumber = orderId || location.state?.orderNumber || new URLSearchParams(window.location.search).get('order');
  
  console.log('🔍 OrderConfirmation: orderId from params:', orderId);
  console.log('🔍 OrderConfirmation: orderNumber from location.state:', location.state?.orderNumber);
  console.log('🔍 OrderConfirmation: orderNumber from URL:', new URLSearchParams(window.location.search).get('order'));
  console.log('🔍 OrderConfirmation: Final orderNumber:', orderNumber);
  console.log('🔍 OrderConfirmation: User ID:', user?.id);
  console.log('🔍 OrderConfirmation: Query enabled:', !!orderNumber && !!user?.id);

  const statusSteps = [
    { key: 'received', label: 'Order Received', icon: Receipt, color: 'bg-green-500' },
    { key: 'confirmed', label: 'Order Confirmed', icon: CheckCircle, color: 'bg-green-600' },
    { key: 'preparing', label: 'Preparing', icon: ChefHat, color: 'bg-green-700' },
    { key: 'on_the_way', label: 'Out for Delivery', icon: Truck, color: 'bg-green-800' },
    { key: 'completed', label: 'Delivered', icon: CheckCircle, color: 'bg-green-900' }
  ];

  // Use React Query to fetch order data by order number
  const { 
    data: order, 
    isLoading: loading, 
    error: orderError,
    refetch: refetchOrder
  } = useOrderByNumberQuery(orderNumber || '');

  // Debug logging for order data
  useEffect(() => {
    console.log('🔍 OrderConfirmation: Component state:', {
      orderNumber,
      userId: user?.id,
      order,
      loading,
      orderError
    });
    
    if (order) {
      console.log('🔍 OrderConfirmation: Order data:', order);
      console.log('🔍 OrderConfirmation: Cafe data:', (order as any).cafe);
      console.log('🔍 OrderConfirmation: Order items:', (order as any).order_items);
    }
    
    if (orderError) {
      console.error('🔍 OrderConfirmation: Error:', orderError);
    }
  }, [order, orderNumber, user?.id, loading, orderError]);

  // Handle cancel order functionality
  const handleCancelOrder = async () => {
    if (!order || !user) return;
    
    // Customers can only cancel 'received' orders
    if (order.status !== 'received') {
      toast({
        title: "Cannot Cancel Order",
        description: "You can only cancel orders that are still pending confirmation",
        variant: "destructive"
      });
      return;
    }
    
    setIsCancelling(true);
    try {
      const { data, error } = await supabase.rpc('cancel_order_with_reason', {
        p_order_id: order.id,
        p_cancelled_by: user.id,
        p_cancellation_reason: 'Cancelled by customer within 1-minute window'
      });

      if (error) throw error;

      // Handle new JSONB response format
      if (data && typeof data === 'object' && 'success' in data) {
        if (!data.success) {
          throw new Error(data.error || 'Failed to cancel order');
        }
      }

      // Check if refund approval is needed
      const needsApproval = data && typeof data === 'object' && 'needs_refund_approval' in data && data.needs_refund_approval;
      
      toast({
        title: "Order Cancelled",
        description: needsApproval 
          ? "Your order has been cancelled. If you paid online, refund requires super admin approval and will be processed after approval."
          : "Your order has been cancelled successfully"
      });

      // Refetch order data to get updated status
      refetchOrder();
    } catch (error: any) {
      console.error('Error cancelling order:', error);
      toast({
        title: "Error",
        description: error?.message || "Failed to cancel order",
        variant: "destructive"
      });
    } finally {
      setIsCancelling(false);
    }
  };

  // Handle retry payment for failed/pending payment orders
  const handleRetryPayment = async () => {
    if (!order || !user) return;
    
    const paymentStatus = (order as any).payment_status;
    if (paymentStatus !== 'failed' && paymentStatus !== 'pending') {
      toast({
        title: 'Payment Already Processed',
        description: 'This order payment has already been completed.',
      });
      return;
    }

    setIsRetryingPayment(true);

    try {
      if (order.payment_method === 'razorpay' && razorpayService.isConfigured()) {
        await razorpayService.initiatePayment({
          orderId: order.id,
          amount: order.total_amount,
          customerName: profile?.full_name || '',
          customerEmail: user?.email || profile?.email || '',
          customerPhone: profile?.phone || '',
          onSuccess: async () => {
            toast({
              title: '✅ Payment Successful!',
              description: 'Your payment has been confirmed. Order is being processed.',
            });
            
            // Payment status is written by backend verification/webhook handlers.
            refetchOrder();
            setIsRetryingPayment(false);
          },
          onFailure: async () => {
            // SECURITY: payment status is canonical on backend only.
            // Never write payment_status directly from client callbacks.
            refetchOrder();
            toast({
              title: 'Payment Failed Again',
              description: 'You can try again or contact support at +91 96258 51220.',
              variant: 'destructive',
            });
            setIsRetryingPayment(false);
          },
        });
      } else if (order.payment_method === 'phonepe') {
        // For PhonePe, redirect to the payment page
        const { phonePeService } = await import('@/services/phonePeService');
        
        const paymentResult = await phonePeService.initiatePayment({
          orderId: order.id,
          amount: Math.round(order.total_amount * 100),
          customerPhone: profile?.phone || '',
          customerName: profile?.full_name || '',
          customerEmail: user?.email || profile?.email || undefined,
          redirectUrl: `${window.location.origin}/payment/callback?orderId=${order.id}&paymentMethod=phonepe`,
        });

        if (paymentResult.payment_url) {
          window.location.href = paymentResult.payment_url;
        }
      } else {
        toast({
          title: 'Payment Method Not Available',
          description: 'Please contact support at +91 96258 51220 for assistance.',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Retry payment error:', error);
      toast({
        title: 'Payment Error',
        description: error.message || 'Failed to initiate payment. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsRetryingPayment(false);
    }
  };

  // Cancel a failed-payment order (give up on retry)
  const handleCancelFailedOrder = async () => {
    if (!order || !user) return;
    
    try {
      const { data, error } = await supabase.rpc('cancel_order_with_reason', {
        p_order_id: order.id,
        p_cancelled_by: user.id,
        p_cancellation_reason: 'Cancelled by customer after payment retry failure'
      });

      if (error) throw error;
      if (data && typeof data === 'object' && 'success' in data && !data.success) {
        throw new Error((data as any).error || 'Failed to cancel order');
      }
      
      toast({
        title: 'Order Cancelled',
        description: 'Your order has been cancelled.',
      });
      
      refetchOrder();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to cancel order',
        variant: 'destructive',
      });
    }
  };

  // Timer for 1-minute cancel window
  useEffect(() => {
    if (!order || order.status !== 'received') {
      setShowCancelButton(false);
      return;
    }

    // Calculate time left based on order creation time
    const orderTime = new Date(order.created_at).getTime();
    const currentTime = new Date().getTime();
    const elapsedSeconds = Math.floor((currentTime - orderTime) / 1000);
    const remainingSeconds = Math.max(0, 60 - elapsedSeconds); // 1 minute = 60 seconds

    if (remainingSeconds > 0) {
      setTimeLeft(remainingSeconds);
      setShowCancelButton(true);

      const timer = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            setShowCancelButton(false);
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    } else {
      setTimeLeft(0);
      setShowCancelButton(false);
    }
  }, [order]);

  // Fetch cafe rating when order has cafe info
  useEffect(() => {
    const fetchCafeRating = async () => {
      if (order && (order as any).cafe?.id) {
        try {
          const { data, error } = await supabase
            .from('cafes')
            .select('average_rating, total_ratings')
            .eq('id', (order as any).cafe.id)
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

  // Handle order data updates and errors, and show rating popup
  useEffect(() => {
    if (orderError) {
      console.error('❌ Order fetch error:', orderError);
      toast({
        title: "Error",
        description: "Failed to fetch order details",
        variant: "destructive"
      });
    }

    if (order) {
      console.log('📥 OrderConfirmation: Order data updated:', order);
      console.log('📥 OrderConfirmation: Order status:', order.status);
      console.log('📥 OrderConfirmation: Order ID:', order.id);
      setLastRefresh(new Date());
      
      // Check if order just became completed and hasn't been rated
      const previousStatus = previousStatusRef.current;
      const currentStatus = order.status;
      const hasRating = (order as any).has_rating === true;
      const isManualOrder = (order as any).order_number?.startsWith('MO-') === true;
      const isCafeOwnerOrStaff = profile?.user_type === 'cafe_owner' || profile?.user_type === 'cafe_staff';

      // Don't show rating popup for manual orders or cafe owners/staff
      if (isManualOrder || isCafeOwnerOrStaff) {
        console.log('🔔 OrderConfirmation: Skipping rating popup - manual order or cafe owner/staff');
        previousStatusRef.current = currentStatus;
        return;
      }

      // Show popup if order is completed, wasn't completed before, hasn't been rated, and popup isn't already showing
      if (
        currentStatus === 'completed' && 
        previousStatus !== 'completed' && 
        !hasRating
      ) {
        console.log('🎉 Order just completed, showing rating popup');
        // Small delay to let the completion toast show first
        setTimeout(() => {
          if (!showRatingPopup) {
            setShowRatingPopup(true);
          }
        }, 1500);
      }

      // Also show popup if order is already completed when page loads and hasn't been rated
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
      
      // If order is completed, refresh profile to get updated points
      if (order.status === 'completed') {
        console.log('🎉 Order completed, refreshing profile for updated points');
        refreshProfile();
      }
    }
  }, [order, orderError, refreshProfile, toast, showRatingPopup]);

  // Handle navigation for missing order number or user
  useEffect(() => {
    if (!orderNumber) {
      console.log('❌ No order number provided');
      navigate('/');
      return;
    }

    if (!user?.id) {
      console.log('❌ No user ID provided');
      toast({
        title: "Authentication Error",
        description: "Please log in to view your order",
        variant: "destructive"
      });
      navigate('/auth');
      return;
    }
  }, [orderNumber, user?.id, navigate, toast]);

  // Real-time subscription for order updates
  useEffect(() => {
    if (!order?.id || !user?.id) return;

    console.log('🔄 Setting up real-time subscription for order:', order.id);

    const channel = supabase
      .channel(`order-updates-${order.id}`)
      .on('postgres_changes', 
        { 
          event: 'UPDATE', 
          schema: 'public', 
          table: 'orders',
          filter: `id=eq.${order.id}`
        }, 
        (payload) => {
          console.log('🔄 OrderConfirmation: Real-time update received:', payload);
          
          // Invalidate and refetch the order data
          queryClient.invalidateQueries({
            queryKey: ['orders', 'number', orderNumber]
          });
          
          // Show notification for status changes
          if (payload.new.status !== payload.old.status) {
            toast({
              title: "Order Status Updated!",
              description: `Your order is now: ${payload.new.status.replace('_', ' ').toUpperCase()}`,
              variant: "default",
            });
          }
        }
      )
      .subscribe();

    return () => {
      console.log('🔄 Cleaning up real-time subscription for order:', order.id);
      supabase.removeChannel(channel);
    };
  }, [order?.id, orderNumber, user?.id, queryClient, toast]);

  const getCurrentStepIndex = () => {
    if (!order) return -1;
    const currentIndex = statusSteps.findIndex(step => step.key === order.status);
    console.log('🔍 OrderConfirmation: Current status:', order.status, 'Index:', currentIndex);
    return currentIndex;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'received': return 'bg-green-500';
      case 'confirmed': return 'bg-green-600';
      case 'preparing': return 'bg-green-700';
      case 'on_the_way': return 'bg-green-800';
      case 'completed': return 'bg-green-900';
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
      <div className="min-h-screen bg-background pt-16 pb-24 lg:pb-8">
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
      <div className="min-h-screen bg-background pt-16 pb-24 lg:pb-8">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center py-16">
            <h1 className="text-2xl font-bold mb-4">Order Not Found</h1>
            <p className="text-muted-foreground mb-6">The order you're looking for doesn't exist.</p>
            <div 
              onClick={() => navigate('/')}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 cursor-pointer"
            >
              <Home className="w-4 h-4 mr-2" />
              Go Home
            </div>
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
      {/* {order && (order as any).cafe && (
        <RatingPopup
          orderId={order.id}
          orderNumber={order.order_number}
          cafeId={(order as any).cafe.id}
          cafeName={(order as any).cafe.name || 'Cafe'}
          averageRating={cafeRating?.average || 0}
          totalRatings={cafeRating?.total || 0}
          open={showRatingPopup}
          onClose={() => setShowRatingPopup(false)}
          onRatingSubmitted={() => {
            refetchOrder();
            setShowRatingPopup(false);
          }}
        />
      )} */}
      
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          {/* Status Badge Header */}
          <div className="mb-6">
            <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-lg px-6 py-4 text-center shadow-lg">
              <Badge className={`text-white text-base px-4 py-2 ${getStatusColor(order.status)} border-2 border-white/30`}>
                <StatusIcon className="w-5 h-5 mr-2" />
                {order.status.replace('_', ' ').toUpperCase()}
              </Badge>
              <div className="flex items-center justify-center gap-2 mt-3">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                <p className="text-sm text-white font-medium">
                  Live updates active - status changes appear instantly
                </p>
              </div>
              <p className="text-xs text-white/80 mt-1">
                Last updated: {lastRefresh.toLocaleTimeString()}
              </p>
            </div>
          </div>

          {/* Payment Retry Banner */}
          {((order as any).payment_status === 'failed' || ((order as any).payment_status === 'pending' && ['razorpay', 'phonepe'].includes(order.payment_method))) && order.status !== 'cancelled' && (
            <div className="mb-6 bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-lg p-4 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-red-800">
                    {(order as any).payment_status === 'failed' ? 'Payment Failed' : 'Payment Pending'}
                  </h3>
                  <p className="text-sm text-red-700 mt-1">
                    {(order as any).payment_status === 'failed'
                      ? 'Your payment didn\'t go through. Please retry or the order will be automatically cancelled.'
                      : 'Your payment is still pending. Please complete the payment to process your order.'
                    }
                  </p>
                  <div className="flex gap-2 mt-3">
                    <Button
                      onClick={handleRetryPayment}
                      disabled={isRetryingPayment}
                      className="bg-orange-500 hover:bg-orange-600 text-white"
                      size="sm"
                    >
                      {isRetryingPayment ? (
                        <>
                          <RefreshCw className="w-4 h-4 mr-1.5 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <CreditCard className="w-4 h-4 mr-1.5" />
                          Retry Payment
                        </>
                      )}
                    </Button>
                    <Button
                      onClick={handleCancelFailedOrder}
                      variant="outline"
                      size="sm"
                      className="text-red-600 border-red-200 hover:bg-red-50"
                    >
                      <X className="w-4 h-4 mr-1.5" />
                      Cancel Order
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - Order Progress */}
            <div className="lg:col-span-1">
              <Card className="border border-gray-200 shadow-sm h-full">
                <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b">
                  <CardTitle className="flex items-center text-lg">
                    <Clock className="w-5 h-5 mr-2 text-blue-600" />
                    Order Progress
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="space-y-6">
                    {statusSteps.map((step, index) => {
                      const StepIcon = step.icon;
                      const isActive = index <= currentStepIndex;
                      const isCurrent = index === currentStepIndex;
                      
                      return (
                        <div key={step.key} className="relative">
                          {/* Connecting Line */}
                          {index < statusSteps.length - 1 && (
                            <div className={`absolute left-5 top-10 w-0.5 h-12 ${
                              isActive ? 'bg-green-500' : 'bg-gray-200'
                            } ${isActive ? 'animate-pulse' : ''}`}></div>
                          )}
                          
                          <div className="flex items-start space-x-4">
                            <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 ${
                              isActive 
                                ? `${step.color} shadow-lg scale-110 ring-4 ring-green-100` 
                                : 'bg-gray-200'
                            }`}>
                              <StepIcon className={`w-5 h-5 transition-all ${isActive ? 'text-white' : 'text-gray-500'}`} />
                            </div>
                            <div className="flex-1 min-w-0 pt-1">
                              <p className={`text-sm font-semibold transition-colors ${
                                isActive ? 'text-gray-900' : 'text-gray-500'
                              }`}>
                                {step.label}
                              </p>
                              {isCurrent && (order as any).status_updated_at && (
                                <p className="text-xs text-gray-500 mt-1">
                                  Estimated: {formatTime(order.estimated_delivery)}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Middle Column - Order Details */}
            <div className="lg:col-span-1">
              <Card className="border border-gray-200 shadow-sm h-full">
                <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50 border-b">
                  <CardTitle className="text-lg">Order Details</CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-4">
                  <div className="space-y-4">
                    <div className="pb-3 border-b border-gray-100">
                      <p className="text-xs text-gray-500 mb-1">Order Number</p>
                      <p className="text-lg font-bold text-gray-900">{order.order_number}</p>
                    </div>
                    
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Cafe</p>
                      <p className="text-sm font-semibold text-gray-900">
                        {(order as any).cafe?.name || 
                         (!user?.id ? 'Please log in' : 
                          !orderNumber ? 'Invalid order' : 'Loading...')}
                      </p>
                    </div>
                    
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Location</p>
                      <p className="text-sm font-semibold text-gray-900">
                        {(() => {
                          return (order as any).delivery_address 
                            ? (order as any).delivery_address 
                            : order.delivery_block === 'OFF_CAMPUS' 
                              ? 'Off Campus / PG' 
                              : order.delivery_block === 'TAKEAWAY'
                                ? 'Takeaway'
                                : order.delivery_block === 'DINE_IN'
                                  ? 'Dine In'
                                  : order.delivery_block;
                        })()}
                      </p>
                    </div>
                    
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Payment Method</p>
                      <p className="text-sm font-semibold text-gray-900 capitalize">{order.payment_method}</p>
                    </div>
                    
                    <div className="pt-3 border-t border-gray-200">
                      <p className="text-xs text-gray-500 mb-1">Total Amount</p>
                      <p className="text-2xl font-bold text-green-600">₹{order.total_amount}</p>
                    </div>
                    
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Order Time</p>
                      <p className="text-sm font-medium text-gray-700">{formatDate(order.created_at)}</p>
                    </div>
                    
                    {order.delivery_notes && (
                      <div className="pt-3 border-t border-gray-200">
                        <p className="text-xs text-gray-500 mb-2">Delivery Notes</p>
                        <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded-lg">{order.delivery_notes}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Column - Order Items */}
            <div className="lg:col-span-1">
              <Card className="border border-gray-200 shadow-sm h-full">
                <CardHeader className="bg-gradient-to-r from-orange-50 to-amber-50 border-b">
                  <CardTitle className="text-lg">Items Ordered</CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  {!user?.id ? (
                    <p className="text-gray-500 text-center py-8">Please log in to view order items</p>
                  ) : !orderNumber ? (
                    <p className="text-gray-500 text-center py-8">Invalid order number</p>
                  ) : (order as any).order_items && (order as any).order_items.length > 0 ? (
                    <div className="space-y-4">
                      {(order as any).order_items.map((item: any) => (
                        <div key={item.id} className="bg-gray-50 rounded-lg p-4 border border-gray-100">
                          <div className="flex justify-between items-start mb-2">
                            <p className="font-semibold text-gray-900 flex-1">{item.menu_item?.name || 'Item'}</p>
                            <div className="text-right ml-4">
                              <p className="text-sm font-medium text-gray-600">Qty: {item.quantity}</p>
                              <p className="text-xs text-gray-500">₹{item.unit_price} each</p>
                            </div>
                          </div>
                          {item.special_instructions && (
                            <p className="text-xs text-gray-600 mt-2 italic bg-white p-2 rounded border-l-2 border-orange-300">
                              Note: {item.special_instructions}
                            </p>
                          )}
                          <div className="mt-2 pt-2 border-t border-gray-200">
                            <p className="text-sm font-bold text-green-600 text-right">
                              ₹{item.total_price}
                            </p>
                          </div>
                        </div>
                      ))}
                      {(() => {
                        const cafe = (order as any).cafe;
                        const orderData = order as any;
                        const itemsSubtotal = orderData.order_items?.reduce((sum: number, item: any) => sum + (item.total_price || 0), 0) || 0;
                        const originalTotal = orderData.original_total_amount || itemsSubtotal;
                        const discountAmount = orderData.discount_amount || 0;
                        const pointsRedeemed = orderData.points_redeemed || 0;
                        const teamMemberCredit = orderData.team_member_credit || 0;
                        const appliedOffers = orderData.order_applied_offers || [];
                        const offerDiscounts = appliedOffers.reduce((sum: number, offer: any) => sum + (offer.discount_amount || 0), 0);
                        
                        // Delivery charge — match Checkout.tsx logic exactly
                        // Priority: DB override (including 0 for free) → GHS fixed ₹10 → off-campus default ₹25
                        let deliveryCharge = 0;
                        if (orderData.order_type === 'delivery') {
                          const cafeDeliveryCharge = cafe?.delivery_charge;
                          if (cafeDeliveryCharge !== null && cafeDeliveryCharge !== undefined) {
                            deliveryCharge = Number(cafeDeliveryCharge);
                          } else if (cafe?.location_scope !== 'off_campus') {
                            deliveryCharge = 10; // GHS cafes
                          } else {
                            deliveryCharge = 25; // Off-campus fallback
                          }
                        }
                        
                        // GST (includes delivery charge — composite supply)
                        const { cgst, sgst, totalTax } = calculateGSTFromOrder(orderData, cafe?.name, cafe?.enable_gst, cafe?.gst_rate, deliveryCharge);
                        const showGST = shouldShowGST(cafe?.name, cafe?.enable_gst, orderData.order_type) && totalTax > 0;
                        
                        return (
                          <div className="pt-4 border-t-2 border-gray-300 mt-4 space-y-2">
                            {/* Subtotal */}
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-gray-600">Subtotal:</span>
                              <span className="text-sm font-medium text-gray-700">₹{itemsSubtotal.toFixed(2)}</span>
                            </div>
                            
                            {/* Offer Discounts */}
                            {appliedOffers.length > 0 && appliedOffers.map((offer: any, idx: number) => (
                              <div key={idx} className="flex justify-between items-center">
                                <span className="text-sm text-green-600">{offer.offer_name || 'Offer Discount'}:</span>
                                <span className="text-sm font-medium text-green-600">-₹{(offer.discount_amount || 0).toFixed(2)}</span>
                              </div>
                            ))}
                            
                            {/* Generic Discount (if no applied_offers but discount_amount exists) */}
                            {discountAmount > 0 && appliedOffers.length === 0 && (
                              <div className="flex justify-between items-center">
                                <span className="text-sm text-green-600">Discount:</span>
                                <span className="text-sm font-medium text-green-600">-₹{discountAmount.toFixed(2)}</span>
                              </div>
                            )}
                            
                            {/* Points Redeemed */}
                            {pointsRedeemed > 0 && (
                              <div className="flex justify-between items-center">
                                <span className="text-sm text-purple-600">Points Redeemed:</span>
                                <span className="text-sm font-medium text-purple-600">-₹{pointsRedeemed.toFixed(2)}</span>
                              </div>
                            )}
                            
                            {/* Team Member Credit */}
                            {teamMemberCredit > 0 && (
                              <div className="flex justify-between items-center">
                                <span className="text-sm text-blue-600">Team Credit:</span>
                                <span className="text-sm font-medium text-blue-600">-₹{teamMemberCredit.toFixed(2)}</span>
                              </div>
                            )}
                            
                            {/* Referral Code */}
                            {orderData.referral_code_used && (
                              <div className="flex justify-between items-center">
                                <span className="text-sm text-orange-600">Referral ({orderData.referral_code_used}):</span>
                                <span className="text-sm font-medium text-orange-600">Applied ✓</span>
                              </div>
                            )}
                            
                            {/* Govt. Taxes — clickable to expand breakdown */}
                            {showGST && (
                              <div>
                                <div
                                  className="flex justify-between items-center cursor-pointer"
                                  onClick={() => setShowTaxBreakdown(!showTaxBreakdown)}
                                >
                                  <span className="text-sm text-gray-600 flex items-center gap-1">
                                    Govt. Taxes
                                    <svg className={`w-3 h-3 transition-transform ${showTaxBreakdown ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                  </span>
                                  <span className="text-sm font-medium text-gray-700">+₹{totalTax.toFixed(2)}</span>
                                </div>
                                {showTaxBreakdown && (
                                  <div className="ml-4 mt-1 space-y-1 text-xs text-gray-500">
                                    <div className="flex justify-between">
                                      <span>CGST @{((cafe?.gst_rate || 5) / 2).toFixed(1)}%</span>
                                      <span>₹{cgst.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span>SGST @{((cafe?.gst_rate || 5) / 2).toFixed(1)}%</span>
                                      <span>₹{sgst.toFixed(2)}</span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                            
                            {/* Delivery Charge */}
                            {orderData.order_type === 'delivery' && (
                              <div className="flex justify-between items-center">
                                <span className="text-sm text-gray-600">Delivery Charge:</span>
                                {deliveryCharge > 0 ? (
                                  <span className="text-sm font-medium text-gray-700">+₹{deliveryCharge.toFixed(2)}</span>
                                ) : (
                                  <span className="text-sm font-medium text-green-600">Free</span>
                                )}
                              </div>
                            )}
                            
                            {/* Total */}
                            <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                              <span className="text-lg font-bold text-gray-900">Total:</span>
                              <span className="text-xl font-bold text-green-600">₹{order.total_amount}</span>
                            </div>
                            
                            {/* Points Earned */}
                            {(order as any).points_earned > 0 && (
                              <div className="flex justify-between items-center">
                                <span className="text-sm text-amber-600">Points Earned:</span>
                                <span className="text-sm font-medium text-amber-600">+{(order as any).points_earned} pts 🌟</span>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-center py-8">Loading order items...</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Rating Section */}
          {order.status === 'completed' && !(order as any).has_rating && (
            <div className="mt-8">
              <OrderRating
                orderId={order.id}
                orderNumber={order.order_number}
                cafeName={(order as any).cafe?.name || 'Cafe'}
                onRatingSubmitted={() => {
                  refetchOrder();
                }}
              />
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
            {/* Cancel Order Button - Only show for received status within 2-minute window */}
            {showCancelButton && order?.status === 'received' && (
              <Button 
                onClick={handleCancelOrder}
                disabled={isCancelling}
                variant="destructive"
                className="h-11 px-6 font-semibold"
              >
                <X className="w-4 h-4 mr-2" />
                {isCancelling ? 'Cancelling...' : `Cancel Order (${Math.floor(timeLeft / 60)}:${(timeLeft % 60).toString().padStart(2, '0')})`}
              </Button>
            )}
            
            <Button 
              onClick={() => navigate('/')}
              variant="outline"
              className="h-11 px-6 font-semibold border-2"
            >
              <Home className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
            <Button 
              onClick={() => {
                const cafe = (order as any)?.cafe;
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
              }}
              className="h-11 px-6 font-semibold bg-orange-500 hover:bg-orange-600 text-white"
            >
              <ShoppingCart className="w-4 h-4 mr-2" />
              Order Again
            </Button>
          </div>
        </div>
      </div>
      
      {/* Footer - Desktop only (mobile has bottom nav) */}
      <div className="hidden lg:block">
        <Footer />
      </div>
    </div>
  );
};

export default OrderConfirmation;
