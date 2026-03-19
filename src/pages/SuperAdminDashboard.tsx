import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { 
  Building2, 
  Users, 
  ShoppingCart, 
  Menu, 
  Settings, 
  DollarSign,
  TrendingUp,
  Plus,
  Edit,
  Trash2,
  Search,
  Filter,
  Download,
  RefreshCw,
  Bell,
  Send,
  Banknote,
  CheckCircle2,
  XCircle,
  Clock
} from 'lucide-react';
import Header from '@/components/Header';
import ProtectedRoute from '@/components/ProtectedRoute';
import SuperAdminMenuItems from '@/components/SuperAdminMenuItems';
import SuperAdminSubscriptions from '@/components/SuperAdminSubscriptions';
import SuperAdminUsers from '@/components/SuperAdminUsers';
import SuperAdminAuditLog from '@/components/SuperAdminAuditLog';
import SuperAdminAnalytics from '@/components/SuperAdminAnalytics';
import SuperAdminRefunds from '@/components/SuperAdminRefunds';
import SuperAdminEarnings from '@/components/SuperAdminEarnings';
import StayAdminPanel from '@/components/stay/StayAdminPanel';
import MoveAdminPanel from '@/components/move/dashboards/AdminDashboard';
import { usePermissions } from '@/hooks/usePermissions';
import { auditActions } from '@/services/auditService';
import { Textarea } from '@/components/ui/textarea';
import { orderPushNotificationService } from '@/services/orderPushNotificationService';

interface Cafe {
  id: string;
  name: string;
  slug: string;
  type: string;
  description: string;
  location: string;
  phone: string;
  hours: string;
  image_url?: string;
  accepting_orders: boolean;
  accept_delivery_orders?: boolean;
  accept_table_orders?: boolean;
  is_active: boolean;
  subscription_status: string;
  subscription_plan: string;
  monthly_subscription_fee: number;
  subscription_start_date?: string;
  subscription_end_date?: string;
  next_payment_date?: string;
  // Additional toggle fields
  takeaway_enabled?: boolean;
  self_delivery?: boolean;
  manual_override?: boolean;
  manual_override_at?: string;
  enable_gst?: boolean;
  loyalty_points_enabled?: boolean;
  whatsapp_enabled?: boolean;
  tuesday_nonveg_disabled?: boolean;
  location_scope?: string;
  created_at: string;
  updated_at: string;
}

const SuperAdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('overview');
  const [cafes, setCafes] = useState<Cafe[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedCafe, setSelectedCafe] = useState<Cafe | null>(null);
  // Promo notification state
  const [promoHeading, setPromoHeading] = useState('');
  const [promoContent, setPromoContent] = useState('');
  const [promoTarget, setPromoTarget] = useState<'all_users' | 'cafe_customers'>('all_users');
  const [promoCafeId, setPromoCafeId] = useState('');
  const [promoUrl, setPromoUrl] = useState('');
  const [sendingPromo, setSendingPromo] = useState(false);
  const [triggeringStale, setTriggeringStale] = useState(false);
  const [triggeringSummary, setTriggeringSummary] = useState(false);
  // Commission invoice state
  const [commissionCafeId, setCommissionCafeId] = useState('');
  const [commissionStartDate, setCommissionStartDate] = useState('');
  const [commissionEndDate, setCommissionEndDate] = useState('');
  const [commissionRate, setCommissionRate] = useState('');
  const [commissionNotes, setCommissionNotes] = useState('');
  const [generatingInvoice, setGeneratingInvoice] = useState(false);
  const [commissionResult, setCommissionResult] = useState<any>(null);
  // Settlement / cafe bank account state
  const [settlementCafeId, setSettlementCafeId] = useState('');
  const [bankHolderName, setBankHolderName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');
  const [bankName, setBankName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [onboardingCafe, setOnboardingCafe] = useState(false);
  const [onboardResult, setOnboardResult] = useState<any>(null);
  const [cafeSettlementStatus, setCafeSettlementStatus] = useState<any[]>([]);
  const [loadingSettlementStatus, setLoadingSettlementStatus] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    type: '',
    description: '',
    location: '',
    phone: '',
    hours: '',
    image_url: '',
    accepting_orders: true,
    accept_delivery_orders: true,
    accept_table_orders: true,
    is_active: true,
    subscription_status: 'active',
    subscription_plan: 'basic',
    monthly_subscription_fee: 0
  });

  // Check if user is super admin
  useEffect(() => {
    if (!authLoading && user && profile) {
      if (profile.user_type !== 'super_admin') {
        toast({
          title: "Access Denied",
          description: "You don't have permission to access this page.",
          variant: "destructive"
        });
        navigate('/');
      }
    }
  }, [user, profile, authLoading, navigate, toast]);

  // Fetch all cafes
  useEffect(() => {
    if (profile?.user_type === 'super_admin') {
      fetchCafes();
    }
  }, [profile]);

  const fetchCafes = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('cafes')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCafes(data || []);
    } catch (error: any) {
      console.error('Error fetching cafes:', error);
      toast({
        title: "Error",
        description: "Failed to load cafes",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Filter cafes based on search
  const filteredCafes = cafes.filter(cafe =>
    cafe.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    cafe.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
    cafe.type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Calculate statistics
  const stats = {
    totalCafes: cafes.length,
    activeCafes: cafes.filter(c => c.is_active && c.subscription_status === 'active').length,
    totalRevenue: cafes.reduce((sum, c) => sum + (c.monthly_subscription_fee || 0), 0),
    pendingPayments: cafes.filter(c => 
      c.subscription_status === 'active' && 
      c.next_payment_date && 
      new Date(c.next_payment_date) < new Date()
    ).length
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (profile?.user_type !== 'super_admin') {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Super Admin Dashboard</h1>
          <p className="text-gray-600 mt-2">Manage cafes, subscriptions, and system settings</p>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Cafes</p>
                  <p className="text-2xl font-bold">{stats.totalCafes}</p>
                </div>
                <Building2 className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Cafes</p>
                  <p className="text-2xl font-bold text-green-600">{stats.activeCafes}</p>
                </div>
                <TrendingUp className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Monthly Revenue</p>
                  <p className="text-2xl font-bold">₹{stats.totalRevenue.toLocaleString()}</p>
                </div>
                <DollarSign className="h-8 w-8 text-yellow-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Pending Payments</p>
                  <p className="text-2xl font-bold text-red-600">{stats.pendingPayments}</p>
                </div>
                <ShoppingCart className="h-8 w-8 text-red-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="earnings">Earnings</TabsTrigger>
            <TabsTrigger value="cafes">Cafes</TabsTrigger>
            <TabsTrigger value="menu-items">Menu Items</TabsTrigger>
            <TabsTrigger value="subscriptions">Subscriptions</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="refunds">Refunds</TabsTrigger>
            <TabsTrigger value="audit-log">Audit Log</TabsTrigger>
            <TabsTrigger value="events">Events</TabsTrigger>
            <TabsTrigger value="stay">Stay</TabsTrigger>
            <TabsTrigger value="move">Move</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <SuperAdminAnalytics />
          </TabsContent>

          <TabsContent value="earnings" className="space-y-4">
            <SuperAdminEarnings />
          </TabsContent>

          <TabsContent value="cafes" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>All Cafes</CardTitle>
                    <CardDescription>Manage all cafes in the system</CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={fetchCafes} variant="outline" size="sm">
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Refresh
                    </Button>
                    <Button onClick={() => {
                      setFormData({
                        name: '',
                        slug: '',
                        type: '',
                        description: '',
                        location: '',
                        phone: '',
                        hours: '',
                        image_url: '',
                        accepting_orders: true,
                        is_active: true,
                        subscription_status: 'active',
                        subscription_plan: 'basic',
                        monthly_subscription_fee: 0
                      });
                      setIsCreateModalOpen(true);
                    }} size="sm">
                      <Plus className="h-4 w-4 mr-2" />
                      Add Cafe
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {/* Search Bar */}
                <div className="mb-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <input
                      type="text"
                      placeholder="Search cafes..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>

                {/* Cafes List */}
                {loading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                  </div>
                ) : filteredCafes.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    No cafes found
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredCafes.map((cafe) => (
                      <Card key={cafe.id}>
                        <CardContent className="pt-6">
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-3">
                                <h3 className="text-lg font-semibold">{cafe.name}</h3>
                                <Badge variant={cafe.is_active ? "default" : "secondary"}>
                                  {cafe.is_active ? "Active" : "Inactive"}
                                </Badge>
                                <Badge variant={cafe.subscription_status === 'active' ? "default" : "destructive"}>
                                  {cafe.subscription_status}
                                </Badge>
                                <Badge variant="outline">{cafe.subscription_plan}</Badge>
                              </div>
                              <p className="text-sm text-gray-600 mt-1">{cafe.location}</p>
                              <p className="text-sm text-gray-500 mt-1">
                                Subscription: ₹{cafe.monthly_subscription_fee || 0}/month
                              </p>
                              {/* Manual Override Badge */}
                              {cafe.manual_override && (
                                <div className="mt-1">
                                  <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-300 text-xs">
                                    ⏸ Manually closed{cafe.manual_override_at ? ` at ${new Date(cafe.manual_override_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })}` : ''}
                                  </Badge>
                                </div>
                              )}
                              {/* Status Indicators */}
                              <div className="flex flex-wrap items-center gap-3 mt-2 text-xs">
                                <div className="flex items-center gap-1">
                                  <span className={cafe.accept_delivery_orders ?? true ? 'text-green-600' : 'text-red-600'}>
                                    {cafe.accept_delivery_orders ?? true ? '✓' : '✗'}
                                  </span>
                                  <span className="text-gray-600">Delivery</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <span className={cafe.accept_table_orders ?? true ? 'text-green-600' : 'text-red-600'}>
                                    {cafe.accept_table_orders ?? true ? '✓' : '✗'}
                                  </span>
                                  <span className="text-gray-600">Table</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <span className={cafe.takeaway_enabled ?? true ? 'text-green-600' : 'text-red-600'}>
                                    {cafe.takeaway_enabled ?? true ? '✓' : '✗'}
                                  </span>
                                  <span className="text-gray-600">Takeaway</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <span className={cafe.self_delivery ? 'text-blue-600' : 'text-gray-400'}>
                                    {cafe.self_delivery ? '✓' : '✗'}
                                  </span>
                                  <span className="text-gray-600">Self Del.</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <span className={cafe.enable_gst ? 'text-green-600' : 'text-gray-400'}>
                                    {cafe.enable_gst ? '✓' : '✗'}
                                  </span>
                                  <span className="text-gray-600">GST</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <span className={cafe.loyalty_points_enabled ? 'text-purple-600' : 'text-gray-400'}>
                                    {cafe.loyalty_points_enabled ? '✓' : '✗'}
                                  </span>
                                  <span className="text-gray-600">Loyalty</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <span className={cafe.whatsapp_enabled ? 'text-green-600' : 'text-gray-400'}>
                                    {cafe.whatsapp_enabled ? '✓' : '✗'}
                                  </span>
                                  <span className="text-gray-600">WhatsApp</span>
                                </div>
                              </div>
                            </div>
                            <div className="flex flex-col gap-2">
                              {/* Quick Toggles */}
                              <div className="flex flex-col gap-1.5 p-2 border rounded-lg bg-gray-50 min-w-[160px]">
                                {/* Active - Master switch */}
                                <div className="flex items-center justify-between gap-3">
                                  <Label htmlFor={`active-${cafe.id}`} className="text-xs font-semibold text-red-700">Active</Label>
                                  <Switch
                                    id={`active-${cafe.id}`}
                                    checked={cafe.is_active}
                                    onCheckedChange={async (checked) => {
                                      try {
                                        const { error } = await supabase
                                          .from('cafes')
                                          .update({ is_active: checked })
                                          .eq('id', cafe.id);
                                        if (error) throw error;
                                        fetchCafes();
                                        toast({ title: "Updated", description: `${cafe.name} ${checked ? 'activated' : 'deactivated'}` });
                                      } catch (error: any) {
                                        toast({ title: "Error", description: error.message || "Failed to update", variant: "destructive" });
                                      }
                                    }}
                                  />
                                </div>
                                <Separator className="my-0.5" />
                                {/* Order Type Toggles */}
                                <div className="flex items-center justify-between gap-3">
                                  <Label htmlFor={`delivery-${cafe.id}`} className="text-xs">Delivery</Label>
                                  <Switch
                                    id={`delivery-${cafe.id}`}
                                    checked={cafe.accept_delivery_orders ?? true}
                                    onCheckedChange={async (checked) => {
                                      try {
                                        const newAcceptingOrders = checked || (cafe.accept_table_orders ?? true);
                                        const { error } = await supabase
                                          .from('cafes')
                                          .update({ 
                                            accept_delivery_orders: checked,
                                            accepting_orders: newAcceptingOrders,
                                            manual_override: !checked,
                                            manual_override_at: !checked ? new Date().toISOString() : null
                                          })
                                          .eq('id', cafe.id);
                                        if (error) throw error;
                                        fetchCafes();
                                        toast({ title: "Updated", description: `${cafe.name} delivery ${checked ? 'enabled' : 'disabled'}${!checked ? ' (manual override set)' : ''}` });
                                      } catch (error: any) {
                                        toast({ title: "Error", description: error.message || "Failed to update", variant: "destructive" });
                                      }
                                    }}
                                  />
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                  <Label htmlFor={`table-${cafe.id}`} className="text-xs">Table</Label>
                                  <Switch
                                    id={`table-${cafe.id}`}
                                    checked={cafe.accept_table_orders ?? true}
                                    onCheckedChange={async (checked) => {
                                      try {
                                        const newAcceptingOrders = checked || (cafe.accept_delivery_orders ?? true);
                                        const { error } = await supabase
                                          .from('cafes')
                                          .update({ 
                                            accept_table_orders: checked,
                                            accepting_orders: newAcceptingOrders,
                                            manual_override: !checked,
                                            manual_override_at: !checked ? new Date().toISOString() : null
                                          })
                                          .eq('id', cafe.id);
                                        if (error) throw error;
                                        fetchCafes();
                                        toast({ title: "Updated", description: `${cafe.name} table orders ${checked ? 'enabled' : 'disabled'}${!checked ? ' (manual override set)' : ''}` });
                                      } catch (error: any) {
                                        toast({ title: "Error", description: error.message || "Failed to update", variant: "destructive" });
                                      }
                                    }}
                                  />
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                  <Label htmlFor={`takeaway-${cafe.id}`} className="text-xs">Takeaway</Label>
                                  <Switch
                                    id={`takeaway-${cafe.id}`}
                                    checked={cafe.takeaway_enabled ?? true}
                                    onCheckedChange={async (checked) => {
                                      try {
                                        const { error } = await supabase
                                          .from('cafes')
                                          .update({ takeaway_enabled: checked })
                                          .eq('id', cafe.id);
                                        if (error) throw error;
                                        fetchCafes();
                                        toast({ title: "Updated", description: `${cafe.name} takeaway ${checked ? 'enabled' : 'disabled'}` });
                                      } catch (error: any) {
                                        toast({ title: "Error", description: error.message || "Failed to update", variant: "destructive" });
                                      }
                                    }}
                                  />
                                </div>
                                <Separator className="my-0.5" />
                                {/* Business Settings */}
                                <div className="flex items-center justify-between gap-3">
                                  <Label htmlFor={`self-delivery-${cafe.id}`} className="text-xs">Self Del.</Label>
                                  <Switch
                                    id={`self-delivery-${cafe.id}`}
                                    checked={cafe.self_delivery ?? false}
                                    onCheckedChange={async (checked) => {
                                      try {
                                        const { error } = await supabase
                                          .from('cafes')
                                          .update({ self_delivery: checked })
                                          .eq('id', cafe.id);
                                        if (error) throw error;
                                        fetchCafes();
                                        toast({ title: "Updated", description: `${cafe.name} self delivery ${checked ? 'enabled' : 'disabled'}` });
                                      } catch (error: any) {
                                        toast({ title: "Error", description: error.message || "Failed to update", variant: "destructive" });
                                      }
                                    }}
                                  />
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                  <Label htmlFor={`gst-${cafe.id}`} className="text-xs">GST</Label>
                                  <Switch
                                    id={`gst-${cafe.id}`}
                                    checked={cafe.enable_gst ?? false}
                                    onCheckedChange={async (checked) => {
                                      try {
                                        const { error } = await supabase
                                          .from('cafes')
                                          .update({ enable_gst: checked })
                                          .eq('id', cafe.id);
                                        if (error) throw error;
                                        fetchCafes();
                                        toast({ title: "Updated", description: `${cafe.name} GST ${checked ? 'enabled' : 'disabled'}` });
                                      } catch (error: any) {
                                        toast({ title: "Error", description: error.message || "Failed to update", variant: "destructive" });
                                      }
                                    }}
                                  />
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                  <Label htmlFor={`loyalty-${cafe.id}`} className="text-xs">Loyalty</Label>
                                  <Switch
                                    id={`loyalty-${cafe.id}`}
                                    checked={cafe.loyalty_points_enabled ?? false}
                                    onCheckedChange={async (checked) => {
                                      try {
                                        const { error } = await supabase
                                          .from('cafes')
                                          .update({ loyalty_points_enabled: checked })
                                          .eq('id', cafe.id);
                                        if (error) throw error;
                                        fetchCafes();
                                        toast({ title: "Updated", description: `${cafe.name} loyalty points ${checked ? 'enabled' : 'disabled'}` });
                                      } catch (error: any) {
                                        toast({ title: "Error", description: error.message || "Failed to update", variant: "destructive" });
                                      }
                                    }}
                                  />
                                </div>
                                <Separator className="my-0.5" />
                                {/* Notification & Special */}
                                <div className="flex items-center justify-between gap-3">
                                  <Label htmlFor={`whatsapp-${cafe.id}`} className="text-xs">WhatsApp</Label>
                                  <Switch
                                    id={`whatsapp-${cafe.id}`}
                                    checked={cafe.whatsapp_enabled ?? false}
                                    onCheckedChange={async (checked) => {
                                      try {
                                        const { error } = await supabase
                                          .from('cafes')
                                          .update({ whatsapp_enabled: checked })
                                          .eq('id', cafe.id);
                                        if (error) throw error;
                                        fetchCafes();
                                        toast({ title: "Updated", description: `${cafe.name} WhatsApp ${checked ? 'enabled' : 'disabled'}` });
                                      } catch (error: any) {
                                        toast({ title: "Error", description: error.message || "Failed to update", variant: "destructive" });
                                      }
                                    }}
                                  />
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                  <Label htmlFor={`tue-nonveg-${cafe.id}`} className="text-xs">Tue NV Off</Label>
                                  <Switch
                                    id={`tue-nonveg-${cafe.id}`}
                                    checked={cafe.tuesday_nonveg_disabled ?? false}
                                    onCheckedChange={async (checked) => {
                                      try {
                                        const { error } = await supabase
                                          .from('cafes')
                                          .update({ tuesday_nonveg_disabled: checked })
                                          .eq('id', cafe.id);
                                        if (error) throw error;
                                        fetchCafes();
                                        toast({ title: "Updated", description: `${cafe.name} Tuesday non-veg restriction ${checked ? 'enabled' : 'disabled'}` });
                                      } catch (error: any) {
                                        toast({ title: "Error", description: error.message || "Failed to update", variant: "destructive" });
                                      }
                                    }}
                                  />
                                </div>
                              </div>
                              <div className="flex gap-2">
                              <Button variant="outline" size="sm" onClick={() => {
                                setSelectedCafe(cafe);
                                setFormData({
                                  name: cafe.name,
                                  slug: cafe.slug,
                                  type: cafe.type,
                                  description: cafe.description || '',
                                  location: cafe.location,
                                  phone: cafe.phone,
                                  hours: cafe.hours,
                                  image_url: cafe.image_url || '',
                                  accepting_orders: cafe.accepting_orders,
                                  accept_delivery_orders: cafe.accept_delivery_orders ?? true,
                                  accept_table_orders: cafe.accept_table_orders ?? true,
                                  is_active: cafe.is_active,
                                  subscription_status: cafe.subscription_status,
                                  subscription_plan: cafe.subscription_plan,
                                  monthly_subscription_fee: cafe.monthly_subscription_fee || 0
                                });
                                setIsEditModalOpen(true);
                              }}>
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button variant="outline" size="sm" onClick={async () => {
                                if (confirm(`Are you sure you want to delete ${cafe.name}?`)) {
                                  try {
                                    const { error } = await supabase
                                      .from('cafes')
                                      .delete()
                                      .eq('id', cafe.id);
                                    
                                    if (error) throw error;
                                    
                                    // Log audit event
                                    if (user?.id) {
                                      await auditActions.deleteCafe(user.id, cafe.id, cafe.name);
                                    }
                                    
                                    toast({
                                      title: "Success",
                                      description: "Cafe deleted successfully",
                                    });
                                    fetchCafes();
                                  } catch (error: any) {
                                    toast({
                                      title: "Error",
                                      description: error.message || "Failed to delete cafe",
                                      variant: "destructive"
                                    });
                                  }
                                }
                              }}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="menu-items" className="space-y-4">
            <SuperAdminMenuItems cafes={cafes} />
          </TabsContent>

          <TabsContent value="subscriptions" className="space-y-4">
            <SuperAdminSubscriptions cafes={cafes} />
          </TabsContent>

          <TabsContent value="users" className="space-y-4">
            <SuperAdminUsers cafes={cafes} />
          </TabsContent>

          <TabsContent value="refunds" className="space-y-4">
            <SuperAdminRefunds />
          </TabsContent>

          <TabsContent value="audit-log" className="space-y-4">
            <SuperAdminAuditLog />
          </TabsContent>

          <TabsContent value="events" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Event Management</CardTitle>
                <CardDescription>Manage event registrations</CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => navigate('/admin/event-registrations')}>
                  View Event Registrations Dashboard
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="stay" className="space-y-4">
            <StayAdminPanel />
          </TabsContent>

          <TabsContent value="move" className="space-y-4">
            <MoveAdminPanel />
          </TabsContent>

          <TabsContent value="settings" className="space-y-4">
            {/* Push Notification Broadcast */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5" />
                  Send Push Notification
                </CardTitle>
                <CardDescription>
                  Broadcast promotional or announcement notifications to users
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Title *</Label>
                  <Input
                    placeholder="e.g. 🔥 20% Off at Pizza Picasso Today!"
                    value={promoHeading}
                    onChange={(e) => setPromoHeading(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Message *</Label>
                  <Textarea
                    placeholder="e.g. Order now and get flat 20% off on all pizzas. Limited time only!"
                    value={promoContent}
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setPromoContent(e.target.value)}
                    rows={3}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Target Audience</Label>
                    <Select
                      value={promoTarget}
                      onValueChange={(v: string) => setPromoTarget(v as 'all_users' | 'cafe_customers')}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all_users">All Users</SelectItem>
                        <SelectItem value="cafe_customers">Specific Cafe Customers</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {promoTarget === 'cafe_customers' && (
                    <div>
                      <Label>Cafe</Label>
                      <Select value={promoCafeId} onValueChange={setPromoCafeId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select cafe" />
                        </SelectTrigger>
                        <SelectContent>
                          {cafes.map((c) => (
                            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
                <div>
                  <Label>Link URL (optional)</Label>
                  <Input
                    placeholder="e.g. /cafe/pizzapicasso or leave empty"
                    value={promoUrl}
                    onChange={(e) => setPromoUrl(e.target.value)}
                  />
                </div>
                <Button
                  onClick={async () => {
                    if (!promoHeading.trim() || !promoContent.trim()) {
                      toast({ title: 'Missing fields', description: 'Title and message are required', variant: 'destructive' });
                      return;
                    }
                    if (promoTarget === 'cafe_customers' && !promoCafeId) {
                      toast({ title: 'Select a cafe', description: 'Please select a cafe for targeted notification', variant: 'destructive' });
                      return;
                    }
                    setSendingPromo(true);
                    try {
                      const success = await orderPushNotificationService.sendPromotionalNotification(
                        promoHeading.trim(),
                        promoContent.trim(),
                        promoTarget,
                        promoTarget === 'cafe_customers' ? promoCafeId : undefined,
                        promoUrl.trim() || undefined,
                      );
                      if (success) {
                        toast({ title: 'Notification Sent! 📤', description: 'Push notification broadcast successfully.' });
                        setPromoHeading('');
                        setPromoContent('');
                        setPromoUrl('');
                      } else {
                        toast({ title: 'Send Failed', description: 'Failed to send notification. Check Edge Function logs.', variant: 'destructive' });
                      }
                    } catch (err) {
                      toast({ title: 'Error', description: String(err), variant: 'destructive' });
                    } finally {
                      setSendingPromo(false);
                    }
                  }}
                  disabled={sendingPromo}
                  className="w-full"
                >
                  {sendingPromo ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  ) : (
                    <Send className="h-4 w-4 mr-2" />
                  )}
                  {sendingPromo ? 'Sending...' : 'Send Notification'}
                </Button>
              </CardContent>
            </Card>

            {/* Manual Triggers for Scheduled Notifications */}
            <Card>
              <CardHeader>
                <CardTitle>Automated Notification Triggers</CardTitle>
                <CardDescription>
                  Manually trigger scheduled notifications (these also run automatically via pg_cron)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">⚠️ Stale Order Alerts</p>
                    <p className="text-sm text-gray-500">Alerts cafe staff about orders waiting 15+ minutes</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={triggeringStale}
                    onClick={async () => {
                      setTriggeringStale(true);
                      try {
                        const { error } = await supabase.functions.invoke('send-scheduled-notifications', {
                          body: { action: 'stale_orders' },
                        });
                        if (error) throw error;
                        toast({ title: 'Stale Order Alerts Sent', description: 'Checked for stale orders and alerted cafe staff.' });
                      } catch (err) {
                        toast({ title: 'Error', description: String(err), variant: 'destructive' });
                      } finally {
                        setTriggeringStale(false);
                      }
                    }}
                  >
                    {triggeringStale ? 'Running...' : 'Run Now'}
                  </Button>
                </div>
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">📊 Daily Summary</p>
                    <p className="text-sm text-gray-500">Send today's order summary to all cafe staff</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={triggeringSummary}
                    onClick={async () => {
                      setTriggeringSummary(true);
                      try {
                        const { error } = await supabase.functions.invoke('send-scheduled-notifications', {
                          body: { action: 'daily_summary' },
                        });
                        if (error) throw error;
                        toast({ title: 'Daily Summaries Sent', description: 'Sent today\'s summary to all active cafe staff.' });
                      } catch (err) {
                        toast({ title: 'Error', description: String(err), variant: 'destructive' });
                      } finally {
                        setTriggeringSummary(false);
                      }
                    }}
                  >
                    {triggeringSummary ? 'Running...' : 'Run Now'}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Commission Invoice Generator */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  Generate Commission Invoice
                </CardTitle>
                <CardDescription>
                  Create Razorpay invoice for cafe commission payment
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Cafe *</Label>
                    <Select value={commissionCafeId} onValueChange={setCommissionCafeId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select cafe" />
                      </SelectTrigger>
                      <SelectContent>
                        {cafes.map((c) => (
                          <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Commission Rate (%)</Label>
                    <Input
                      type="number"
                      value={commissionRate}
                      onChange={(e) => setCommissionRate(e.target.value)}
                      placeholder="5"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Period Start *</Label>
                    <Input
                      type="date"
                      value={commissionStartDate}
                      onChange={(e) => setCommissionStartDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>Period End *</Label>
                    <Input
                      type="date"
                      value={commissionEndDate}
                      onChange={(e) => setCommissionEndDate(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <Label>Notes (optional)</Label>
                  <Input
                    placeholder="e.g., February 2026 commission"
                    value={commissionNotes}
                    onChange={(e) => setCommissionNotes(e.target.value)}
                  />
                </div>
                {commissionResult && (
                  <div className="p-4 bg-green-50 border border-green-200 rounded-lg space-y-2">
                    <p className="font-medium text-green-800">✅ Invoice Created Successfully</p>
                    <div className="text-sm text-green-700 space-y-1">
                      <p>Cafe: {commissionResult.cafe_name}</p>
                      <p>Period: {commissionResult.summary?.period}</p>
                      <p>Orders: {commissionResult.summary?.total_orders}</p>
                      <p>Revenue: ₹{commissionResult.summary?.total_revenue?.toFixed(2)}</p>
                      <p>Commission ({commissionResult.summary?.commission_rate}%): ₹{commissionResult.summary?.commission_amount?.toFixed(2)}</p>
                      <p>GST on Commission (18%): ₹{commissionResult.summary?.gst_on_commission?.toFixed(2)}</p>
                      <p className="font-bold">Total Payable: ₹{commissionResult.summary?.total_payable?.toFixed(2)}</p>
                    </div>
                    <a 
                      href={commissionResult.invoice_url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="inline-block mt-2 text-blue-600 underline text-sm"
                    >
                      View Invoice →
                    </a>
                  </div>
                )}
                <Button
                  onClick={async () => {
                    if (!commissionCafeId || !commissionStartDate || !commissionEndDate) {
                      toast({ title: 'Missing fields', description: 'Cafe, start date, and end date are required', variant: 'destructive' });
                      return;
                    }
                    setGeneratingInvoice(true);
                    setCommissionResult(null);
                    try {
                      const { data, error } = await supabase.functions.invoke('razorpay-commission-invoice', {
                        body: {
                          cafeId: commissionCafeId,
                          startDate: commissionStartDate,
                          endDate: commissionEndDate,
                          commissionRate: commissionRate ? parseFloat(commissionRate) : undefined,
                          notes: commissionNotes || undefined,
                        },
                      });
                      if (error) {
                        // Extract detailed error from edge function response
                        let errorMessage = 'Failed to create invoice';
                        try {
                          if ((error as any).context) {
                            const errorData = await (error as any).context.json();
                            errorMessage = errorData?.error || errorMessage;
                          } else {
                            errorMessage = error.message || String(error);
                          }
                        } catch {
                          errorMessage = error.message || String(error);
                        }
                        toast({ title: 'Error', description: errorMessage, variant: 'destructive' });
                        return;
                      }
                      if (data?.success) {
                        setCommissionResult(data);
                        toast({ title: 'Invoice Created! 🧾', description: `Commission invoice sent to ${data.cafe_name}` });
                      } else {
                        toast({ title: 'Failed', description: data?.error || 'Failed to create invoice', variant: 'destructive' });
                      }
                    } catch (err: any) {
                      // Fallback: try to extract from context if available
                      let errorMessage = 'Failed to create invoice';
                      try {
                        if (err?.context) {
                          const errorData = await err.context.json();
                          errorMessage = errorData?.error || errorMessage;
                        } else {
                          errorMessage = err?.message || String(err);
                        }
                      } catch {
                        errorMessage = err?.message || String(err);
                      }
                      toast({ title: 'Error', description: errorMessage, variant: 'destructive' });
                    } finally {
                      setGeneratingInvoice(false);
                    }
                  }}
                  disabled={generatingInvoice}
                  className="w-full"
                >
                  {generatingInvoice ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  ) : (
                    <DollarSign className="h-4 w-4 mr-2" />
                  )}
                  {generatingInvoice ? 'Generating...' : 'Generate Commission Invoice'}
                </Button>
              </CardContent>
            </Card>

            {/* Auto-Settlement / Cafe Bank Management */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Banknote className="h-5 w-5" />
                  Auto-Settlement (Razorpay Route)
                </CardTitle>
                <CardDescription>
                  Onboard cafes for automatic payment splitting — cafe share goes directly to their bank
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Settlement Status for All Cafes */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <Label className="text-base font-semibold">Cafe Settlement Status</Label>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={loadingSettlementStatus}
                      onClick={async () => {
                        setLoadingSettlementStatus(true);
                        try {
                          const { data, error } = await supabase
                            .from('cafes')
                            .select('id, name, razorpay_linked_account_id, razorpay_fund_account_id, razorpay_account_verified, is_active')
                            .eq('is_active', true)
                            .order('name');
                          if (error) throw error;
                          setCafeSettlementStatus(data || []);
                        } catch (err) {
                          toast({ title: 'Error', description: String(err), variant: 'destructive' });
                        } finally {
                          setLoadingSettlementStatus(false);
                        }
                      }}
                    >
                      <RefreshCw className="h-3 w-3 mr-1" />
                      {loadingSettlementStatus ? 'Loading...' : 'Check Status'}
                    </Button>
                  </div>
                  {cafeSettlementStatus.length > 0 && (
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {cafeSettlementStatus.map((c: any) => (
                        <div key={c.id} className="flex items-center justify-between p-2 border rounded text-sm">
                          <span className="font-medium">{c.name}</span>
                          <div className="flex items-center gap-1">
                            {c.razorpay_linked_account_id && c.razorpay_account_verified ? (
                              <Badge variant="default" className="bg-green-600 text-xs">
                                <CheckCircle2 className="h-3 w-3 mr-1" /> Ready
                              </Badge>
                            ) : c.razorpay_linked_account_id || c.razorpay_fund_account_id ? (
                              <Badge variant="secondary" className="text-xs">
                                <Clock className="h-3 w-3 mr-1" /> Pending Verification
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-xs text-gray-500">
                                <XCircle className="h-3 w-3 mr-1" /> Not Onboarded
                              </Badge>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <Separator />

                {/* Onboard New Cafe */}
                <div>
                  <Label className="text-base font-semibold">Onboard Cafe for Auto-Settlement</Label>
                  <p className="text-xs text-gray-500 mb-3">
                    Enter cafe bank details to create a Razorpay linked account. Payments will auto-split after onboarding.
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">Cafe *</Label>
                      <Select value={settlementCafeId} onValueChange={setSettlementCafeId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select cafe" />
                        </SelectTrigger>
                        <SelectContent>
                          {cafes.map((c) => (
                            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">Account Holder Name *</Label>
                      <Input
                        value={bankHolderName}
                        onChange={(e) => setBankHolderName(e.target.value)}
                        placeholder="Cafe Owner Full Name"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Account Number *</Label>
                      <Input
                        value={bankAccountNumber}
                        onChange={(e) => setBankAccountNumber(e.target.value)}
                        placeholder="e.g. 1234567890"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">IFSC Code *</Label>
                      <Input
                        value={bankIfsc}
                        onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
                        placeholder="e.g. HDFC0001234"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Bank Name</Label>
                      <Input
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        placeholder="e.g. HDFC Bank"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Owner Email *</Label>
                      <Input
                        type="email"
                        value={ownerEmail}
                        onChange={(e) => setOwnerEmail(e.target.value)}
                        placeholder="owner@email.com"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Owner Phone *</Label>
                      <Input
                        value={ownerPhone}
                        onChange={(e) => setOwnerPhone(e.target.value)}
                        placeholder="+919XXXXXXXXX"
                      />
                    </div>
                  </div>

                  {onboardResult && (
                    <div className={`mt-3 p-3 rounded-lg text-sm ${onboardResult.success ? 'bg-green-50 border border-green-200 text-green-800' : 'bg-red-50 border border-red-200 text-red-800'}`}>
                      {onboardResult.success ? (
                        <>
                          <p className="font-medium">✅ {onboardResult.message}</p>
                          {onboardResult.linked_account_id && <p>Linked Account: {onboardResult.linked_account_id}</p>}
                          {onboardResult.fund_account_id && <p>Fund Account: {onboardResult.fund_account_id}</p>}
                          <p>Method: {onboardResult.method}</p>
                        </>
                      ) : (
                        <p>❌ {onboardResult.error}</p>
                      )}
                    </div>
                  )}

                  <Button
                    className="w-full mt-3"
                    disabled={onboardingCafe}
                    onClick={async () => {
                      if (!settlementCafeId || !bankHolderName || !bankAccountNumber || !bankIfsc || !ownerEmail || !ownerPhone) {
                        toast({ title: 'Missing fields', description: 'All required fields must be filled', variant: 'destructive' });
                        return;
                      }
                      setOnboardingCafe(true);
                      setOnboardResult(null);
                      try {
                        const { data, error } = await supabase.functions.invoke('razorpay-onboard-cafe', {
                          body: {
                            cafeId: settlementCafeId,
                            accountHolderName: bankHolderName,
                            accountNumber: bankAccountNumber,
                            ifscCode: bankIfsc,
                            bankName: bankName || undefined,
                            ownerEmail: ownerEmail,
                            ownerPhone: ownerPhone,
                          },
                        });
                        if (error) throw error;
                        setOnboardResult(data);
                        if (data?.success) {
                          toast({ title: '🏦 Cafe Onboarded!', description: `${data.cafe_name || 'Cafe'} is now ready for auto-settlement` });
                          // Reset form
                          setSettlementCafeId('');
                          setBankHolderName('');
                          setBankAccountNumber('');
                          setBankIfsc('');
                          setBankName('');
                          setOwnerEmail('');
                          setOwnerPhone('');
                        } else {
                          toast({ title: 'Onboarding Failed', description: data?.error || 'Check Razorpay Route API status', variant: 'destructive' });
                        }
                      } catch (err) {
                        toast({ title: 'Error', description: String(err), variant: 'destructive' });
                        setOnboardResult({ success: false, error: String(err) });
                      } finally {
                        setOnboardingCafe(false);
                      }
                    }}
                  >
                    {onboardingCafe ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                    ) : (
                      <Banknote className="h-4 w-4 mr-2" />
                    )}
                    {onboardingCafe ? 'Onboarding...' : 'Onboard Cafe for Auto-Settlement'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Create Cafe Modal */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Cafe</DialogTitle>
            <DialogDescription>Add a new cafe to the platform</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Cafe Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '').replace(/\s+/g, '');
                    setFormData({ ...formData, name, slug });
                  }}
                  placeholder="e.g., Banna's Chowki"
                />
              </div>
              <div>
                <Label htmlFor="slug">Slug *</Label>
                <Input
                  id="slug"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  placeholder="bannaschowki"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="type">Cafe Type *</Label>
              <Input
                id="type"
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                placeholder="e.g., Restaurant, Cafe, Fast Food"
              />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full min-h-[80px] px-3 py-2 border rounded-md"
                placeholder="Cafe description..."
              />
            </div>
            <div>
              <Label htmlFor="location">Location *</Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="e.g., GHS Hostel, MUJ"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="phone">Phone *</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+91-XXXXXXXXXX"
                />
              </div>
              <div>
                <Label htmlFor="hours">Hours *</Label>
                <Input
                  id="hours"
                  value={formData.hours}
                  onChange={(e) => setFormData({ ...formData, hours: e.target.value })}
                  placeholder="e.g., 11:00 AM - 2:00 AM"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="image_url">Image URL</Label>
              <Input
                id="image_url"
                value={formData.image_url}
                onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                placeholder="https://..."
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="subscription_plan">Subscription Plan</Label>
                <Select
                  value={formData.subscription_plan}
                  onValueChange={(value) => setFormData({ ...formData, subscription_plan: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="basic">Basic</SelectItem>
                    <SelectItem value="pro">Pro</SelectItem>
                    <SelectItem value="enterprise">Enterprise</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="monthly_subscription_fee">Monthly Fee (₹)</Label>
                <Input
                  id="monthly_subscription_fee"
                  type="number"
                  value={formData.monthly_subscription_fee}
                  onChange={(e) => setFormData({ ...formData, monthly_subscription_fee: parseFloat(e.target.value) || 0 })}
                  placeholder="0"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="subscription_status">Subscription Status</Label>
              <Select
                value={formData.subscription_status}
                onValueChange={(value) => setFormData({ ...formData, subscription_status: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="trial">Trial</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                  <SelectItem value="expired">Expired</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>Cancel</Button>
            <Button onClick={async () => {
              try {
                const { data, error } = await supabase
                  .from('cafes')
                  .insert({
                    ...formData,
                    subscription_start_date: new Date().toISOString(),
                    subscription_end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
                    next_payment_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
                  })
                  .select()
                  .single();
                
                if (error) throw error;
                
                // Log audit event
                if (user?.id && data) {
                  await auditActions.createCafe(user.id, data.id, formData.name);
                }
                
                toast({
                  title: "Success",
                  description: "Cafe created successfully",
                });
                setIsCreateModalOpen(false);
                fetchCafes();
              } catch (error: any) {
                toast({
                  title: "Error",
                  description: error.message || "Failed to create cafe",
                  variant: "destructive"
                });
              }
            }}>Create Cafe</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Cafe Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Cafe</DialogTitle>
            <DialogDescription>Update cafe information</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-name">Cafe Name *</Label>
                <Input
                  id="edit-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="edit-slug">Slug *</Label>
                <Input
                  id="edit-slug"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="edit-type">Cafe Type *</Label>
              <Input
                id="edit-type"
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="edit-description">Description</Label>
              <textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full min-h-[80px] px-3 py-2 border rounded-md"
              />
            </div>
            <div>
              <Label htmlFor="edit-location">Location *</Label>
              <Input
                id="edit-location"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-phone">Phone *</Label>
                <Input
                  id="edit-phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="edit-hours">Hours *</Label>
                <Input
                  id="edit-hours"
                  value={formData.hours}
                  onChange={(e) => setFormData({ ...formData, hours: e.target.value })}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="edit-image_url">Image URL</Label>
              <Input
                id="edit-image_url"
                value={formData.image_url}
                onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-subscription_plan">Subscription Plan</Label>
                <Select
                  value={formData.subscription_plan}
                  onValueChange={(value) => setFormData({ ...formData, subscription_plan: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="basic">Basic</SelectItem>
                    <SelectItem value="pro">Pro</SelectItem>
                    <SelectItem value="enterprise">Enterprise</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="edit-monthly_subscription_fee">Monthly Fee (₹)</Label>
                <Input
                  id="edit-monthly_subscription_fee"
                  type="number"
                  value={formData.monthly_subscription_fee}
                  onChange={(e) => setFormData({ ...formData, monthly_subscription_fee: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="edit-subscription_status">Subscription Status</Label>
              <Select
                value={formData.subscription_status}
                onValueChange={(value) => setFormData({ ...formData, subscription_status: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="trial">Trial</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                  <SelectItem value="expired">Expired</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Separator />
            <div className="space-y-4">
              <Label className="text-base font-semibold">Order Acceptance</Label>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="edit-accept-delivery">Accept Delivery Orders</Label>
                    <p className="text-xs text-gray-500">Allow customers to place delivery orders</p>
                  </div>
                  <Switch
                    id="edit-accept-delivery"
                    checked={formData.accept_delivery_orders}
                    onCheckedChange={(checked) => setFormData({ ...formData, accept_delivery_orders: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="edit-accept-table">Accept Table Orders</Label>
                    <p className="text-xs text-gray-500">Allow customers to place dine-in/table orders</p>
                  </div>
                  <Switch
                    id="edit-accept-table"
                    checked={formData.accept_table_orders}
                    onCheckedChange={(checked) => setFormData({ ...formData, accept_table_orders: checked })}
                  />
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditModalOpen(false)}>Cancel</Button>
            <Button onClick={async () => {
              if (!selectedCafe) return;
              try {
                // Get old values for audit log
                const oldValues = {
                  name: selectedCafe.name,
                  subscription_status: selectedCafe.subscription_status,
                  subscription_plan: selectedCafe.subscription_plan,
                  monthly_subscription_fee: selectedCafe.monthly_subscription_fee
                };
                
                // Determine manual_override based on order acceptance changes
                const isClosing = !formData.accept_delivery_orders && !formData.accept_table_orders;
                const wasClosedBefore = !selectedCafe.accept_delivery_orders && !selectedCafe.accept_table_orders;
                const manualOverrideUpdate: Record<string, any> = {};
                if (isClosing && !wasClosedBefore) {
                  // Manually closing — set override so cron doesn't re-open
                  manualOverrideUpdate.manual_override = true;
                  manualOverrideUpdate.manual_override_at = new Date().toISOString();
                } else if (!isClosing && wasClosedBefore) {
                  // Manually re-opening — clear override
                  manualOverrideUpdate.manual_override = false;
                  manualOverrideUpdate.manual_override_at = null;
                }
                
                const { error } = await supabase
                  .from('cafes')
                  .update({
                    ...formData,
                    ...manualOverrideUpdate,
                    updated_at: new Date().toISOString()
                  })
                  .eq('id', selectedCafe.id);
                
                if (error) throw error;
                
                // Log audit event
                if (user?.id) {
                  const changes: Record<string, any> = {};
                  if (oldValues.name !== formData.name) changes.name = { from: oldValues.name, to: formData.name };
                  if (oldValues.subscription_status !== formData.subscription_status) changes.subscription_status = { from: oldValues.subscription_status, to: formData.subscription_status };
                  if (oldValues.subscription_plan !== formData.subscription_plan) changes.subscription_plan = { from: oldValues.subscription_plan, to: formData.subscription_plan };
                  if (oldValues.monthly_subscription_fee !== formData.monthly_subscription_fee) changes.monthly_subscription_fee = { from: oldValues.monthly_subscription_fee, to: formData.monthly_subscription_fee };
                  
                  await auditActions.updateCafe(user.id, selectedCafe.id, formData.name, changes);
                }
                
                toast({
                  title: "Success",
                  description: "Cafe updated successfully",
                });
                setIsEditModalOpen(false);
                setSelectedCafe(null);
                fetchCafes();
              } catch (error: any) {
                toast({
                  title: "Error",
                  description: error.message || "Failed to update cafe",
                  variant: "destructive"
                });
              }
            }}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SuperAdminDashboard;

