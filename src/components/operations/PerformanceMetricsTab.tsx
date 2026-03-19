import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Clock,
  TrendingUp,
  TrendingDown,
  Zap,
  BarChart3,
  Target
} from 'lucide-react';
import { format, subDays, startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from 'date-fns';

interface Order {
  id: string;
  order_number: string;
  status: 'received' | 'confirmed' | 'preparing' | 'on_the_way' | 'completed' | 'cancelled';
  total_amount: number;
  created_at: string;
  status_updated_at?: string;
  accepted_at?: string;
  preparing_at?: string;
  out_for_delivery_at?: string;
  completed_at?: string;
  cafe_id: string;
  cafe?: {
    id: string;
    name: string;
  };
}

interface PerformanceMetricsTabProps {
  orders: Order[];
  timePeriod: 'today' | 'week' | 'month' | 'all';
  onTimePeriodChange: (period: 'today' | 'week' | 'month' | 'all') => void;
}

const PerformanceMetricsTab = ({ orders, timePeriod, onTimePeriodChange }: PerformanceMetricsTabProps) => {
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
        startDate = new Date(0);
        endDate = now;
        break;
    }

    return orders.filter(order => {
      const orderDate = new Date(order.created_at);
      return orderDate >= startDate && orderDate <= endDate;
    });
  }, [orders, timePeriod]);

  // Calculate performance metrics
  const metrics = useMemo(() => {
    const completedOrders = filteredOrders.filter(o => o.status === 'completed');
    
    // Calculate average time per status
    const calculateTimeInStatus = (order: Order, status: string) => {
      let startTime: Date | null = null;
      let endTime: Date | null = null;

      switch (status) {
        case 'received':
          startTime = new Date(order.created_at);
          endTime = order.accepted_at ? new Date(order.accepted_at) : 
                   order.status_updated_at ? new Date(order.status_updated_at) : null;
          break;
        case 'confirmed':
          startTime = order.accepted_at ? new Date(order.accepted_at) : 
                     order.status_updated_at ? new Date(order.status_updated_at) : null;
          endTime = order.preparing_at ? new Date(order.preparing_at) : null;
          break;
        case 'preparing':
          startTime = order.preparing_at ? new Date(order.preparing_at) : null;
          endTime = order.out_for_delivery_at ? new Date(order.out_for_delivery_at) : null;
          break;
        case 'on_the_way':
          startTime = order.out_for_delivery_at ? new Date(order.out_for_delivery_at) : null;
          endTime = order.completed_at ? new Date(order.completed_at) : null;
          break;
      }

      if (!startTime || !endTime) return null;
      return (endTime.getTime() - startTime.getTime()) / (1000 * 60); // minutes
    };

    // Average times
    const receivedTimes = filteredOrders
      .map(o => calculateTimeInStatus(o, 'received'))
      .filter((t): t is number => t !== null);
    const confirmedTimes = filteredOrders
      .map(o => calculateTimeInStatus(o, 'confirmed'))
      .filter((t): t is number => t !== null);
    const preparingTimes = filteredOrders
      .map(o => calculateTimeInStatus(o, 'preparing'))
      .filter((t): t is number => t !== null);
    const onTheWayTimes = filteredOrders
      .map(o => calculateTimeInStatus(o, 'on_the_way'))
      .filter((t): t is number => t !== null);

    // Total completion time
    const completionTimes = completedOrders
      .map(order => {
        const created = new Date(order.created_at);
        const completed = order.completed_at ? new Date(order.completed_at) : 
                         order.status_updated_at ? new Date(order.status_updated_at) : null;
        if (!completed) return null;
        return (completed.getTime() - created.getTime()) / (1000 * 60); // minutes
      })
      .filter((t): t is number => t !== null);

    // Cafe performance
    const cafePerformance = filteredOrders.reduce((acc, order) => {
      const cafeName = order.cafe?.name || 'Unknown';
      if (!acc[cafeName]) {
        acc[cafeName] = {
          totalOrders: 0,
          completedOrders: 0,
          totalRevenue: 0,
          totalCompletionTime: 0,
          completionTimes: [] as number[]
        };
      }
      acc[cafeName].totalOrders++;
      if (order.status === 'completed') {
        acc[cafeName].completedOrders++;
        acc[cafeName].totalRevenue += order.total_amount;
        const created = new Date(order.created_at);
        const completed = order.completed_at ? new Date(order.completed_at) : 
                         order.status_updated_at ? new Date(order.status_updated_at) : null;
        if (completed) {
          const time = (completed.getTime() - created.getTime()) / (1000 * 60);
          acc[cafeName].totalCompletionTime += time;
          acc[cafeName].completionTimes.push(time);
        }
      }
      return acc;
    }, {} as Record<string, {
      totalOrders: number;
      completedOrders: number;
      totalRevenue: number;
      totalCompletionTime: number;
      completionTimes: number[];
    }>);

    // Calculate averages for each cafe
    const cafeMetrics = Object.entries(cafePerformance).map(([name, data]) => ({
      name,
      totalOrders: data.totalOrders,
      completedOrders: data.completedOrders,
      completionRate: data.totalOrders > 0 ? (data.completedOrders / data.totalOrders) * 100 : 0,
      totalRevenue: data.totalRevenue,
      averageRevenue: data.completedOrders > 0 ? data.totalRevenue / data.completedOrders : 0,
      averageCompletionTime: data.completionTimes.length > 0 
        ? data.completionTimes.reduce((a, b) => a + b, 0) / data.completionTimes.length 
        : 0,
      fastestCompletion: data.completionTimes.length > 0 ? Math.min(...data.completionTimes) : 0,
      slowestCompletion: data.completionTimes.length > 0 ? Math.max(...data.completionTimes) : 0
    }));

    // Orders per hour
    const ordersPerHour = filteredOrders.reduce((acc, order) => {
      const hour = new Date(order.created_at).getHours();
      acc[hour] = (acc[hour] || 0) + 1;
      return acc;
    }, {} as Record<number, number>);

    // Revenue per hour
    const revenuePerHour = filteredOrders
      .filter(o => o.status === 'completed')
      .reduce((acc, order) => {
        const hour = new Date(order.created_at).getHours();
        acc[hour] = (acc[hour] || 0) + order.total_amount;
        return acc;
      }, {} as Record<number, number>);

    return {
      averageReceivedTime: receivedTimes.length > 0 
        ? receivedTimes.reduce((a, b) => a + b, 0) / receivedTimes.length 
        : 0,
      averageConfirmedTime: confirmedTimes.length > 0 
        ? confirmedTimes.reduce((a, b) => a + b, 0) / confirmedTimes.length 
        : 0,
      averagePreparingTime: preparingTimes.length > 0 
        ? preparingTimes.reduce((a, b) => a + b, 0) / preparingTimes.length 
        : 0,
      averageOnTheWayTime: onTheWayTimes.length > 0 
        ? onTheWayTimes.reduce((a, b) => a + b, 0) / onTheWayTimes.length 
        : 0,
      averageCompletionTime: completionTimes.length > 0 
        ? completionTimes.reduce((a, b) => a + b, 0) / completionTimes.length 
        : 0,
      fastestCompletion: completionTimes.length > 0 ? Math.min(...completionTimes) : 0,
      slowestCompletion: completionTimes.length > 0 ? Math.max(...completionTimes) : 0,
      cafeMetrics: cafeMetrics.sort((a, b) => b.totalOrders - a.totalOrders),
      ordersPerHour,
      revenuePerHour
    };
  }, [filteredOrders]);

  const formatTime = (minutes: number) => {
    if (minutes < 60) {
      return `${Math.round(minutes)} min`;
    }
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return `${hours}h ${mins}m`;
  };

  return (
    <div className="space-y-6">
      {/* Time Period Selector */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">Time Period</h3>
              <p className="text-sm text-gray-500">Select the time period for performance metrics</p>
            </div>
            <Select value={timePeriod} onValueChange={onTimePeriodChange}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
                <SelectItem value="all">All Time</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Order Completion Times */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Order Completion Times
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-4 border rounded-lg">
              <p className="text-sm text-gray-600 mb-1">Average Completion Time</p>
              <p className="text-2xl font-bold">{formatTime(metrics.averageCompletionTime)}</p>
            </div>
            <div className="p-4 border rounded-lg">
              <p className="text-sm text-gray-600 mb-1">Fastest Completion</p>
              <p className="text-2xl font-bold text-green-600">{formatTime(metrics.fastestCompletion)}</p>
            </div>
            <div className="p-4 border rounded-lg">
              <p className="text-sm text-gray-600 mb-1">Slowest Completion</p>
              <p className="text-2xl font-bold text-red-600">{formatTime(metrics.slowestCompletion)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Time Per Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5" />
            Average Time Per Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 border rounded-lg text-center">
              <p className="text-sm text-gray-600 mb-2">Received</p>
              <p className="text-xl font-bold">{formatTime(metrics.averageReceivedTime)}</p>
            </div>
            <div className="p-4 border rounded-lg text-center">
              <p className="text-sm text-gray-600 mb-2">Confirmed</p>
              <p className="text-xl font-bold">{formatTime(metrics.averageConfirmedTime)}</p>
            </div>
            <div className="p-4 border rounded-lg text-center">
              <p className="text-sm text-gray-600 mb-2">Preparing</p>
              <p className="text-xl font-bold">{formatTime(metrics.averagePreparingTime)}</p>
            </div>
            <div className="p-4 border rounded-lg text-center">
              <p className="text-sm text-gray-600 mb-2">On the Way</p>
              <p className="text-xl font-bold">{formatTime(metrics.averageOnTheWayTime)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cafe Performance */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            Cafe Performance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-3">Cafe</th>
                  <th className="text-right p-3">Total Orders</th>
                  <th className="text-right p-3">Completed</th>
                  <th className="text-right p-3">Completion Rate</th>
                  <th className="text-right p-3">Revenue</th>
                  <th className="text-right p-3">Avg Revenue</th>
                  <th className="text-right p-3">Avg Time</th>
                </tr>
              </thead>
              <tbody>
                {metrics.cafeMetrics.map((cafe) => (
                  <tr key={cafe.name} className="border-b hover:bg-gray-50">
                    <td className="p-3 font-medium">{cafe.name}</td>
                    <td className="p-3 text-right">{cafe.totalOrders}</td>
                    <td className="p-3 text-right">{cafe.completedOrders}</td>
                    <td className="p-3 text-right">
                      <Badge variant={cafe.completionRate >= 80 ? 'default' : 'secondary'}>
                        {cafe.completionRate.toFixed(1)}%
                      </Badge>
                    </td>
                    <td className="p-3 text-right font-medium">₹{cafe.totalRevenue.toFixed(2)}</td>
                    <td className="p-3 text-right">₹{cafe.averageRevenue.toFixed(2)}</td>
                    <td className="p-3 text-right">{formatTime(cafe.averageCompletionTime)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Efficiency Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Orders Per Hour */}
        <Card>
          <CardHeader>
            <CardTitle>Orders Per Hour</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(metrics.ordersPerHour)
                .sort(([a], [b]) => parseInt(a) - parseInt(b))
                .map(([hour, count]) => (
                  <div key={hour} className="flex items-center gap-4">
                    <div className="w-20 text-right">
                      <p className="font-medium">
                        {hour.padStart(2, '0')}:00 - {hour.padStart(2, '0')}:59
                      </p>
                    </div>
                    <div className="flex-1">
                      <div className="h-8 bg-gray-200 rounded-full relative overflow-hidden">
                        <div
                          className="h-full bg-blue-600 rounded-full flex items-center justify-end pr-2"
                          style={{
                            width: `${(count / Math.max(...Object.values(metrics.ordersPerHour))) * 100}%`
                          }}
                        >
                          <span className="text-white text-xs font-medium">{count}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>

        {/* Revenue Per Hour */}
        <Card>
          <CardHeader>
            <CardTitle>Revenue Per Hour</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(metrics.revenuePerHour)
                .sort(([a], [b]) => parseInt(a) - parseInt(b))
                .map(([hour, revenue]) => (
                  <div key={hour} className="flex items-center gap-4">
                    <div className="w-20 text-right">
                      <p className="font-medium">
                        {hour.padStart(2, '0')}:00 - {hour.padStart(2, '0')}:59
                      </p>
                    </div>
                    <div className="flex-1">
                      <div className="h-8 bg-gray-200 rounded-full relative overflow-hidden">
                        <div
                          className="h-full bg-green-600 rounded-full flex items-center justify-end pr-2"
                          style={{
                            width: `${Object.values(metrics.revenuePerHour).length > 0 
                              ? (revenue / Math.max(...Object.values(metrics.revenuePerHour))) * 100 
                              : 0}%`
                          }}
                        >
                          <span className="text-white text-xs font-medium">₹{revenue.toFixed(0)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PerformanceMetricsTab;









