import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import {
  TrendingUp, TrendingDown, IndianRupee, ShoppingBag, Clock, Download,
  Printer, Calendar, ChevronLeft, ChevronRight, BarChart3, PieChart
} from 'lucide-react';
import { format, startOfDay, endOfDay, subDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth, isSameDay } from 'date-fns';

interface POSReportsProps {
  cafeId: string;
}

interface OrderData {
  id: string;
  order_number: string;
  total_amount: number;
  discount_amount: number;
  status: string;
  payment_method: string;
  order_type: string;
  created_at: string;
  is_manual_order: boolean;
  items: { name: string; quantity: number; price: number }[];
}

const formatCurrency = (amount: number) => `₹${amount.toFixed(0)}`;

const POSReports: React.FC<POSReportsProps> = ({ cafeId }) => {
  const { toast } = useToast();
  const [orders, setOrders] = useState<OrderData[]>([]);
  const [comparisonOrders, setComparisonOrders] = useState<OrderData[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState<'today' | 'yesterday' | 'this_week' | 'this_month' | 'custom'>('today');
  const [customDate, setCustomDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));

  const getDateRange = (range: string, date?: string) => {
    const now = new Date();
    switch (range) {
      case 'today':
        return { start: startOfDay(now), end: endOfDay(now) };
      case 'yesterday':
        return { start: startOfDay(subDays(now, 1)), end: endOfDay(subDays(now, 1)) };
      case 'this_week':
        return { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfDay(now) };
      case 'this_month':
        return { start: startOfMonth(now), end: endOfDay(now) };
      case 'custom':
        const d = date ? new Date(date) : now;
        return { start: startOfDay(d), end: endOfDay(d) };
      default:
        return { start: startOfDay(now), end: endOfDay(now) };
    }
  };

  const getComparisonRange = (range: string) => {
    const now = new Date();
    switch (range) {
      case 'today':
        return { start: startOfDay(subDays(now, 1)), end: endOfDay(subDays(now, 1)) };
      case 'yesterday':
        return { start: startOfDay(subDays(now, 2)), end: endOfDay(subDays(now, 2)) };
      case 'this_week':
        const prevWeekStart = startOfWeek(subDays(now, 7), { weekStartsOn: 1 });
        return { start: prevWeekStart, end: endOfWeek(prevWeekStart, { weekStartsOn: 1 }) };
      case 'this_month':
        const prevMonth = subDays(startOfMonth(now), 1);
        return { start: startOfMonth(prevMonth), end: endOfMonth(prevMonth) };
      default:
        return { start: startOfDay(subDays(now, 1)), end: endOfDay(subDays(now, 1)) };
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [cafeId, dateRange, customDate]);

  const fetchOrders = async () => {
    setLoading(true);
    const { start, end } = getDateRange(dateRange, customDate);
    const compRange = getComparisonRange(dateRange);

    const [{ data: ordersData }, { data: compData }] = await Promise.all([
      supabase
        .from('orders')
        .select('id, order_number, total_amount, discount_amount, status, payment_method, order_type, created_at, is_manual_order')
        .eq('cafe_id', cafeId)
        .in('status', ['completed', 'received', 'preparing', 'out_for_delivery'])
        .gte('created_at', start.toISOString())
        .lte('created_at', end.toISOString())
        .order('created_at', { ascending: false }),
      supabase
        .from('orders')
        .select('id, total_amount, status, payment_method, order_type, created_at')
        .eq('cafe_id', cafeId)
        .in('status', ['completed', 'received', 'preparing', 'out_for_delivery'])
        .gte('created_at', compRange.start.toISOString())
        .lte('created_at', compRange.end.toISOString())
    ]);

    if (ordersData) {
      const orderIds = ordersData.map(o => o.id);
      let itemsMap: Record<string, { name: string; quantity: number; price: number }[]> = {};

      if (orderIds.length > 0) {
        const { data: itemsData } = await supabase
          .from('order_items')
          .select('order_id, menu_item_name, quantity, price')
          .in('order_id', orderIds);

        if (itemsData) {
          itemsData.forEach((item: any) => {
            if (!itemsMap[item.order_id]) itemsMap[item.order_id] = [];
            itemsMap[item.order_id].push({ name: item.menu_item_name, quantity: item.quantity, price: item.price });
          });
        }
      }

      setOrders(ordersData.map(o => ({
        ...o,
        is_manual_order: o.is_manual_order || (o.order_number || '').startsWith('MO-'),
        payment_method: o.payment_method || 'cod',
        order_type: o.order_type || 'delivery',
        items: itemsMap[o.id] || []
      })));
    }

    setComparisonOrders((compData || []).map((o: any) => ({
      ...o,
      is_manual_order: false,
      payment_method: o.payment_method || 'cod',
      order_type: o.order_type || 'delivery',
      items: []
    })));
    setLoading(false);
  };

  const completedOrders = useMemo(() => orders.filter(o => o.status === 'completed'), [orders]);
  const allActiveOrders = orders;

  const totalRevenue = completedOrders.reduce((s, o) => s + (o.total_amount || 0), 0);
  const totalOrders = completedOrders.length;
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
  const totalDiscount = completedOrders.reduce((s, o) => s + (o.discount_amount || 0), 0);

  const compRevenue = comparisonOrders.filter(o => o.status === 'completed').reduce((s, o) => s + (o.total_amount || 0), 0);
  const compOrders = comparisonOrders.filter(o => o.status === 'completed').length;
  const revenueDiff = compRevenue > 0 ? ((totalRevenue - compRevenue) / compRevenue) * 100 : 0;
  const ordersDiff = compOrders > 0 ? ((totalOrders - compOrders) / compOrders) * 100 : 0;

  // Breakdown by order type
  const orderTypeBreakdown = useMemo(() => {
    const types: Record<string, { count: number; revenue: number }> = {};
    completedOrders.forEach(o => {
      const t = o.order_type || 'delivery';
      if (!types[t]) types[t] = { count: 0, revenue: 0 };
      types[t].count++;
      types[t].revenue += o.total_amount || 0;
    });
    return types;
  }, [completedOrders]);

  // Breakdown by payment method
  const paymentBreakdown = useMemo(() => {
    const methods: Record<string, { count: number; revenue: number }> = {};
    completedOrders.forEach(o => {
      const pm = (o.payment_method || 'cod').toLowerCase();
      const key = pm.startsWith('split') ? 'split' : pm;
      if (!methods[key]) methods[key] = { count: 0, revenue: 0 };
      methods[key].count++;
      methods[key].revenue += o.total_amount || 0;
    });
    return methods;
  }, [completedOrders]);

  // Hourly breakdown
  const hourlyData = useMemo(() => {
    const hours: Record<number, { count: number; revenue: number }> = {};
    for (let i = 0; i < 24; i++) hours[i] = { count: 0, revenue: 0 };
    completedOrders.forEach(o => {
      const h = new Date(o.created_at).getHours();
      hours[h].count++;
      hours[h].revenue += o.total_amount || 0;
    });
    return hours;
  }, [completedOrders]);

  const maxHourlyCount = Math.max(...Object.values(hourlyData).map(h => h.count), 1);

  // Top selling items
  const topItems = useMemo(() => {
    const items: Record<string, { name: string; quantity: number; revenue: number }> = {};
    completedOrders.forEach(o => {
      o.items.forEach(item => {
        if (!items[item.name]) items[item.name] = { name: item.name, quantity: 0, revenue: 0 };
        items[item.name].quantity += item.quantity;
        items[item.name].revenue += item.price * item.quantity;
      });
    });
    return Object.values(items).sort((a, b) => b.quantity - a.quantity).slice(0, 10);
  }, [completedOrders]);

  // Manual vs Online orders
  const manualCount = completedOrders.filter(o => o.is_manual_order).length;
  const onlineCount = completedOrders.filter(o => !o.is_manual_order).length;
  const manualRevenue = completedOrders.filter(o => o.is_manual_order).reduce((s, o) => s + o.total_amount, 0);
  const onlineRevenue = completedOrders.filter(o => !o.is_manual_order).reduce((s, o) => s + o.total_amount, 0);

  const paymentMethodLabel = (key: string) => {
    const labels: Record<string, string> = {
      cod: 'COD', cash: 'Cash', upi: 'UPI', card: 'Card',
      razorpay: 'Razorpay', phonepe: 'PhonePe', split: 'Split', online: 'Online'
    };
    return labels[key] || key.toUpperCase();
  };

  const orderTypeLabel = (key: string) => {
    const labels: Record<string, string> = {
      delivery: 'Delivery', takeaway: 'Takeaway', dine_in: 'Dine-in', table_order: 'Table Order'
    };
    return labels[key] || key;
  };

  const handleExport = () => {
    const { start, end } = getDateRange(dateRange, customDate);
    const lines = [
      `Sales Report — ${format(start, 'dd MMM yyyy')}${!isSameDay(start, end) ? ` to ${format(end, 'dd MMM yyyy')}` : ''}`,
      '',
      `Total Revenue: ${formatCurrency(totalRevenue)}`,
      `Total Orders: ${totalOrders}`,
      `Avg Order Value: ${formatCurrency(avgOrderValue)}`,
      `Total Discounts: ${formatCurrency(totalDiscount)}`,
      '',
      '--- By Order Type ---',
      ...Object.entries(orderTypeBreakdown).map(([k, v]) => `${orderTypeLabel(k)}: ${v.count} orders, ${formatCurrency(v.revenue)}`),
      '',
      '--- By Payment Method ---',
      ...Object.entries(paymentBreakdown).map(([k, v]) => `${paymentMethodLabel(k)}: ${v.count} orders, ${formatCurrency(v.revenue)}`),
      '',
      '--- Manual vs Online ---',
      `Manual: ${manualCount} orders, ${formatCurrency(manualRevenue)}`,
      `Online: ${onlineCount} orders, ${formatCurrency(onlineRevenue)}`,
      '',
      '--- Top Items ---',
      ...topItems.map((item, i) => `${i + 1}. ${item.name} — Qty: ${item.quantity}, Revenue: ${formatCurrency(item.revenue)}`),
      '',
      '--- Hourly Breakdown ---',
      ...Object.entries(hourlyData)
        .filter(([, v]) => v.count > 0)
        .map(([h, v]) => `${String(h).padStart(2, '0')}:00 — ${v.count} orders, ${formatCurrency(v.revenue)}`)
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-report-${format(new Date(), 'yyyy-MM-dd-HHmm')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Report exported' });
  };

  const DiffBadge = ({ value }: { value: number }) => {
    if (value === 0) return null;
    const positive = value > 0;
    return (
      <span className={`inline-flex items-center gap-0.5 text-xs font-medium ${positive ? 'text-green-600' : 'text-red-500'}`}>
        {positive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
        {Math.abs(value).toFixed(0)}%
      </span>
    );
  };

  const { start: rangeStart, end: rangeEnd } = getDateRange(dateRange, customDate);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="w-6 h-6 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header with date controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            Sales Reports
          </h2>
          <p className="text-sm text-gray-500">
            {format(rangeStart, 'dd MMM yyyy')}{!isSameDay(rangeStart, rangeEnd) ? ` — ${format(rangeEnd, 'dd MMM yyyy')}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={dateRange} onValueChange={(v: any) => setDateRange(v)}>
            <SelectTrigger className="w-36 h-9 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="yesterday">Yesterday</SelectItem>
              <SelectItem value="this_week">This Week</SelectItem>
              <SelectItem value="this_month">This Month</SelectItem>
              <SelectItem value="custom">Custom Date</SelectItem>
            </SelectContent>
          </Select>
          {dateRange === 'custom' && (
            <input
              type="date"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              className="h-9 px-3 rounded-md border border-gray-200 text-sm"
            />
          )}
          <Button variant="outline" size="sm" onClick={handleExport} className="gap-1.5">
            <Download className="w-3.5 h-3.5" />
            Export
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-gray-500 font-medium">Revenue</span>
              <IndianRupee className="w-4 h-4 text-green-500" />
            </div>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalRevenue)}</p>
            <DiffBadge value={revenueDiff} />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-gray-500 font-medium">Orders</span>
              <ShoppingBag className="w-4 h-4 text-blue-500" />
            </div>
            <p className="text-2xl font-bold text-gray-900">{totalOrders}</p>
            <DiffBadge value={ordersDiff} />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-gray-500 font-medium">Avg Order</span>
              <TrendingUp className="w-4 h-4 text-orange-500" />
            </div>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(avgOrderValue)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-gray-500 font-medium">Discounts</span>
              <PieChart className="w-4 h-4 text-red-400" />
            </div>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalDiscount)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* By Order Type */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">By Order Type</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {Object.entries(orderTypeBreakdown).length === 0 ? (
              <p className="text-sm text-gray-400">No orders</p>
            ) : (
              Object.entries(orderTypeBreakdown)
                .sort((a, b) => b[1].revenue - a[1].revenue)
                .map(([type, data]) => (
                  <div key={type} className="flex items-center justify-between py-1.5 border-b border-gray-50 last:border-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-700">{orderTypeLabel(type)}</span>
                      <Badge variant="secondary" className="text-xs">{data.count}</Badge>
                    </div>
                    <span className="text-sm font-semibold text-gray-900">{formatCurrency(data.revenue)}</span>
                  </div>
                ))
            )}
            {/* Manual vs Online */}
            <div className="pt-2 border-t border-gray-200 mt-2">
              <p className="text-xs text-gray-400 mb-1.5">Source</p>
              <div className="flex items-center justify-between py-1">
                <span className="text-sm text-gray-600">Manual Orders</span>
                <span className="text-sm font-medium">{manualCount} — {formatCurrency(manualRevenue)}</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-sm text-gray-600">Online Orders</span>
                <span className="text-sm font-medium">{onlineCount} — {formatCurrency(onlineRevenue)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* By Payment Method */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">By Payment Method</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {Object.entries(paymentBreakdown).length === 0 ? (
              <p className="text-sm text-gray-400">No orders</p>
            ) : (
              Object.entries(paymentBreakdown)
                .sort((a, b) => b[1].revenue - a[1].revenue)
                .map(([method, data]) => {
                  const pct = totalRevenue > 0 ? (data.revenue / totalRevenue) * 100 : 0;
                  return (
                    <div key={method}>
                      <div className="flex items-center justify-between py-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-700">{paymentMethodLabel(method)}</span>
                          <Badge variant="secondary" className="text-xs">{data.count}</Badge>
                        </div>
                        <span className="text-sm font-semibold text-gray-900">{formatCurrency(data.revenue)}</span>
                      </div>
                      <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-orange-400 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Hourly Chart */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Hourly Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-[3px] h-32">
            {Object.entries(hourlyData).map(([hour, data]) => {
              const pct = maxHourlyCount > 0 ? (data.count / maxHourlyCount) * 100 : 0;
              const h = parseInt(hour);
              return (
                <div key={hour} className="flex-1 flex flex-col items-center group relative">
                  <div className="absolute -top-8 hidden group-hover:block bg-gray-800 text-white text-[10px] px-2 py-1 rounded whitespace-nowrap z-10">
                    {data.count} orders · {formatCurrency(data.revenue)}
                  </div>
                  <div
                    className={`w-full rounded-t transition-all ${data.count > 0 ? 'bg-orange-400 hover:bg-orange-500' : 'bg-gray-100'}`}
                    style={{ height: `${Math.max(pct, data.count > 0 ? 5 : 2)}%` }}
                  />
                  {h % 3 === 0 && (
                    <span className="text-[9px] text-gray-400 mt-1">{h}:00</span>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Top Items */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Top Selling Items</CardTitle>
        </CardHeader>
        <CardContent>
          {topItems.length === 0 ? (
            <p className="text-sm text-gray-400">No item data available</p>
          ) : (
            <div className="space-y-2">
              {topItems.map((item, idx) => (
                <div key={item.name} className="flex items-center gap-3 py-1.5 border-b border-gray-50 last:border-0">
                  <span className="text-xs font-bold text-gray-400 w-5 text-right">{idx + 1}</span>
                  <span className="text-sm font-medium text-gray-800 flex-1 truncate">{item.name}</span>
                  <Badge variant="secondary" className="text-xs">×{item.quantity}</Badge>
                  <span className="text-sm font-semibold text-gray-900 w-16 text-right">{formatCurrency(item.revenue)}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Shift-End Summary */}
      <Card className="border-orange-200 bg-orange-50/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Clock className="w-4 h-4 text-orange-500" />
            Shift-End Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-gray-500 text-xs mb-0.5">Cash Collected</p>
              <p className="font-bold text-gray-900">
                {formatCurrency(
                  completedOrders
                    .filter(o => ['cod', 'cash'].includes((o.payment_method || '').toLowerCase()))
                    .reduce((s, o) => s + o.total_amount, 0)
                )}
              </p>
            </div>
            <div>
              <p className="text-gray-500 text-xs mb-0.5">UPI Collected</p>
              <p className="font-bold text-gray-900">
                {formatCurrency(
                  completedOrders
                    .filter(o => (o.payment_method || '').toLowerCase() === 'upi')
                    .reduce((s, o) => s + o.total_amount, 0)
                )}
              </p>
            </div>
            <div>
              <p className="text-gray-500 text-xs mb-0.5">Card Collected</p>
              <p className="font-bold text-gray-900">
                {formatCurrency(
                  completedOrders
                    .filter(o => (o.payment_method || '').toLowerCase() === 'card')
                    .reduce((s, o) => s + o.total_amount, 0)
                )}
              </p>
            </div>
            <div>
              <p className="text-gray-500 text-xs mb-0.5">Online (Gateway)</p>
              <p className="font-bold text-gray-900">
                {formatCurrency(
                  completedOrders
                    .filter(o => ['razorpay', 'phonepe'].includes((o.payment_method || '').toLowerCase()))
                    .reduce((s, o) => s + o.total_amount, 0)
                )}
              </p>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-orange-200 flex items-center justify-between">
            <span className="text-sm font-semibold text-gray-700">Total Collected</span>
            <span className="text-lg font-bold text-gray-900">{formatCurrency(totalRevenue)}</span>
          </div>
          <Button variant="outline" size="sm" className="mt-3 w-full gap-1.5" onClick={handleExport}>
            <Printer className="w-3.5 h-3.5" />
            Print / Export Shift Report
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default POSReports;
