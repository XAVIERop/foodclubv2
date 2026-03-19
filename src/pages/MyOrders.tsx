import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { 
  AlertCircle, 
  ChefHat, 
  ArrowLeft, 
  ShoppingCart, 
  Search,
  MapPin,
  Star,
  Share2,
  RotateCcw,
  X,
  MoreVertical,
  ChevronRight,
  AlertTriangle
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useUserOrdersQuery } from '@/hooks/useOrdersQuery.tsx';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import OrderTimeline from '@/components/OrderTimeline';
import OrderRating from '@/components/OrderRating';
import { getImageUrl } from '@/utils/imageSource';
import { handleImageError } from '@/utils/imageSource';

interface Order {
  id: string;
  order_number: string;
  cafe_id: string;
  status: 'received' | 'confirmed' | 'preparing' | 'ready' | 'on_the_way' | 'completed' | 'cancelled';
  total_amount: number;
  delivery_block: string;
  delivery_notes?: string;
  payment_method: string;
  payment_status?: string;
  estimated_delivery: string;
  created_at: string;
  status_updated_at: string;
  has_rating?: boolean;
  cafe: {
    id: string;
    name: string;
    location: string;
    image_url?: string | null;
    accepting_orders?: boolean;
  };
  order_items: Array<{
    id: string;
    menu_item_id: string;
    quantity: number;
    unit_price: number;
    total_price: number;
    special_instructions?: string;
    menu_item: {
      name: string;
      description: string;
    };
  }>;
}

type RatingOrder = { id: string; orderNumber: string; cafeName: string } | null;

function OrderRatingDialog({
  ratingOrder,
  onClose,
  onRated,
}: {
  ratingOrder: RatingOrder;
  onClose: () => void;
  onRated: () => void;
}) {
  const open = ratingOrder !== null;
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md p-0">
        {ratingOrder && (
          <OrderRating
            orderId={ratingOrder.id}
            orderNumber={ratingOrder.orderNumber}
            cafeName={ratingOrder.cafeName}
            onRatingSubmitted={onRated}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

const MyOrders = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [sortBy, setSortBy] = useState<string>('newest');
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  const [ratingOrder, setRatingOrder] = useState<{ id: string; orderNumber: string; cafeName: string } | null>(null);
  // Use React Query for data fetching
  const { 
    data: orders = [], 
    isLoading, 
    error, 
    refetch 
  } = useUserOrdersQuery(user?.id || null, {
    enabled: !!user,
    staleTime: 30 * 1000, // 30 seconds
  });

  // Pull-to-refresh functionality
  useEffect(() => {
    let startY = 0;
    let isPulling = false;

    const handleTouchStart = (e: TouchEvent) => {
      startY = e.touches[0].clientY;
    };

    const handleTouchMove = (e: TouchEvent) => {
      const currentY = e.touches[0].clientY;
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      
      // Only trigger if at the very top and pulling down
      if (scrollTop === 0 && currentY > startY && currentY - startY > 50) {
        if (!isPulling && !isRefreshing) {
          isPulling = true;
          setIsRefreshing(true);
          refetch().finally(() => {
            setIsRefreshing(false);
            isPulling = false;
          });
        }
      }
    };

    document.addEventListener('touchstart', handleTouchStart);
    document.addEventListener('touchmove', handleTouchMove);

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);
    };
  }, [refetch, isRefreshing]);

  // Filter and search orders
  const filteredOrders = useMemo(() => {
    let filtered = orders;

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(order => 
        order.order_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.cafe?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (order.order_items || []).some(item => 
          item.menu_item?.name?.toLowerCase().includes(searchQuery.toLowerCase())
        )
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      if (statusFilter === 'active') {
        filtered = filtered.filter(order => 
          ['received', 'confirmed', 'preparing', 'on_the_way'].includes(order.status)
        );
      } else {
        filtered = filtered.filter(order => order.status === statusFilter);
      }
    }

    // Date filter
    if (dateFilter !== 'all') {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      filtered = filtered.filter(order => {
        const orderDate = new Date(order.created_at);
        
        switch (dateFilter) {
          case 'today':
            return orderDate >= today;
          case 'week':
            const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
            return orderDate >= weekAgo;
          case 'month':
            const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
            return orderDate >= monthAgo;
          default:
            return true;
        }
      });
    }

    // Sort orders
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        case 'oldest':
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        case 'amount_high':
          return b.total_amount - a.total_amount;
        case 'amount_low':
          return a.total_amount - b.total_amount;
        default:
          return 0;
      }
    });

    return filtered;
  }, [orders, searchQuery, statusFilter, dateFilter, sortBy]);

  const formatDate = (timeString: string) => {
    return new Date(timeString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleReorder = useCallback(async (order: Order) => {
    try {
      const cafeId = order.cafe?.id || order.cafe_id;
      if (!cafeId) {
        toast({
          title: "Error",
          description: "Could not determine cafe for this order",
          variant: "destructive"
        });
        return;
      }
      // Navigate to the cafe menu with reorder items
      navigate(`/menu/${cafeId}`, {
        state: {
          reorderItems: (order.order_items || []).map(item => ({
            menu_item_id: item.menu_item_id,
            quantity: item.quantity,
            name: item.menu_item?.name || '',
            special_instructions: item.special_instructions || ''
          }))
        }
      });
      toast({
        title: "Adding items to cart",
        description: `Re-ordering ${(order.order_items || []).length} items from ${order.cafe?.name || 'cafe'}`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to reorder items",
        variant: "destructive"
      });
    }
  }, [navigate, toast]);

  const handleShareOrder = useCallback(async (order: Order) => {
    try {
      const shareData = {
        title: `Order #${order.order_number}`,
        text: `Check out my order from ${order.cafe?.name || 'Unknown Cafe'} - ₹${order.total_amount}`,
        url: window.location.origin + `/order-confirmation/${order.order_number}`
      };

      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        // Fallback: copy to clipboard
        await navigator.clipboard.writeText(shareData.url);
        toast({
          title: "Link Copied",
          description: "Order link copied to clipboard"
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to share order",
        variant: "destructive"
      });
    }
  }, [toast]);

  const handleCancelOrder = useCallback(async (orderId: string) => {
    if (!user?.id) return;
    
    // Check if order is in 'received' status (customers can only cancel received orders)
    const order = filteredOrders.find(o => o.id === orderId);
    if (!order) {
      toast({
        title: "Order Not Found",
        description: "Order could not be found",
        variant: "destructive"
      });
      return;
    }
    
    if (order.status !== 'received') {
      toast({
        title: "Cannot Cancel Order",
        description: "You can only cancel orders that are still pending confirmation",
        variant: "destructive"
      });
      return;
    }
    
    // Check 1-minute time limit
    const orderTime = new Date(order.created_at).getTime();
    const currentTime = new Date().getTime();
    const elapsedSeconds = Math.floor((currentTime - orderTime) / 1000);
    
    if (elapsedSeconds > 60) {
      toast({
        title: "Cancellation Time Expired",
        description: "You can only cancel orders within 1 minute of placing them",
        variant: "destructive"
      });
      return;
    }
    
    try {
      const { data, error } = await supabase.rpc('cancel_order_with_reason', {
        p_order_id: orderId,
        p_cancelled_by: user.id,
        p_cancellation_reason: 'Cancelled by customer from My Orders within 1-minute window'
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

      refetch();
    } catch (error: any) {
      console.error('Error cancelling order:', error);
      toast({
        title: "Error",
        description: error?.message || "Failed to cancel order",
        variant: "destructive"
      });
    }
  }, [toast, refetch, user?.id, filteredOrders]);

  if (!user) {
    return (
      <div className="min-h-screen bg-background pt-16 pb-24 lg:pb-8">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center py-16">
            <h1 className="text-2xl font-bold mb-4">Please Sign In</h1>
            <p className="text-muted-foreground mb-6">You need to sign in to view your orders.</p>
            <Button onClick={() => navigate('/auth')}>
              Sign In
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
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

  if (error) {
    return (
      <div className="min-h-screen bg-background pt-16 pb-24 lg:pb-8">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center py-16">
            <AlertCircle className="w-16 h-16 mx-auto text-red-500 mb-4" />
            <h1 className="text-2xl font-bold mb-4">Error Loading Orders</h1>
            <p className="text-muted-foreground mb-6">Failed to load your orders. Please try again.</p>
            <Button onClick={() => refetch()}>
              Try Again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pt-16 pb-24 lg:pb-8">
      <Header />
      <div className="container mx-auto px-4 py-6 max-w-2xl">
        {/* Page header */}
        <div className="flex items-center gap-3 mb-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2 -ml-2 rounded-full hover:bg-muted transition-colors"
            aria-label="Go back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-xl font-semibold">Your Orders</h1>
        </div>

        {/* Search bar - Zomato/Swiggy style */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by restaurant or dish"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-11 bg-muted/50 border-0 rounded-lg"
          />
        </div>

        {/* Filters - compact row */}
        <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-auto min-w-[100px] h-9 text-sm">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="completed">Delivered</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          <Select value={dateFilter} onValueChange={setDateFilter}>
            <SelectTrigger className="w-auto min-w-[100px] h-9 text-sm">
              <SelectValue placeholder="Date" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Time</SelectItem>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="week">This Week</SelectItem>
              <SelectItem value="month">This Month</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Orders List */}
          {filteredOrders.length === 0 ? (
            <div className="text-center py-16">
              <ShoppingCart className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h2 className="text-xl font-semibold mb-2">
                {searchQuery || statusFilter !== 'all' || dateFilter !== 'all' 
                  ? 'No Orders Found' 
                  : 'No Orders Yet'
                }
              </h2>
              <p className="text-muted-foreground text-sm mb-6">
                {searchQuery || statusFilter !== 'all' || dateFilter !== 'all'
                  ? 'Try adjusting your search or filters'
                  : 'You haven\'t placed any orders yet. Start ordering from your favorite cafes!'
                }
              </p>
              {!searchQuery && statusFilter === 'all' && dateFilter === 'all' && (
                <Button onClick={() => navigate('/')}>
                  Browse Cafes
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order) => {
                const orderTime = new Date(order.created_at).getTime();
                const currentTime = new Date().getTime();
                const elapsedSeconds = Math.floor((currentTime - orderTime) / 1000);
                const canCancel = order.status === 'received' && elapsedSeconds <= 60;
                const cafeImage = order.cafe?.image_url
                  ? getImageUrl(order.cafe.image_url, { width: 96, height: 96 })
                  : undefined;
                const isCafeClosed = order.cafe?.accepting_orders === false;
                
                return (
                  <div
                    key={order.id}
                    className="bg-card rounded-xl border shadow-sm overflow-hidden"
                  >
                    <div className="p-4">
                      {/* Top row: image, cafe info, view menu, more */}
                      <div className="flex gap-3">
                        <div className="flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden bg-muted">
                          {cafeImage ? (
                            <img
                              src={cafeImage}
                              alt={order.cafe?.name || 'Cafe'}
                              className="w-full h-full object-cover"
                              onError={(e) => handleImageError(e)}
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <ChefHat className="h-8 w-8 text-muted-foreground" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-base truncate">
                            {order.cafe?.name || 'Unknown Cafe'}
                          </h3>
                          <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                            <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
                            <span className="truncate">{order.cafe?.location || order.delivery_block}</span>
                          </p>
                          <div className="flex items-center justify-between mt-2">
                            <button
                              onClick={() => navigate(`/menu/${order.cafe?.id || order.cafe_id}`)}
                              className="text-sm font-medium text-red-600 hover:text-red-700 flex items-center gap-0.5"
                            >
                              View menu
                              <ChevronRight className="h-4 w-4" />
                            </button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button className="p-1 rounded hover:bg-muted">
                                  <MoreVertical className="h-5 w-5 text-muted-foreground" />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => navigate(`/order-confirmation/${order.order_number}`)}>
                                  View Details
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleShareOrder(order)}>
                                  <Share2 className="w-4 h-4 mr-2" />
                                  Share Order
                                </DropdownMenuItem>
                                {(order.status === 'completed' || order.status === 'cancelled') && (
                                  <DropdownMenuItem onClick={() => handleReorder(order)}>
                                    <RotateCcw className="w-4 h-4 mr-2" />
                                    Reorder
                                  </DropdownMenuItem>
                                )}
                                {canCancel && (
                                  <DropdownMenuItem 
                                    onClick={() => handleCancelOrder(order.id)}
                                    className="text-red-600"
                                  >
                                    <X className="w-4 h-4 mr-2" />
                                    Cancel Order
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      </div>

                      {/* Order items - veg icon style */}
                      <div className="mt-3 pt-3 border-t space-y-1.5">
                        {(order.order_items || []).slice(0, 3).map((item) => (
                          <div key={item.id} className="flex items-start gap-2 text-sm">
                            <span className="flex-shrink-0 w-4 h-4 rounded-full border border-green-600 flex items-center justify-center mt-0.5">
                              <span className="w-2 h-2 rounded-full bg-green-600" />
                            </span>
                            <div className="flex-1 min-w-0">
                              <span>{item.quantity} x {item.menu_item?.name || 'Item'}</span>
                              {item.menu_item?.description && (
                                <p className="text-xs text-muted-foreground truncate">{item.menu_item.description}</p>
                              )}
                            </div>
                          </div>
                        ))}
                        {(order.order_items || []).length > 3 && (
                          <p className="text-xs text-muted-foreground">
                            +{(order.order_items || []).length - 3} more items
                          </p>
                        )}
                      </div>

                      {/* Order date, status, price row */}
                      <div className="flex items-center justify-between mt-3 pt-3 border-t">
                        <div className="text-sm text-muted-foreground">
                          <p>Order placed on {formatDate(order.created_at)}</p>
                          <p className="font-medium text-foreground mt-0.5 capitalize">
                            {order.status === 'completed' ? 'Delivered' : order.status.replace('_', ' ')}
                          </p>
                        </div>
                        <button
                          onClick={() => navigate(`/order-confirmation/${order.order_number}`)}
                          className="flex items-center gap-1 text-base font-semibold hover:opacity-80"
                        >
                          ₹{order.total_amount}
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        </button>
                      </div>

                      {/* Rate section - for completed, unrated orders */}
                      {order.status === 'completed' && !order.has_rating && (
                        <div className="mt-3 pt-3 border-t flex items-center justify-between">
                          <span className="text-sm font-medium">Rate</span>
                          <button
                            onClick={() => setRatingOrder({ id: order.id, orderNumber: order.order_number, cafeName: order.cafe?.name || 'Cafe' })}
                            className="flex gap-0.5"
                          >
                            {[1, 2, 3, 4, 5].map((i) => (
                              <Star key={i} className="h-5 w-5 text-muted-foreground/50 hover:text-yellow-500 transition-colors" />
                            ))}
                          </button>
                        </div>
                      )}

                      {/* Currently not delivering badge */}
                      {isCafeClosed && (
                        <div className="mt-3">
                          <span className="inline-block px-3 py-1.5 text-xs font-medium rounded-full bg-muted text-muted-foreground">
                            Currently not delivering
                          </span>
                        </div>
                      )}

                      {/* Payment failed banner - compact */}
                      {(order.payment_status === 'failed' || (order.payment_status === 'pending' && ['razorpay', 'phonepe'].includes(order.payment_method))) && order.status !== 'cancelled' && (
                        <div className="mt-3 flex items-center gap-2 p-2 rounded-lg bg-red-50 border border-red-100">
                          <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
                          <span className="text-sm text-red-800 flex-1">Payment failed. Tap to retry.</span>
                          <Button
                            size="sm"
                            className="bg-red-600 hover:bg-red-700 text-white h-7 text-xs"
                            onClick={() => navigate(`/order-confirmation/${order.id}?retry=true`)}
                          >
                            Retry
                          </Button>
                        </div>
                      )}

                      {/* Expandable timeline */}
                      {expandedOrder === order.id && (
                        <div className="mt-3 pt-3 border-t">
                          <OrderTimeline 
                            status={order.status}
                            createdAt={order.created_at}
                            estimatedDelivery={order.estimated_delivery}
                            deliveryBlock={order.delivery_block}
                          />
                        </div>
                      )}
                      <button
                        onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
                        className="mt-2 text-xs text-muted-foreground hover:text-foreground"
                      >
                        {expandedOrder === order.id ? 'Hide timeline' : 'Show timeline'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      <OrderRatingDialog
        ratingOrder={ratingOrder}
        onClose={() => setRatingOrder(null)}
        onRated={() => {
          setRatingOrder(null);
          refetch();
        }}
      />

      {/* Footer - Desktop only (mobile has bottom nav) */}
      <div className="hidden lg:block">
        <Footer />
      </div>
    </div>
  );
};

export default MyOrders;
