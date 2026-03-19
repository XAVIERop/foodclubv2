import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  IndianRupee,
  TrendingUp,
  TrendingDown,
  Package,
  Wallet,
  CalendarDays,
  Download,
  Loader2,
  CheckCircle,
  XCircle,
  Clock,
  Receipt,
  Building2,
  Truck,
  BarChart3,
  PieChart as PieChartIcon,
  ChevronDown,
  ChevronUp,
  Banknote,
  CreditCard,
  Smartphone,
  RefreshCw,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  Line,
} from 'recharts';

// ── Types ──────────────────────────────────────────────────────────

interface OrderRow {
  id: string;
  order_number: string;
  total_amount: number;
  original_total_amount: number | null;
  discount_amount: number | null;
  commission_amount: number | null;
  delivery_charge: number | null;
  payment_method: string;
  payment_status: string | null;
  status: string;
  order_type: string | null;
  created_at: string;
  completed_at: string | null;
  customer_name: string | null;
  points_earned: number | null;
  points_redeemed: number | null;
  delivery_distance_km: number | null;
  cafe_id: string;
}

interface CafeInfo {
  id: string;
  name: string;
  location_scope: string | null;
}

type DateRange = 'today' | 'yesterday' | 'this_week' | 'this_month' | 'last_month' | 'last_7_days' | 'last_30_days' | 'all_time' | 'custom';

const DATE_RANGE_LABELS: Record<DateRange, string> = {
  today: 'Today',
  yesterday: 'Yesterday',
  this_week: 'This Week',
  this_month: 'This Month',
  last_month: 'Last Month',
  last_7_days: 'Last 7 Days',
  last_30_days: 'Last 30 Days',
  all_time: 'All Time',
  custom: 'Custom Range',
};

const PIE_COLORS = ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

// ── Settlement tracking ─────────────────────────────────────────────
// All cafe settlements up to and including this date have been completed.
// Orders created on or before this date (end of day IST) are considered settled.
const LAST_SETTLEMENT_DATE = '2026-02-18'; // YYYY-MM-DD (IST end of day)

function isOrderSettled(orderCreatedAt: string): boolean {
  // Compare order date (IST) against settlement cutoff
  const orderDate = new Date(orderCreatedAt);
  // Settlement cutoff = end of LAST_SETTLEMENT_DATE in IST (UTC+5:30)
  // Feb 18 23:59:59 IST = Feb 18 18:29:59 UTC
  const cutoff = new Date(LAST_SETTLEMENT_DATE + 'T23:59:59+05:30');
  return orderDate <= cutoff;
}

function formatSettlementDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00+05:30');
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ── Helpers ────────────────────────────────────────────────────────

function getDateRange(range: DateRange, customFrom?: Date, customTo?: Date): { from: Date; to: Date } {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  switch (range) {
    case 'today':
      return { from: today, to: tomorrow };
    case 'yesterday': {
      const yest = new Date(today);
      yest.setDate(yest.getDate() - 1);
      return { from: yest, to: today };
    }
    case 'this_week': {
      const startOfWeek = new Date(today);
      startOfWeek.setDate(today.getDate() - today.getDay());
      return { from: startOfWeek, to: tomorrow };
    }
    case 'this_month': {
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      return { from: startOfMonth, to: tomorrow };
    }
    case 'last_month': {
      const startOfLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const endOfLastMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      return { from: startOfLastMonth, to: endOfLastMonth };
    }
    case 'last_7_days': {
      const sevenAgo = new Date(today);
      sevenAgo.setDate(sevenAgo.getDate() - 7);
      return { from: sevenAgo, to: tomorrow };
    }
    case 'last_30_days': {
      const thirtyAgo = new Date(today);
      thirtyAgo.setDate(thirtyAgo.getDate() - 30);
      return { from: thirtyAgo, to: tomorrow };
    }
    case 'custom': {
      if (customFrom && customTo) {
        const endOfCustomTo = new Date(customTo);
        endOfCustomTo.setDate(endOfCustomTo.getDate() + 1);
        return { from: customFrom, to: endOfCustomTo };
      }
      const thirtyAgo = new Date(today);
      thirtyAgo.setDate(thirtyAgo.getDate() - 30);
      return { from: thirtyAgo, to: tomorrow };
    }
    case 'all_time':
    default:
      return { from: new Date(2024, 0, 1), to: tomorrow };
  }
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatShortDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

// ── Component ──────────────────────────────────────────────────────

const SuperAdminEarnings = () => {
  const { toast } = useToast();

  const [cafes, setCafes] = useState<CafeInfo[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState<DateRange>('this_month');
  const [customFrom, setCustomFrom] = useState<string>('');
  const [customTo, setCustomTo] = useState<string>('');
  const [expandedCafe, setExpandedCafe] = useState<string | null>(null);

  // ── Fetch cafes ────────────────────────────────────────────────

  useEffect(() => {
    supabase
      .from('cafes')
      .select('id, name, location_scope')
      .eq('is_active', true)
      .order('name')
      .then(({ data }) => {
        if (data) setCafes(data);
      });
  }, []);

  // ── Fetch ALL orders across ALL cafes ──────────────────────────

  useEffect(() => {
    const fetchOrders = async () => {
      if (dateRange === 'custom' && (!customFrom || !customTo)) {
        setLoading(false);
        return;
      }

      setLoading(true);
      const fromDate = customFrom ? new Date(customFrom) : undefined;
      const toDate = customTo ? new Date(customTo) : undefined;
      const { from, to } = getDateRange(dateRange, fromDate, toDate);

      // Fetch all delivery orders across all cafes
      const { data, error } = await supabase
        .from('orders')
        .select(
          'id, order_number, total_amount, original_total_amount, discount_amount, commission_amount, delivery_charge, payment_method, payment_status, status, order_type, created_at, completed_at, customer_name, points_earned, points_redeemed, delivery_distance_km, cafe_id'
        )
        .gte('created_at', from.toISOString())
        .lt('created_at', to.toISOString())
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching orders:', error);
        toast({ title: 'Error', description: 'Failed to load platform earnings data', variant: 'destructive' });
      } else {
        setOrders(data || []);
      }
      setLoading(false);
    };

    fetchOrders();
  }, [dateRange, customFrom, customTo]);

  // ── Derived analytics ───────────────────────────────────────────

  const analytics = useMemo(() => {
    const cafeMap = new Map(cafes.map(c => [c.id, c]));
    
    const completed = orders.filter((o) => o.status === 'completed');
    const cancelled = orders.filter((o) => o.status === 'cancelled');
    const pending = orders.filter((o) => !['completed', 'cancelled'].includes(o.status));

    // ── Platform-wide GMV ─────────────────────────────────────────
    const gmv = completed.reduce((s, o) => s + (o.total_amount || 0), 0);
    const totalOrders = orders.length;
    const completedCount = completed.length;
    const cancelledCount = cancelled.length;
    const pendingCount = pending.length;
    const avgOrderValue = completedCount > 0 ? gmv / completedCount : 0;

    // ── Delivery orders only (exclude manual MO- orders) ──────────
    const deliveryCompleted = completed.filter(
      (o) => o.order_type === 'delivery' && !o.order_number?.startsWith('MO-')
    );

    // ── Per-cafe breakdown ────────────────────────────────────────
    const cafeBreakdown: Record<string, {
      name: string;
      location_scope: string | null;
      orderCount: number;
      gmv: number;
      itemTotal: number;
      pointsRedeemed: number;
      commission: number;
      gstOnCommission: number;
      deliveryCharges: number;
      cafeGets: number;
      // Settlement split
      settledCafeGets: number;
      settledCommission: number;
      settledGst: number;
      settledDelivery: number;
      settledOrders: number;
      unsettledCafeGets: number;
      unsettledCommission: number;
      unsettledGst: number;
      unsettledDelivery: number;
      unsettledOrders: number;
      orders: OrderRow[];
    }> = {};

    deliveryCompleted.forEach((o) => {
      const cafe = cafeMap.get(o.cafe_id);
      if (!cafe) return;

      if (!cafeBreakdown[o.cafe_id]) {
        cafeBreakdown[o.cafe_id] = {
          name: cafe.name,
          location_scope: cafe.location_scope,
          orderCount: 0,
          gmv: 0,
          itemTotal: 0,
          pointsRedeemed: 0,
          commission: 0,
          gstOnCommission: 0,
          deliveryCharges: 0,
          cafeGets: 0,
          settledCafeGets: 0,
          settledCommission: 0,
          settledGst: 0,
          settledDelivery: 0,
          settledOrders: 0,
          unsettledCafeGets: 0,
          unsettledCommission: 0,
          unsettledGst: 0,
          unsettledDelivery: 0,
          unsettledOrders: 0,
          orders: [],
        };
      }

      const entry = cafeBreakdown[o.cafe_id];
      const original = o.original_total_amount || o.total_amount || 0;
      const discount = o.discount_amount || 0;
      const points = o.points_redeemed || 0;
      const itemTotal = original - discount;
      const isOffCampus = cafe.location_scope === 'off_campus';

      // Commission = 10% of (item total - points redeemed) for off-campus cafes
      const commissionBase = Math.max(0, itemTotal - points);
      const commission = isOffCampus ? Math.round(commissionBase * 0.1 * 100) / 100 : 0;
      const gstOnCommission = isOffCampus ? Math.round(commission * 0.18 * 100) / 100 : 0;

      // Delivery charge from the order, or estimate
      const deliveryCharge = isOffCampus ? (o.delivery_charge || 25) : 0;

      const cafeGetAmount = itemTotal - points - commission;
      const settled = isOrderSettled(o.created_at);

      entry.orderCount++;
      entry.gmv += o.total_amount || 0;
      entry.itemTotal += itemTotal;
      entry.pointsRedeemed += points;
      entry.commission += commission;
      entry.gstOnCommission += gstOnCommission;
      entry.deliveryCharges += deliveryCharge;
      entry.cafeGets += cafeGetAmount;

      if (settled) {
        entry.settledCafeGets += cafeGetAmount;
        entry.settledCommission += commission;
        entry.settledGst += gstOnCommission;
        entry.settledDelivery += deliveryCharge;
        entry.settledOrders++;
      } else {
        entry.unsettledCafeGets += cafeGetAmount;
        entry.unsettledCommission += commission;
        entry.unsettledGst += gstOnCommission;
        entry.unsettledDelivery += deliveryCharge;
        entry.unsettledOrders++;
      }

      entry.orders.push(o);
    });

    // ── Platform totals ───────────────────────────────────────────
    const totalCommission = Object.values(cafeBreakdown).reduce((s, c) => s + c.commission, 0);
    const totalGstOnCommission = Object.values(cafeBreakdown).reduce((s, c) => s + c.gstOnCommission, 0);
    const totalDeliveryCharges = Object.values(cafeBreakdown).reduce((s, c) => s + c.deliveryCharges, 0);
    const totalPlatformRevenue = totalCommission + totalDeliveryCharges; // Excluding GST (pass-through)
    const totalOwedToCafes = Object.values(cafeBreakdown).reduce((s, c) => s + c.cafeGets, 0);
    const totalPointsRedeemed = Object.values(cafeBreakdown).reduce((s, c) => s + c.pointsRedeemed, 0);
    const totalDiscount = completed.reduce((s, o) => s + (o.discount_amount || 0), 0);

    // ── Settlement totals ─────────────────────────────────────────
    const totalSettledCafeGets = Object.values(cafeBreakdown).reduce((s, c) => s + c.settledCafeGets, 0);
    const totalUnsettledCafeGets = Object.values(cafeBreakdown).reduce((s, c) => s + c.unsettledCafeGets, 0);
    const totalSettledCommission = Object.values(cafeBreakdown).reduce((s, c) => s + c.settledCommission, 0);
    const totalUnsettledCommission = Object.values(cafeBreakdown).reduce((s, c) => s + c.unsettledCommission, 0);
    const totalSettledDelivery = Object.values(cafeBreakdown).reduce((s, c) => s + c.settledDelivery, 0);
    const totalUnsettledDelivery = Object.values(cafeBreakdown).reduce((s, c) => s + c.unsettledDelivery, 0);
    const totalSettledOrders = Object.values(cafeBreakdown).reduce((s, c) => s + c.settledOrders, 0);
    const totalUnsettledOrders = Object.values(cafeBreakdown).reduce((s, c) => s + c.unsettledOrders, 0);

    // Sort cafes by commission (highest first)
    const cafeBreakdownSorted = Object.entries(cafeBreakdown)
      .sort(([, a], [, b]) => b.commission - a.commission);

    // ── Payment method breakdown ──────────────────────────────────
    const paymentBreakdown: Record<string, { count: number; amount: number }> = {};
    completed.forEach((o) => {
      const method = (o.payment_method || 'unknown').toLowerCase();
      if (!paymentBreakdown[method]) paymentBreakdown[method] = { count: 0, amount: 0 };
      paymentBreakdown[method].count++;
      paymentBreakdown[method].amount += o.total_amount || 0;
    });

    // ── Order type breakdown ──────────────────────────────────────
    const typeBreakdown: Record<string, { count: number; amount: number }> = {};
    completed.forEach((o) => {
      const type = o.order_type || 'delivery';
      if (!typeBreakdown[type]) typeBreakdown[type] = { count: 0, amount: 0 };
      typeBreakdown[type].count++;
      typeBreakdown[type].amount += o.total_amount || 0;
    });

    // ── Revenue by day ────────────────────────────────────────────
    const revenueByDay: Record<string, { date: string; gmv: number; commission: number; deliveryCharges: number; orders: number }> = {};
    deliveryCompleted.forEach((o) => {
      const day = new Date(o.created_at).toISOString().split('T')[0];
      const cafe = cafeMap.get(o.cafe_id);
      const isOffCampus = cafe?.location_scope === 'off_campus';
      const original = o.original_total_amount || o.total_amount || 0;
      const discount = o.discount_amount || 0;
      const points = o.points_redeemed || 0;
      const commissionBase = Math.max(0, (original - discount) - points);
      const commission = isOffCampus ? Math.round(commissionBase * 0.1 * 100) / 100 : 0;
      const deliveryCharge = isOffCampus ? (o.delivery_charge || 25) : 0;

      if (!revenueByDay[day]) revenueByDay[day] = { date: day, gmv: 0, commission: 0, deliveryCharges: 0, orders: 0 };
      revenueByDay[day].gmv += o.total_amount || 0;
      revenueByDay[day].commission += commission;
      revenueByDay[day].deliveryCharges += deliveryCharge;
      revenueByDay[day].orders++;
    });
    const revenueChartData = Object.values(revenueByDay).sort((a, b) => a.date.localeCompare(b.date));

    // ── Hourly distribution (today/yesterday) ─────────────────────
    const hourlyDistribution: { hour: string; orders: number; gmv: number }[] = [];
    if (['today', 'yesterday'].includes(dateRange)) {
      const hourMap: Record<number, { orders: number; gmv: number }> = {};
      completed.forEach((o) => {
        const hour = new Date(o.created_at).getHours();
        if (!hourMap[hour]) hourMap[hour] = { orders: 0, gmv: 0 };
        hourMap[hour].orders++;
        hourMap[hour].gmv += o.total_amount || 0;
      });
      for (let h = 8; h <= 23; h++) {
        hourlyDistribution.push({
          hour: `${h}:00`,
          orders: hourMap[h]?.orders || 0,
          gmv: hourMap[h]?.gmv || 0,
        });
      }
    }

    return {
      gmv,
      totalOrders,
      completedCount,
      cancelledCount,
      pendingCount,
      avgOrderValue,
      totalCommission,
      totalGstOnCommission,
      totalDeliveryCharges,
      totalPlatformRevenue,
      totalOwedToCafes,
      totalPointsRedeemed,
      totalDiscount,
      cafeBreakdownSorted,
      paymentBreakdown,
      typeBreakdown,
      revenueChartData,
      hourlyDistribution,
      deliveryOrderCount: deliveryCompleted.length,
      // Settlement
      totalSettledCafeGets,
      totalUnsettledCafeGets,
      totalSettledCommission,
      totalUnsettledCommission,
      totalSettledDelivery,
      totalUnsettledDelivery,
      totalSettledOrders,
      totalUnsettledOrders,
    };
  }, [orders, cafes, dateRange]);

  // ── Payment method labels ───────────────────────────────────────

  const paymentLabel = (key: string) => {
    const labels: Record<string, string> = {
      cod: 'Cash on Delivery',
      cash: 'Cash',
      razorpay: 'Razorpay (UPI/Card)',
      phonepe: 'PhonePe',
      online: 'Online',
    };
    return labels[key] || key.charAt(0).toUpperCase() + key.slice(1);
  };

  const paymentIcon = (key: string) => {
    switch (key) {
      case 'razorpay':
      case 'phonepe':
      case 'online':
        return <Smartphone className="w-4 h-4" />;
      case 'cash':
      case 'cod':
        return <Banknote className="w-4 h-4" />;
      default:
        return <CreditCard className="w-4 h-4" />;
    }
  };

  const orderTypeLabel = (key: string) => {
    const labels: Record<string, string> = {
      delivery: 'Delivery',
      takeaway: 'Takeaway',
      dine_in: 'Dine-In',
      table_order: 'Table Order',
    };
    return labels[key] || key.charAt(0).toUpperCase() + key.slice(1).replace('_', ' ');
  };

  // ── CSV Export ──────────────────────────────────────────────────

  const exportCSV = () => {
    if (analytics.cafeBreakdownSorted.length === 0) return;

    const header = ['Cafe', 'Location', 'Orders', 'GMV', 'Item Total', 'Points Redeemed', 'Commission (10%)', 'GST on Commission (18%)', 'Delivery Charges', 'Total Owed', 'Settled', 'Pending'];
    const rows = analytics.cafeBreakdownSorted.map(([, c]) => [
      c.name,
      c.location_scope === 'off_campus' ? 'Off Campus' : 'GHS',
      c.orderCount,
      c.gmv.toFixed(2),
      c.itemTotal.toFixed(2),
      c.pointsRedeemed.toFixed(2),
      c.commission.toFixed(2),
      c.gstOnCommission.toFixed(2),
      c.deliveryCharges.toFixed(2),
      c.cafeGets.toFixed(2),
      c.settledCafeGets.toFixed(2),
      c.unsettledCafeGets.toFixed(2),
    ]);

    // Add totals row
    rows.push([
      'TOTAL',
      '',
      analytics.deliveryOrderCount.toString(),
      analytics.gmv.toFixed(2),
      '',
      analytics.totalPointsRedeemed.toFixed(2),
      analytics.totalCommission.toFixed(2),
      analytics.totalGstOnCommission.toFixed(2),
      analytics.totalDeliveryCharges.toFixed(2),
      analytics.totalOwedToCafes.toFixed(2),
      analytics.totalSettledCafeGets.toFixed(2),
      analytics.totalUnsettledCafeGets.toFixed(2),
    ]);

    const csvContent = [header, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `platform_earnings_${dateRange}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    toast({ title: 'Exported!', description: `Platform earnings exported to CSV` });
  };

  // ── Render ──────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Header with Date Range */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Platform Earnings</h2>
          <p className="text-sm text-muted-foreground">Plattr Technologies LLP — Food Club Revenue</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Select value={dateRange} onValueChange={(v) => setDateRange(v as DateRange)}>
            <SelectTrigger className="w-[180px]">
              <CalendarDays className="w-4 h-4 mr-2 text-muted-foreground" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(DATE_RANGE_LABELS).map(([key, label]) => (
                <SelectItem key={key} value={key}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {dateRange === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                max={customTo || undefined}
                className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
              />
              <span className="text-sm text-muted-foreground">to</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                min={customFrom || undefined}
                max={new Date().toISOString().split('T')[0]}
                className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
          )}

          <Button variant="outline" size="sm" onClick={exportCSV} disabled={orders.length === 0}>
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-32">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <span className="ml-3 text-muted-foreground">Loading platform earnings...</span>
        </div>
      ) : (
        <>
          {/* ── Food Club Revenue Cards ─────────────────────────── */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* Platform Commission */}
            <Card className="border-l-4 border-l-green-500">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs sm:text-sm text-muted-foreground font-medium">Commission Earned</p>
                  <div className="p-1.5 bg-green-100 rounded-lg">
                    <IndianRupee className="w-4 h-4 text-green-600" />
                  </div>
                </div>
                <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">
                  {formatCurrency(analytics.totalCommission)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  10% on off-campus orders
                </p>
              </CardContent>
            </Card>

            {/* Delivery Charges */}
            <Card className="border-l-4 border-l-blue-500">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs sm:text-sm text-muted-foreground font-medium">Delivery Charges</p>
                  <div className="p-1.5 bg-blue-100 rounded-lg">
                    <Truck className="w-4 h-4 text-blue-600" />
                  </div>
                </div>
                <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">
                  {formatCurrency(analytics.totalDeliveryCharges)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  B2C from customers
                </p>
              </CardContent>
            </Card>

            {/* Total Platform Revenue */}
            <Card className="border-l-4 border-l-emerald-500 bg-emerald-50/30">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs sm:text-sm text-muted-foreground font-medium">Platform Revenue</p>
                  <div className="p-1.5 bg-emerald-100 rounded-lg">
                    <Wallet className="w-4 h-4 text-emerald-600" />
                  </div>
                </div>
                <p className="text-xl sm:text-2xl font-bold text-emerald-700 mt-1">
                  {formatCurrency(analytics.totalPlatformRevenue)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Commission + Delivery
                </p>
              </CardContent>
            </Card>

            {/* GST on Commission */}
            <Card className="border-l-4 border-l-amber-500">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs sm:text-sm text-muted-foreground font-medium">GST on Commission</p>
                  <div className="p-1.5 bg-amber-100 rounded-lg">
                    <Receipt className="w-4 h-4 text-amber-600" />
                  </div>
                </div>
                <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">
                  {formatCurrency(analytics.totalGstOnCommission)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  18% on commission (pass-through)
                </p>
              </CardContent>
            </Card>
          </div>

          {/* ── Settlement Status Banner ───────────────────────── */}
          <Card className="border border-emerald-200 bg-gradient-to-r from-emerald-50/60 to-green-50/40">
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-100 rounded-full">
                    <CheckCircle className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">
                      All settlements completed till {formatSettlementDate(LAST_SETTLEMENT_DATE)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {analytics.totalSettledOrders} orders settled • {analytics.totalUnsettledOrders} orders pending
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground">Settled</p>
                    <p className="font-bold text-emerald-700">{formatCurrency(analytics.totalSettledCafeGets)}</p>
                  </div>
                  <div className="w-px h-8 bg-gray-200" />
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground">Pending</p>
                    <p className="font-bold text-red-600">{formatCurrency(analytics.totalUnsettledCafeGets)}</p>
                  </div>
                  <div className="w-px h-8 bg-gray-200" />
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground">Total Owed</p>
                    <p className="font-bold text-gray-900">{formatCurrency(analytics.totalOwedToCafes)}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* ── Platform-wide Metrics ──────────────────────────── */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* GMV */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs sm:text-sm text-muted-foreground font-medium">GMV (All Orders)</p>
                  <div className="p-1.5 bg-gray-100 rounded-lg">
                    <TrendingUp className="w-4 h-4 text-gray-600" />
                  </div>
                </div>
                <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">
                  {formatCurrency(analytics.gmv)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {analytics.completedCount} completed
                </p>
              </CardContent>
            </Card>

            {/* Avg Order Value */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs sm:text-sm text-muted-foreground font-medium">Avg. Order Value</p>
                  <div className="p-1.5 bg-purple-100 rounded-lg">
                    <BarChart3 className="w-4 h-4 text-purple-600" />
                  </div>
                </div>
                <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">
                  {formatCurrency(analytics.avgOrderValue)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">per completed order</p>
              </CardContent>
            </Card>

            {/* Pending Settlement */}
            <Card className={analytics.totalUnsettledCafeGets > 0 ? 'border-l-4 border-l-red-400' : ''}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs sm:text-sm text-muted-foreground font-medium">Pending Settlement</p>
                  <div className="p-1.5 bg-red-100 rounded-lg">
                    <Building2 className="w-4 h-4 text-red-600" />
                  </div>
                </div>
                <p className="text-xl sm:text-2xl font-bold text-red-600 mt-1">
                  {formatCurrency(analytics.totalUnsettledCafeGets)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  after {formatSettlementDate(LAST_SETTLEMENT_DATE)}
                </p>
              </CardContent>
            </Card>

            {/* Total Orders */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs sm:text-sm text-muted-foreground font-medium">Total Orders</p>
                  <div className="p-1.5 bg-orange-100 rounded-lg">
                    <Package className="w-4 h-4 text-orange-600" />
                  </div>
                </div>
                <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">{analytics.totalOrders}</p>
                <div className="flex items-center gap-2 mt-1 text-xs">
                  <span className="text-green-600 flex items-center gap-0.5">
                    <CheckCircle className="w-3 h-3" /> {analytics.completedCount}
                  </span>
                  <span className="text-yellow-600 flex items-center gap-0.5">
                    <Clock className="w-3 h-3" /> {analytics.pendingCount}
                  </span>
                  <span className="text-red-500 flex items-center gap-0.5">
                    <XCircle className="w-3 h-3" /> {analytics.cancelledCount}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* ── Discounts / Points ──────────────────────────────── */}
          {(analytics.totalDiscount > 0 || analytics.totalPointsRedeemed > 0) && (
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {analytics.totalDiscount > 0 && (
                <Card>
                  <CardContent className="p-4 flex items-center gap-3">
                    <div className="p-2 bg-amber-100 rounded-lg">
                      <TrendingDown className="w-5 h-5 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Total Discounts Given</p>
                      <p className="text-lg font-semibold text-amber-700">{formatCurrency(analytics.totalDiscount)}</p>
                    </div>
                  </CardContent>
                </Card>
              )}
              {analytics.totalPointsRedeemed > 0 && (
                <Card>
                  <CardContent className="p-4 flex items-center gap-3">
                    <div className="p-2 bg-violet-100 rounded-lg">
                      <Wallet className="w-5 h-5 text-violet-600" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Points Redeemed</p>
                      <p className="text-lg font-semibold text-violet-700">
                        {analytics.totalPointsRedeemed} pts ({formatCurrency(analytics.totalPointsRedeemed)})
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* ── Per-Cafe Settlement Breakdown ──────────────────── */}
          {analytics.cafeBreakdownSorted.length > 0 && (
            <Card className="border-2 border-blue-100">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-blue-600" />
                  Per-Cafe Settlement Breakdown
                </CardTitle>
                <CardDescription>
                  Delivery orders for {DATE_RANGE_LABELS[dateRange].toLowerCase()} — {analytics.deliveryOrderCount} delivery orders across {analytics.cafeBreakdownSorted.length} cafes
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-gray-50/50">
                        <th className="text-left p-3 font-medium text-muted-foreground">Cafe</th>
                        <th className="text-center p-3 font-medium text-muted-foreground">Location</th>
                        <th className="text-center p-3 font-medium text-muted-foreground">Orders</th>
                        <th className="text-right p-3 font-medium text-muted-foreground">GMV</th>
                        <th className="text-right p-3 font-medium text-muted-foreground hidden sm:table-cell">Commission</th>
                        <th className="text-right p-3 font-medium text-muted-foreground hidden sm:table-cell">Delivery</th>
                        <th className="text-right p-3 font-medium text-muted-foreground hidden md:table-cell">Settled</th>
                        <th className="text-right p-3 font-medium text-muted-foreground">Pending</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.cafeBreakdownSorted.map(([cafeId, c]) => (
                        <>
                          <tr
                            key={cafeId}
                            className="border-b last:border-0 hover:bg-gray-50/50 cursor-pointer"
                            onClick={() => setExpandedCafe(expandedCafe === cafeId ? null : cafeId)}
                          >
                            <td className="p-3 font-medium">
                              <div className="flex items-center gap-2">
                                {expandedCafe === cafeId ? (
                                  <ChevronUp className="w-3.5 h-3.5 text-blue-500" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5 text-blue-500" />
                                )}
                                {c.name}
                              </div>
                            </td>
                            <td className="p-3 text-center">
                              <Badge
                                variant="outline"
                                className={
                                  c.location_scope === 'off_campus'
                                    ? 'bg-blue-50 text-blue-700 border-blue-200 text-xs'
                                    : 'bg-green-50 text-green-700 border-green-200 text-xs'
                                }
                              >
                                {c.location_scope === 'off_campus' ? 'Off Campus' : 'GHS'}
                              </Badge>
                            </td>
                            <td className="p-3 text-center font-medium">{c.orderCount}</td>
                            <td className="p-3 text-right font-medium">{formatCurrency(c.gmv)}</td>
                            <td className="p-3 text-right font-medium text-green-600 hidden sm:table-cell">
                              {c.commission > 0 ? formatCurrency(c.commission) : '—'}
                            </td>
                            <td className="p-3 text-right font-medium text-blue-600 hidden sm:table-cell">
                              {c.deliveryCharges > 0 ? formatCurrency(c.deliveryCharges) : '—'}
                            </td>
                            <td className="p-3 text-right hidden md:table-cell">
                              <span className="font-medium text-emerald-600">
                                {c.settledCafeGets > 0 ? formatCurrency(c.settledCafeGets) : '—'}
                              </span>
                            </td>
                            <td className="p-3 text-right">
                              {c.unsettledCafeGets > 0 ? (
                                <span className="font-bold text-red-600">{formatCurrency(c.unsettledCafeGets)}</span>
                              ) : (
                                <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]">
                                  All Settled
                                </Badge>
                              )}
                            </td>
                          </tr>
                          {expandedCafe === cafeId && (
                            <tr key={`${cafeId}-detail`}>
                              <td colSpan={8} className="p-0">
                                <div className="bg-blue-50/30 p-4 border-b">
                                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                                    <div>
                                      <p className="text-xs text-muted-foreground">Item Total</p>
                                      <p className="font-semibold">{formatCurrency(c.itemTotal)}</p>
                                    </div>
                                    <div>
                                      <p className="text-xs text-muted-foreground">Points Redeemed</p>
                                      <p className="font-semibold text-red-600">
                                        {c.pointsRedeemed > 0 ? `-${formatCurrency(c.pointsRedeemed)}` : '—'}
                                      </p>
                                    </div>
                                    <div>
                                      <p className="text-xs text-muted-foreground">Commission (10%)</p>
                                      <p className="font-semibold text-green-600">
                                        {c.commission > 0 ? formatCurrency(c.commission) : '—'}
                                      </p>
                                    </div>
                                    <div>
                                      <p className="text-xs text-muted-foreground">GST on Commission (18%)</p>
                                      <p className="font-semibold text-amber-600">
                                        {c.gstOnCommission > 0 ? formatCurrency(c.gstOnCommission) : '—'}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="mt-3 space-y-2">
                                    <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                                      <div className="flex items-center justify-between">
                                        <p className="text-sm font-medium text-emerald-800">
                                          Total Owed = Item Total − Points − Commission
                                        </p>
                                        <p className="text-lg font-bold text-emerald-700">
                                          {formatCurrency(Math.max(0, c.cafeGets))}
                                        </p>
                                      </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                      <div className="p-2.5 bg-green-50 rounded-lg border border-green-200">
                                        <div className="flex items-center justify-between">
                                          <span className="text-xs font-medium text-green-800 flex items-center gap-1">
                                            <CheckCircle className="w-3 h-3" /> Settled ({c.settledOrders} orders)
                                          </span>
                                          <span className="font-semibold text-green-700 text-sm">
                                            {formatCurrency(c.settledCafeGets)}
                                          </span>
                                        </div>
                                      </div>
                                      <div className={`p-2.5 rounded-lg border ${c.unsettledCafeGets > 0 ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-200'}`}>
                                        <div className="flex items-center justify-between">
                                          <span className={`text-xs font-medium flex items-center gap-1 ${c.unsettledCafeGets > 0 ? 'text-red-800' : 'text-gray-500'}`}>
                                            <Clock className="w-3 h-3" /> Pending ({c.unsettledOrders} orders)
                                          </span>
                                          <span className={`font-semibold text-sm ${c.unsettledCafeGets > 0 ? 'text-red-700' : 'text-gray-500'}`}>
                                            {formatCurrency(c.unsettledCafeGets)}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </>
                      ))}
                    </tbody>
                    {/* Totals row */}
                    <tfoot>
                      <tr className="border-t-2 bg-gray-50 font-bold">
                        <td className="p-3">TOTAL</td>
                        <td className="p-3 text-center">{analytics.cafeBreakdownSorted.length} cafes</td>
                        <td className="p-3 text-center">{analytics.deliveryOrderCount}</td>
                        <td className="p-3 text-right">{formatCurrency(analytics.gmv)}</td>
                        <td className="p-3 text-right text-green-600 hidden sm:table-cell">{formatCurrency(analytics.totalCommission)}</td>
                        <td className="p-3 text-right text-blue-600 hidden sm:table-cell">{formatCurrency(analytics.totalDeliveryCharges)}</td>
                        <td className="p-3 text-right text-emerald-600 hidden md:table-cell">{formatCurrency(analytics.totalSettledCafeGets)}</td>
                        <td className="p-3 text-right text-red-600">{formatCurrency(analytics.totalUnsettledCafeGets)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* ── Charts ──────────────────────────────────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Revenue Chart (2 cols) */}
            <Card className="lg:col-span-2">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <BarChart3 className="w-4 h-4" />
                  {['today', 'yesterday'].includes(dateRange) ? 'Hourly Orders' : 'Daily Platform Revenue'}
                </CardTitle>
                <CardDescription>{DATE_RANGE_LABELS[dateRange]}</CardDescription>
              </CardHeader>
              <CardContent>
                {((['today', 'yesterday'].includes(dateRange)
                  ? analytics.hourlyDistribution
                  : analytics.revenueChartData
                ).length === 0) ? (
                  <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">
                    No data for this period
                  </div>
                ) : ['today', 'yesterday'].includes(dateRange) ? (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={analytics.hourlyDistribution}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="hour" fontSize={11} tick={{ fill: '#888' }} />
                      <YAxis fontSize={11} tick={{ fill: '#888' }} tickFormatter={(v) => `₹${v}`} />
                      <Tooltip
                        formatter={(value: number) => [formatCurrency(value), 'GMV']}
                        labelFormatter={(label) => `${label}`}
                      />
                      <Bar dataKey="gmv" fill="#22c55e" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <ResponsiveContainer width="100%" height={260}>
                    <AreaChart data={analytics.revenueChartData}>
                      <defs>
                        <linearGradient id="commGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis
                        dataKey="date"
                        fontSize={11}
                        tick={{ fill: '#888' }}
                        tickFormatter={formatShortDate}
                      />
                      <YAxis fontSize={11} tick={{ fill: '#888' }} tickFormatter={(v) => `₹${v}`} />
                      <Tooltip
                        formatter={(value: number, name: string) => [
                          formatCurrency(value),
                          name === 'commission' ? 'Commission' : name === 'deliveryCharges' ? 'Delivery' : 'GMV',
                        ]}
                        labelFormatter={(label) => formatShortDate(label)}
                      />
                      <Area
                        type="monotone"
                        dataKey="commission"
                        stroke="#22c55e"
                        fill="url(#commGrad)"
                        strokeWidth={2}
                        name="commission"
                      />
                      <Line
                        type="monotone"
                        dataKey="deliveryCharges"
                        stroke="#3b82f6"
                        strokeWidth={1.5}
                        dot={false}
                        name="deliveryCharges"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Payment Method Pie */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <PieChartIcon className="w-4 h-4" />
                  Payment Methods
                </CardTitle>
              </CardHeader>
              <CardContent>
                {Object.keys(analytics.paymentBreakdown).length === 0 ? (
                  <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">
                    No data
                  </div>
                ) : (
                  <>
                    <ResponsiveContainer width="100%" height={180}>
                      <PieChart>
                        <Pie
                          data={Object.entries(analytics.paymentBreakdown).map(([key, val]) => ({
                            name: paymentLabel(key),
                            value: val.amount,
                          }))}
                          cx="50%"
                          cy="50%"
                          innerRadius={40}
                          outerRadius={70}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {Object.keys(analytics.paymentBreakdown).map((_, i) => (
                            <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value: number) => formatCurrency(value)} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="space-y-2 mt-2">
                      {Object.entries(analytics.paymentBreakdown).map(([key, val], i) => (
                        <div key={key} className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                            />
                            <span className="flex items-center gap-1">
                              {paymentIcon(key)}
                              {paymentLabel(key)}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="font-medium">{formatCurrency(val.amount)}</span>
                            <span className="text-muted-foreground ml-1">({val.count})</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {/* ── Order Type Breakdown ─────────────────────────────── */}
          {Object.keys(analytics.typeBreakdown).length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Order Types</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {Object.entries(analytics.typeBreakdown).map(([key, val]) => (
                    <div
                      key={key}
                      className="p-3 bg-gray-50 rounded-lg border border-gray-100 text-center"
                    >
                      <p className="text-xs text-muted-foreground font-medium">{orderTypeLabel(key)}</p>
                      <p className="text-lg font-bold mt-1">{val.count}</p>
                      <p className="text-xs text-green-600 font-medium">{formatCurrency(val.amount)}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* ── Revenue Summary Card ────────────────────────────── */}
          <Card className="border-2 border-emerald-200 bg-emerald-50/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Wallet className="w-4 h-4 text-emerald-600" />
                Revenue Summary — {DATE_RANGE_LABELS[dateRange]}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Platform Commission (10% on off-campus)</span>
                  <span className="font-semibold text-green-600">{formatCurrency(analytics.totalCommission)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">GST on Commission (18%)</span>
                  <span className="font-semibold text-amber-600">{formatCurrency(analytics.totalGstOnCommission)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Delivery Charges (B2C)</span>
                  <span className="font-semibold text-blue-600">{formatCurrency(analytics.totalDeliveryCharges)}</span>
                </div>
                <div className="border-t pt-3 flex justify-between">
                  <span className="font-bold text-gray-900">Total Food Club Revenue</span>
                  <span className="font-bold text-xl text-emerald-700">{formatCurrency(analytics.totalPlatformRevenue)}</span>
                </div>
                <div className="text-xs text-muted-foreground">
                  GST ({formatCurrency(analytics.totalGstOnCommission)}) is collected from cafes and remitted to govt — not Food Club's revenue.
                </div>
                {/* Settlement summary */}
                <div className="border-t pt-3 space-y-2">
                  <p className="text-xs font-semibold text-gray-700 uppercase tracking-wide">Cafe Settlement Status</p>
                  <div className="flex justify-between">
                    <span className="text-gray-600 flex items-center gap-1.5">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                      Settled (till {formatSettlementDate(LAST_SETTLEMENT_DATE)})
                    </span>
                    <span className="font-semibold text-emerald-600">{formatCurrency(analytics.totalSettledCafeGets)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-red-400" />
                      Pending Settlement
                    </span>
                    <span className="font-semibold text-red-600">{formatCurrency(analytics.totalUnsettledCafeGets)}</span>
                  </div>
                  <div className="flex justify-between pt-1">
                    <span className="font-medium text-gray-800">Total Owed to Cafes</span>
                    <span className="font-bold text-gray-900">{formatCurrency(analytics.totalOwedToCafes)}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

export default SuperAdminEarnings;

