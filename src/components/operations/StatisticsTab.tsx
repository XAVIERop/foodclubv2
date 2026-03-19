import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  TrendingUp,
  TrendingDown,
  DollarSign,
  Package,
  Users,
  Clock,
  BarChart3,
  PieChart
} from 'lucide-react';
import { format, subDays, subMonths, startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from 'date-fns';

interface Order {
  id: string;
  order_number: string;
  status: 'received' | 'confirmed' | 'preparing' | 'on_the_way' | 'completed' | 'cancelled';
  total_amount: number;
  delivery_block: string;
  delivery_address?: string;
  delivery_notes?: string;
  payment_method: string;
  points_earned: number;
  estimated_delivery?: string;
  created_at: string;
  updated_at: string;
  status_updated_at?: string;
  user_id: string;
  cafe_id: string;
  phone_number?: string;
  customer_name?: string;
  table_number?: string;
  cafe?: {
    id: string;
    name: string;
    location?: string;
  };
  user?: {
    full_name: string;
    phone?: string;
    block: string;
    email: string;
  };
  order_items?: Array<{
    id: string;
    menu_item_id: string;
    quantity: number;
    unit_price: number;
    total_price: number;
    menu_item: {
      name: string;
      category: string;
    };
  }>;
}

interface StatisticsTabProps {
  orders: Order[];
  timePeriod: 'today' | 'yesterday' | 'week' | 'month' | 'all';
  onTimePeriodChange: (period: 'today' | 'yesterday' | 'week' | 'month' | 'all') => void;
}

const StatisticsTab = ({ orders, timePeriod, onTimePeriodChange }: StatisticsTabProps) => {
  // Filter orders by time period
  const filteredOrders = useMemo(() => {
    const now = new Date();
    let startDate: Date;
    let endDate: Date = now;

    switch (timePeriod) {
      case 'today':
        startDate = startOfDay(now);
        endDate = endOfDay(now);
        break;
      case 'yesterday':
        const yesterday = subDays(now, 1);
        startDate = startOfDay(yesterday);
        endDate = endOfDay(yesterday);
        break;
      case 'week':
        startDate = startOfWeek(now, { weekStartsOn: 1 });
        endDate = endOfWeek(now, { weekStartsOn: 1 });
        break;
      case 'month':
        startDate = startOfMonth(now);
        endDate = endOfMonth(now);
        break;
      case 'all':
      default:
        startDate = new Date(0); // Beginning of time
        endDate = now;
        break;
    }

    return orders.filter(order => {
      const orderDate = new Date(order.created_at);
      return orderDate >= startDate && orderDate <= endDate;
    });
  }, [orders, timePeriod]);

  // Calculate statistics
  const stats = useMemo(() => {
    const totalOrders = filteredOrders.length;
    const completedOrders = filteredOrders.filter(o => o.status === 'completed').length;
    const cancelledOrders = filteredOrders.filter(o => o.status === 'cancelled').length;
    const totalRevenue = filteredOrders
      .filter(o => o.status === 'completed')
      .reduce((sum, order) => sum + order.total_amount, 0);
    const averageOrderValue = completedOrders > 0 ? totalRevenue / completedOrders : 0;
    
    // Orders by status
    const ordersByStatus = filteredOrders.reduce((acc, order) => {
      acc[order.status] = (acc[order.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Orders by cafe
    const ordersByCafe = filteredOrders.reduce((acc, order) => {
      const cafeName = order.cafe?.name || 'Unknown';
      if (!acc[cafeName]) {
        acc[cafeName] = { count: 0, revenue: 0 };
      }
      acc[cafeName].count++;
      if (order.status === 'completed') {
        acc[cafeName].revenue += order.total_amount;
      }
      return acc;
    }, {} as Record<string, { count: number; revenue: number }>);

    // Top cafes by orders
    const topCafesByOrders = Object.entries(ordersByCafe)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 5)
      .map(([name, data]) => ({ name, count: data.count, revenue: data.revenue }));

    // Top cafes by revenue
    const topCafesByRevenue = Object.entries(ordersByCafe)
      .sort((a, b) => b[1].revenue - a[1].revenue)
      .slice(0, 5)
      .map(([name, data]) => ({ name, count: data.count, revenue: data.revenue }));

    // Orders by hour (for peak hours analysis)
    const ordersByHour = filteredOrders.reduce((acc, order) => {
      const hour = new Date(order.created_at).getHours();
      acc[hour] = (acc[hour] || 0) + 1;
      return acc;
    }, {} as Record<number, number>);

    // Peak hours
    const peakHours = Object.entries(ordersByHour)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([hour, count]) => ({ hour: parseInt(hour), count }));

    // Payment method breakdown
    const paymentMethods = filteredOrders.reduce((acc, order) => {
      acc[order.payment_method] = (acc[order.payment_method] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Orders by day (for trend analysis)
    const ordersByDay = filteredOrders.reduce((acc, order) => {
      const day = format(new Date(order.created_at), 'yyyy-MM-dd');
      if (!acc[day]) {
        acc[day] = { count: 0, revenue: 0 };
      }
      acc[day].count++;
      if (order.status === 'completed') {
        acc[day].revenue += order.total_amount;
      }
      return acc;
    }, {} as Record<string, { count: number; revenue: number }>);

    return {
      totalOrders,
      completedOrders,
      cancelledOrders,
      totalRevenue,
      averageOrderValue,
      ordersByStatus,
      topCafesByOrders,
      topCafesByRevenue,
      peakHours,
      paymentMethods,
      ordersByDay,
    };
  }, [filteredOrders]);

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'received':
        return 'bg-blue-100 text-blue-800';
      case 'confirmed':
        return 'bg-yellow-100 text-yellow-800';
      case 'preparing':
        return 'bg-orange-100 text-orange-800';
      case 'on_the_way':
        return 'bg-purple-100 text-purple-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Time Period Selector */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">Time Period</h3>
              <p className="text-sm text-gray-500">Select the time period for statistics</p>
            </div>
            <Select value={timePeriod} onValueChange={onTimePeriodChange}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="yesterday">Yesterday</SelectItem>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
                <SelectItem value="all">All Time</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Orders</p>
                <p className="text-3xl font-bold mt-2">{stats.totalOrders}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {stats.completedOrders} completed, {stats.cancelledOrders} cancelled
                </p>
              </div>
              <Package className="w-10 h-10 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Revenue</p>
                <p className="text-3xl font-bold mt-2 text-green-600">
                  ₹{stats.totalRevenue.toFixed(2)}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  From {stats.completedOrders} completed orders
                </p>
              </div>
              <DollarSign className="w-10 h-10 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Average Order Value</p>
                <p className="text-3xl font-bold mt-2">
                  ₹{stats.averageOrderValue.toFixed(2)}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Per completed order
                </p>
              </div>
              <TrendingUp className="w-10 h-10 text-purple-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Completion Rate</p>
                <p className="text-3xl font-bold mt-2">
                  {stats.totalOrders > 0 
                    ? ((stats.completedOrders / stats.totalOrders) * 100).toFixed(1)
                    : 0}%
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {stats.completedOrders} of {stats.totalOrders} orders
                </p>
              </div>
              <BarChart3 className="w-10 h-10 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Orders by Status */}
      <Card>
        <CardHeader>
          <CardTitle>Orders by Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {Object.entries(stats.ordersByStatus).map(([status, count]) => (
              <div key={status} className="text-center">
                <Badge className={getStatusColor(status)}>
                  {status.replace('_', ' ').toUpperCase()}
                </Badge>
                <p className="text-2xl font-bold mt-2">{count}</p>
                <p className="text-xs text-gray-500">
                  {stats.totalOrders > 0 
                    ? ((count / stats.totalOrders) * 100).toFixed(1)
                    : 0}%
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Top Performers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Cafes by Orders */}
        <Card>
          <CardHeader>
            <CardTitle>Top Cafes by Orders</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.topCafesByOrders.length > 0 ? (
              <div className="space-y-3">
                {stats.topCafesByOrders.map((cafe, index) => (
                  <div key={cafe.name} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center font-bold text-blue-600">
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-medium">{cafe.name}</p>
                        <p className="text-sm text-gray-500">
                          ₹{cafe.revenue.toFixed(2)} revenue
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold">{cafe.count}</p>
                      <p className="text-xs text-gray-500">orders</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No data available</p>
            )}
          </CardContent>
        </Card>

        {/* Top Cafes by Revenue */}
        <Card>
          <CardHeader>
            <CardTitle>Top Cafes by Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.topCafesByRevenue.length > 0 ? (
              <div className="space-y-3">
                {stats.topCafesByRevenue.map((cafe, index) => (
                  <div key={cafe.name} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center font-bold text-green-600">
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-medium">{cafe.name}</p>
                        <p className="text-sm text-gray-500">
                          {cafe.count} orders
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-green-600">
                        ₹{cafe.revenue.toFixed(2)}
                      </p>
                      <p className="text-xs text-gray-500">revenue</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No data available</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Peak Hours */}
      <Card>
        <CardHeader>
          <CardTitle>Peak Hours</CardTitle>
        </CardHeader>
        <CardContent>
          {stats.peakHours.length > 0 ? (
            <div className="space-y-3">
              {stats.peakHours.map(({ hour, count }) => (
                <div key={hour} className="flex items-center gap-4">
                  <div className="w-20 text-right">
                    <p className="font-medium">
                      {hour.toString().padStart(2, '0')}:00 - {hour.toString().padStart(2, '0')}:59
                    </p>
                  </div>
                  <div className="flex-1">
                    <div className="h-8 bg-gray-200 rounded-full relative overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full flex items-center justify-end pr-2"
                        style={{
                          width: `${(count / stats.peakHours[0].count) * 100}%`
                        }}
                      >
                        <span className="text-white text-xs font-medium">{count}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-4">No data available</p>
          )}
        </CardContent>
      </Card>

      {/* Payment Methods */}
      <Card>
        <CardHeader>
          <CardTitle>Payment Methods</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.entries(stats.paymentMethods).map(([method, count]) => (
              <div key={method} className="text-center p-4 border rounded-lg">
                <p className="text-sm text-gray-600 mb-2">{method.toUpperCase()}</p>
                <p className="text-2xl font-bold">{count}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {stats.totalOrders > 0 
                    ? ((count / stats.totalOrders) * 100).toFixed(1)
                    : 0}%
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default StatisticsTab;









