import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { 
  TrendingUp, 
  TrendingDown,
  DollarSign, 
  ShoppingCart,
  Users,
  Building2,
  Calendar,
  Download,
  RefreshCw,
  BarChart3,
  PieChart
} from 'lucide-react';
import { format, subDays, startOfDay, endOfDay } from 'date-fns';

interface AnalyticsData {
  totalRevenue: number;
  totalOrders: number;
  totalUsers: number;
  averageOrderValue: number;
  revenueGrowth: number;
  ordersGrowth: number;
  topCafes: Array<{
    id: string;
    name: string;
    revenue: number;
    orders: number;
  }>;
  revenueByDay: Array<{
    date: string;
    revenue: number;
    orders: number;
  }>;
  ordersByStatus: Array<{
    status: string;
    count: number;
  }>;
  topMenuItems: Array<{
    id: string;
    name: string;
    cafe_name: string;
    quantity_sold: number;
    revenue: number;
  }>;
}

const SuperAdminAnalytics: React.FC = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | 'all'>('30d');
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      
      // Calculate date range
      let startDate: Date;
      const endDate = new Date();
      
      switch (timeRange) {
        case '7d':
          startDate = subDays(endDate, 7);
          break;
        case '30d':
          startDate = subDays(endDate, 30);
          break;
        case '90d':
          startDate = subDays(endDate, 90);
          break;
        case 'all':
          startDate = new Date(0); // Beginning of time
          break;
      }

      // Try to use database function first (most accurate, no limits)
      try {
        const { data: analyticsData, error: functionError } = await supabase.rpc(
          'get_super_admin_analytics',
          {
            p_start_date: startDate.toISOString(),
            p_end_date: endDate.toISOString()
          }
        );

        if (!functionError && analyticsData) {
          // Calculate previous period for growth
          const periodDuration = endDate.getTime() - startDate.getTime();
          const previousStartDate = new Date(startDate.getTime() - periodDuration);
          const previousEndDate = startDate;

          const { data: previousAnalytics } = await supabase.rpc(
            'get_super_admin_analytics',
            {
              p_start_date: previousStartDate.toISOString(),
              p_end_date: previousEndDate.toISOString()
            }
          );

          const totalOrders = analyticsData.total_orders || 0;
          const completedOrders = analyticsData.completed_orders || 0;
          const totalRevenue = Number(analyticsData.total_revenue || 0);
          const totalUsers = analyticsData.total_users || 0;
          const previousRevenue = Number(previousAnalytics?.total_revenue || 0);
          const previousOrdersCount = previousAnalytics?.total_orders || 0;
          const averageOrderValue = completedOrders > 0 ? totalRevenue / completedOrders : 0;
          const revenueGrowth = previousRevenue > 0 ? ((totalRevenue - previousRevenue) / previousRevenue) * 100 : 0;
          const ordersGrowth = previousOrdersCount > 0 ? ((totalOrders - previousOrdersCount) / previousOrdersCount) * 100 : 0;

          // Fetch order items for top menu items
          const { data: orderItems } = await supabase
            .from('order_items')
            .select(`
              quantity,
              unit_price,
              menu_item_id,
              menu_item:menu_items(name, cafe_id),
              order:orders!inner(created_at, cafe_id, status)
            `)
            .gte('order.created_at', startDate.toISOString())
            .eq('order.status', 'completed')
            .limit(10000);

          // Process top menu items
          const itemMap = new Map<string, { name: string; cafe_name: string; quantity: number; revenue: number }>();
          (orderItems || []).forEach(item => {
            const menuItem = item.menu_item as any;
            const order = item.order as any;
            if (!menuItem || !order) return;
            
            const key = `${menuItem.id}_${order.cafe_id}`;
            const existing = itemMap.get(key) || {
              name: menuItem.name || 'Unknown',
              cafe_name: 'Unknown',
              quantity: 0,
              revenue: 0
            };
            itemMap.set(key, {
              name: existing.name,
              cafe_name: existing.cafe_name,
              quantity: existing.quantity + (item.quantity || 0),
              revenue: existing.revenue + (Number(item.unit_price || 0) * (item.quantity || 0))
            });
          });
          const topMenuItems = Array.from(itemMap.entries())
            .map(([id, data]) => ({ id, ...data, quantity_sold: data.quantity }))
            .sort((a, b) => b.quantity_sold - a.quantity_sold)
            .slice(0, 10);

          setAnalytics({
            totalRevenue,
            totalOrders,
            totalUsers,
            averageOrderValue,
            revenueGrowth,
            ordersGrowth,
            topCafes: (analyticsData.top_cafes || []).map((c: any) => ({
              id: c.id,
              name: c.name,
              revenue: Number(c.revenue),
              orders: c.orders
            })),
            revenueByDay: [], // Can be enhanced later
            ordersByStatus: (analyticsData.orders_by_status || []).map((s: any) => ({
              status: s.status,
              count: s.count
            })),
            topMenuItems
          });
          setLoading(false);
          return;
        }
      } catch (functionErr) {
        console.warn('Analytics function not available, using fallback method:', functionErr);
      }

      // Fallback: Fetch orders with count for accurate totals
      // OPTIMIZED: Add end date filter and reduce limit to prevent Disk I/O issues
      const { data: orders, error: ordersError, count: ordersCount } = await supabase
        .from('orders')
        .select(`
          id,
          total_amount,
          status,
          created_at,
          cafe_id,
          cafe:cafes(name)
        `, { count: 'exact' })
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString()) // Add end date filter
        .order('created_at', { ascending: false })
        .limit(1000); // Further reduced to 1000 to minimize Disk I/O

      if (ordersError) throw ordersError;

      // If we hit the limit, use count for accurate total
      const actualOrdersCount = ordersCount !== null ? ordersCount : (orders?.length || 0);
      const hasMoreOrders = ordersCount !== null && ordersCount > (orders?.length || 0);

      // Fetch order items for top items - need to join with orders first
      const { data: orderItems, error: itemsError } = await supabase
        .from('order_items')
        .select(`
          quantity,
          unit_price,
          menu_item_id,
          menu_item:menu_items(name, cafe_id),
          order:orders!inner(created_at, cafe_id, status)
        `)
        .gte('order.created_at', startDate.toISOString())
        .eq('order.status', 'completed');

      if (itemsError) throw itemsError;

      // Fetch users with count for accurate totals
      // OPTIMIZED: Add end date filter and reduce limit
      const { data: users, error: usersError, count: usersCount } = await supabase
        .from('profiles')
        .select('id, created_at', { count: 'exact' })
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString()) // Add end date filter
        .limit(1000); // Further reduced to 1000 to minimize Disk I/O

      if (usersError) throw usersError;

      // Calculate previous period for growth
      const periodDuration = endDate.getTime() - startDate.getTime();
      const previousStartDate = new Date(startDate.getTime() - periodDuration);
      const previousEndDate = startDate;
      
      // Fetch previous period orders (all statuses for count, completed for revenue)
      const { data: previousOrdersAll } = await supabase
        .from('orders')
        .select('total_amount, status, created_at')
        .gte('created_at', previousStartDate.toISOString())
        .lt('created_at', previousEndDate.toISOString());

      // Process analytics
      const allOrders = orders || [];
      const completedOrders = allOrders.filter(o => o.status === 'completed');
      const totalRevenue = completedOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
      
      // Previous period: only count completed orders for revenue comparison
      const previousCompletedOrders = (previousOrdersAll || []).filter(o => o.status === 'completed');
      const previousRevenue = previousCompletedOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
      
      // Use count for accurate total (handles cases where we hit limit)
      const totalOrders = actualOrdersCount;
      const previousOrdersCount = previousOrdersAll?.length || 0;
      
      // If we have more orders than fetched, we need to calculate revenue differently
      // For now, we'll use the fetched orders but warn if there's more data
      if (hasMoreOrders) {
        console.warn(`⚠️ Analytics: Fetched ${allOrders.length} orders but total is ${actualOrdersCount}. Revenue may be incomplete.`);
      }
      const averageOrderValue = completedOrders.length > 0 ? totalRevenue / completedOrders.length : 0;
      const revenueGrowth = previousRevenue > 0 ? ((totalRevenue - previousRevenue) / previousRevenue) * 100 : 0;
      const ordersGrowth = previousOrdersCount > 0 ? ((totalOrders - previousOrdersCount) / previousOrdersCount) * 100 : 0;

      // Revenue by day
      const revenueByDayMap = new Map<string, { revenue: number; orders: number }>();
      completedOrders.forEach(order => {
        const date = format(new Date(order.created_at), 'yyyy-MM-dd');
        const existing = revenueByDayMap.get(date) || { revenue: 0, orders: 0 };
        revenueByDayMap.set(date, {
          revenue: existing.revenue + Number(order.total_amount || 0),
          orders: existing.orders + 1
        });
      });
      const revenueByDay = Array.from(revenueByDayMap.entries())
        .map(([date, data]) => ({ date, ...data }))
        .sort((a, b) => a.date.localeCompare(b.date));

      // Orders by status
      const statusMap = new Map<string, number>();
      allOrders.forEach(order => {
        statusMap.set(order.status, (statusMap.get(order.status) || 0) + 1);
      });
      const ordersByStatus = Array.from(statusMap.entries())
        .map(([status, count]) => ({ status, count }))
        .sort((a, b) => b.count - a.count);

      // Top cafes
      const cafeRevenueMap = new Map<string, { name: string; revenue: number; orders: number }>();
      completedOrders.forEach(order => {
        const cafeId = order.cafe_id;
        const cafeName = (order.cafe as any)?.name || 'Unknown';
        const existing = cafeRevenueMap.get(cafeId) || { name: cafeName, revenue: 0, orders: 0 };
        cafeRevenueMap.set(cafeId, {
          name: cafeName,
          revenue: existing.revenue + Number(order.total_amount || 0),
          orders: existing.orders + 1
        });
      });
      const topCafes = Array.from(cafeRevenueMap.entries())
        .map(([id, data]) => ({ id, ...data }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10);

      // Top menu items
      const itemMap = new Map<string, { name: string; cafe_name: string; quantity: number; revenue: number }>();
      (orderItems || []).forEach(item => {
        const menuItem = item.menu_item as any;
        const order = item.order as any;
        if (!menuItem || !order) return;
        
        const key = `${menuItem.id}_${order.cafe_id}`;
        const existing = itemMap.get(key) || {
          name: menuItem.name || 'Unknown',
          cafe_name: 'Unknown',
          quantity: 0,
          revenue: 0
        };
        itemMap.set(key, {
          name: existing.name,
          cafe_name: existing.cafe_name,
          quantity: existing.quantity + (item.quantity || 0),
          revenue: existing.revenue + (Number(item.unit_price || 0) * (item.quantity || 0))
        });
      });
      const topMenuItems = Array.from(itemMap.entries())
        .map(([id, data]) => ({ id, ...data, quantity_sold: data.quantity }))
        .sort((a, b) => b.quantity_sold - a.quantity_sold)
        .slice(0, 10);

      setAnalytics({
        totalRevenue,
        totalOrders,
        totalUsers: usersCount !== null ? usersCount : (users?.length || 0),
        averageOrderValue,
        revenueGrowth,
        ordersGrowth,
        topCafes,
        revenueByDay,
        ordersByStatus,
        topMenuItems
      });
    } catch (error: any) {
      console.error('Error fetching analytics:', error);
      toast({
        title: "Error",
        description: "Failed to load analytics",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [timeRange]);

  const exportData = () => {
    if (!analytics) return;
    
    const csv = [
      ['Metric', 'Value'].join(','),
      ['Total Revenue', analytics.totalRevenue.toFixed(2)].join(','),
      ['Total Orders', analytics.totalOrders].join(','),
      ['Total Users', analytics.totalUsers].join(','),
      ['Average Order Value', analytics.averageOrderValue.toFixed(2)].join(','),
      ['Revenue Growth %', analytics.revenueGrowth.toFixed(2)].join(','),
      ['Orders Growth %', analytics.ordersGrowth.toFixed(2)].join(','),
      ['', ''].join(','),
      ['Top Cafes', ''].join(','),
      ['Cafe Name', 'Revenue', 'Orders'].join(','),
      ...analytics.topCafes.map(c => [c.name, c.revenue.toFixed(2), c.orders].join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics_${timeRange}_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-gray-500">No analytics data available</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {/* Controls */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Label>Time Range</Label>
              <Select value={timeRange} onValueChange={(value: any) => setTimeRange(value)}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7d">Last 7 Days</SelectItem>
                  <SelectItem value="30d">Last 30 Days</SelectItem>
                  <SelectItem value="90d">Last 90 Days</SelectItem>
                  <SelectItem value="all">All Time</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              <Button onClick={fetchAnalytics} variant="outline" size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
              <Button onClick={exportData} variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                <p className="text-2xl font-bold">₹{analytics.totalRevenue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</p>
                <div className="flex items-center gap-1 mt-1">
                  {analytics.revenueGrowth >= 0 ? (
                    <TrendingUp className="h-4 w-4 text-green-500" />
                  ) : (
                    <TrendingDown className="h-4 w-4 text-red-500" />
                  )}
                  <span className={`text-sm ${analytics.revenueGrowth >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {Math.abs(analytics.revenueGrowth).toFixed(1)}%
                  </span>
                </div>
              </div>
              <DollarSign className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Orders</p>
                <p className="text-2xl font-bold">{analytics.totalOrders}</p>
                <div className="flex items-center gap-1 mt-1">
                  {analytics.ordersGrowth >= 0 ? (
                    <TrendingUp className="h-4 w-4 text-green-500" />
                  ) : (
                    <TrendingDown className="h-4 w-4 text-red-500" />
                  )}
                  <span className={`text-sm ${analytics.ordersGrowth >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {Math.abs(analytics.ordersGrowth).toFixed(1)}%
                  </span>
                </div>
              </div>
              <ShoppingCart className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Average Order Value</p>
                <p className="text-2xl font-bold">₹{analytics.averageOrderValue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</p>
              </div>
              <BarChart3 className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">New Users</p>
                <p className="text-2xl font-bold">{analytics.totalUsers}</p>
              </div>
              <Users className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Cafes and Revenue Chart */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <Card>
          <CardHeader>
            <CardTitle>Top Performing Cafes</CardTitle>
            <CardDescription>By revenue in selected period</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analytics.topCafes.length === 0 ? (
                <p className="text-center text-gray-500 py-4">No data available</p>
              ) : (
                analytics.topCafes.map((cafe, index) => (
                  <div key={cafe.id} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center font-bold">
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-semibold">{cafe.name}</p>
                        <p className="text-sm text-gray-500">{cafe.orders} orders</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">₹{cafe.revenue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Orders by Status</CardTitle>
            <CardDescription>Current order distribution</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analytics.ordersByStatus.map((status) => (
                <div key={status.status} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-primary"></div>
                    <span className="capitalize">{status.status.replace('_', ' ')}</span>
                  </div>
                  <span className="font-semibold">{status.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Menu Items */}
      <Card>
        <CardHeader>
          <CardTitle>Top Menu Items</CardTitle>
          <CardDescription>Best selling items by quantity</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {analytics.topMenuItems.length === 0 ? (
              <p className="text-center text-gray-500 py-4">No data available</p>
            ) : (
              analytics.topMenuItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-3 border rounded">
                  <div>
                    <p className="font-semibold">{item.name}</p>
                    <p className="text-sm text-gray-500">{item.cafe_name}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{item.quantity_sold} sold</p>
                    <p className="text-sm text-gray-500">₹{item.revenue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </>
  );
};

export default SuperAdminAnalytics;

