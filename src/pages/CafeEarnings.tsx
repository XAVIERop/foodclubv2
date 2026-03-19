import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  IndianRupee,
  TrendingUp,
  TrendingDown,
  Package,
  Wallet,
  CalendarDays,
  ArrowLeft,
  Download,
  CreditCard,
  Banknote,
  Smartphone,
  ChevronDown,
  ChevronUp,
  BarChart3,
  PieChart as PieChartIcon,
  Loader2,
  XCircle,
  CheckCircle,
  Clock,
  Receipt,
  ArrowRightLeft,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import Header from '../components/Header';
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
  Legend,
  LineChart,
  Line,
  Area,
  AreaChart,
} from 'recharts';

// ── Types ──────────────────────────────────────────────────────────

interface OrderRow {
  id: string;
  order_number: string;
  total_amount: number;
  original_total_amount: number | null;
  discount_amount: number | null;
  commission_amount: number | null;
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
}

interface CafeInfo {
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
      startOfWeek.setDate(today.getDate() - today.getDay()); // Sunday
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
        endOfCustomTo.setDate(endOfCustomTo.getDate() + 1); // Include the end date fully
        return { from: customFrom, to: endOfCustomTo };
      }
      // Fallback to last 30 days if custom dates not set yet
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

const CafeEarnings = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { toast } = useToast();

  const [cafeId, setCafeId] = useState<string | null>(null);
  const [cafeName, setCafeName] = useState<string>('');
  const [cafeInfo, setCafeInfo] = useState<CafeInfo | null>(null);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState<DateRange>('this_month');
  const [customFrom, setCustomFrom] = useState<string>('');
  const [customTo, setCustomTo] = useState<string>('');
  const [showItemBreakdown, setShowItemBreakdown] = useState(false);

  // ── Resolve cafe ID ─────────────────────────────────────────────

  useEffect(() => {
    if (!user || !profile) return;

    const resolve = async () => {
      if (profile.user_type === 'cafe_owner' && profile.cafe_id) {
        setCafeId(profile.cafe_id);
      } else if (profile.user_type === 'cafe_staff') {
        const { data } = await supabase
          .from('cafe_staff')
          .select('cafe_id')
          .eq('user_id', user.id)
          .limit(1)
          .single();
        if (data) setCafeId(data.cafe_id);
      } else if (profile.user_type === 'super_admin') {
        // Super admins can see all cafes – show first one or require selection
        setCafeId(profile.cafe_id || null);
      }
    };

    resolve();
  }, [user, profile]);

  // ── Fetch cafe info ─────────────────────────────────────────────

  useEffect(() => {
    if (!cafeId) return;
    supabase
      .from('cafes')
      .select('name, location_scope')
      .eq('id', cafeId)
      .single()
      .then(({ data }) => {
        if (data) {
          setCafeName(data.name);
          setCafeInfo({
            name: data.name,
            location_scope: data.location_scope,
          });
        }
      });
  }, [cafeId]);

  // ── Fetch orders for selected date range ────────────────────────

  useEffect(() => {
    if (!cafeId) return;

    const fetchOrders = async () => {
      // For custom range, wait until both dates are set
      if (dateRange === 'custom' && (!customFrom || !customTo)) {
        setLoading(false);
        return;
      }

      setLoading(true);
      const fromDate = customFrom ? new Date(customFrom) : undefined;
      const toDate = customTo ? new Date(customTo) : undefined;
      const { from, to } = getDateRange(dateRange, fromDate, toDate);

      const { data, error } = await supabase
        .from('orders')
        .select(
          'id, order_number, total_amount, original_total_amount, discount_amount, commission_amount, payment_method, payment_status, status, order_type, created_at, completed_at, customer_name, points_earned, points_redeemed, delivery_distance_km'
        )
        .eq('cafe_id', cafeId)
        .gte('created_at', from.toISOString())
        .lt('created_at', to.toISOString())
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching orders:', error);
        toast({ title: 'Error', description: 'Failed to load earnings data', variant: 'destructive' });
      } else {
        setOrders(data || []);
      }
      setLoading(false);
    };

    fetchOrders();
  }, [cafeId, dateRange, customFrom, customTo]);

  // ── Derived analytics ───────────────────────────────────────────

  const analytics = useMemo(() => {
    const completed = orders.filter((o) => o.status === 'completed');
    const cancelled = orders.filter((o) => o.status === 'cancelled');
    const pending = orders.filter((o) => !['completed', 'cancelled'].includes(o.status));

    const totalRevenue = completed.reduce((s, o) => s + (o.total_amount || 0), 0);
    // Commission = 10% of (items - discount - points redeemed) for off-campus cafes
    // Points are a cafe-funded discount, so commission is on the final order total after points
    const isOffCampus = cafeInfo?.location_scope === 'off_campus';
    const totalItemTotal = completed.reduce((s, o) => {
      const original = o.original_total_amount || o.total_amount || 0;
      const discount = o.discount_amount || 0;
      const points = o.points_redeemed || 0;
      return s + (original - discount - points);
    }, 0);
    const totalCommission = isOffCampus ? Math.round(Math.max(0, totalItemTotal) * 0.1 * 100) / 100 : 0;
    const netEarnings = totalRevenue - totalCommission;
    const totalOrders = orders.length;
    const completedCount = completed.length;
    const cancelledCount = cancelled.length;
    const pendingCount = pending.length;
    const avgOrderValue = completedCount > 0 ? totalRevenue / completedCount : 0;
    const totalDiscount = completed.reduce((s, o) => s + (o.discount_amount || 0), 0);
    const totalPointsRedeemed = completed.reduce((s, o) => s + (o.points_redeemed || 0), 0);

    // ── Payment Settlement Breakdown ──────────────────────────────
    // Food Club collects ALL delivery order payments (both online and COD via riders)
    // Takeaway/dine-in/manual go directly to cafe — not part of settlement
    // Simple: Item Total − Points Redeemed − Commission = Food Club owes cafe
    const deliveryCompleted = completed.filter((o) => o.order_type === 'delivery' && !o.order_number?.startsWith('MO-'));

    // Item Total = food items value after discount (original_total minus discount)
    const deliveryItemTotal = deliveryCompleted.reduce((s, o) => {
      const original = o.original_total_amount || o.total_amount || 0;
      const discount = o.discount_amount || 0;
      return s + (original - discount);
    }, 0);
    const deliveryPointsRedeemed = deliveryCompleted.reduce((s, o) => s + (o.points_redeemed || 0), 0);
    // Commission = 10% of (item total - points redeemed) for off-campus cafes
    // Points are a cafe-funded discount, so commission is calculated after deducting points
    const deliveryCommissionBase = Math.max(0, deliveryItemTotal - deliveryPointsRedeemed);
    const deliveryCommission = isOffCampus ? Math.round(deliveryCommissionBase * 0.1 * 100) / 100 : 0;

    // Per-order breakdown for the expandable Item Total section
    const orderBreakdown = deliveryCompleted.map((o) => {
      const original = o.original_total_amount || o.total_amount || 0;
      const discount = o.discount_amount || 0;
      return {
        orderNumber: o.order_number,
        original,
        discount,
        itemTotal: original - discount,
        customerName: o.customer_name || 'Guest',
      };
    });

    // Cafe gets = Item Total − Points Redeemed − Commission
    const cafeGets = deliveryItemTotal - deliveryPointsRedeemed - deliveryCommission;

    const settlement = {
      deliveryCount: deliveryCompleted.length,
      itemTotal: deliveryItemTotal,
      commission: deliveryCommission,
      pointsRedeemed: deliveryPointsRedeemed,
      cafeGets,
      orderBreakdown,
    };

    // Payment method breakdown
    const paymentBreakdown: Record<string, { count: number; amount: number }> = {};
    completed.forEach((o) => {
      const method = (o.payment_method || 'unknown').toLowerCase();
      if (!paymentBreakdown[method]) paymentBreakdown[method] = { count: 0, amount: 0 };
      paymentBreakdown[method].count++;
      paymentBreakdown[method].amount += o.total_amount || 0;
    });

    // Order type breakdown
    const typeBreakdown: Record<string, { count: number; amount: number }> = {};
    completed.forEach((o) => {
      const type = o.order_type || 'delivery';
      if (!typeBreakdown[type]) typeBreakdown[type] = { count: 0, amount: 0 };
      typeBreakdown[type].count++;
      typeBreakdown[type].amount += o.total_amount || 0;
    });

    // Revenue by day
    const revenueByDay: Record<string, { date: string; revenue: number; orders: number; commission: number }> = {};
    completed.forEach((o) => {
      const day = new Date(o.created_at).toISOString().split('T')[0];
      if (!revenueByDay[day])
        revenueByDay[day] = { date: day, revenue: 0, orders: 0, commission: 0 };
      revenueByDay[day].revenue += o.total_amount || 0;
      revenueByDay[day].orders++;
      revenueByDay[day].commission += o.commission_amount || 0;
    });
    const revenueChartData = Object.values(revenueByDay).sort((a, b) => a.date.localeCompare(b.date));

    // Hourly distribution (for today/yesterday)
    const hourlyDistribution: { hour: string; orders: number; revenue: number }[] = [];
    if (['today', 'yesterday'].includes(dateRange)) {
      const hourMap: Record<number, { orders: number; revenue: number }> = {};
      completed.forEach((o) => {
        const hour = new Date(o.created_at).getHours();
        if (!hourMap[hour]) hourMap[hour] = { orders: 0, revenue: 0 };
        hourMap[hour].orders++;
        hourMap[hour].revenue += o.total_amount || 0;
      });
      for (let h = 8; h <= 23; h++) {
        hourlyDistribution.push({
          hour: `${h}:00`,
          orders: hourMap[h]?.orders || 0,
          revenue: hourMap[h]?.revenue || 0,
        });
      }
    }

    return {
      totalRevenue,
      totalCommission,
      netEarnings,
      totalOrders,
      completedCount,
      cancelledCount,
      pendingCount,
      avgOrderValue,
      totalDiscount,
      totalPointsRedeemed,
      settlement,
      paymentBreakdown,
      typeBreakdown,
      revenueChartData,
      hourlyDistribution,
    };
  }, [orders, dateRange, cafeInfo]);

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
    if (orders.length === 0) return;

    const header = ['Order #', 'Date', 'Customer', 'Type', 'Payment', 'Status', 'Item Total', 'Discount', 'Points Redeemed', 'Commission', 'Net'];

    const rows = orders.map((o) => {
      const itemTotal = (o.original_total_amount || o.total_amount || 0) - (o.discount_amount || 0);
      const points = o.points_redeemed || 0;
      const commission = o.commission_amount || 0;
      const net = itemTotal - points - commission;
      return [
        o.order_number,
        new Date(o.created_at).toLocaleString('en-IN'),
        o.customer_name || 'Guest',
        o.order_type || 'delivery',
        o.payment_method,
        o.status,
        itemTotal.toFixed(2),
        (o.discount_amount || 0).toFixed(2),
        points.toFixed(2),
        commission.toFixed(2),
        net.toFixed(2),
      ];
    });

    const csvContent = [header, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${cafeName.replace(/\s+/g, '_')}_earnings_${dateRange}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    toast({ title: 'Exported!', description: `${orders.length} orders exported to CSV` });
  };

  // ── Guards ──────────────────────────────────────────────────────

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="p-8 text-center">
          <p className="text-muted-foreground mb-4">Please sign in to view earnings</p>
          <Button onClick={() => navigate('/auth')}>Sign In</Button>
        </Card>
      </div>
    );
  }

  if (!cafeId && !loading) {
    return (
      <div className="min-h-screen bg-background pt-16">
        <Header />
        <div className="container mx-auto px-4 py-16 text-center">
          <Card className="max-w-md mx-auto p-8">
            <Receipt className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">No Cafe Linked</h2>
            <p className="text-muted-foreground mb-4">Your account isn't linked to any cafe.</p>
            <Button onClick={() => navigate('/')}>Go Home</Button>
          </Card>
        </div>
      </div>
    );
  }

  // ── Render ──────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-50 pt-16 pb-24 lg:pb-8">
      <Header />

      <div className="container mx-auto px-4 py-6 max-w-7xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="shrink-0">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Earnings</h1>
              <p className="text-sm text-muted-foreground">{cafeName || 'Loading...'}</p>
            </div>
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
            <span className="ml-3 text-muted-foreground">Loading earnings...</span>
          </div>
        ) : (
          <>
            {/* ── Key Metrics ─────────────────────────────────────── */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
              {/* Total Revenue */}
              <Card className="border-l-4 border-l-green-500">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs sm:text-sm text-muted-foreground font-medium">Total Revenue</p>
                    <div className="p-1.5 bg-green-100 rounded-lg">
                      <IndianRupee className="w-4 h-4 text-green-600" />
                    </div>
                  </div>
                  <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">
                    {formatCurrency(analytics.totalRevenue)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {analytics.completedCount} completed orders
                  </p>
                </CardContent>
              </Card>

              {/* Net Earnings */}
              <Card className="border-l-4 border-l-blue-500">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs sm:text-sm text-muted-foreground font-medium">Net Earnings</p>
                    <div className="p-1.5 bg-blue-100 rounded-lg">
                      <Wallet className="w-4 h-4 text-blue-600" />
                    </div>
                  </div>
                  <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">
                    {formatCurrency(analytics.netEarnings)}
                  </p>
                  {analytics.totalCommission > 0 && (
                    <p className="text-xs text-red-500 mt-1">
                      -{formatCurrency(analytics.totalCommission)} commission
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Average Order Value */}
              <Card className="border-l-4 border-l-purple-500">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs sm:text-sm text-muted-foreground font-medium">Avg. Order</p>
                    <div className="p-1.5 bg-purple-100 rounded-lg">
                      <TrendingUp className="w-4 h-4 text-purple-600" />
                    </div>
                  </div>
                  <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">
                    {formatCurrency(analytics.avgOrderValue)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">per completed order</p>
                </CardContent>
              </Card>

              {/* Total Orders */}
              <Card className="border-l-4 border-l-orange-500">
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

            {/* ── Discounts / Points row ──────────────────────────── */}
            {(analytics.totalDiscount > 0 || analytics.totalPointsRedeemed > 0) && (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-6">
                {analytics.totalDiscount > 0 && (
                  <Card>
                    <CardContent className="p-4 flex items-center gap-3">
                      <div className="p-2 bg-amber-100 rounded-lg">
                        <TrendingDown className="w-5 h-5 text-amber-600" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Total Discounts Given</p>
                        <p className="text-lg font-semibold text-amber-700">
                          {formatCurrency(analytics.totalDiscount)}
                        </p>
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

            {/* ── Payment Settlement ────────────────────────────────── */}
            {analytics.settlement.deliveryCount > 0 && (
              <Card className="mb-6 border-2 border-blue-100">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <ArrowRightLeft className="w-4 h-4 text-blue-600" />
                    Payment Settlement
                  </CardTitle>
                  <CardDescription>
                    Delivery orders for {DATE_RANGE_LABELS[dateRange].toLowerCase()} — Food Club collects all payments
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Settlement Breakdown */}
                  <div className="p-4 bg-blue-50/50 rounded-xl border border-blue-100">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="p-1.5 bg-blue-100 rounded-lg">
                        <Receipt className="w-4 h-4 text-blue-600" />
                      </div>
                      <h4 className="font-semibold text-sm text-blue-900">Delivery Orders</h4>
                      <Badge variant="outline" className="ml-auto text-xs bg-blue-50 text-blue-700 border-blue-200">
                        {analytics.settlement.deliveryCount} orders
                      </Badge>
                    </div>
                    <div className="space-y-2 text-sm">
                      {/* Clickable Item Total row */}
                      <div
                        className="flex justify-between text-gray-700 cursor-pointer hover:bg-blue-50 -mx-2 px-2 py-1 rounded-lg transition-colors"
                        onClick={() => setShowItemBreakdown(!showItemBreakdown)}
                      >
                        <span className="flex items-center gap-1">
                          Item Total
                          {showItemBreakdown ? (
                            <ChevronUp className="w-3.5 h-3.5 text-blue-500" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-blue-500" />
                          )}
                        </span>
                        <span className="font-medium">{formatCurrency(analytics.settlement.itemTotal)}</span>
                      </div>

                      {/* Per-order breakdown */}
                      {showItemBreakdown && (
                        <div className="ml-3 pl-3 border-l-2 border-blue-200 space-y-1.5 py-1">
                          {analytics.settlement.orderBreakdown.map((ob) => (
                            <div key={ob.orderNumber} className="flex justify-between text-xs text-gray-500">
                              <span className="flex items-center gap-2">
                                <span className="font-mono">#{ob.orderNumber}</span>
                                {ob.discount > 0 && (
                                  <span className="text-amber-600 text-[10px]">
                                    (-{formatCurrency(ob.discount)})
                                  </span>
                                )}
                              </span>
                              <span className="font-medium text-gray-600">{formatCurrency(ob.itemTotal)}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {analytics.settlement.pointsRedeemed > 0 && (
                        <div className="flex justify-between text-red-600">
                          <span>− Points Redeemed</span>
                          <span className="font-medium">-{formatCurrency(analytics.settlement.pointsRedeemed)}</span>
                        </div>
                      )}
                      {analytics.settlement.commission > 0 && (
                        <div className="flex justify-between text-red-600">
                          <span>− Commission</span>
                          <span className="font-medium">-{formatCurrency(analytics.settlement.commission)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Food Club Owes Cafe */}
                  <div className="p-4 rounded-xl border-2 bg-emerald-50 border-emerald-200">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs text-muted-foreground font-medium mb-1">Food Club owes you</p>
                        <p className="text-2xl font-bold text-emerald-700">
                          {formatCurrency(Math.max(0, analytics.settlement.cafeGets))}
                        </p>
                      </div>
                      <div className="text-right text-sm font-medium px-3 py-1.5 rounded-lg bg-emerald-100 text-emerald-800">
                        ← Food Club pays you
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* ── Charts ──────────────────────────────────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
              {/* Revenue Chart (2 cols) */}
              <Card className="lg:col-span-2">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <BarChart3 className="w-4 h-4" />
                    {['today', 'yesterday'].includes(dateRange) ? 'Hourly Revenue' : 'Daily Revenue'}
                  </CardTitle>
                  <CardDescription>
                    {DATE_RANGE_LABELS[dateRange]}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {((['today', 'yesterday'].includes(dateRange)
                    ? analytics.hourlyDistribution
                    : analytics.revenueChartData
                  ).length === 0) ? (
                    <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">
                      No revenue data for this period
                    </div>
                  ) : ['today', 'yesterday'].includes(dateRange) ? (
                    <ResponsiveContainer width="100%" height={260}>
                      <BarChart data={analytics.hourlyDistribution}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="hour" fontSize={11} tick={{ fill: '#888' }} />
                        <YAxis fontSize={11} tick={{ fill: '#888' }} tickFormatter={(v) => `₹${v}`} />
                        <Tooltip
                          formatter={(value: number) => [formatCurrency(value), 'Revenue']}
                          labelFormatter={(label) => `${label}`}
                        />
                        <Bar dataKey="revenue" fill="#22c55e" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <ResponsiveContainer width="100%" height={260}>
                      <AreaChart data={analytics.revenueChartData}>
                        <defs>
                          <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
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
                            name === 'revenue' ? formatCurrency(value) : value,
                            name === 'revenue' ? 'Revenue' : name === 'commission' ? 'Commission' : 'Orders',
                          ]}
                          labelFormatter={(label) => formatShortDate(label)}
                        />
                        <Area
                          type="monotone"
                          dataKey="revenue"
                          stroke="#22c55e"
                          fill="url(#revenueGrad)"
                          strokeWidth={2}
                        />
                        {analytics.revenueChartData.some((d) => d.commission > 0) && (
                          <Line type="monotone" dataKey="commission" stroke="#ef4444" strokeWidth={1.5} dot={false} />
                        )}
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
              <Card className="mb-6">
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

            {/* ── Recent Orders Table ─────────────────────────────── */}
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Recent Orders</CardTitle>
                  <Badge variant="outline">{orders.length} orders</Badge>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-gray-50/50">
                        <th className="text-left p-3 font-medium text-muted-foreground">Order</th>
                        <th className="text-left p-3 font-medium text-muted-foreground hidden sm:table-cell">
                          Date
                        </th>
                        <th className="text-left p-3 font-medium text-muted-foreground">Customer</th>
                        <th className="text-left p-3 font-medium text-muted-foreground">Status</th>
                        <th className="text-left p-3 font-medium text-muted-foreground hidden sm:table-cell">
                          Payment
                        </th>
                        <th className="text-right p-3 font-medium text-muted-foreground">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-muted-foreground">
                            No orders found for {DATE_RANGE_LABELS[dateRange].toLowerCase()}
                          </td>
                        </tr>
                      ) : (
                        orders.slice(0, 50).map((order) => {
                          const itemTotal = (order.original_total_amount || order.total_amount || 0) - (order.discount_amount || 0);
                          const points = order.points_redeemed || 0;
                          const commission = order.commission_amount || 0;
                          const net = itemTotal - points - commission;
                          return (
                          <tr key={order.id} className="border-b last:border-0 hover:bg-gray-50/50">
                            <td className="p-3 font-mono text-xs font-medium">{order.order_number}</td>
                            <td className="p-3 text-xs text-muted-foreground hidden sm:table-cell">
                              {new Date(order.created_at).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </td>
                            <td className="p-3 text-xs">{order.customer_name || 'Guest'}</td>
                            <td className="p-3">
                              <Badge
                                variant="outline"
                                className={
                                  order.status === 'completed'
                                    ? 'bg-green-50 text-green-700 border-green-200'
                                    : order.status === 'cancelled'
                                      ? 'bg-red-50 text-red-700 border-red-200'
                                      : 'bg-yellow-50 text-yellow-700 border-yellow-200'
                                }
                              >
                                {order.status.replace('_', ' ')}
                              </Badge>
                            </td>
                            <td className="p-3 text-xs hidden sm:table-cell">
                              <span className="flex items-center gap-1">
                                {paymentIcon(order.payment_method || 'cod')}
                                {paymentLabel(order.payment_method || 'cod')}
                              </span>
                            </td>
                            <td className="p-3 text-right">
                              <p className="font-medium">{formatCurrency(order.total_amount)}</p>
                              {order.status === 'completed' && commission > 0 && (
                                <p className="text-[10px] text-muted-foreground">
                                  Net: {formatCurrency(net)}
                                </p>
                              )}
                            </td>
                          </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                  {orders.length > 50 && (
                    <div className="p-3 text-center text-xs text-muted-foreground border-t">
                      Showing 50 of {orders.length} orders. Export CSV for full data.
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
};

export default CafeEarnings;

