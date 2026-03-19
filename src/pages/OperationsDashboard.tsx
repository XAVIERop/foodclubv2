import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Activity, 
  Package, 
  BarChart3, 
  TrendingUp, 
  Bell, 
  FileText,
  RefreshCw,
  Search,
  Filter
} from 'lucide-react';
import Header from '@/components/Header';
import { useToast } from '@/hooks/use-toast';
import { toast as sonnerToast } from 'sonner';
import LoadingSpinner from '@/components/LoadingSpinner';
import LiveOrdersTab from '@/components/operations/LiveOrdersTab';
import AllOrdersTab from '@/components/operations/AllOrdersTab';
import StatisticsTab from '@/components/operations/StatisticsTab';
import PerformanceMetricsTab from '@/components/operations/PerformanceMetricsTab';
import AlertsTab from '@/components/operations/AlertsTab';
import SettingsTab from '@/components/operations/SettingsTab';
import OrderDetailsModal from '@/components/operations/OrderDetailsModal';

// Order type definition
interface OrderItem {
  id: string;
  menu_item_id: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  special_instructions?: string;
  menu_item: {
    name: string;
    description?: string;
    price: number;
    category: string;
  };
}

interface Order {
  id: string;
  order_number: string;
  status: 'received' | 'confirmed' | 'preparing' | 'on_the_way' | 'completed' | 'cancelled';
  total_amount: number;
  original_total_amount?: number | null;
  discount_amount?: number | null;
  delivery_block: string;
  delivery_address?: string;
  delivery_notes?: string;
  delivery_charge?: number | null;
  delivery_distance_km?: number | null;
  payment_method: string;
  payment_status?: 'pending' | 'paid' | 'failed' | 'refunded';
  points_earned: number;
  points_redeemed?: number | null;
  estimated_delivery?: string;
  created_at: string;
  updated_at: string;
  status_updated_at?: string;
  user_id: string;
  cafe_id: string;
  phone_number?: string;
  customer_name?: string;
  table_number?: string;
  order_type?: string;
  commission_amount?: number | null;
  referral_code_used?: string | null;
  team_member_credit?: number | null;
  cancellation_reason?: string | null;
  cancelled_at?: string | null;
  completed_at?: string | null;
  special_instructions?: string;
  payment_split_applied?: boolean;
  cafe_payment_amount?: number | null;
  platform_payment_amount?: number | null;
  razorpay_transfer_id?: string | null;
  order_applied_offers?: any[] | null;
  coupon_code_used?: string | null;
  cafe?: {
    id: string;
    name: string;
    location?: string;
    location_scope?: 'ghs' | 'off_campus' | null;
    enable_gst?: boolean | null;
    gst_rate?: number | null;
    gstin?: string | null;
    delivery_charge?: number | null;
  };
  user?: {
    full_name: string;
    phone?: string;
    block: string;
    email: string;
  };
  order_items?: OrderItem[];
}

const OperationsDashboard = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('live');
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [liveOrders, setLiveOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [statisticsTimePeriod, setStatisticsTimePeriod] = useState<'today' | 'yesterday' | 'week' | 'month' | 'all'>('today');
  const [performanceTimePeriod, setPerformanceTimePeriod] = useState<'today' | 'week' | 'month' | 'all'>('today');
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [ordersPerPage] = useState(50); // Reduced from 1000 to 50 for better performance
  const [totalOrdersCount, setTotalOrdersCount] = useState(0);
  const [hasMoreOrders, setHasMoreOrders] = useState(true);
  
  // Statistics
  const [stats, setStats] = useState({
    totalOrders: 0,
    todayOrders: 0,
    todayRevenue: 0,
    liveOrdersCount: 0,
    ordersByStatus: {} as Record<string, number>,
  });

  // Fetch statistics separately (much faster than fetching all orders)
  const fetchStats = async () => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayStart = today.toISOString();

      // Get total orders count (fast count query)
      const { count: totalCount } = await supabase
        .from('orders')
        .select('*', { count: 'exact', head: true });

      // Get today's orders count and revenue (optimized query)
      const { data: todayOrdersData, error: todayError } = await supabase
        .from('orders')
        .select('total_amount, status')
        .gte('created_at', todayStart);

      if (todayError) {
        console.error('Error fetching today orders:', todayError);
        return;
      }

      const todayOrders = todayOrdersData || [];
      const todayRevenue = todayOrders.reduce((sum, order) => sum + (order.total_amount || 0), 0);

      // Get live orders count (not completed or cancelled)
      const { count: liveCount } = await supabase
        .from('orders')
        .select('*', { count: 'exact', head: true })
        .not('status', 'in', '(completed,cancelled)');

      // Get orders by status count (optimized)
      const { data: statusData } = await supabase
        .from('orders')
        .select('status');

      const ordersByStatus: Record<string, number> = {};
      (statusData || []).forEach(order => {
        ordersByStatus[order.status] = (ordersByStatus[order.status] || 0) + 1;
      });

      setStats({
        totalOrders: totalCount || 0,
        todayOrders: todayOrders.length,
        todayRevenue,
        liveOrdersCount: liveCount || 0,
        ordersByStatus,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  // Fetch orders with pagination
  const fetchOrders = async (page: number = 1, showRefreshIndicator = false) => {
    try {
      if (showRefreshIndicator) {
        setIsRefreshing(true);
      }

      const from = (page - 1) * ordersPerPage;
      const to = from + ordersPerPage - 1;

      // Get total count for pagination
      const { count } = await supabase
        .from('orders')
        .select('*', { count: 'exact', head: true });

      setTotalOrdersCount(count || 0);
      setHasMoreOrders((count || 0) > to + 1);

      // Fetch paginated orders
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          cafe:cafes(id, name, location, location_scope, enable_gst, gst_rate, gstin, delivery_charge),
          user:profiles(id, full_name, phone, block, email),
          order_applied_offers(id, offer_id, discount_amount, offer_name),
          order_items(
            id,
            menu_item_id,
            quantity,
            unit_price,
            total_price,
            special_instructions,
            menu_item:menu_items(name, description, price, category)
          )
        `)
        .order('created_at', { ascending: false })
        .range(from, to);

      if (error) {
        console.error('Error fetching orders:', error);
        toast({
          title: 'Error',
          description: 'Failed to fetch orders',
          variant: 'destructive',
        });
        return;
      }

      const fetchedOrders = (data || []) as Order[];
      
      if (page === 1) {
        // First page - replace all orders
        setOrders(fetchedOrders);
      } else {
        // Subsequent pages - append to existing orders
        setOrders(prev => [...prev, ...fetchedOrders]);
      }

      // Update live orders (filter from all currently loaded orders)
      const allCurrentOrders = page === 1 ? fetchedOrders : [...orders, ...fetchedOrders];
      const live = allCurrentOrders.filter(
        order => order.status !== 'completed' && order.status !== 'cancelled'
      );
      setLiveOrders(live);

    } catch (error) {
      console.error('Unexpected error:', error);
      toast({
        title: 'Error',
        description: 'An unexpected error occurred',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  // Fetch all orders (kept for backward compatibility, but now uses pagination)
  const fetchAllOrders = async (showRefreshIndicator = false) => {
    // Reset to first page and fetch
    setCurrentPage(1);
    setOrders([]);
    await fetchOrders(1, showRefreshIndicator);
    await fetchStats(); // Fetch stats separately
  };

  // Initial fetch
  useEffect(() => {
    fetchAllOrders();
  }, []);

  // Load more orders (for pagination)
  const loadMoreOrders = async () => {
    if (!hasMoreOrders || isRefreshing) return;
    
    const nextPage = currentPage + 1;
    setCurrentPage(nextPage);
    await fetchOrders(nextPage, false);
  };

  // Set up real-time subscription (optimized - only refresh stats and current page)
  useEffect(() => {
    const channel = supabase
      .channel('operations-dashboard-orders')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
        },
        (payload) => {
          console.log('Real-time order update:', payload);
          // Only refresh stats (fast) - don't refresh orders to avoid performance issues
          // Users can manually refresh if needed
          fetchStats();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Auto-refresh every 60 seconds (reduced from 30 to minimize Disk I/O)
  // Only refresh stats, not all orders, to reduce database load
  useEffect(() => {
    const interval = setInterval(() => {
      fetchStats(); // Only refresh stats, not all orders
    }, 60000); // 60 seconds (reduced frequency)

    return () => clearInterval(interval);
  }, []);

  // Handle status update
  const handleStatusUpdate = async (orderId: string, newStatus: Order['status']) => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ 
          status: newStatus,
          status_updated_at: new Date().toISOString()
        })
        .eq('id', orderId);

      if (error) {
        toast({
          title: 'Error',
          description: 'Failed to update order status',
          variant: 'destructive',
        });
        return;
      }

      toast({
        title: 'Success',
        description: `Order status updated to ${newStatus}`,
      });

      // Refresh orders
      fetchAllOrders();

      // Update selected order if it's the same
      if (selectedOrder?.id === orderId) {
        setSelectedOrder({ ...selectedOrder, status: newStatus });
      }
    } catch (error) {
      console.error('Error updating status:', error);
      toast({
        title: 'Error',
        description: 'An unexpected error occurred',
        variant: 'destructive',
      });
    }
  };

  // Handle add note
  const handleAddNote = async (orderId: string, note: string) => {
    // TODO: Implement note storage in database
    console.log('Adding note to order:', orderId, note);
    toast({
      title: 'Note Added',
      description: 'Note functionality will be implemented with database storage',
    });
  };

  // Check access permissions - must be done before loading check
  if (!user || !profile) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center min-h-[60vh]">
          <Card className="max-w-md">
            <CardContent className="p-8 text-center">
              <h2 className="text-2xl font-bold mb-4">Access Denied</h2>
              <p className="text-gray-600">You need to be logged in to access the Operations Dashboard.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (profile.user_type !== 'super_admin') {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center min-h-[60vh]">
          <Card className="max-w-md">
            <CardContent className="p-8 text-center">
              <h2 className="text-2xl font-bold mb-4">Access Denied</h2>
              <p className="text-gray-600">Only super admins can access the Operations Dashboard.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center min-h-[60vh]">
          <LoadingSpinner size="lg" text="Loading Operations Dashboard..." />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Operations Dashboard</h1>
              <p className="text-gray-600 mt-1">Monitor all orders and operations in real-time</p>
            </div>
            <Button
              onClick={() => fetchAllOrders(true)}
              disabled={isRefreshing}
              variant="outline"
              size="sm"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Live Orders</p>
                    <p className="text-2xl font-bold text-blue-600">{stats.liveOrdersCount}</p>
                  </div>
                  <Activity className="w-8 h-8 text-blue-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Today's Orders</p>
                    <p className="text-2xl font-bold text-green-600">{stats.todayOrders}</p>
                  </div>
                  <Package className="w-8 h-8 text-green-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Today's Revenue</p>
                    <p className="text-2xl font-bold text-purple-600">₹{stats.todayRevenue.toFixed(2)}</p>
                  </div>
                  <TrendingUp className="w-8 h-8 text-purple-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Orders</p>
                    <p className="text-2xl font-bold text-gray-700">{stats.totalOrders}</p>
                  </div>
                  <BarChart3 className="w-8 h-8 text-gray-600" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-7">
            <TabsTrigger value="live">
              <Activity className="w-4 h-4 mr-2" />
              Live Orders
            </TabsTrigger>
            <TabsTrigger value="all">
              <Package className="w-4 h-4 mr-2" />
              All Orders
            </TabsTrigger>
            <TabsTrigger value="statistics">
              <BarChart3 className="w-4 h-4 mr-2" />
              Statistics
            </TabsTrigger>
            <TabsTrigger value="performance">
              <TrendingUp className="w-4 h-4 mr-2" />
              Performance
            </TabsTrigger>
            <TabsTrigger value="alerts">
              <Bell className="w-4 h-4 mr-2" />
              Alerts
            </TabsTrigger>
            <TabsTrigger value="reports">
              <FileText className="w-4 h-4 mr-2" />
              Reports
            </TabsTrigger>
            <TabsTrigger value="settings">
              <Filter className="w-4 h-4 mr-2" />
              Settings
            </TabsTrigger>
          </TabsList>

          {/* Tab Contents */}
          <TabsContent value="live" className="mt-6">
            <LiveOrdersTab 
              orders={liveOrders}
              onOrderClick={(order) => {
                setSelectedOrder(order);
                setIsOrderModalOpen(true);
              }}
              onStatusUpdate={(orderId, newStatus) => {
                handleStatusUpdate(orderId, newStatus);
              }}
            />
          </TabsContent>

          <TabsContent value="all" className="mt-6">
            <AllOrdersTab 
              orders={orders}
              onOrderClick={(order) => {
                setSelectedOrder(order);
                setIsOrderModalOpen(true);
              }}
              hasMore={hasMoreOrders}
              onLoadMore={loadMoreOrders}
              isLoadingMore={isRefreshing}
              onExport={(format) => {
                console.log('Export requested:', format);
                // Export functionality is handled within AllOrdersTab
              }}
            />
          </TabsContent>

          <TabsContent value="statistics" className="mt-6">
            <StatisticsTab
              orders={orders}
              timePeriod={statisticsTimePeriod}
              onTimePeriodChange={setStatisticsTimePeriod}
            />
          </TabsContent>

          <TabsContent value="performance" className="mt-6">
            <PerformanceMetricsTab
              orders={orders}
              timePeriod={performanceTimePeriod}
              onTimePeriodChange={setPerformanceTimePeriod}
            />
          </TabsContent>

          <TabsContent value="alerts" className="mt-6">
            <AlertsTab
              orders={orders}
              onOrderClick={(order) => {
                setSelectedOrder(order);
                setIsOrderModalOpen(true);
              }}
              onResolveAlert={(alertId) => {
                console.log('Alert resolved:', alertId);
                // TODO: Mark alert as resolved in database
                toast({
                  title: 'Alert Resolved',
                  description: 'Alert has been marked as resolved',
                });
              }}
            />
          </TabsContent>

          <TabsContent value="reports" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Reports & Export</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">Reports tab - Coming soon</p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings" className="mt-6">
            <SettingsTab
              onSettingsChange={(settings) => {
                console.log('Settings updated:', settings);
                // TODO: Apply settings to dashboard
                sonnerToast.success('Settings Updated', {
                  description: 'Dashboard settings have been saved',
                });
              }}
            />
          </TabsContent>
        </Tabs>
      </div>

      {/* Order Details Modal */}
      <OrderDetailsModal
        order={selectedOrder}
        open={isOrderModalOpen}
        onClose={() => {
          setIsOrderModalOpen(false);
          setSelectedOrder(null);
        }}
        onStatusUpdate={handleStatusUpdate}
        onAddNote={handleAddNote}
      />
    </div>
  );
};

export default OperationsDashboard;

