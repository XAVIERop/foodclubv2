import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  IndianRupee, TrendingUp, TrendingDown, ShoppingBag, Clock,
  CreditCard, Banknote, Smartphone, ArrowUpRight, ArrowDownRight,
  Calendar, Download, Printer, BarChart3, PieChart, RefreshCw
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface POSDailyReportsProps {
  cafeId: string;
}

interface DayData {
  date: string;
  orders: any[];
  orderItems: any[];
}

type DatePreset = 'today' | 'yesterday' | 'this_week' | 'last_7' | 'this_month' | 'custom';

const formatCurrency = (amount: number) => `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

const POSDailyReports: React.FC<POSDailyReportsProps> = ({ cafeId }) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<any[]>([]);
  const [orderItems, setOrderItems] = useState<any[]>([]);
  const [datePreset, setDatePreset] = useState<DatePreset>('today');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [comparisonOrders, setComparisonOrders] = useState<any[]>([]);

  const getDateRange = (preset: DatePreset): { from: Date; to: Date } => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    switch (preset) {
      case 'today':
        return { from: today, to: tomorrow };
      case 'yesterday': {
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        return { from: yesterday, to: today };
      }
      case 'this_week': {
        const startOfWeek = new Date(today);
        startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
        return { from: startOfWeek, to: tomorrow };
      }
      case 'last_7': {
        const sevenAgo = new Date(today);
        sevenAgo.setDate(sevenAgo.getDate() - 7);
        return { from: sevenAgo, to: tomorrow };
      }
      case 'this_month': {
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        return { from: startOfMonth, to: tomorrow };
      }
      case 'custom': {
        const from = customFrom ? new Date(customFrom) : today;
        const to = customTo ? new Date(customTo) : tomorrow;
        to.setDate(to.getDate() + 1);
        return { from, to };
      }
      default:
        return { from: today, to: tomorrow };
    }
  };

  const getComparisonRange = (preset: DatePreset): { from: Date; to: Date } | null => {
    const { from, to } = getDateRange(preset);
    const diff = to.getTime() - from.getTime();
    return { from: new Date(from.getTime() - diff), to: from };
  };

  useEffect(() => {
    fetchData();
  }, [cafeId, datePreset, customFrom, customTo]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { from, to } = getDateRange(datePreset);

      const [ordersRes, itemsRes] = await Promise.all([
        supabase
          .from('orders')
          .select('id, order_number, status, total_amount, original_total_amount, discount_amount, payment_method, order_type, delivery_block, is_manual_order, created_at, customer_name, delivery_charge, commission_amount')
          .eq('cafe_id', cafeId)
          .gte('created_at', from.toISOString())
          .lt('created_at', to.toISOString())
          .in('status', ['completed', 'received', 'preparing', 'out_for_delivery', 'ready']),
        supabase
          .from('order_items')
          .select('id, order_id, menu_item_id, item_name, quantity, unit_price, total_price')
          .in('order_id', []) // Will be populated after orders fetch
      ]);

      if (ordersRes.error) throw ordersRes.error;
      const fetchedOrders = ordersRes.data || [];
      setOrders(fetchedOrders);

      // Fetch order items for these orders
      if (fetchedOrders.length > 0) {
        const orderIds = fetchedOrders.map((o: any) => o.id);
        const batchSize = 50;
        let allItems: any[] = [];
        for (let i = 0; i < orderIds.length; i += batchSize) {
          const batch = orderIds.slice(i, i + batchSize);
          const { data: items } = await supabase
            .from('order_items')
            .select('id, order_id, menu_item_id, item_name, quantity, unit_price, total_price')
            .in('order_id', batch);
          if (items) allItems = allItems.concat(items);
        }
        setOrderItems(allItems);
      } else {
        setOrderItems([]);
      }

      // Fetch comparison data
      const compRange = getComparisonRange(datePreset);
      if (compRange) {
        const { data: compOrders } = await supabase
          .from('orders')
          .select('id, total_amount, payment_method, order_type, is_manual_order, created_at')
          .eq('cafe_id', cafeId)
          .gte('created_at', compRange.from.toISOString())
          .lt('created_at', compRange.to.toISOString())
          .in('status', ['completed', 'received', 'preparing', 'out_for_delivery', 'ready']);
        setComparisonOrders(compOrders || []);
      }
    } catch (err: any) {
      toast({ title: 'Error loading reports', description: err.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  // ── Computed metrics ──
  const completedOrders = useMemo(() => orders.filter(o => o.status === 'completed'), [orders]);
  const allValidOrders = orders;

  const totalRevenue = useMemo(() => completedOrders.reduce((sum, o) => sum + (o.total_amount || 0), 0), [completedOrders]);
  const totalOrders = completedOrders.length;
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
  const totalDiscount = useMemo(() => completedOrders.reduce((sum, o) => sum + (o.discount_amount || 0), 0), [completedOrders]);

  // Comparison
  const prevRevenue = useMemo(() => comparisonOrders.filter(o => o.status === 'completed' || true).reduce((sum, o) => sum + (o.total_amount || 0), 0), [comparisonOrders]);
  const revenueChange = prevRevenue > 0 ? ((totalRevenue - prevRevenue) / prevRevenue) * 100 : 0;
  const prevOrderCount = comparisonOrders.length;
  const orderCountChange = prevOrderCount > 0 ? ((totalOrders - prevOrderCount) / prevOrderCount) * 100 : 0;

  // Payment method breakdown
  const paymentBreakdown = useMemo(() => {
    const breakdown: Record<string, { count: number; amount: number }> = {};
    completedOrders.forEach(o => {
      let method = o.payment_method || 'cod';
      if (method.startsWith('split:')) method = 'split';
      if (!breakdown[method]) breakdown[method] = { count: 0, amount: 0 };
      breakdown[method].count++;
      breakdown[method].amount += o.total_amount || 0;
    });
    return breakdown;
  }, [completedOrders]);

  // Order type breakdown
  const orderTypeBreakdown = useMemo(() => {
    const breakdown: Record<string, { count: number; amount: number }> = {};
    completedOrders.forEach(o => {
      const type = o.order_type || 'delivery';
      if (!breakdown[type]) breakdown[type] = { count: 0, amount: 0 };
      breakdown[type].count++;
      breakdown[type].amount += o.total_amount || 0;
    });
    return breakdown;
  }, [completedOrders]);

  // Manual vs Online
  const manualOrders = useMemo(() => completedOrders.filter(o => o.is_manual_order), [completedOrders]);
  const onlineOrders = useMemo(() => completedOrders.filter(o => !o.is_manual_order), [completedOrders]);

  // Hourly breakdown
  const hourlyData = useMemo(() => {
    const hours: Record<number, { count: number; amount: number }> = {};
    for (let h = 0; h < 24; h++) hours[h] = { count: 0, amount: 0 };
    completedOrders.forEach(o => {
      const hour = new Date(o.created_at).getHours();
      hours[hour].count++;
      hours[hour].amount += o.total_amount || 0;
    });
    return hours;
  }, [completedOrders]);

  const peakHour = useMemo(() => {
    let maxCount = 0;
    let peak = 0;
    Object.entries(hourlyData).forEach(([h, data]) => {
      if (data.count > maxCount) { maxCount = data.count; peak = Number(h); }
    });
    return peak;
  }, [hourlyData]);

  const maxHourlyCount = useMemo(() => Math.max(...Object.values(hourlyData).map(d => d.count), 1), [hourlyData]);

  // Top selling items
  const topItems = useMemo(() => {
    const completedOrderIds = new Set(completedOrders.map(o => o.id));
    const itemMap: Record<string, { name: string; qty: number; revenue: number }> = {};
    orderItems.filter(oi => completedOrderIds.has(oi.order_id)).forEach(oi => {
      const key = oi.item_name || oi.menu_item_id;
      if (!itemMap[key]) itemMap[key] = { name: oi.item_name || 'Unknown', qty: 0, revenue: 0 };
      itemMap[key].qty += oi.quantity || 0;
      itemMap[key].revenue += oi.total_price || 0;
    });
    return Object.values(itemMap).sort((a, b) => b.qty - a.qty).slice(0, 10);
  }, [orderItems, completedOrders]);

  // Pending orders
  const pendingOrders = useMemo(() => orders.filter(o => ['received', 'preparing', 'out_for_delivery', 'ready'].includes(o.status)), [orders]);
  const pendingRevenue = useMemo(() => pendingOrders.reduce((sum, o) => sum + (o.total_amount || 0), 0), [pendingOrders]);

  const paymentMethodLabel = (method: string) => {
    const labels: Record<string, string> = {
      cash: 'Cash', upi: 'UPI', card: 'Card', cod: 'COD',
      razorpay: 'Razorpay', phonepe: 'PhonePe', split: 'Split', online: 'Online'
    };
    return labels[method] || method;
  };

  const paymentMethodIcon = (method: string) => {
    if (method === 'cash' || method === 'cod') return <Banknote className="w-4 h-4" />;
    if (method === 'upi' || method === 'phonepe') return <Smartphone className="w-4 h-4" />;
    return <CreditCard className="w-4 h-4" />;
  };

  const orderTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      delivery: 'Delivery', takeaway: 'Takeaway', dine_in: 'Dine-In'
    };
    return labels[type] || type;
  };

  const formatHour = (h: number) => {
    if (h === 0) return '12 AM';
    if (h < 12) return `${h} AM`;
    if (h === 12) return '12 PM';
    return `${h - 12} PM`;
  };

  // Export as printable summary
  const handlePrint = () => {
    const { from, to } = getDateRange(datePreset);
    const dateStr = datePreset === 'today' ? 'Today' : datePreset === 'yesterday' ? 'Yesterday' : `${from.toLocaleDateString()} - ${new Date(to.getTime() - 86400000).toLocaleDateString()}`;

    let text = `=== DAILY SALES REPORT ===\n`;
    text += `Date: ${dateStr}\n`;
    text += `Generated: ${new Date().toLocaleString()}\n`;
    text += `${'='.repeat(30)}\n\n`;
    text += `SUMMARY\n`;
    text += `Total Revenue: ${formatCurrency(totalRevenue)}\n`;
    text += `Total Orders: ${totalOrders}\n`;
    text += `Avg Order Value: ${formatCurrency(avgOrderValue)}\n`;
    text += `Total Discounts: ${formatCurrency(totalDiscount)}\n`;
    text += `Pending Orders: ${pendingOrders.length} (${formatCurrency(pendingRevenue)})\n\n`;

    text += `PAYMENT BREAKDOWN\n`;
    Object.entries(paymentBreakdown).forEach(([method, data]) => {
      text += `  ${paymentMethodLabel(method)}: ${data.count} orders - ${formatCurrency(data.amount)}\n`;
    });

    text += `\nORDER TYPE BREAKDOWN\n`;
    Object.entries(orderTypeBreakdown).forEach(([type, data]) => {
      text += `  ${orderTypeLabel(type)}: ${data.count} orders - ${formatCurrency(data.amount)}\n`;
    });

    text += `\nMANUAL vs ONLINE\n`;
    text += `  Manual: ${manualOrders.length} orders - ${formatCurrency(manualOrders.reduce((s, o) => s + (o.total_amount || 0), 0))}\n`;
    text += `  Online: ${onlineOrders.length} orders - ${formatCurrency(onlineOrders.reduce((s, o) => s + (o.total_amount || 0), 0))}\n`;

    text += `\nTOP 10 ITEMS\n`;
    topItems.forEach((item, i) => {
      text += `  ${i + 1}. ${item.name} - ${item.qty} sold - ${formatCurrency(item.revenue)}\n`;
    });

    text += `\nPEAK HOUR: ${formatHour(peakHour)} (${hourlyData[peakHour]?.count || 0} orders)\n`;

    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-report-${datePreset}-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Report downloaded' });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Date Selector */}
      <div className="flex flex-wrap items-center gap-2">
        {(['today', 'yesterday', 'this_week', 'last_7', 'this_month'] as DatePreset[]).map((preset) => (
          <Button
            key={preset}
            variant={datePreset === preset ? 'default' : 'outline'}
            size="sm"
            onClick={() => setDatePreset(preset)}
            className="text-xs"
          >
            {preset === 'today' ? 'Today' : preset === 'yesterday' ? 'Yesterday' : preset === 'this_week' ? 'This Week' : preset === 'last_7' ? 'Last 7 Days' : 'This Month'}
          </Button>
        ))}
        <Button
          variant={datePreset === 'custom' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setDatePreset('custom')}
          className="text-xs"
        >
          <Calendar className="w-3 h-3 mr-1" />
          Custom
        </Button>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" size="sm" onClick={fetchData} className="text-xs">
            <RefreshCw className="w-3 h-3 mr-1" /> Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={handlePrint} className="text-xs">
            <Download className="w-3 h-3 mr-1" /> Export
          </Button>
        </div>
      </div>

      {datePreset === 'custom' && (
        <div className="flex gap-2 items-center">
          <input type="date" value={customFrom} onChange={e => setCustomFrom(e.target.value)} className="border rounded px-2 py-1 text-sm" />
          <span className="text-sm text-gray-500">to</span>
          <input type="date" value={customTo} onChange={e => setCustomTo(e.target.value)} className="border rounded px-2 py-1 text-sm" />
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-gray-500">Revenue</span>
              <IndianRupee className="w-4 h-4 text-green-500" />
            </div>
            <p className="text-xl font-bold">{formatCurrency(totalRevenue)}</p>
            {revenueChange !== 0 && (
              <div className={`flex items-center gap-1 text-xs mt-1 ${revenueChange > 0 ? 'text-green-600' : 'text-red-500'}`}>
                {revenueChange > 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                {Math.abs(revenueChange).toFixed(0)}% vs prev period
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-gray-500">Orders</span>
              <ShoppingBag className="w-4 h-4 text-blue-500" />
            </div>
            <p className="text-xl font-bold">{totalOrders}</p>
            {orderCountChange !== 0 && (
              <div className={`flex items-center gap-1 text-xs mt-1 ${orderCountChange > 0 ? 'text-green-600' : 'text-red-500'}`}>
                {orderCountChange > 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                {Math.abs(orderCountChange).toFixed(0)}% vs prev period
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-gray-500">Avg Order</span>
              <TrendingUp className="w-4 h-4 text-purple-500" />
            </div>
            <p className="text-xl font-bold">{formatCurrency(avgOrderValue)}</p>
            <p className="text-xs text-gray-400 mt-1">per completed order</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-gray-500">Pending</span>
              <Clock className="w-4 h-4 text-orange-500" />
            </div>
            <p className="text-xl font-bold">{pendingOrders.length}</p>
            <p className="text-xs text-gray-400 mt-1">{formatCurrency(pendingRevenue)} pending</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Payment Method Breakdown */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <CreditCard className="w-4 h-4" />
              Payment Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {Object.keys(paymentBreakdown).length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">No completed orders</p>
            ) : (
              Object.entries(paymentBreakdown)
                .sort((a, b) => b[1].amount - a[1].amount)
                .map(([method, data]) => (
                  <div key={method} className="flex items-center gap-3">
                    <div className="flex items-center gap-2 w-24 flex-shrink-0">
                      {paymentMethodIcon(method)}
                      <span className="text-sm font-medium">{paymentMethodLabel(method)}</span>
                    </div>
                    <div className="flex-1 h-2.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-green-500 rounded-full transition-all"
                        style={{ width: `${totalRevenue > 0 ? (data.amount / totalRevenue) * 100 : 0}%` }}
                      />
                    </div>
                    <div className="text-right flex-shrink-0 w-28">
                      <span className="text-sm font-semibold">{formatCurrency(data.amount)}</span>
                      <span className="text-xs text-gray-400 ml-1">({data.count})</span>
                    </div>
                  </div>
                ))
            )}
          </CardContent>
        </Card>

        {/* Order Type Breakdown */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <PieChart className="w-4 h-4" />
              Order Types
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {Object.keys(orderTypeBreakdown).length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">No completed orders</p>
            ) : (
              Object.entries(orderTypeBreakdown)
                .sort((a, b) => b[1].amount - a[1].amount)
                .map(([type, data]) => {
                  const colors: Record<string, string> = { delivery: 'bg-blue-500', takeaway: 'bg-orange-500', dine_in: 'bg-purple-500' };
                  return (
                    <div key={type} className="flex items-center gap-3">
                      <span className="text-sm font-medium w-24 flex-shrink-0">{orderTypeLabel(type)}</span>
                      <div className="flex-1 h-2.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${colors[type] || 'bg-gray-500'}`}
                          style={{ width: `${totalRevenue > 0 ? (data.amount / totalRevenue) * 100 : 0}%` }}
                        />
                      </div>
                      <div className="text-right flex-shrink-0 w-28">
                        <span className="text-sm font-semibold">{formatCurrency(data.amount)}</span>
                        <span className="text-xs text-gray-400 ml-1">({data.count})</span>
                      </div>
                    </div>
                  );
                })
            )}

            {/* Manual vs Online */}
            <div className="border-t pt-3 mt-3 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Manual Orders</span>
                <span className="font-medium">{manualOrders.length} orders &middot; {formatCurrency(manualOrders.reduce((s, o) => s + (o.total_amount || 0), 0))}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Online Orders</span>
                <span className="font-medium">{onlineOrders.length} orders &middot; {formatCurrency(onlineOrders.reduce((s, o) => s + (o.total_amount || 0), 0))}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Hourly Sales Chart */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <BarChart3 className="w-4 h-4" />
            Hourly Sales
            {totalOrders > 0 && (
              <Badge variant="outline" className="ml-2 text-xs">
                Peak: {formatHour(peakHour)} ({hourlyData[peakHour]?.count} orders)
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-[2px] h-32">
            {Array.from({ length: 24 }, (_, h) => {
              const data = hourlyData[h];
              const heightPct = maxHourlyCount > 0 ? (data.count / maxHourlyCount) * 100 : 0;
              const isActive = data.count > 0;
              const isPeak = h === peakHour && data.count > 0;
              return (
                <div key={h} className="flex-1 flex flex-col items-center gap-1 group relative">
                  <div
                    className={`w-full rounded-t transition-all cursor-pointer ${isPeak ? 'bg-orange-500' : isActive ? 'bg-blue-400' : 'bg-gray-100'}`}
                    style={{ height: `${Math.max(heightPct, 2)}%` }}
                    title={`${formatHour(h)}: ${data.count} orders, ${formatCurrency(data.amount)}`}
                  />
                  {h % 3 === 0 && (
                    <span className="text-[8px] text-gray-400">{h}</span>
                  )}
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-[9px] text-gray-400 mt-1 px-1">
            <span>12 AM</span>
            <span>6 AM</span>
            <span>12 PM</span>
            <span>6 PM</span>
            <span>11 PM</span>
          </div>
        </CardContent>
      </Card>

      {/* Top Selling Items */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            Top Selling Items
          </CardTitle>
        </CardHeader>
        <CardContent>
          {topItems.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">No items sold yet</p>
          ) : (
            <div className="space-y-2">
              {topItems.map((item, i) => (
                <div key={item.name} className="flex items-center gap-3">
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${i < 3 ? 'bg-orange-100 text-orange-600' : 'bg-gray-100 text-gray-500'}`}>
                    {i + 1}
                  </span>
                  <span className="text-sm flex-1 truncate">{item.name}</span>
                  <span className="text-xs text-gray-500">{item.qty} sold</span>
                  <span className="text-sm font-semibold w-20 text-right">{formatCurrency(item.revenue)}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Shift End Summary Button */}
      <Card className="border-orange-200 bg-orange-50">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-sm">Shift-End Summary</h3>
              <p className="text-xs text-gray-500 mt-0.5">
                {datePreset === 'today' ? 'Generate end-of-shift cash collection report' : 'Download report for selected period'}
              </p>
            </div>
            <Button size="sm" onClick={handlePrint} className="gap-1.5">
              <Download className="w-3.5 h-3.5" />
              Download Report
            </Button>
          </div>
          {datePreset === 'today' && Object.keys(paymentBreakdown).length > 0 && (
            <div className="mt-3 pt-3 border-t border-orange-200 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {Object.entries(paymentBreakdown).map(([method, data]) => (
                <div key={method} className="text-center">
                  <p className="text-xs text-gray-500">{paymentMethodLabel(method)}</p>
                  <p className="text-sm font-bold">{formatCurrency(data.amount)}</p>
                  <p className="text-[10px] text-gray-400">{data.count} orders</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default POSDailyReports;
