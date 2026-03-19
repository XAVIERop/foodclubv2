import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Truck, 
  ChefHat, 
  Receipt, 
  Bell, 
  Grid, 
  List,
  Plus,
  RefreshCw,
  BarChart3,
  Settings,
  Users,
  Package,
  QrCode,
  Database,
  Download,
  TrendingUp,
  Volume2,
  ChevronDown,
  Search,
  Store,
  Image,
  Eye,
  EyeOff,
  Save,
  Upload,
  Link as LinkIcon,
  X,
  Tag,
  Percent,
  Edit,
  Trash2,
  Calendar,
  Clock as ClockIcon,
  Wallet
} from "lucide-react";
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { useScrollToTop } from '@/hooks/useScrollToTop';
import { useSoundNotifications } from '@/hooks/useSoundNotifications';
import { soundNotificationService } from '@/services/soundNotificationService';
import { useOrderSubscriptions, useNotificationSubscriptions } from '@/hooks/useSubscriptionManager';
import { useSimplePOSUpdates } from '@/hooks/useSimplePOSUpdates';
import { useCafeStaff } from '@/hooks/useCafeStaff';
import { orderPushNotificationService } from '@/services/orderPushNotificationService';
import { emailService } from '@/services/emailService';
import { getNextStatus as getContextualNextStatus } from '@/utils/statusFlow';
import StaffManagement from '@/components/StaffManagement';
import EnhancedOrderGrid from '@/components/EnhancedOrderGrid';
import MenuManagement from '@/components/MenuManagement';
import QuickStockToggle from '@/components/QuickStockToggle';
// Lazy load POSAnalytics to avoid loading recharts (391KB) on initial page load
const POSAnalytics = lazy(() => import('@/components/POSAnalytics'));
import ThermalPrinter from '@/components/ThermalPrinter';
import { thermalPrinterService, formatOrderForPrinting } from '@/api/thermalPrinter';
import { secureUnifiedPrintService } from '@/services/secureUnifiedPrintService';
import NotificationCenter from '@/components/NotificationCenter';
import SimplePrinterConfig from '@/components/SimplePrinterConfig';
import PrintNodeStatus from '@/components/PrintNodeStatus';
import BluetoothPrinterSetup from '@/components/BluetoothPrinterSetup';
import { bluetoothPrintService } from '@/services/bluetoothPrintService';
import ManualOrderEntry from '@/components/ManualOrderEntry';
import POSReports from '@/components/POSReports';
import TableManagement from '@/components/TableManagement';
import POSCustomers from '@/components/POSCustomers';
import POSCounterManager from '@/components/POSCounterManager';
import OrderNotificationSound from '@/components/OrderNotificationSound';
import Header from '@/components/Header';
import PasswordProtectedSection from '@/components/PasswordProtectedSection';
import CafeCancellationDialog from '@/components/CafeCancellationDialog';
import { autoCancellationService } from '@/services/autoCancellationService';
import { ImageCropper } from '@/components/ImageCropper';
import { uploadImageToImageKit, blobToFile } from '@/utils/imageUpload';
import { shouldShowGST, calculateGSTFromOrder } from '@/utils/gstUtils';
// import SimplePOSDebugger from '@/components/SimplePOSDebugger'; // Temporarily disabled due to React error

interface Order {
  payment_status?: 'pending' | 'paid' | 'failed' | 'refunded';
  id: string;
  order_number: string;
  status: 'received' | 'confirmed' | 'preparing' | 'ready' | 'on_the_way' | 'completed' | 'cancelled';
  total_amount: number;
  delivery_block: string;
  delivery_address?: string;
  delivery_notes?: string;
  payment_method: string;
  payment_status?: 'pending' | 'paid' | 'failed' | 'refunded';
  points_earned: number;
  estimated_delivery: string;
  created_at: string;
  status_updated_at: string;
  user_id: string;
  cafe_id: string;
  points_credited: boolean;
  phone_number?: string;
  customer_name?: string;
  subtotal?: number;
  tax_amount?: number;
  table_number?: string;
  delivered_by_staff_id?: string;
  cafe?: {
    id: string;
    name: string;
    type: string;
    location_scope?: 'ghs' | 'off_campus';
  };
  user?: {
    full_name: string;
    phone: string | null;
    block: string;
    email: string;
  };
}

interface OrderItem {
  id: string;
  menu_item_id: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  special_instructions?: string;
  menu_item: {
    name: string;
    description: string;
    is_vegetarian?: boolean;
  };
}

const POSDashboard = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<Order[]>([]);
  const [orderItems, setOrderItems] = useState<{[key: string]: OrderItem[]}>({});
  // Track previous payment statuses to detect payment confirmations
  const [previousPaymentStatuses, setPreviousPaymentStatuses] = useState<{[key: string]: string}>({});
  
  // Calculate completed orders for metrics
  const completedOrders = filteredOrders.filter(order => order.status === 'completed');
  const [loading, setLoading] = useState(true);
  const [updatingOrder, setUpdatingOrder] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [useCompactLayout, setUseCompactLayout] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [activeTab, setActiveTab] = useState('orders');
  
  // Track printed orders to prevent duplicates
  const [printedOrders, setPrintedOrders] = useState<Set<string>>(() => {
    // Initialize from localStorage if available
    try {
      const stored = localStorage.getItem('printedOrders');
      return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch {
      return new Set();
    }
  });
  
  // Cleanup printed orders tracking every hour to prevent memory issues
  useEffect(() => {
    const cleanupInterval = setInterval(() => {
      setPrintedOrders(new Set()); // Clear the tracking set
      console.log('🧹 AUTO-PRINT: Cleared printed orders tracking to prevent memory issues');
    }, 60 * 60 * 1000); // Every hour

    return () => clearInterval(cleanupInterval);
  }, []);

  useEffect(() => {
    bluetoothPrintService.initialize().then((ok) => {
      if (ok && bluetoothPrintService.getSavedConfig()) {
        bluetoothPrintService.autoConnect();
      }
    });
  }, []);

  const [cafeId, setCafeId] = useState<string | null>(null);
  const [cafeName, setCafeName] = useState<string>('');
  // Daily stock settings
  const [enableDailyStock, setEnableDailyStock] = useState<boolean>(false);
  const [stockResetTime, setStockResetTime] = useState<string>('11:00');
  const [updatingStockSettings, setUpdatingStockSettings] = useState<boolean>(false);
  // Tuesday non-veg restriction setting (for Banna's Chowki)
  const [tuesdayNonVegDisabled, setTuesdayNonVegDisabled] = useState<boolean>(false);
  const [updatingTuesdaySetting, setUpdatingTuesdaySetting] = useState<boolean>(false);
  // Menu items for stock tracking
  const [menuItems, setMenuItems] = useState<any[]>([]);
  // Cafe details editing state
  const [cafeDetails, setCafeDetails] = useState({
    name: '',
    phone: '',
    location: '',
    google_maps_link: '',
    description: '',
    image_url: '',
    type: ''
  });
  const [uploadingImage, setUploadingImage] = useState(false);
  const [showImageCropper, setShowImageCropper] = useState(false);
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [cafeVisibility, setCafeVisibility] = useState({
    show_name: true,
    show_rating: true,
    show_phone: true,
    show_location: true,
    show_description: true,
    show_image: true,
    show_cuisine_type: true
  });
  const [savingCafeDetails, setSavingCafeDetails] = useState(false);
  
  // Offers management state
  interface CafeOffer {
    id: string;
    cafe_id: string;
    name: string;
    description: string | null;
    offer_type: 'flat_item' | 'flat_category' | 'bogo' | 'min_order' | 'combination';
    discount_type: 'percentage' | 'fixed_amount';
    discount_value: number;
    applicable_to_type: 'item' | 'category' | 'all' | 'min_order' | null;
    applicable_to_ids: string[] | null;
    applicable_to_categories: string[] | null;
    bogo_buy_quantity: number | null;
    bogo_get_quantity: number | null;
    bogo_cheapest_free: boolean;
    min_order_amount: number | null;
    menu_type: 'regular' | 'table' | 'both' | null; // Which menu this offer applies to
    start_date: string | null;
    end_date: string | null;
    start_time: string | null;
    end_time: string | null;
    max_uses_per_customer: number | null;
    max_total_uses: number | null;
    current_uses: number;
    is_active: boolean;
    priority: number;
    created_at: string;
    updated_at: string;
  }
  const [offers, setOffers] = useState<CafeOffer[]>([]);
  const [loadingOffers, setLoadingOffers] = useState(false);
  const [isOfferDialogOpen, setIsOfferDialogOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState<CafeOffer | null>(null);
  const [deletingOffer, setDeletingOffer] = useState<CafeOffer | null>(null);
  const [offerFormData, setOfferFormData] = useState<Partial<CafeOffer>>({
    name: '',
    description: '',
    offer_type: 'flat_item',
    discount_type: 'percentage',
    discount_value: 10,
    applicable_to_type: 'item',
    applicable_to_ids: [],
    applicable_to_categories: [],
    bogo_buy_quantity: 1,
    bogo_get_quantity: 1,
    bogo_cheapest_free: true,
    min_order_amount: null,
    menu_type: 'both', // Default to both menus
    start_date: null,
    end_date: null,
    start_time: null,
    end_time: null,
    max_uses_per_customer: null,
    max_total_uses: null,
    is_active: true,
    priority: 0
  });
  const [savingOffer, setSavingOffer] = useState(false);
  const [menuItemsForOffers, setMenuItemsForOffers] = useState<any[]>([]);
  const [menuCategories, setMenuCategories] = useState<string[]>([]);
  
  const [showNoOrdersNotification, setShowNoOrdersNotification] = useState(true);
  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [orderTypeFilter, setOrderTypeFilter] = useState<'all' | 'delivery' | 'dine_in' | 'takeaway'>('all');
  const [sortBy, setSortBy] = useState<string>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  // Smart filtering: Hide pending payments by default
  const [showPendingPayments, setShowPendingPayments] = useState(false);
  
  // Auto-cancellation state
  const [autoCancelStatus, setAutoCancelStatus] = useState<{
    isRunning: boolean;
    isChecking: boolean;
  }>({ isRunning: false, isChecking: false });
  
  // Date range filter states
  const [dateRange, setDateRange] = useState<'today' | 'yesterday' | 'this_week' | 'last_week' | 'this_month' | 'custom' | 'all'>('today');
  const [customDateRange, setCustomDateRange] = useState<{
    startDate: string;
    endDate: string;
  }>({
    startDate: '',
    endDate: ''
  });
  const [isPrinterSetupOpen, setIsPrinterSetupOpen] = useState(false);
  const [isSettingsPrinterOpen, setIsSettingsPrinterOpen] = useState(false);
  const [activeCounterId, setActiveCounterId] = useState<string | null>(null);

  // Staff management
  const { staff, loading: staffLoading, getStaffDisplayName } = useCafeStaff(cafeId || undefined);

  // Scroll to top hook
  const { scrollToTopOnTabChange } = useScrollToTop();

  // Sound notification settings
  const {
    isEnabled: soundEnabled,
    volume: soundVolume,
    soundOption,
    setSoundOption,
    toggleSound,
    setVolume,
  } = useSoundNotifications();

  const fetchOrders = async (showRefreshIndicator = false) => {
    try {
      if (showRefreshIndicator) {
        setIsRefreshing(true);
      }
      
      // Debug: Log the cafeId being used
      console.log('🔍 POS Dashboard: Fetching orders for cafeId:', cafeId);
      console.log('🔍 POS Dashboard: CafeId type:', typeof cafeId);
      console.log('🔍 POS Dashboard: CafeId length:', cafeId?.length);
      console.log('🔍 POS Dashboard: Expected Munch Box cafeId: fecc62c0-2995-4376-8303-59c544d2c3e0');
      
      if (!cafeId) {
        console.error('❌ POS Dashboard: No cafeId available, cannot fetch orders');
        setOrders([]);
        return;
      }
      
      // Add cache-busting parameter to prevent stale data
      const cacheBuster = Date.now();
      console.log('POS Dashboard: Fetching orders with cache buster:', cacheBuster);
      
      // Get date range filter
      const dateFilter = getDateRangeFilter();
      
      // Build query with date filtering
      let query = supabase
        .from('orders')
        .select('*')
        .eq('cafe_id', cafeId)
        .neq('id', '00000000-0000-0000-0000-000000000000'); // Cache buster
      
      // Add date filtering if specified
      if (dateFilter) {
        if (dateFilter.startDate) {
          query = query.gte('created_at', dateFilter.startDate);
        }
        if (dateFilter.endDate) {
          query = query.lt('created_at', dateFilter.endDate);
        }
      }
      
      // First, try a simple query without joins
      const { data: simpleData, error: simpleError } = await query
        .order('created_at', { ascending: false });

      if (simpleError) {
        console.error('Simple query failed:', simpleError);
        throw simpleError;
      }

      console.log('Simple query successful, found orders:', simpleData?.length || 0);

      // If simple query works, try the full query with joins
      let fullQuery = supabase
        .from('orders')
        .select(`
          *,
          user:profiles(full_name, phone, block, email),
          cafe:cafes(name, description, location_scope, enable_gst, gst_rate, gstin, self_delivery, delivery_charge),
          order_items(
            id,
            menu_item_id,
            quantity,
            unit_price,
            total_price,
            special_instructions,
            menu_item:menu_items(name, description, is_vegetarian, category)
          ),
          applied_offers:order_applied_offers(
            id,
            offer_id,
            discount_amount,
            offer_name
          )
        `)
        .eq('cafe_id', cafeId)
        .neq('id', '00000000-0000-0000-0000-000000000000'); // Cache buster
      
      // Add date filtering to full query as well
      if (dateFilter) {
        if (dateFilter.startDate) {
          fullQuery = fullQuery.gte('created_at', dateFilter.startDate);
        }
        if (dateFilter.endDate) {
          fullQuery = fullQuery.lt('created_at', dateFilter.endDate);
        }
      }
      
      // OPTIMIZED: Add limit to prevent fetching all orders (reduces Disk I/O)
      // For "All Time": fetch more orders (5000), for date filters: 1000, for default: 100
      const orderLimit = dateRange === 'all' ? 5000 : (dateFilter ? 1000 : 100);
      
      const { data, error } = await fullQuery
        .order('created_at', { ascending: false })
        .limit(orderLimit);

      if (error) {
        console.error('Full query failed, using simple data:', error);
        console.error('Error details:', error.message, error.details, error.hint);
        // Use simple data if full query fails, but we need to transform it
        const transformedOrders = (simpleData || []).map(order => ({
          ...order,
          user: { full_name: 'Unknown', phone: null, block: 'Unknown', email: 'unknown@example.com' },
          order_items: []
        }));
        setOrders(transformedOrders);
        
        // Fetch order items separately for simple data
        const itemsData: {[key: string]: OrderItem[]} = {};
        const ordersWithoutItems: string[] = []; // Track orders missing items
        
        for (const order of transformedOrders) {
          console.log(`🔍 Fetching items for order ${order.id} (${order.order_number})`);
          const { data: items, error: itemsError } = await supabase
            .from('order_items')
            .select(`
              *,
              menu_item:menu_items(name, description, is_vegetarian, category)
            `)
            .eq('order_id', order.id);

          if (itemsError) {
            console.error(`❌ Error fetching items for order ${order.id}:`, itemsError);
            console.error('Items error details:', itemsError.message, itemsError.details, itemsError.hint);
            ordersWithoutItems.push(order.id);
          } else {
            console.log(`✅ Items for order ${order.id}:`, items?.length || 0, 'items');
            if (items && items.length > 0) {
              itemsData[order.id] = items;
              console.log('Items data:', items);
            } else {
              // Order exists but has no items - might be a race condition
              console.warn(`⚠️ Order ${order.order_number} (${order.id}) has no items - will retry fetching`);
              ordersWithoutItems.push(order.id);
            }
          }
        }
        console.log('Final itemsData:', itemsData);
        setOrderItems(itemsData);
        
        // Retry fetching items for orders that are missing items (race condition fix)
        if (ordersWithoutItems.length > 0) {
          console.log(`🔄 Retrying fetch for ${ordersWithoutItems.length} orders without items...`);
          setTimeout(async () => {
            const retryItemsData: {[key: string]: OrderItem[]} = {};
            for (const orderId of ordersWithoutItems) {
              try {
                const { data: items, error: itemsError } = await supabase
                  .from('order_items')
                  .select(`
                    *,
                    menu_item:menu_items(name, description, is_vegetarian, category)
                  `)
                  .eq('order_id', orderId);
                
                if (itemsError) {
                  console.error(`❌ Retry failed for order ${orderId}:`, itemsError);
                } else if (items && items.length > 0) {
                  console.log(`✅ Retry successful for order ${orderId}: found ${items.length} items`);
                  retryItemsData[orderId] = items;
                } else {
                  console.warn(`⚠️ Order ${orderId} still has no items after retry - may be a data issue`);
                }
              } catch (error) {
                console.error(`❌ Error retrying fetch for order ${orderId}:`, error);
              }
            }
            
            // Update order items with retry results
            if (Object.keys(retryItemsData).length > 0) {
              setOrderItems(prev => ({ ...prev, ...retryItemsData }));
              console.log('✅ Updated order items after retry:', retryItemsData);
            }
          }, 500); // Wait 500ms before retry to allow items to be inserted
        }
      } else {
        console.log('Full query successful, found orders:', data?.length || 0);
        console.log('Sample order data:', data?.[0]);
        
        const currentOrders = data || [];
        
        // Check for payment status changes (pending -> paid) and show notification
        currentOrders.forEach(order => {
          const previousStatus = previousPaymentStatuses[order.id];
          const currentStatus = order.payment_status || 'paid';
          
          // If payment changed from pending to paid, show notification
          if (previousStatus === 'pending' && currentStatus === 'paid' && order.status === 'received') {
            setUnreadNotifications(prev => prev + 1);

            toast({
              title: "💳 Payment Confirmed!",
              description: `Order #${order.order_number} payment received. Order is now ready to process.`,
              variant: "default",
              duration: 5000
            });

            if (soundEnabled) {
              soundNotificationService.updateSettings(soundEnabled, soundVolume, soundOption);
              void soundNotificationService.playOrderReceivedSound().catch(error => {
                console.error('Failed to play payment confirmation sound:', error);
              });
            }

            // Trigger auto-print once payment is confirmed for online-paid orders.
            setTimeout(() => {
              autoPrintReceiptWithCafeService(order as Order);
            }, 500);

            console.log('✅ Payment confirmed - order will appear in dashboard:', order.order_number);
          }
        });
        
        // Update previous payment statuses
        const newPaymentStatuses: {[key: string]: string} = {};
        currentOrders.forEach(order => {
          newPaymentStatuses[order.id] = order.payment_status || 'paid';
        });
        setPreviousPaymentStatuses(prev => ({ ...prev, ...newPaymentStatuses }));
        
        setOrders(currentOrders);
        setFilteredOrders(currentOrders);
        
        // Extract order items from the joined data
        const itemsData: {[key: string]: OrderItem[]} = {};
        const ordersWithoutItems: string[] = []; // Track orders missing items
        
        for (const order of data || []) {
          console.log(`🔍 Processing order ${order.id} (${order.order_number}):`, order.order_items?.length || 0, 'items');
          if (order.order_items && order.order_items.length > 0) {
            itemsData[order.id] = order.order_items;
            console.log('Order items:', order.order_items);
          } else {
            // Order exists but has no items - might be a race condition
            console.warn(`⚠️ Order ${order.order_number} (${order.id}) has no items - will retry fetching`);
            ordersWithoutItems.push(order.id);
          }
        }
        console.log('Final itemsData from joined query:', itemsData);
        setOrderItems(itemsData);
        
        // Retry fetching items for orders that are missing items (race condition fix)
        if (ordersWithoutItems.length > 0) {
          console.log(`🔄 Retrying fetch for ${ordersWithoutItems.length} orders without items...`);
          setTimeout(async () => {
            const retryItemsData: {[key: string]: OrderItem[]} = {};
            for (const orderId of ordersWithoutItems) {
              try {
                const { data: items, error: itemsError } = await supabase
                  .from('order_items')
                  .select(`
                    *,
                    menu_item:menu_items(name, description, is_vegetarian, category)
                  `)
                  .eq('order_id', orderId);
                
                if (itemsError) {
                  console.error(`❌ Retry failed for order ${orderId}:`, itemsError);
                } else if (items && items.length > 0) {
                  console.log(`✅ Retry successful for order ${orderId}: found ${items.length} items`);
                  retryItemsData[orderId] = items;
                } else {
                  console.warn(`⚠️ Order ${orderId} still has no items after retry - may be a data issue`);
                }
              } catch (error) {
                console.error(`❌ Error retrying fetch for order ${orderId}:`, error);
              }
            }
            
            // Update order items with retry results
            if (Object.keys(retryItemsData).length > 0) {
              setOrderItems(prev => ({ ...prev, ...retryItemsData }));
              console.log('✅ Updated order items after retry:', retryItemsData);
            }
          }, 500); // Wait 500ms before retry to allow items to be inserted
        }
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
      toast({
        title: "Error",
        description: "Failed to fetch orders",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  // Filter and sort orders
  useEffect(() => {
    let filtered = orders;

    // Smart Filtering: Hide pending payments by default (unless toggle is on)
    // Only hide if payment_status is 'pending' AND order is not dine-in/table order
    if (!showPendingPayments) {
      filtered = filtered.filter(order => {
        const isDineIn = order.order_type === 'dine_in' || order.order_type === 'table_order';
        // Show order if:
        // 1. Payment is not pending, OR
        // 2. It's a dine-in/table order (payment happens later), OR
        // 3. Order is already cancelled/completed (historical)
        return order.payment_status !== 'pending' || isDineIn || ['cancelled', 'completed'].includes(order.status);
      });
    }

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(order =>
        order.order_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (order.user?.full_name && order.user.full_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (order.user?.email && order.user.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (order.user?.block && order.user.block.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (order.customer_name && order.customer_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        order.delivery_block.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (order.table_number && order.table_number.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(order => order.status === statusFilter);
    }

    // Order type filter (delivery / dine-in / takeaway)
    if (orderTypeFilter !== 'all') {
      filtered = filtered.filter(order => {
        const orderType = String(order.order_type || '').toLowerCase();
        const deliveryBlock = String(order.delivery_block || '').toLowerCase();
        const isDineIn = orderType === 'dine_in' || orderType === 'table_order' || deliveryBlock === 'dine_in';
        const isTakeaway = orderType === 'takeaway' || deliveryBlock === 'takeaway';
        const isDelivery = !isDineIn && !isTakeaway;

        if (orderTypeFilter === 'dine_in') return isDineIn;
        if (orderTypeFilter === 'takeaway') return isTakeaway;
        return isDelivery;
      });
    }

    // Sort
    filtered.sort((a, b) => {
      let aValue: any = a[sortBy as keyof Order];
      let bValue: any = b[sortBy as keyof Order];

      if (sortBy === 'user') {
        aValue = a.customer_name || a.user?.full_name || '';
        bValue = b.customer_name || b.user?.full_name || '';
      }

      if (sortBy === 'created_at') {
        aValue = new Date(a.created_at).getTime();
        bValue = new Date(b.created_at).getTime();
      }

      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    setFilteredOrders(filtered);
  }, [orders, searchTerm, statusFilter, orderTypeFilter, sortBy, sortOrder, showPendingPayments]);

  // Function to credit points to user when order is completed (Cafe-specific system)
  const creditPointsToUser = async (orderId: string) => {
    try {
      console.log('POS Dashboard: Crediting points for completed order:', orderId);
      
      // Get the order details
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .select('user_id, points_earned, total_amount, cafe_id')
        .eq('id', orderId)
        .single() as any;

      if (orderError || !order) {
        console.error('Error fetching order for points crediting:', orderError);
        return;
      }

      if (!order.points_earned || order.points_earned <= 0) {
        console.log('No points to credit for this order');
        return;
      }

      // Use the cafe-specific loyalty system
      const { error: loyaltyError } = await (supabase as any)
        .rpc('update_cafe_loyalty_points', {
          p_user_id: order.user_id,
          p_cafe_id: order.cafe_id,
          p_order_id: orderId,
          p_order_amount: order.total_amount
        });

      if (loyaltyError) {
        console.error('Error updating cafe loyalty points:', loyaltyError);
        // Fallback: create manual transaction record
        const { error: fallbackError } = await supabase
          .from('cafe_loyalty_transactions')
          .insert({
            user_id: order.user_id,
            cafe_id: order.cafe_id,
            order_id: orderId,
            points_change: order.points_earned,
            transaction_type: 'earned',
            description: `Earned ${order.points_earned} points for completed order`
          } as any);

        if (fallbackError) {
          console.error('Error creating fallback loyalty transaction:', fallbackError);
        }
      }

      console.log(`✅ Successfully credited ${order.points_earned} points to user ${order.user_id} for cafe ${order.cafe_id}`);
      
    } catch (error) {
      console.error('Error in creditPointsToUser:', error);
      // Don't fail the order completion for points crediting errors
    }
  };

  const updateOrderStatus = async (orderId: string, newStatus: Order['status']) => {
    // Prevent multiple rapid updates
    if (updatingOrder === orderId) {
      console.log('POS Dashboard: Order update already in progress, ignoring');
      return;
    }
    
    // CRITICAL: Fetch latest order data from database to check payment_status
    // Don't rely on local state which may be stale if payment was just received
    const { data: currentOrder, error: fetchError } = await supabase
      .from('orders')
      .select('status, payment_status, payment_method, order_type')
      .eq('id', orderId)
      .single();
    
    if (fetchError) {
      console.error('Error fetching order for status update:', fetchError);
      toast({
        title: "Error",
        description: "Failed to fetch order details. Please try again.",
        variant: "destructive"
      });
      return;
    }
    
    if (currentOrder) {
      // Prevent updating cancelled or completed orders
      if (currentOrder.status === 'cancelled' || currentOrder.status === 'completed') {
        toast({
          title: "Cannot Update Order",
          description: `Cannot update orders that are ${currentOrder.status}`,
          variant: "destructive"
        });
        return;
      }

      // CRITICAL: Prevent processing orders with pending payment (Razorpay/PhonePe)
      // Orders must have payment confirmed (payment_status = 'paid') before they can be processed
      // EXCEPTION: Dine-in orders can be processed even with pending payment (payment happens after eating)
      const isDineIn = currentOrder.order_type === 'dine_in' || currentOrder.order_type === 'table_order';
      if (currentOrder.payment_status === 'pending' && newStatus !== 'received' && !isDineIn) {
        toast({
          title: "Payment Pending",
          description: `This order has pending payment. Please wait for payment confirmation before processing. Payment method: ${currentOrder.payment_method || 'unknown'}`,
          variant: "destructive"
        });
        return;
      }
    }
    
    setUpdatingOrder(orderId);
    
    // OPTIMISTIC UPDATE: Update UI immediately for faster response
    const optimisticUpdate = () => {
      setOrders(prev => prev.map(order => 
        order.id === orderId 
          ? { 
              ...order, 
              status: newStatus,
              status_updated_at: new Date().toISOString()
            }
          : order
      ));
      setFilteredOrders(prev => prev.map(order => 
        order.id === orderId 
          ? { 
              ...order, 
              status: newStatus,
              status_updated_at: new Date().toISOString()
            }
          : order
      ));
    };
    
    // Apply optimistic update immediately
    optimisticUpdate();
    
    try {
      if (newStatus === 'completed') {
        // Credit points to user when order is completed (ASYNC - don't wait).
        // This runs in background and won't block the status update.
        creditPointsToUser(orderId).catch(error => {
          console.error('Background points crediting failed:', error);
        });
      }

      console.log('🔧 POS Dashboard: Updating order status securely:', { orderId, newStatus });
      const { data, error } = await supabase.functions.invoke('update-order-status-secure', {
        body: { orderId, newStatus },
      });

      console.log('🔧 POS Dashboard: Secure status update result:', { data, error });

      if (error) {
        throw error;
      }
      if (!data?.success || !data?.order) {
        throw new Error(data?.error || 'Failed to update order status');
      }

      // Show success toast immediately
      toast({
        title: "Status Updated",
        description: `Order status changed to ${newStatus.replace('_', ' ')}`,
      });

      // Refresh orders immediately for UI update
      fetchOrders().catch(error => {
        console.error('Error refreshing orders:', error);
      });

      // Move non-critical operations to background (don't await - let them run in parallel)
      if (data?.order) {
        const updatedOrder = data.order;
        
        // Background: Send push notification to customer (non-blocking)
        orderPushNotificationService.sendOrderStatusNotification({
          orderId: updatedOrder.id,
          orderNumber: updatedOrder.order_number || '',
          userId: updatedOrder.user_id,
          cafeId: updatedOrder.cafe_id,
          status: newStatus,
        }).catch(pushError => {
          console.error('❌ Push notification error:', pushError);
        });

        // Background: Send points-earned + review reminder on completion (non-blocking)
        if (newStatus === 'completed' && updatedOrder.user_id) {
          // Points earned notification
          if (updatedOrder.points_earned && updatedOrder.points_earned > 0) {
            orderPushNotificationService.sendPointsEarnedNotification(
              updatedOrder.user_id,
              updatedOrder.points_earned,
              cafeName || 'your favorite cafe',
              updatedOrder.id,
            ).catch(e => console.error('❌ Points notification error:', e));
          }

          // Review reminder notification (delayed slightly so it arrives after the "delivered" notification)
          setTimeout(() => {
            orderPushNotificationService.sendReviewReminderNotification(
              updatedOrder.user_id,
              updatedOrder.order_number || '',
              cafeName || 'the cafe',
              updatedOrder.id,
            ).catch(e => console.error('❌ Review reminder error:', e));
          }, 5000); // 5 second delay
        }

        // Background: Send email notification for 'confirmed' and 'completed' statuses only (non-blocking)
        if ((newStatus === 'confirmed' || newStatus === 'completed')) {
          // Run email sending in background (don't await - non-blocking)
          (async () => {
            try {
              const updatedOrder = data[0];
              console.log('📧 [POS] ========== STATUS UPDATE EMAIL START (BACKGROUND) ==========');
              console.log('📧 [POS] Sending status update email for:', newStatus, 'Order:', updatedOrder.order_number);
              
              // Fetch full order data with user and items for email
              // Try with GST fields first, fallback to basic fields if they don't exist
              let fullOrderData: any = null;
              let fullOrderError: any = null;
              
              // First try with GST fields
              const { data: orderDataWithGST, error: errorWithGST } = await supabase
              .from('orders')
              .select(`
                *,
                cafe: cafes(id, name, slug, enable_gst, gst_rate, gstin),
                user:profiles(id, email, full_name),
                order_items:order_items(
                  id,
                  quantity,
                  unit_price,
                  total_price,
                  special_instructions,
                  menu_item:menu_items(id, name, price)
                )
              `)
              .eq('id', orderId)
              .single();
            
            if (!errorWithGST && orderDataWithGST) {
              fullOrderData = orderDataWithGST;
            } else {
              // Fallback: try without GST fields (in case columns don't exist yet)
              console.warn('⚠️ [POS] Query with GST fields failed, trying without:', errorWithGST);
              const { data: orderDataBasic, error: errorBasic } = await supabase
                .from('orders')
                .select(`
                  *,
                  cafe: cafes(id, name, slug),
                  user:profiles(id, email, full_name),
                  order_items:order_items(
                    id,
                    quantity,
                    unit_price,
                    total_price,
                    special_instructions,
                    menu_item:menu_items(id, name, price)
                  )
                `)
                .eq('id', orderId)
                .single();
              
              if (!errorBasic && orderDataBasic) {
                fullOrderData = orderDataBasic;
              } else {
                fullOrderError = errorBasic || errorWithGST;
              }
            }

            console.log('📧 [POS] Full order data fetch result:', { 
              hasData: !!fullOrderData, 
              error: fullOrderError,
              orderItemsCount: fullOrderData?.order_items?.length || 0
            });

            if (!fullOrderError && fullOrderData) {
              const userEmail = fullOrderData.user?.email || fullOrderData.customer_email;
              console.log('📧 [POS] User email from order data:', userEmail, 'from:', {
                userEmail: fullOrderData.user?.email,
                customerEmail: fullOrderData.customer_email
              });
              
              if (userEmail) {
                console.log('📧 [POS] Calling emailService.sendOrderStatusUpdate...');
                const emailResult = await emailService.sendOrderStatusUpdate(
                  fullOrderData,
                  newStatus
                );

                console.log('📧 [POS] Email service result:', emailResult);

                if (emailResult.success) {
                  console.log('✅ [POS] Status update email sent successfully for:', newStatus);
                } else {
                  console.warn('⚠️ [POS] Failed to send status update email:', emailResult.error);
                  // Don't fail the status update if email fails
                }
              } else {
                console.log('📧 [POS] Skipping email - no user email available');
              }
            } else {
              console.warn('⚠️ [POS] Could not fetch full order data for email:', fullOrderError);
              console.warn('⚠️ [POS] Error details:', fullOrderError);
            }
            
              console.log('📧 [POS] ========== STATUS UPDATE EMAIL END (BACKGROUND) ==========');
            } catch (emailError) {
              console.error('❌ [POS] Email notification error:', emailError);
              console.error('❌ [POS] Error stack:', emailError instanceof Error ? emailError.stack : 'No stack trace');
              console.error('❌ [POS] ========== STATUS UPDATE EMAIL ERROR (BACKGROUND) ==========');
            }
          })();
        }
      }
    } catch (error) {
      console.error('Error updating order status:', error);
      
      // ROLLBACK: Revert optimistic update on error
      console.log('🔄 Rolling back optimistic update due to error');
      await fetchOrders(); // Refresh to get correct state
      
      const errorMessage = error.message || 'Unknown error occurred';
      toast({
        title: "Update Failed",
        description: `Failed to update order status: ${errorMessage}. Changes have been reverted.`,
        variant: "destructive"
      });
    } finally {
      setUpdatingOrder(null);
    }
  };

  const markPaymentReceived = async (orderId: string) => {
    try {
      console.log('💰 Marking payment as received for order:', orderId);
      const { data, error } = await supabase.functions.invoke('mark-order-payment-received', {
        body: { orderId },
      });

      if (error) {
        console.error('❌ Error marking payment as received:', error);
        throw error;
      }

      if (!data?.success) {
        throw new Error(data?.error || 'Failed to confirm payment');
      }

      console.log('✅ Payment marked as received:', data);

      // Update local state
      setOrders(prev => prev.map(order => 
        order.id === orderId 
          ? { ...order, payment_status: 'paid' }
          : order
      ));
      
      setFilteredOrders(prev => prev.map(order => 
        order.id === orderId 
          ? { ...order, payment_status: 'paid' }
          : order
      ));

      toast({
        title: "Payment Confirmed",
        description: "Payment has been marked as received. Order can now be processed.",
      });
      
      // Refresh orders to ensure consistency
      fetchOrders().catch(error => {
        console.error('Error refreshing orders after payment confirmation:', error);
      });
    } catch (error) {
      console.error('❌ Error marking payment as received:', error);
      toast({
        title: "Error",
        description: `Failed to mark payment as received: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      });
    }
  };

  const updateOrderStaff = async (orderId: string, staffId: string | null) => {
    try {
      console.log('🔄 Updating order staff:', { orderId, staffId });
      
      const { data, error } = await supabase
        .from('orders')
        .update({ delivered_by_staff_id: staffId })
        .eq('id', orderId)
        .select();

      if (error) {
        console.error('❌ Supabase error details:', error);
        console.error('❌ Error code:', error.code);
        console.error('❌ Error message:', error.message);
        console.error('❌ Error details:', error.details);
        console.error('❌ Error hint:', error.hint);
        throw error;
      }

      console.log('✅ Update successful:', data);

      // Update local state
      setOrders(prev => prev.map(order => 
        order.id === orderId 
          ? { ...order, delivered_by_staff_id: staffId }
          : order
      ));

      toast({
        title: "Staff Assigned",
        description: staffId ? "Staff member assigned to order" : "Staff assignment removed"
      });
    } catch (error) {
      console.error('❌ Error updating order staff:', error);
      toast({
        title: "Error",
        description: "Failed to update staff assignment",
        variant: "destructive"
      });
    }
  };

  // Auto-cancellation functions
  const handleManualAutoCancellation = async () => {
    try {
      const result = await autoCancellationService.triggerAutoCancellation();
      
      if (result.success && result.cancelled_count > 0) {
        toast({
          title: "Auto-Cancellation Complete",
          description: `${result.cancelled_count} orders were auto-cancelled: ${result.cancelled_orders.join(', ')}`,
        });
        
        // Refresh orders to show updated status
        await fetchOrders();
      } else {
        toast({
          title: "Auto-Cancellation Check",
          description: "No orders needed to be auto-cancelled",
        });
      }
    } catch (error) {
      console.error('Error in manual auto-cancellation:', error);
      toast({
        title: "Auto-Cancellation Error",
        description: "Failed to check for auto-cancellation",
        variant: "destructive"
      });
    }
  };

  const toggleAutoCancellation = () => {
    if (autoCancelStatus.isRunning) {
      autoCancellationService.stopPeriodicChecks();
      setAutoCancelStatus({ isRunning: false, isChecking: false });
      toast({
        title: "Auto-Cancellation Stopped",
        description: "Periodic auto-cancellation checks have been stopped",
      });
    } else {
      autoCancellationService.startPeriodicChecks();
      setAutoCancelStatus({ isRunning: true, isChecking: false });
      toast({
        title: "Auto-Cancellation Started",
        description: "Periodic auto-cancellation checks are now running (every 2 minutes)",
      });
    }
  };

  // Auto-cancel orders with pending payment > 15 minutes
  const cancelPendingPaymentOrders = async () => {
    try {
      const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
      
      // Find orders with pending payment older than 15 minutes
      const { data: pendingOrders, error: fetchError } = await supabase
        .from('orders')
        .select('id, order_number, payment_method, created_at')
        .eq('payment_status', 'pending')
        .neq('status', 'cancelled')
        .lt('created_at', fifteenMinutesAgo)
        .in('status', ['received']); // Only cancel received orders, not already processing

      if (fetchError) {
        console.error('Error fetching pending payment orders:', fetchError);
        return;
      }

      // Filter out dine-in/table orders (they pay later)
      const ordersToCancel = (pendingOrders || []).filter(order => {
        // We need to check order_type, but it's not in the select
        // Let's fetch full order details for orders that need cancellation
        return true; // Will filter in next step
      });

      if (ordersToCancel.length === 0) {
        return; // No orders to cancel
      }

      // Get full order details to check order_type
      const { data: fullOrders, error: fullError } = await supabase
        .from('orders')
        .select('id, order_number, order_type, payment_method, payment_status, created_at')
        .in('id', ordersToCancel.map(o => o.id));

      if (fullError) {
        console.error('Error fetching full order details:', fullError);
        return;
      }

      // Filter out dine-in/table orders
      const ordersToCancelFiltered = (fullOrders || []).filter(order => {
        const isDineIn = order.order_type === 'dine_in' || order.order_type === 'table_order';
        return !isDineIn && order.payment_status === 'pending';
      });

      if (ordersToCancelFiltered.length === 0) {
        return;
      }

      // Cancel these orders
      const orderIds = ordersToCancelFiltered.map(o => o.id);
      const { error: cancelError } = await supabase
        .from('orders')
        .update({
          status: 'cancelled',
          cancellation_reason: 'Payment timeout - payment not completed within 15 minutes',
          cancelled_at: new Date().toISOString()
        })
        .in('id', orderIds);

      if (cancelError) {
        console.error('Error cancelling pending payment orders:', cancelError);
        return;
      }

      if (ordersToCancelFiltered.length > 0) {
        console.log(`✅ Auto-cancelled ${ordersToCancelFiltered.length} orders due to payment timeout`);
        toast({
          title: "Payment Timeout",
          description: `${ordersToCancelFiltered.length} order(s) cancelled due to payment timeout (15 minutes)`,
          variant: "default"
        });
        
        // Refresh orders
        await fetchOrders();
      }
    } catch (error) {
      console.error('Error in payment timeout cancellation:', error);
    }
  };

  // Run payment timeout check every 2 minutes
  useEffect(() => {
    // Initial check
    cancelPendingPaymentOrders();
    
    // Set up interval to check every 2 minutes
    const interval = setInterval(() => {
      cancelPendingPaymentOrders();
    }, 2 * 60 * 1000); // 2 minutes

    return () => clearInterval(interval);
  }, []);

  // Initialize auto-cancellation service status
  useEffect(() => {
    const status = autoCancellationService.getStatus();
    setAutoCancelStatus(status);
  }, []);

  const autoPrintReceiptWithCafeService = async (order: Order) => {
    console.log('🚀 UNIFIED PRINT: Using Unified Print Service!');
    
    // Fetch cafe data to check if it's Grabit, Pizza Bakers, or Banna's Chowki
    let isGrabit = false;
    let isPizzaBakers = false;
    let isBannasChowki = false;
    
    if (order.cafe_id && cafeId) {
      const { data: cafeData } = await supabase
        .from('cafes')
        .select('name, slug')
        .eq('id', order.cafe_id)
        .single();
      
      if (cafeData) {
        const cafeName = cafeData.name?.toLowerCase() || '';
        const cafeSlug = cafeData.slug?.toLowerCase() || '';
        isGrabit = cafeName.includes('grabit') || cafeSlug === 'grabit';
        isPizzaBakers = cafeName.includes('pizza bakers');
        isBannasChowki = cafeName.includes('banna');
        
        console.log('🔍 AUTO-PRINT: Cafe check:', {
          cafeName: cafeData.name,
          cafeSlug: cafeData.slug,
          isGrabit,
          isPizzaBakers,
          isBannasChowki
        });
      }
    }
    
    // Check if this is Pizza Bakers - skip automatic printing
    if (isPizzaBakers) {
      console.log('🚫 AUTO-PRINT: Pizza Bakers - skipping automatic printing:', order.order_number);
      return;
    }
    
    // For Grabit orders, always print automatically (skip duplicate and age checks)
    if (isGrabit) {
      console.log('✅ AUTO-PRINT: Grabit order detected - will print automatically:', order.order_number);
      // Skip duplicate check for Grabit - always print
      // Skip age check for Grabit - always print
      // Only check status
      if (order.status !== 'received') {
        console.log('🚫 AUTO-PRINT: Grabit order not in received status, skipping:', order.order_number, 'Status:', order.status);
        return;
      }
    } else {
      // For other cafes, apply normal checks
      // Check if this order has already been auto-printed to prevent duplicates
      // Also check localStorage for persistence across page refreshes
      const storedPrinted = localStorage.getItem('printedOrders');
      const printedOrdersArray = storedPrinted ? JSON.parse(storedPrinted) : [];
      if (printedOrders.has(order.id) || printedOrdersArray.includes(order.id)) {
        console.log('🚫 AUTO-PRINT: Order already printed, skipping duplicate:', order.order_number);
        return;
      }
      
      // Check if order is too old (older than 5 minutes) to prevent printing stale orders
      const orderAge = Date.now() - new Date(order.created_at).getTime();
      const maxAge = 5 * 60 * 1000; // 5 minutes (reduced from 10)
      if (orderAge > maxAge) {
        console.log('🚫 AUTO-PRINT: Order too old, skipping auto-print:', order.order_number, 'Age:', Math.round(orderAge / 1000), 'seconds');
        return;
      }
      
      // Additional check: Only print orders that are in 'received' status
      if (order.status !== 'received') {
        console.log('🚫 AUTO-PRINT: Order not in received status, skipping:', order.order_number, 'Status:', order.status);
        return;
      }
    }
    
    try {
      console.log('Auto-printing with Unified Print Service for order:', order.order_number);
      
      // Fetch complete order data with user relations to get proper customer name
      // Explicitly include table_number and delivery_address to ensure they're included
      const { data: completeOrder, error: orderError } = await supabase
        .from('orders')
        .select(`
          *,
          table_number,
          delivery_address,
          user:profiles(full_name, phone, block),
          cafe:cafes(name, location)
        `)
        .eq('id', order.id)
        .single();

      if (orderError || !completeOrder) {
        console.error('Error fetching complete order data:', orderError);
        return;
      }
      
      // Debug: Log the complete order data to see what we're getting
      console.log('🔍 Complete Order Data:', {
        id: completeOrder.id,
        order_number: completeOrder.order_number,
        table_number: completeOrder.table_number,
        delivery_block: completeOrder.delivery_block,
        order_type: completeOrder.order_type,
        customer_name: completeOrder.customer_name
      });

      // Get order items with vegetarian status for Banna's Chowki split printing
      const { data: items, error: itemsError } = await supabase
        .from('order_items')
        .select(`
          id,
          quantity,
          unit_price,
          total_price,
          special_instructions,
          menu_item:menu_items(name, description, is_vegetarian)
        `)
        .eq('order_id', order.id);

      if (itemsError) {
        console.error('Error fetching order items:', itemsError);
        return;
      }

      // Debug: Log all items and their special instructions
      console.log('🔍 AUTO-PRINT: Order items fetched:', items?.length || 0);
      items?.forEach((item, index) => {
        console.log(`  Item ${index + 1}: ${item.menu_item?.name || 'Unknown'}, Special Instructions: "${item.special_instructions || 'NONE'}" (type: ${typeof item.special_instructions})`);
      });

      // Fetch applied offers for this order
      const { data: appliedOffers } = await supabase
        .from('order_applied_offers')
        .select('offer_name, discount_amount')
        .eq('order_id', completeOrder.id);

      // Calculate delivery charge from cafe settings or order
      let deliveryCharge = 0;
      if (completeOrder.order_type === 'delivery' && completeOrder.cafe) {
        // Fetch cafe to get delivery_charge
        const { data: cafeData } = await supabase
          .from('cafes')
          .select('delivery_charge, location_scope')
          .eq('id', completeOrder.cafe_id)
          .single();
        
        if (cafeData) {
          // Determine delivery charge based on actual delivery location
          // If delivery_block is OFF_CAMPUS or delivery_address exists, it's off-campus delivery
          const isOffCampusDelivery = completeOrder.delivery_block === 'OFF_CAMPUS' || 
                                     (completeOrder.delivery_address && completeOrder.delivery_address.trim() !== '');
          
          if (isOffCampusDelivery) {
            deliveryCharge = 25; // Off-campus delivery: ₹25
          } else {
            // On-campus delivery: use cafe's delivery_charge if set, otherwise use location_scope defaults
            deliveryCharge = cafeData.delivery_charge != null && cafeData.delivery_charge > 0
              ? cafeData.delivery_charge
              : (cafeData.location_scope === 'off_campus' ? 25 : 10);
          }
        }
      }

      // Create receipt data with complete cafe and customer information
      // IMPORTANT: Ensure table_number is passed correctly - it might be null, undefined, or empty string
      const tableNumber = completeOrder.table_number?.toString().trim() || '';
      
      const receiptData = {
        order_id: completeOrder.id,
        order_number: completeOrder.order_number,
        cafe_name: completeOrder.cafe?.name || 'Cafe',
        customer_name: completeOrder.customer_name || completeOrder.user?.full_name || 'Customer',
        customer_phone: completeOrder.phone_number || completeOrder.user?.phone || 'N/A',
        delivery_block: completeOrder.delivery_block || completeOrder.user?.block || 'N/A',
        table_number: tableNumber, // Explicitly pass table_number (even if empty)
        delivery_address: completeOrder.delivery_address || '',
        items: (items || []).map(item => {
          // For table orders, use delivery_notes from order if item doesn't have special_instructions
          // This ensures table order special instructions are printed in KOT
          let specialInstructions = item.special_instructions?.trim() || null;
          
          // If no item-level instructions and this is a table order, use order-level delivery_notes
          if (!specialInstructions && completeOrder.order_type === 'table_order' && completeOrder.delivery_notes) {
            specialInstructions = completeOrder.delivery_notes.trim() || null;
            console.log(`📝 Table Order: Using delivery_notes as special_instructions: "${specialInstructions}"`);
          }
          
          // Debug log for each item
          if (specialInstructions) {
            console.log(`✅ AUTO-PRINT: Item "${item.menu_item?.name}" has special instructions: "${specialInstructions}"`);
          }
          
          return {
            id: item.id,
            name: item.menu_item?.name || 'Item',
            quantity: item.quantity,
            unit_price: item.unit_price,
            total_price: item.total_price,
            special_instructions: specialInstructions, // Explicitly set to null if empty
            is_vegetarian: item.menu_item?.is_vegetarian ?? true // Default to true if not specified
          };
        }),
        subtotal: completeOrder.subtotal || 0,
        tax_amount: completeOrder.tax_amount || 0,
        discount_amount: completeOrder.discount_amount || 0, // Use actual discount from order
        offer_discounts: (appliedOffers || []).map(ao => ({
          name: ao.offer_name || 'Offer',
          amount: ao.discount_amount || 0
        })),
        final_amount: completeOrder.total_amount,
        payment_method: completeOrder.payment_method || 'COD',
        order_date: completeOrder.created_at,
        estimated_delivery: completeOrder.estimated_delivery || '30 minutes',
        points_earned: completeOrder.points_earned || 0,
        points_redeemed: 0,
        delivery_charge: deliveryCharge
      };
      
      // Debug logging for table orders
      console.log('🔍 POSDashboard ReceiptData:', {
        order_number: receiptData.order_number,
        table_number: receiptData.table_number,
        delivery_block: receiptData.delivery_block,
        delivery_address: receiptData.delivery_address,
        order_type: completeOrder.order_type
      });

      console.log('🚀 UNIFIED PRINT: Cafe ID:', cafeId);
      console.log('🚀 UNIFIED PRINT: Cafe name:', receiptData.cafe_name);
      console.log('🚀 UNIFIED PRINT: Customer name:', receiptData.customer_name);
      console.log('🚀 UNIFIED PRINT: Full receiptData:', receiptData);
      
      // Use Unified Print Service with cafe-specific routing
      if (!cafeId) {
        throw new Error('Cafe ID not available for printing');
      }
      
      // Banna's Chowki: Only print KOT automatically (not receipt)
      // KOT will automatically split into veg and non-veg
      let result;
      if (isBannasChowki) {
        console.log('🥬 AUTO-PRINT: Banna\'s Chowki - printing KOT only (veg + non-veg split)');
        result = await secureUnifiedPrintService.printKOT(receiptData, cafeId);
      } else {
        // For other cafes, print both KOT and Receipt
        result = await secureUnifiedPrintService.printBoth(receiptData, cafeId);
      }
      
      if (result.success) {
        console.log('✅ UNIFIED PRINT: Success!', result);
        if (isGrabit) {
          console.log('✅ AUTO-PRINT: Grabit receipt printed successfully:', order.order_number);
        }
        
        // Mark this order as printed to prevent duplicates (only for non-Grabit orders)
        // For Grabit, we don't mark as printed so it can be reprinted if needed
        // Banna's Chowki should be marked as printed to prevent duplicate KOT prints
        if (!isGrabit) {
          setPrintedOrders(prev => new Set(prev).add(order.id));
          
          // Also store in localStorage for persistence across page refreshes
          const printedOrdersArray = Array.from(printedOrders);
          printedOrdersArray.push(order.id);
          localStorage.setItem('printedOrders', JSON.stringify(printedOrdersArray));
          
          if (isBannasChowki) {
            console.log('✅ AUTO-PRINT: Banna\'s Chowki order marked as printed to prevent duplicates:', order.order_number);
          }
        }
        
        // Check if this is Banna's Chowki for split printing message
        const printMessage = isBannasChowki && result.method?.includes('split')
          ? `KOTs (Veg & Non-Veg) for order #${order.order_number} printed automatically`
          : isBannasChowki
          ? `KOT for order #${order.order_number} printed automatically`
          : `KOT and Receipt for order #${order.order_number} printed using ${result.method}${isGrabit ? ' (Auto-printed for Grabit)' : ''}`;
        
        toast({
          title: isBannasChowki ? "KOT Printed" : "Receipt Printed",
          description: printMessage,
        });
      } else {
        console.error('❌ UNIFIED PRINT: Failed:', result);
        toast({
          title: "Print Failed",
          description: `Failed to print receipt: ${result.error}`,
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('❌ UNIFIED PRINT: Error:', error);
      toast({
        title: "Print Error",
        description: `Error printing receipt: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      });
    }
  };

  const autoPrintReceipt = async (order: Order) => {
    console.log('🔄 autoPrintReceipt called - using Unified Print Service!');
    try {
      // Fetch order items for the new order
      const { data: items, error } = await supabase
        .from('order_items')
        .select(`
          *,
          menu_item:menu_items(name, description, is_vegetarian)
        `)
        .eq('order_id', order.id);

      if (error) {
        console.error('Error fetching order items:', error);
        return;
      }

      // Fetch applied offers for this order
      const { data: appliedOffers } = await supabase
        .from('order_applied_offers')
        .select('offer_name, discount_amount')
        .eq('order_id', order.id);

      // Calculate delivery charge from cafe settings or order
      let deliveryCharge = 0;
      if (order.order_type === 'delivery' && order.cafe_id) {
        const { data: cafeData } = await supabase
          .from('cafes')
          .select('delivery_charge, location_scope')
          .eq('id', order.cafe_id)
          .single();
        
        console.log('🔍 autoPrintReceipt - Order details:', {
          order_type: order.order_type,
          delivery_block: order.delivery_block,
          delivery_address: order.delivery_address,
          cafe_id: order.cafe_id
        });
        console.log('🔍 autoPrintReceipt - Cafe data:', cafeData);
        
        if (cafeData) {
          // Determine delivery charge based on actual delivery location
          // If delivery_block is OFF_CAMPUS or delivery_address exists, it's off-campus delivery
          const isOffCampusDelivery = order.delivery_block === 'OFF_CAMPUS' || 
                                     (order.delivery_address && order.delivery_address.trim() !== '');
          
          console.log('🔍 autoPrintReceipt - isOffCampusDelivery:', isOffCampusDelivery);
          
          if (isOffCampusDelivery) {
            deliveryCharge = 25; // Off-campus delivery: ₹25
            console.log('✅ autoPrintReceipt - Set delivery charge to ₹25 (off-campus)');
          } else {
            // On-campus delivery: use cafe's delivery_charge if set, otherwise use location_scope defaults
            deliveryCharge = cafeData.delivery_charge != null && cafeData.delivery_charge > 0
              ? cafeData.delivery_charge
              : (cafeData.location_scope === 'off_campus' ? 25 : 10);
            console.log('✅ autoPrintReceipt - Set delivery charge to ₹' + deliveryCharge + ' (on-campus, location_scope: ' + cafeData.location_scope + ')');
          }
        }
      }
      
      console.log('💰 autoPrintReceipt - Final deliveryCharge:', deliveryCharge);

      // Create receipt data with cafe information
      const receiptData = {
        order_id: order.id,
        order_number: order.order_number,
        cafe_name: order.cafe?.name || 'Cafe',
        customer_name: order.customer_name || order.user?.full_name || 'Customer',
        customer_phone: order.phone_number || order.user?.phone || 'N/A',
        delivery_block: order.delivery_block || order.user?.block || 'N/A',
        table_number: order.table_number || '',
        delivery_address: order.delivery_address || '',
        items: (items || []).map(item => ({
          id: item.id,
          name: item.menu_item?.name || 'Item',
          quantity: item.quantity,
          unit_price: item.unit_price,
          total_price: item.total_price,
          special_instructions: item.special_instructions,
          is_vegetarian: item.menu_item?.is_vegetarian ?? true // Default to true if not specified
        })),
        subtotal: order.subtotal || 0,
        tax_amount: order.tax_amount || 0,
        discount_amount: order.discount_amount || 0, // Use actual discount from order
        offer_discounts: (appliedOffers || []).map(ao => ({
          name: ao.offer_name || 'Offer',
          amount: ao.discount_amount || 0
        })),
        final_amount: order.total_amount,
        payment_method: order.payment_method || 'COD',
        order_date: order.created_at,
        estimated_delivery: order.estimated_delivery || '30 minutes',
        points_earned: order.points_earned || 0,
        points_redeemed: 0,
        delivery_charge: deliveryCharge
      };
      
      console.log('🔄 Unified Print Service: Cafe ID:', cafeId);
      console.log('🔄 Unified Print Service: Cafe name:', receiptData.cafe_name);
      console.log('💰 Unified Print Service: delivery_charge in receiptData:', receiptData.delivery_charge);
      
      // Use Unified Print Service with cafe-specific routing
      if (!cafeId) {
        console.error('Cafe ID not available for printing');
        return;
      }
      
      const result = await secureUnifiedPrintService.printBoth(receiptData, cafeId);
      
      if (result.success) {
        toast({
          title: "Receipt Printed",
          description: `KOT and Receipt for order #${order.order_number} printed using ${result.method}`,
        });
        return;
      } else {
        console.error('Unified Print Service failed:', result);
      }

      // Fallback to browser-based printing
      const generateThermalHTML = (orderData: Order, orderItems: any[]) => {
        console.log('  - Raw cafe name:', orderData.cafe?.name);
        console.log('  - Cafe name type:', typeof orderData.cafe?.name);
        console.log('  - Cafe name length:', orderData.cafe?.name?.length);
        console.log('  - Full orderData.cafe object:', orderData.cafe);
        
        const isChatkara = orderData.cafe?.name?.toLowerCase().includes('chatkara') || 
                           orderData.cafe?.name === 'CHATKARA' ||
                           orderData.cafe?.name?.toLowerCase() === 'chatkara';
        const isGrabit = orderData.cafe?.name?.toLowerCase().includes('grabit') || 
                         orderData.cafe?.name === 'GRABIT' ||
                         orderData.cafe?.name?.toLowerCase() === 'grabit' ||
                         orderData.cafe?.slug === 'grabit';
        const isFoodCourt = orderData.cafe?.name?.toLowerCase().includes('food court') || 
                           orderData.cafe?.name === 'FOOD COURT' ||
                           orderData.cafe?.name?.toLowerCase() === 'food court';
        
        console.log('  - Is Chatkara:', isChatkara);
        console.log('  - Is Grabit:', isGrabit);
        console.log('  - Is Food Court:', isFoodCourt);
        console.log('  - Chatkara check details:');
        console.log('    - includes("chatkara"):', orderData.cafe?.name?.toLowerCase().includes('chatkara'));
        console.log('    - equals "CHATKARA":', orderData.cafe?.name === 'CHATKARA');
        console.log('    - equals "chatkara":', orderData.cafe?.name?.toLowerCase() === 'chatkara');
        
        if (isChatkara || isGrabit) {
          console.log('✅ POSDashboard - Using Chatkara receipt format (for Chatkara or Grabit)');
          return generateChatkaraReceipt(orderData, orderItems);
        } else if (isFoodCourt) {
          console.log('✅ POSDashboard - Using Food Court receipt format');
          return generateFoodCourtReceipt(orderData, orderItems);
        } else {
          console.log('⚠️ POSDashboard - Cafe name not recognized, using default format');
          console.log('  - This might be the issue! Check cafe name in database');
          return generateMUJFoodClubReceipt(orderData, orderItems);
        }
      };

      const generateMUJFoodClubReceipt = (orderData: Order, orderItems: any[]) => {
        const orderDate = new Date(orderData.created_at);
        const dateStr = orderDate.toLocaleDateString('en-GB', { 
          day: '2-digit', 
          month: '2-digit', 
          year: 'numeric' 
        });
        const timeStr = orderDate.toLocaleTimeString('en-GB', { 
          hour: '2-digit', 
          minute: '2-digit' 
        });

        return `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <title>Receipt #${orderData.order_number}</title>
              <style>
                @media print {
                  body { 
                    width: 80mm; 
                    margin: 0; 
                    padding: 5mm;
                    font-size: 12px; 
                    font-family: 'Courier New', monospace;
                    line-height: 1.2;
                  }
                  .no-print { display: none; }
                }
                
                body {
                  font-family: 'Courier New', monospace;
                  line-height: 1.2;
                  color: #000;
                  width: 80mm;
                  margin: 0 auto;
                  background: white;
                }
                
                .header {
                  text-align: center;
                  border-bottom: 1px dashed #000;
                  padding-bottom: 10px;
                  margin-bottom: 15px;
                }
                
                .logo {
                  font-size: 18px;
                  font-weight: bold;
                  margin-bottom: 5px;
                }
                
                .subtitle {
                  font-size: 12px;
                  color: #666;
                }
                
                .order-info {
                  margin-bottom: 15px;
                }
                
                .info-row {
                  display: flex;
                  justify-content: space-between;
                  margin-bottom: 3px;
                }
                
                .items-section {
                  border-bottom: 1px dashed #000;
                  padding-bottom: 10px;
                  margin-bottom: 15px;
                }
                
                .item-row {
                  display: flex;
                  justify-content: space-between;
                  margin-bottom: 5px;
                }
                
                .item-name {
                  flex: 1;
                  margin-right: 10px;
                }
                
                .item-details {
                  text-align: right;
                  min-width: 80px;
                }
                
                .total-section {
                  text-align: right;
                  font-weight: bold;
                  font-size: 14px;
                }
                
                .footer {
                  text-align: center;
                  margin-top: 20px;
                  font-size: 10px;
                  color: #666;
                  border-top: 1px dashed #000;
                  padding-top: 10px;
                }
              </style>
            </head>
            <body>
              <div class="header">
                <div class="logo">FOOD CLUB</div>
                <div class="subtitle">Delicious Food, Great Service</div>
                <div class="subtitle">www.mujfoodclub.in</div>
              </div>
              
              <div class="order-info">
                <div class="info-row">
                  <span>Receipt #:</span>
                  <span>${orderData.order_number}</span>
                </div>
                <div class="info-row">
                  <span>Date:</span>
                  <span>${dateStr}</span>
                </div>
                <div class="info-row">
                  <span>Time:</span>
                  <span>${timeStr}</span>
                </div>
                <div class="info-row">
                  <span>Customer:</span>
                  <span>${orderData.customer_name || orderData.user?.full_name || 'Walk-in Customer'}</span>
                </div>
                <div class="info-row">
                  <span>Phone:</span>
                  <span>${orderData.phone_number || orderData.user?.phone || 'N/A'}</span>
                </div>
                <div class="info-row">
                  <span>Type:</span>
                  <span>${formatReceiptOrderType(orderData)}</span>
                </div>
              </div>
              
              <div class="items-section">
                <div class="info-row" style="font-weight: bold; margin-bottom: 8px;">
                  <span>Item</span>
                  <span>Qty × Price</span>
                  <span>Total</span>
                </div>
                ${orderItems.map(item => `
                  <div class="item-row">
                    <div class="item-name">${item.menu_item.name}</div>
                    <div class="item-details">${item.quantity} × ₹${item.unit_price}</div>
                    <div class="item-details">₹${item.total_price}</div>
                  </div>
                `).join('')}
              </div>
              
              <div class="total-section">
                <div class="info-row">
                  <span>Subtotal:</span>
                  <span>₹${orderData.subtotal}</span>
                </div>
                <div class="info-row">
                  <span>Tax (5%):</span>
                  <span>₹${orderData.tax_amount}</span>
                </div>
                <div class="info-row" style="font-size: 16px; margin-top: 8px;">
                  <span>TOTAL:</span>
                  <span>₹${orderData.total_amount}</span>
                </div>
              </div>
              
              <div class="footer">
                <div>Thank you for your order!</div>
                <div>Please collect your receipt</div>
                <div>For support: support@mujfoodclub.in</div>
              </div>
            </body>
          </html>
        `;
      };

      const generateChatkaraReceipt = (orderData: Order, orderItems: any[]) => {
        const orderDate = new Date(orderData.created_at);
        const dateStr = orderDate.toLocaleDateString('en-GB', { 
          day: '2-digit', 
          month: '2-digit', 
          year: 'numeric' 
        });
        const timeStr = orderDate.toLocaleTimeString('en-GB', { 
          hour: '2-digit', 
          minute: '2-digit' 
        });

        return `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <title>Receipt #${orderData.order_number}</title>
              <style>
                @media print {
                  body { 
                    width: 80mm; 
                    margin: 0; 
                    padding: 3mm;
                    font-size: 11px; 
                    font-family: 'Courier New', monospace;
                    line-height: 1.1;
                  }
                  .no-print { display: none; }
                }
                
                body {
                  font-family: 'Courier New', monospace;
                  line-height: 1.1;
                  margin: 0;
                  padding: 3mm;
                  width: 80mm;
                  font-size: 11px;
                }
                
                .receipt {
                  width: 100%;
                }
                
                .cafe-name {
                  font-size: 16px;
                  font-weight: bold;
                  text-align: center;
                  margin-bottom: 8px;
                  text-transform: uppercase;
                }
                
                .customer-info {
                  margin-bottom: 6px;
                  font-size: 10px;
                }
                
                .order-details {
                  margin-bottom: 6px;
                  font-size: 10px;
                }
                
                .items-table {
                  width: 100%;
                  border-collapse: collapse;
                  margin-bottom: 6px;
                  font-size: 10px;
                }
                
                .items-table th {
                  text-align: left;
                  border-bottom: 1px solid #000;
                  padding: 1px 0;
                  font-weight: normal;
                }
                
                .items-table td {
                  padding: 1px 0;
                }
                
                .items-table td:first-child {
                  font-size: 14px;
                  font-weight: bold;
                }
                
                .summary {
                  margin-top: 6px;
                  font-size: 10px;
                }
                
                .footer {
                  text-align: center;
                  margin-top: 8px;
                  font-size: 11px;
                  font-weight: bold;
                }
              </style>
            </head>
            <body>
              <div class="receipt">
                <div class="cafe-name">${orderData.cafe?.name || 'Chatkara'}</div>
                
                <div class="customer-info">
                  <div>${orderData.phone_number || orderData.user?.phone || 'N/A'} - ${formatReceiptOrderType(orderData)}</div>
                  <div>Name: ${orderData.customer_name || orderData.user?.full_name || 'WALK-IN'}</div>
                </div>
                
                <div class="order-details">
                  <div>Date: ${dateStr}</div>
                  <div>${timeStr}</div>
                  <div>${formatReceiptOrderType(orderData)}</div>
                  <div>Cashier: biller</div>
                  <div>Bill No.: ${orderData.order_number}</div>
                  <div>Token No.: ${orderData.order_number}</div>
                </div>
                
                <table class="items-table">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Qty.</th>
                      <th>Price</th>
                      <th>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${orderItems.map(item => `
                      <tr>
                        <td style="font-weight: bold;">${item.menu_item?.name || 'Unknown Item'}</td>
                        <td style="font-weight: bold;">${item.quantity}</td>
                        <td style="font-weight: bold;">${item.unit_price.toFixed(0)}</td>
                        <td style="font-weight: bold;">${item.total_price.toFixed(0)}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
                
                <div class="summary">
                  <div style="font-weight: bold;">Total Qty: ${orderItems.reduce((sum, item) => sum + item.quantity, 0)}</div>
                  ${(() => {
                    // Calculate subtotal from items
                    const itemsSubtotal = orderItems.reduce((sum, item) => sum + (item.total_price || 0), 0);
                    const discountAmount = orderData.discount_amount || 0;
                    const isDelivery = orderData.order_type === 'delivery';
                    // Calculate delivery charge based on actual delivery location
                    // First, try to use delivery_charge from order if available (from receiptData)
                    let deliveryCharge = 0;
                    if (isDelivery) {
                      // Check if order has delivery_charge field (from receiptData passed to print service)
                      // Use type assertion to access delivery_charge which may not be in Order interface
                      const orderWithCharge = orderData as any;
                      if (orderWithCharge.delivery_charge != null && orderWithCharge.delivery_charge > 0) {
                        deliveryCharge = orderWithCharge.delivery_charge;
                        console.log('📄 Chatkara Receipt - Using delivery_charge from order:', deliveryCharge);
                      } else {
                        // Fallback: Calculate based on delivery location
                        // If delivery_block is OFF_CAMPUS or delivery_address exists, it's off-campus delivery
                        const isOffCampusDelivery = orderData.delivery_block === 'OFF_CAMPUS' || 
                                                   (orderData.delivery_address && orderData.delivery_address.trim() !== '');
                        const cafeLocationScope = orderData.cafes?.location_scope || (orderData.cafe as any)?.location_scope;
                        if (isOffCampusDelivery) {
                          deliveryCharge = 25; // Off-campus delivery: ₹25
                          console.log('📄 Chatkara Receipt - Calculated off-campus delivery charge:', deliveryCharge);
                        } else {
                          // On-campus delivery: use cafe location_scope or default to ₹10
                          deliveryCharge = cafeLocationScope === 'off_campus' ? 25 : 10;
                          console.log('📄 Chatkara Receipt - Calculated on-campus delivery charge:', deliveryCharge, 'cafeLocationScope:', cafeLocationScope);
                        }
                      }
                    }
                    const grandTotal = itemsSubtotal - discountAmount + deliveryCharge;
                    
                    return `
                      <div style="font-weight: bold;">Sub Total: ${itemsSubtotal.toFixed(0)}</div>
                      ${discountAmount > 0 ? `<div style="font-weight: bold;">Discount: -${discountAmount.toFixed(0)}</div>` : ''}
                      ${deliveryCharge > 0 ? `<div style="font-weight: bold;">Delivery Charge: +${deliveryCharge.toFixed(0)}</div>` : ''}
                      <div style="font-weight: bold; font-size: 16px; margin-top: 8px;">Grand Total: ${grandTotal.toFixed(0)}rs</div>
                    `;
                  })()}
                </div>
                
                <div class="footer">
                  <div style="font-weight: bold;">Thanks Order Again</div>
                  <div style="font-weight: bold;">mujfoodclub.in</div>
                </div>
              </div>
            </body>
          </html>
        `;
      };

      const generateFoodCourtReceipt = (orderData: Order, orderItems: any[]) => {
        const orderDate = new Date(orderData.created_at);
        const dateStr = orderDate.toLocaleDateString('en-GB', { 
          day: '2-digit', 
          month: '2-digit', 
          year: '2-digit' 
        });
        const timeStr = orderDate.toLocaleTimeString('en-GB', { 
          hour: '2-digit', 
          minute: '2-digit' 
        });

        return `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <title>Receipt #${orderData.order_number}</title>
              <style>
                @media print {
                  body { 
                    width: 80mm; 
                    margin: 0; 
                    padding: 5mm;
                    font-size: 12px; 
                    font-family: 'Courier New', monospace;
                    line-height: 1.2;
                  }
                  .no-print { display: none; }
                }
                
                body {
                  font-family: 'Courier New', monospace;
                  line-height: 1.2;
                  color: #000;
                  width: 80mm;
                  margin: 0 auto;
                  background: white;
                }
                
                .header {
                  text-align: center;
                  border-bottom: 1px dashed #000;
                  padding-bottom: 10px;
                  margin-bottom: 15px;
                }
                
                .logo {
                  font-size: 16px;
                  font-weight: bold;
                  margin-bottom: 5px;
                }
                
                .subtitle {
                  font-size: 10px;
                  color: #666;
                }
                
                .order-info {
                  margin-bottom: 15px;
                }
                
                .info-row {
                  display: flex;
                  justify-content: space-between;
                  margin-bottom: 3px;
                }
                
                .items-section {
                  border-bottom: 1px dashed #000;
                  padding-bottom: 10px;
                  margin-bottom: 15px;
                }
                
                .item-row {
                  display: flex;
                  justify-content: space-between;
                  margin-bottom: 5px;
                }
                
                .item-name {
                  flex: 1;
                  margin-right: 10px;
                }
                
                .item-details {
                  text-align: right;
                  min-width: 80px;
                }
                
                .total-section {
                  text-align: right;
                  font-weight: bold;
                  font-size: 14px;
                }
                
                .footer {
                  text-align: center;
                  margin-top: 20px;
                  font-size: 10px;
                  color: #666;
                }
              </style>
            </head>
            <body>
              <div class="header">
                <div class="logo">The Food Court Co</div>
                <div class="subtitle">(MOMO STREET, GOBBLERS, KRISPP, TATA MYBRISTO)</div>
                <div class="subtitle">GSTIN: 08ADNPG4024A1Z2</div>
              </div>
              
              <div class="order-info">
                <div class="info-row">
                  <span>M:</span>
                  <span style="font-size: 16px; font-weight: bold;">${orderData.phone_number || orderData.user?.phone || 'N/A'}</span>
                </div>
                <div class="info-row">
                  <span>Name:</span>
                  <span>${orderData.customer_name || orderData.user?.full_name || 'Walk-in Customer'}</span>
                </div>
                <div class="info-row">
                  <span>Type:</span>
                  <span>${formatReceiptOrderType(orderData)}</span>
                </div>
                <div class="info-row">
                  <span>Date:</span>
                  <span>${dateStr} ${timeStr}</span>
                </div>
                <div class="info-row">
                  <span>${formatReceiptOrderType(orderData)}</span>
                  <span>Cashier: biller</span>
                </div>
                <div class="info-row">
                  <span>Bill No.:</span>
                  <span>${orderData.order_number.replace(/[^\d]/g, '')}</span>
                </div>
                <div class="info-row">
                  <span>Token No.:</span>
                  <span>${orderData.order_number.replace(/[^\d]/g, '')}</span>
                </div>
              </div>
              
              <div class="items-section">
                <div class="info-row" style="font-weight: bold; margin-bottom: 8px;">
                  <span>Item</span>
                  <span>Qty.</span>
                  <span>Price</span>
                  <span>Amount</span>
                </div>
                ${orderItems.map(item => `
                  <div class="item-row">
                    <div class="item-name">${item.menu_item.name}</div>
                    <div class="item-details">${item.quantity}</div>
                    <div class="item-details">${item.unit_price}.00</div>
                    <div class="item-details">${item.total_price}.00</div>
                  </div>
                `).join('')}
              </div>
              
              <div class="total-section">
                <div class="info-row">
                  <span>Total Qty:</span>
                  <span>${orderItems.reduce((sum, item) => sum + item.quantity, 0)}</span>
                </div>
                ${(() => {
                  // Calculate subtotal from items
                  const itemsSubtotal = orderItems.reduce((sum, item) => sum + (item.total_price || 0), 0);
                  const discountAmount = orderData.discount_amount || 0;
                  const isDelivery = orderData.order_type === 'delivery';
                  // Calculate delivery charge based on actual delivery location
                  // First, try to use delivery_charge from order if available (from receiptData)
                  let deliveryCharge = 0;
                  if (isDelivery) {
                    // Check if order has delivery_charge field (from receiptData passed to print service)
                    // Use type assertion to access delivery_charge which may not be in Order interface
                    const orderWithCharge = orderData as any;
                    if (orderWithCharge.delivery_charge != null && orderWithCharge.delivery_charge > 0) {
                      deliveryCharge = orderWithCharge.delivery_charge;
                      console.log('📄 Food Court Receipt - Using delivery_charge from order:', deliveryCharge);
                    } else {
                      // Fallback: Calculate based on delivery location
                      // If delivery_block is OFF_CAMPUS or delivery_address exists, it's off-campus delivery
                      const isOffCampusDelivery = orderData.delivery_block === 'OFF_CAMPUS' || 
                                                 (orderData.delivery_address && orderData.delivery_address.trim() !== '');
                      const cafeLocationScope = orderData.cafes?.location_scope || (orderData.cafe as any)?.location_scope;
                      if (isOffCampusDelivery) {
                        deliveryCharge = 25; // Off-campus delivery: ₹25
                        console.log('📄 Food Court Receipt - Calculated off-campus delivery charge:', deliveryCharge);
                      } else {
                        // On-campus delivery: use cafe location_scope or default to ₹10
                        deliveryCharge = cafeLocationScope === 'off_campus' ? 25 : 10;
                        console.log('📄 Food Court Receipt - Calculated on-campus delivery charge:', deliveryCharge, 'cafeLocationScope:', cafeLocationScope);
                      }
                    }
                  }
                  
                  // For Food Court, GST is calculated on subtotal before discount
                  const cgst = orderData.tax_amount ? (orderData.tax_amount / 2) : 0;
                  const sgst = orderData.tax_amount ? (orderData.tax_amount / 2) : 0;
                  
                  // Grand total = subtotal - discount + delivery + GST
                  const grandTotal = itemsSubtotal - discountAmount + deliveryCharge + (cgst + sgst);
                  
                  return `
                    <div class="info-row">
                      <span>Sub Total:</span>
                      <span>${itemsSubtotal.toFixed(0)}.00</span>
                    </div>
                    ${discountAmount > 0 ? `
                    <div class="info-row" style="color: green;">
                      <span>Discount:</span>
                      <span>-${discountAmount.toFixed(0)}.00</span>
                    </div>
                    ` : ''}
                    ${deliveryCharge > 0 ? `
                    <div class="info-row">
                      <span>Delivery Charge:</span>
                      <span>+${deliveryCharge.toFixed(0)}.00</span>
                    </div>
                    ` : ''}
                    ${(cgst + sgst) > 0 ? `
                    <div class="info-row">
                      <span>Govt. Taxes:</span>
                      <span>${(cgst + sgst).toFixed(2)}</span>
                    </div>
                    <div class="info-row" style="font-size: 10px; color: #666;">
                      <span>&nbsp;&nbsp;CGST @2.5%: ${cgst.toFixed(2)}</span>
                      <span>SGST @2.5%: ${sgst.toFixed(2)}</span>
                    </div>
                    ` : ''}
                    <div class="info-row">
                      <span>Round off:</span>
                      <span>+0.04</span>
                    </div>
                    <div class="info-row" style="font-size: 16px; margin-top: 8px;">
                      <span>Grand Total:</span>
                      <span>₹${grandTotal.toFixed(0)}.00</span>
                    </div>
                  `;
                })()}
              </div>
              
              <div class="footer">
                <div>Paid via: Other [UPI]</div>
                <div style="margin-top: 10px;">Thanks For Visit!!</div>
              </div>
            </body>
          </html>
        `;
      };

      // Open print window and auto-print
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        // Add delivery_charge to order object for receipt generation
        // Also ensure cafes relation is available if not already loaded
        const orderWithDeliveryCharge: any = {
          ...order,
          delivery_charge: deliveryCharge
        };
        // Ensure cafes relation is available for receipt generation
        if (!orderWithDeliveryCharge.cafes && order.cafe) {
          orderWithDeliveryCharge.cafes = { location_scope: order.cafe.location_scope };
        }
        console.log('📄 Receipt generation - delivery_charge:', deliveryCharge);
        console.log('📄 Receipt generation - order.delivery_block:', order.delivery_block);
        console.log('📄 Receipt generation - order.delivery_address:', order.delivery_address);
        const thermalHTML = generateThermalHTML(orderWithDeliveryCharge, items || []);
        printWindow.document.write(thermalHTML);
        printWindow.document.close();
        
        // Auto-print after a short delay
        setTimeout(() => {
          printWindow.print();
          printWindow.close();
        }, 1000);
      }

      toast({
        title: "Receipt Generated",
        description: `Receipt for order #${order.order_number} printed via browser (PIXEL DP80 not available)`,
      });

    } catch (error) {
      console.error('Error auto-printing receipt:', error);
      toast({
        title: "Print Error",
        description: "Failed to generate receipt automatically",
        variant: "destructive"
      });
    }
  };

  const handleOrderSelect = (order: Order) => {
    setSelectedOrder(order);
  };

  const handleCompactStatusUpdate = async (orderId: string, newStatus: Order['status']) => {
    await updateOrderStatus(orderId, newStatus);
    // Sound removed - only play sounds for new orders, not status updates
  };

  const getStatusIcon = (status: Order['status']) => {
    switch (status) {
      case 'received': return Clock;
      case 'confirmed': return CheckCircle;
      case 'preparing': return ChefHat;
      case 'on_the_way': return Truck;
      case 'completed': return CheckCircle;
      case 'cancelled': return AlertCircle;
      default: return Clock;
    }
  };

  const getStatusColor = (status: Order['status']) => {
    switch (status) {
      case 'received': return 'bg-blue-500';
      case 'confirmed': return 'bg-green-500';
      case 'preparing': return 'bg-yellow-500';
      case 'on_the_way': return 'bg-purple-500';
      case 'completed': return 'bg-green-600';
      case 'cancelled': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getNextStatus = (order: Order): Order['status'] | null => {
    // Context-aware status flow based on cafe location_scope and order delivery_block
    return getContextualNextStatus(order.status, {
      delivery_block: order.delivery_block,
      delivery_address: order.delivery_address,
      cafe: order.cafe ? {
        location_scope: order.cafe.location_scope || 'ghs'
      } : null
    });
  };

  const filterOrdersByStatus = (status: string) => {
    return filteredOrders.filter(order => order.status === status);
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleString('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  // Helper function to check if order is SWJ order
  const isSWJOrder = (order: Order): boolean => {
    return order.delivery_block?.startsWith('CLASS') || false;
  };

  // Helper function to format SWJ class number
  const formatSWJClass = (deliveryBlock: string | null | undefined): string => {
    if (!deliveryBlock || !deliveryBlock.startsWith('CLASS')) {
      return 'MUJ';
    }
    return `Class ${deliveryBlock.replace('CLASS', '')}`;
  };

  const formatOrderType = (order: Order) => {
    // Check if it's an SWJ order
    if (isSWJOrder(order)) {
      return `🚚 SWJ Delivery • ${formatSWJClass(order.delivery_block)}`;
    }
    // Check if it's a dine-in order
    if (order.delivery_block === 'DINE_IN') {
      return `🍽️ Dine In • Table ${order.table_number || 'N/A'}`;
    } else if (order.delivery_block === 'TAKEAWAY') {
      return '📦 Takeaway';
    } else {
      return `🚚 Delivery • Block ${order.delivery_block}`;
    }
  };

  const formatReceiptOrderType = (order: Order) => {
    // Check if it's an SWJ order
    if (isSWJOrder(order)) {
      return `SWJ Delivery - ${formatSWJClass(order.delivery_block)}`;
    }
    // Check if it's a dine-in order
    if (order.delivery_block === 'DINE_IN') {
      return `Dine In - Table ${order.table_number || 'N/A'}`;
    } else if (order.delivery_block === 'TAKEAWAY') {
      return 'Takeaway';
    } else {
      // For delivery orders, show the exact address if available, otherwise show block
      if (order.delivery_address && order.delivery_address.trim() !== '') {
        return `Delivery - ${order.delivery_address}`;
      } else if (order.delivery_block === 'OFF_CAMPUS') {
        return 'Delivery - Off Campus';
      } else {
        return `Delivery - Block ${order.delivery_block}`;
      }
    }
  };

  // Date range helper functions
  const getDateRangeFilter = () => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    switch (dateRange) {
      case 'today':
        // Fixed timezone handling - use local time boundaries
        const startOfToday = new Date(today);
        startOfToday.setHours(0, 0, 0, 0);
        
        const endOfToday = new Date(today);
        endOfToday.setHours(23, 59, 59, 999);
        
        return {
          startDate: startOfToday.toISOString(),
          endDate: endOfToday.toISOString()
        };
      
      case 'yesterday':
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        yesterday.setHours(0, 0, 0, 0);
        
        const endOfYesterday = new Date(today);
        endOfYesterday.setHours(0, 0, 0, 0);
        
        return {
          startDate: yesterday.toISOString(),
          endDate: endOfYesterday.toISOString()
        };
      
      case 'this_week':
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay());
        startOfWeek.setHours(0, 0, 0, 0);
        
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 7);
        endOfWeek.setHours(0, 0, 0, 0);
        
        return {
          startDate: startOfWeek.toISOString(),
          endDate: endOfWeek.toISOString()
        };
      
      case 'last_week':
        const startOfLastWeek = new Date(today);
        startOfLastWeek.setDate(today.getDate() - today.getDay() - 7);
        const endOfLastWeek = new Date(startOfLastWeek);
        endOfLastWeek.setDate(startOfLastWeek.getDate() + 7);
        return {
          startDate: startOfLastWeek.toISOString(),
          endDate: endOfLastWeek.toISOString()
        };
      
      case 'this_month':
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
        return {
          startDate: startOfMonth.toISOString(),
          endDate: endOfMonth.toISOString()
        };
      
      case 'custom':
        return {
          startDate: customDateRange.startDate ? new Date(customDateRange.startDate).toISOString() : '',
          endDate: customDateRange.endDate ? new Date(customDateRange.endDate).toISOString() : ''
        };
      
      case 'all':
      default:
        return null; // No date filter
    }
  };

  const formatDateRangeDisplay = () => {
    switch (dateRange) {
      case 'today':
        return 'Today';
      case 'yesterday':
        return 'Yesterday';
      case 'this_week':
        return 'This Week';
      case 'last_week':
        return 'Last Week';
      case 'this_month':
        return 'This Month';
      case 'custom':
        if (customDateRange.startDate && customDateRange.endDate) {
          const start = new Date(customDateRange.startDate).toLocaleDateString();
          const end = new Date(customDateRange.endDate).toLocaleDateString();
          return `${start} - ${end}`;
        }
        return 'Custom Range';
      case 'all':
        return 'All Time';
      default:
        return 'Today';
    }
  };

  // Fetch cafe name when cafeId changes
  useEffect(() => {
    const fetchCafeName = async () => {
      if (!cafeId) {
        setCafeName('');
        return;
      }

      try {
        const { data: cafe, error } = await supabase
          .from('cafes')
          .select('name')
          .eq('id', cafeId)
          .single();

        if (error) {
          console.error('Error fetching cafe name:', error);
          setCafeName('');
        } else if (cafe) {
          setCafeName(cafe.name);
        }
      } catch (error) {
        console.error('Error fetching cafe name:', error);
        setCafeName('');
      }
    };

    fetchCafeName();
  }, [cafeId]);

  // Fetch cafe stock settings and Tuesday non-veg setting
  useEffect(() => {
    const fetchCafeStockSettings = async () => {
      if (!cafeId) return;

      try {
        const { data, error } = await supabase
          .from('cafes')
          .select('enable_daily_stock, stock_reset_time, tuesday_nonveg_disabled, name')
          .eq('id', cafeId)
          .single();

        if (error) throw error;

        setEnableDailyStock(data?.enable_daily_stock || false);
        // Convert TIME to HH:MM format for input
        if (data?.stock_reset_time) {
          const timeStr = data.stock_reset_time;
          // Handle both "HH:MM:SS" and "HH:MM" formats
          setStockResetTime(timeStr.substring(0, 5));
        } else {
          setStockResetTime('11:00');
        }
        // Fetch Tuesday non-veg setting
        setTuesdayNonVegDisabled(data?.tuesday_nonveg_disabled || false);
      } catch (error: any) {
        console.error('Error fetching cafe stock settings:', error);
      }
    };

    fetchCafeStockSettings();
  }, [cafeId]);

  // Fetch cafe details for editing
  useEffect(() => {
    const fetchCafeDetails = async () => {
      if (!cafeId) return;

      try {
        const { data, error } = await supabase
          .from('cafes')
          .select('name, phone, location, google_maps_link, description, image_url, type, show_name, show_rating, show_phone, show_location, show_description, show_image, show_cuisine_type')
          .eq('id', cafeId)
          .single();

        if (error) throw error;

        if (data) {
          setCafeDetails({
            name: data.name || '',
            phone: data.phone || '',
            location: data.location || '',
            google_maps_link: data.google_maps_link || '',
            description: data.description || '',
            image_url: data.image_url || '',
            type: data.type || ''
          });
          setCafeVisibility({
            show_name: data.show_name !== false,
            show_rating: data.show_rating !== false,
            show_phone: data.show_phone !== false,
            show_location: data.show_location !== false,
            show_description: data.show_description !== false,
            show_image: data.show_image !== false,
            show_cuisine_type: data.show_cuisine_type !== false
          });
        }
      } catch (error: any) {
        console.error('Error fetching cafe details:', error);
      }
    };

    fetchCafeDetails();
  }, [cafeId]);

  // Fetch offers and menu items/categories for offers
  useEffect(() => {
    const fetchOffersData = async () => {
      if (!cafeId || activeTab !== 'offers') return;

      try {
        setLoadingOffers(true);
        
        // Fetch offers
        const { data: offersData, error: offersError } = await supabase
          .from('cafe_offers')
          .select('*')
          .eq('cafe_id', cafeId)
          .order('priority', { ascending: false })
          .order('created_at', { ascending: false });

        if (offersError) throw offersError;
        setOffers(offersData || []);

        // Fetch menu items for item selection
        const { data: itemsData, error: itemsError } = await supabase
          .from('menu_items')
          .select('id, name, category')
          .eq('cafe_id', cafeId)
          .order('category', { ascending: true })
          .order('name', { ascending: true });

        if (itemsError) throw itemsError;
        setMenuItemsForOffers(itemsData || []);

        // Extract unique categories
        const categorySet = new Set<string>();
        (itemsData || []).forEach((item: any) => {
          if (item.category && typeof item.category === 'string') {
            categorySet.add(item.category);
          }
        });
        setMenuCategories(Array.from(categorySet).sort());
      } catch (error: any) {
        console.error('Error fetching offers data:', error);
        toast({
          title: 'Error',
          description: 'Failed to load offers data',
          variant: 'destructive',
        });
      } finally {
        setLoadingOffers(false);
      }
    };

    fetchOffersData();
  }, [cafeId, activeTab]);

  // Offers management functions
  const handleCreateOffer = () => {
    setEditingOffer(null);
    setOfferFormData({
      name: '',
      description: '',
      offer_type: 'flat_item',
      discount_type: 'percentage',
      discount_value: 10,
      applicable_to_type: 'all', // Default to 'all' for flat discounts on entire order
      applicable_to_ids: null,
      applicable_to_categories: null,
      bogo_buy_quantity: 1,
      bogo_get_quantity: 1,
      bogo_cheapest_free: true,
      min_order_amount: null,
      menu_type: 'both', // Default to both menus
      start_date: null,
      end_date: null,
      start_time: null,
      end_time: null,
      max_uses_per_customer: null,
      max_total_uses: null,
      is_active: true,
      priority: 0
    });
    setIsOfferDialogOpen(true);
  };

  const handleEditOffer = (offer: CafeOffer) => {
    setEditingOffer(offer);
    setOfferFormData({
      name: offer.name,
      description: offer.description || '',
      offer_type: offer.offer_type,
      discount_type: offer.discount_type,
      discount_value: offer.discount_value,
      applicable_to_type: offer.applicable_to_type,
      applicable_to_ids: offer.applicable_to_ids || [],
      applicable_to_categories: offer.applicable_to_categories || [],
      bogo_buy_quantity: offer.bogo_buy_quantity || 1,
      bogo_get_quantity: offer.bogo_get_quantity || 1,
      bogo_cheapest_free: offer.bogo_cheapest_free,
      min_order_amount: offer.min_order_amount,
      menu_type: offer.menu_type || 'both', // Default to 'both' if not set
      start_date: offer.start_date ? offer.start_date.split('T')[0] : null,
      end_date: offer.end_date ? offer.end_date.split('T')[0] : null,
      start_time: offer.start_time || null,
      end_time: offer.end_time || null,
      max_uses_per_customer: offer.max_uses_per_customer,
      max_total_uses: offer.max_total_uses,
      is_active: offer.is_active,
      priority: offer.priority
    });
    setIsOfferDialogOpen(true);
  };

  const handleSaveOffer = async () => {
    if (!cafeId) return;
    if (!offerFormData.name) {
      toast({
        title: 'Validation Error',
        description: 'Please enter an offer name',
        variant: 'destructive',
      });
      return;
    }

    // Validate discount value for non-BOGO offers
    if (offerFormData.offer_type !== 'bogo' && (!offerFormData.discount_value || offerFormData.discount_value <= 0)) {
      toast({
        title: 'Validation Error',
        description: 'Please enter a valid discount value',
        variant: 'destructive',
      });
      return;
    }

    // Validate BOGO quantities
    if (offerFormData.offer_type === 'bogo') {
      if (!offerFormData.bogo_buy_quantity || offerFormData.bogo_buy_quantity < 1) {
        toast({
          title: 'Validation Error',
          description: 'Please enter a valid "Buy Quantity" (minimum 1)',
          variant: 'destructive',
        });
        return;
      }
      if (!offerFormData.bogo_get_quantity || offerFormData.bogo_get_quantity < 1) {
        toast({
          title: 'Validation Error',
          description: 'Please enter a valid "Get Quantity" (minimum 1)',
          variant: 'destructive',
        });
        return;
      }
    }

    // Validate category selection for flat_category offers
    if (offerFormData.offer_type === 'flat_category' && 
        offerFormData.applicable_to_type === 'category' &&
        (!offerFormData.applicable_to_categories || offerFormData.applicable_to_categories.length === 0)) {
      toast({
        title: 'Validation Error',
        description: 'Please select at least one category for this offer',
        variant: 'destructive',
      });
      return;
    }

    // Validate category/item selection for BOGO offers
    if (offerFormData.offer_type === 'bogo') {
      if (offerFormData.applicable_to_type === 'category' &&
          (!offerFormData.applicable_to_categories || offerFormData.applicable_to_categories.length === 0)) {
        toast({
          title: 'Validation Error',
          description: 'Please select at least one category for this BOGO offer',
          variant: 'destructive',
        });
        return;
      }
      if (offerFormData.applicable_to_type === 'item' &&
          (!offerFormData.applicable_to_ids || offerFormData.applicable_to_ids.length === 0)) {
        toast({
          title: 'Validation Error',
          description: 'Please select at least one item for this BOGO offer',
          variant: 'destructive',
        });
        return;
      }
    }

    try {
      setSavingOffer(true);

      const offerData: any = {
        cafe_id: cafeId,
        name: offerFormData.name,
        description: offerFormData.description || null,
        offer_type: offerFormData.offer_type,
        // For BOGO offers, discount_type and discount_value are not used, but we'll set defaults
        discount_type: offerFormData.offer_type === 'bogo' ? 'percentage' : offerFormData.discount_type,
        discount_value: offerFormData.offer_type === 'bogo' ? 0 : offerFormData.discount_value,
        applicable_to_type: offerFormData.applicable_to_type || (offerFormData.offer_type === 'bogo' ? 'all' : null),
        applicable_to_ids: offerFormData.applicable_to_ids && offerFormData.applicable_to_ids.length > 0 ? offerFormData.applicable_to_ids : null,
        applicable_to_categories: offerFormData.applicable_to_categories && offerFormData.applicable_to_categories.length > 0 ? offerFormData.applicable_to_categories : null,
        bogo_buy_quantity: offerFormData.offer_type === 'bogo' ? offerFormData.bogo_buy_quantity : null,
        bogo_get_quantity: offerFormData.offer_type === 'bogo' ? offerFormData.bogo_get_quantity : null,
        bogo_cheapest_free: offerFormData.offer_type === 'bogo' ? (offerFormData.bogo_cheapest_free ?? true) : null,
        min_order_amount: offerFormData.offer_type === 'min_order' ? offerFormData.min_order_amount : null,
        menu_type: offerFormData.menu_type || 'both', // Default to 'both' if not specified
        start_date: offerFormData.start_date ? `${offerFormData.start_date}T00:00:00Z` : null,
        end_date: offerFormData.end_date ? `${offerFormData.end_date}T23:59:59Z` : null,
        start_time: offerFormData.start_time || null,
        end_time: offerFormData.end_time || null,
        max_uses_per_customer: offerFormData.max_uses_per_customer || null,
        max_total_uses: offerFormData.max_total_uses || null,
        is_active: offerFormData.is_active ?? true,
        priority: offerFormData.priority || 0
      };

      if (editingOffer) {
        const { error } = await supabase
          .from('cafe_offers')
          .update(offerData)
          .eq('id', editingOffer.id);

        if (error) throw error;
        toast({
          title: 'Success',
          description: 'Offer updated successfully',
        });
      } else {
        const { error } = await supabase
          .from('cafe_offers')
          .insert(offerData);

        if (error) throw error;
        toast({
          title: 'Success',
          description: 'Offer created successfully',
        });
      }

      setIsOfferDialogOpen(false);
      // Refresh offers
      const { data: offersData } = await supabase
        .from('cafe_offers')
        .select('*')
        .eq('cafe_id', cafeId)
        .order('priority', { ascending: false })
        .order('created_at', { ascending: false });
      setOffers(offersData || []);
    } catch (error: any) {
      console.error('Error saving offer:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to save offer',
        variant: 'destructive',
      });
    } finally {
      setSavingOffer(false);
    }
  };

  const handleDeleteOffer = async () => {
    if (!deletingOffer || !cafeId) return;

    try {
      const { error } = await supabase
        .from('cafe_offers')
        .delete()
        .eq('id', deletingOffer.id)
        .eq('cafe_id', cafeId);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Offer deleted successfully',
      });

      setDeletingOffer(null);
      // Refresh offers
      const { data: offersData } = await supabase
        .from('cafe_offers')
        .select('*')
        .eq('cafe_id', cafeId)
        .order('priority', { ascending: false })
        .order('created_at', { ascending: false });
      setOffers(offersData || []);
    } catch (error: any) {
      console.error('Error deleting offer:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete offer',
        variant: 'destructive',
      });
    }
  };

  // Handle image file selection
  const handleImageFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: 'Invalid file',
        description: 'Please select an image file',
        variant: 'destructive',
      });
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: 'File too large',
        description: 'Please select an image smaller than 10MB',
        variant: 'destructive',
      });
      return;
    }

    // Create preview URL and show cropper
    const reader = new FileReader();
    reader.onload = (event) => {
      const imageSrc = event.target?.result as string;
      setImageToCrop(imageSrc);
      setShowImageCropper(true);
    };
    reader.readAsDataURL(file);
  };

  // Handle cropped image
  const handleCropComplete = async (croppedBlob: Blob) => {
    setShowImageCropper(false);
    setUploadingImage(true);

    try {
      // Convert blob to file
      const file = blobToFile(croppedBlob, `cafe-${cafeId}-${Date.now()}.jpg`);

      // Upload to ImageKit or Supabase Storage
      const result = await uploadImageToImageKit(file, undefined, '/cafe-images');

      if (result.success && result.url) {
        // Handle both ImageKit paths (starts with /) and Supabase full URLs
        let imageUrl = result.url;
        
        // If it's a full URL (Supabase), use it as-is
        // If it's a path (ImageKit), use it as-is
        if (!imageUrl.startsWith('http') && !imageUrl.startsWith('/')) {
          // If it's neither, prepend / to make it a path
          imageUrl = '/' + imageUrl;
        }
        
        setCafeDetails({ ...cafeDetails, image_url: imageUrl });
        toast({
          title: 'Success',
          description: 'Image uploaded successfully',
        });
      } else {
        throw new Error(result.error || 'Upload failed');
      }
    } catch (error: any) {
      toast({
        title: 'Upload failed',
        description: error.message || 'Failed to upload image',
        variant: 'destructive',
      });
    } finally {
      setUploadingImage(false);
      setImageToCrop(null);
    }
  };

  // Fetch menu items for stock warnings
  useEffect(() => {
    const fetchMenuItemsForStock = async () => {
      if (!cafeId || !enableDailyStock) {
        setMenuItems([]);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('menu_items')
          .select('id, name, daily_stock_quantity, current_stock_quantity')
          .eq('cafe_id', cafeId)
          .not('daily_stock_quantity', 'is', null);

        if (error) throw error;
        setMenuItems(data || []);
      } catch (error: any) {
        console.error('Error fetching menu items for stock warnings:', error);
      }
    };

    fetchMenuItemsForStock();
    // Refresh stock data every 30 seconds when daily stock is enabled
    const interval = enableDailyStock ? setInterval(fetchMenuItemsForStock, 30000) : null;
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [cafeId, enableDailyStock]);

  useEffect(() => {
    const fetchCafeId = async () => {
      if (!user || !profile) {
        console.log('POS Dashboard: No user or profile available');
        return;
      }

      try {
        console.log('POS Dashboard: Fetching cafeId for user:', user.id, 'profile:', profile);
        
        let foundCafeId: string | null = null;
        
        // First, always check cafe_staff table for both cafe_owner and cafe_staff
        // This is the most reliable source of truth
        console.log('POS Dashboard: Checking cafe_staff table for user:', user.id);
        const { data: staffData, error: staffError } = await supabase
          .from('cafe_staff')
          .select('cafe_id')
          .eq('user_id', user.id)
          .eq('is_active', true)
          .limit(1);

        if (staffError) {
          console.error('Error fetching staff data:', staffError);
        } else if (staffData && staffData.length > 0) {
          foundCafeId = staffData[0].cafe_id;
          console.log('✅ POS Dashboard: Found cafe_id from cafe_staff table:', foundCafeId);
        } else {
          console.log('POS Dashboard: No active staff record found in cafe_staff table');
        }

        // If cafe_staff lookup failed and user is cafe_owner, try profile.cafe_id as fallback
        if (!foundCafeId && profile.user_type === 'cafe_owner' && profile.cafe_id) {
          foundCafeId = profile.cafe_id;
          console.log('✅ POS Dashboard: Using profile.cafe_id as fallback:', foundCafeId);
        }

        // If still no cafe found, show error
        if (!foundCafeId) {
          console.error('❌ POS Dashboard: No cafe found for user. User type:', profile.user_type);
          toast({
            title: 'Cafe Not Found',
            description: 'You are not assigned to any cafe. Please contact support at +91 96258 51220.',
            variant: 'destructive',
          });
          return;
        }

        setCafeId(foundCafeId);
      } catch (error) {
        console.error('Error fetching cafe ID:', error);
        toast({
          title: 'Error',
          description: 'Failed to load cafe information. Please refresh the page.',
          variant: 'destructive',
        });
      }
    };

    fetchCafeId();
  }, [user, profile, toast]);

  // Debug effect to log current state
  useEffect(() => {
    console.log('POS Dashboard: Current state:', {
      user: user ? { id: user.id, email: user.email } : null,
      profile: profile ? { 
        id: profile.id, 
        user_type: profile.user_type, 
        cafe_id: profile.cafe_id,
        full_name: profile.full_name 
      } : null,
      cafeId: cafeId,
      ordersCount: orders.length,
      filteredOrdersCount: filteredOrders.length
    });

    // Additional debugging for Food Court specifically
    if (cafeId) {
      console.log('POS Dashboard: Checking if this is Food Court...');
      // Check if the cafeId corresponds to Food Court
      supabase
        .from('cafes')
        .select('id, name, accepting_orders, is_active')
        .eq('id', cafeId)
        .single()
        .then(({ data: cafe, error }) => {
          if (error) {
            console.error('POS Dashboard: Error fetching cafe info:', error);
          } else {
            console.log('POS Dashboard: Cafe info:', cafe);
            if (cafe && (cafe as any).name === 'FOOD COURT') {
              console.log('POS Dashboard: ✅ This is Food Court! Checking staff assignments...');
              supabase
                .from('cafe_staff')
                .select(`
                  id,
                  role,
                  is_active,
                  profiles!inner(email, full_name, user_type)
                `)
                .eq('cafe_id', cafeId)
                .then(({ data: staff, error: staffError }) => {
                  if (staffError) {
                    console.error('POS Dashboard: Error fetching Food Court staff:', staffError);
                  } else {
                    console.log('POS Dashboard: Food Court staff:', staff);
                    if (staff.length === 0) {
                      console.error('POS Dashboard: ❌ NO STAFF ASSIGNED TO FOOD COURT! This is the problem.');
                    } else {
                      console.log('POS Dashboard: ✅ Food Court has staff assigned');
                    }
                  }
                });
            }
          }
        });
    }
  }, [user, profile, cafeId, orders.length, filteredOrders.length]);

  // Set up simple, reliable polling-based updates
  const { isConnected, refreshOrders: manualRefreshOrders, testConnection } = useSimplePOSUpdates({
    cafeId,
    onNewOrder: async (newOrder) => {
      console.log('POS Dashboard: New order received via polling:', newOrder);
      fetchOrders();
      setUnreadNotifications(prev => prev + 1);
      
      // Play sound notification for new orders
      if (soundEnabled) {
        soundNotificationService.updateSettings(soundEnabled, soundVolume, soundOption);
        await soundNotificationService.playOrderReceivedSound();
      }

      // Auto-generate and print receipt for new orders using cafe-specific print service
      // Add deduplication check before printing
      const storedPrinted = localStorage.getItem('printedOrders');
      const printedOrdersArray = storedPrinted ? JSON.parse(storedPrinted) : [];
      if (printedOrdersArray.includes(newOrder.id)) {
        console.log('🚫 AUTO-PRINT: Order already in localStorage, skipping:', newOrder.order_number);
        return;
      }
      
      setTimeout(() => {
        autoPrintReceiptWithCafeService(newOrder as Order);
      }, 2000); // Wait 2 seconds for order data to be fetched
    },
    onOrderUpdate: (updatedOrder) => {
      console.log('POS Dashboard: Order update received via polling:', updatedOrder);
      
      // Always refresh orders for any update to ensure we have the latest data
      console.log('POS Dashboard: Refreshing orders due to polling update');
      fetchOrders(true); // Show refresh indicator
    }
  });

  // Note: Polling is now handled by useSimplePOSUpdates hook

  // Manual refresh function with enhanced error handling
  const handleManualRefresh = async () => {
    console.log('POS Dashboard: Manual refresh triggered');
    try {
      // Test connection first
      const connectionOk = await testConnection();
      if (!connectionOk) {
        toast({
          title: "Connection Error",
          description: "Cannot connect to database. Please check your connection.",
          variant: "destructive"
        });
        return;
      }

      // Refresh orders
      await fetchOrders(true); // Show refresh indicator
      
      // Also try the manual refresh from the hook
      try {
        await manualRefreshOrders();
      } catch (error) {
        console.warn('Manual refresh from hook failed:', error);
      }

      toast({
        title: "Refreshed",
        description: "Orders list has been refreshed successfully",
      });
    } catch (error) {
      console.error('Manual refresh error:', error);
      toast({
        title: "Refresh Failed",
        description: "Failed to refresh orders. Please try again.",
        variant: "destructive"
      });
    }
  };

  useEffect(() => {
    if (cafeId) {
      fetchOrders();
    }
  }, [cafeId, dateRange, customDateRange]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-16 pb-24 lg:pb-6">
      <Header />
      <div className="max-w-7xl mx-auto p-3 sm:p-6 space-y-4 sm:space-y-6">
        {/* Enhanced Header */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          {/* Main Header Row */}
          <div className="p-3 sm:p-6 border-b border-gray-100">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0">
              {/* Title Section */}
              <div className="flex items-center justify-between sm:justify-start space-x-2 sm:space-x-4 flex-1 min-w-0">
                <div className="min-w-0 flex-1">
                  <h1 className="text-lg sm:text-2xl font-bold text-gray-900 truncate">POS Dashboard</h1>
                  <p className="text-xs sm:text-sm text-gray-600 mt-1 hidden sm:block">Professional Point of Sale System</p>
                </div>
                
                {/* Status Badge */}
                <div className="flex items-center space-x-2 flex-shrink-0">
                  <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
                  <span className={`text-xs sm:text-sm font-medium ${isConnected ? 'text-green-600' : 'text-red-600'}`}>
                    {isConnected ? 'Connected' : 'Disconnected'}
                  </span>
                </div>
              </div>

              {/* User Profile & Actions */}
              <div className="flex items-center justify-between sm:justify-end space-x-2 sm:space-x-3 flex-shrink-0">
                {/* User Info */}
                <div className="text-right min-w-0 flex-shrink-0">
                  <div className="text-xs sm:text-sm font-medium text-gray-900 truncate max-w-[120px] sm:max-w-none">
                    {cafeName || 'Cafe'}
                  </div>
                  <div className="text-[10px] sm:text-xs text-gray-500 truncate">
                    {profile?.user_type?.replace('_', ' ').toUpperCase() || 'STAFF'}
                  </div>
                </div>

                {/* Primary Actions */}
                <div className="flex items-center space-x-1 sm:space-x-2 flex-shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate('/admin/menu-organizer')}
                    className="h-8 px-2 sm:px-3"
                  >
                    <List className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-1" />
                    <span className="hidden sm:inline">Menu</span>
                  </Button>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate('/cafe-earnings')}
                    className="h-8 px-2 sm:px-3"
                  >
                    <Wallet className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-1" />
                    <span className="hidden sm:inline">Earnings</span>
                  </Button>

                  <QuickStockToggle cafeId={cafeId} />

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate('/cafe-management?from=pos-dashboard')}
                    className="h-8 px-2 sm:px-3"
                  >
                    <Settings className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-1" />
                    <span className="hidden sm:inline">Management</span>
                  </Button>
                  
                  <Button 
                    onClick={handleManualRefresh} 
                    variant="outline" 
                    size="sm"
                    disabled={isRefreshing}
                    className="h-8 px-2 sm:px-3"
                  >
                    <RefreshCw className={`w-3 h-3 sm:w-4 sm:h-4 sm:mr-1 ${isRefreshing ? 'animate-spin' : ''}`} />
                    <span className="hidden sm:inline">{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Secondary Actions Row */}
          <div className="px-3 sm:px-6 py-3 sm:py-4 bg-gray-50 border-b border-gray-100">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0">
              {/* Automation Controls */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 min-w-0 flex-1">
                <span className="text-xs sm:text-sm font-medium text-gray-700 flex-shrink-0">Automation:</span>
                <div className="flex items-center flex-wrap gap-2 min-w-0">
                  <Button 
                    onClick={handleManualAutoCancellation}
                    variant="outline"
                    size="sm"
                    className="text-orange-600 border-orange-200 hover:bg-orange-50 h-8 px-2 sm:px-3 text-xs"
                  >
                    <AlertCircle className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-1" />
                    <span className="hidden sm:inline">Check Auto-Cancel</span>
                    <span className="sm:hidden">Check</span>
                  </Button>
                  <Button 
                    onClick={toggleAutoCancellation}
                    variant={autoCancelStatus.isRunning ? "destructive" : "outline"}
                    size="sm"
                    className={`h-8 px-2 sm:px-3 text-xs ${autoCancelStatus.isRunning ? "" : "text-green-600 border-green-200 hover:bg-green-50"}`}
                  >
                    <Clock className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-1" />
                    <span className="hidden sm:inline">{autoCancelStatus.isRunning ? 'Stop Auto-Cancel' : 'Start Auto-Cancel'}</span>
                    <span className="sm:hidden">{autoCancelStatus.isRunning ? 'Stop' : 'Start'}</span>
                  </Button>
                  {autoCancelStatus.isRunning && (
                    <Badge variant="secondary" className="text-[10px] sm:text-xs whitespace-nowrap">
                      Running (2min)
                    </Badge>
                  )}
                </div>
              </div>

              {/* System Info */}
              <div className="flex items-center space-x-2 sm:space-x-4 text-xs sm:text-sm text-gray-500 flex-shrink-0">
                {isRefreshing && (
                  <div className="flex items-center text-blue-600">
                    <RefreshCw className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-1 animate-spin" />
                    <span className="hidden sm:inline">Updating...</span>
                  </div>
                )}
                {cafeName && (
                  <div className="hidden lg:block truncate max-w-[150px]">
                    {cafeName}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Printer Configuration - MULTIPLE OPTIONS */}
        <Collapsible open={isPrinterSetupOpen} onOpenChange={setIsPrinterSetupOpen}>
          <CollapsibleTrigger asChild>
            <Button 
              variant="outline" 
              className="w-full justify-between bg-yellow-50 border-yellow-200 hover:bg-yellow-100"
            >
              <div className="flex items-center gap-2">
                <span className="font-bold text-yellow-800">🖨️ Printer Setup Options</span>
                <Badge variant="secondary" className="text-xs">Click to expand</Badge>
              </div>
              <ChevronDown className={`h-4 w-4 transition-transform ${isPrinterSetupOpen ? 'rotate-180' : ''}`} />
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-4">
        <div className="bg-yellow-50 border-2 border-yellow-200 p-4 rounded-lg">
          <p className="text-sm text-yellow-700 mb-4">
            Choose your preferred printing method. PrintNode is recommended for professional thermal printing.
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <h4 className="font-bold mb-2">Option 1: PrintNode Service (Recommended)</h4>
              <p className="text-xs text-gray-600 mb-2">Professional thermal printing service</p>
                  <PrintNodeStatus cafeId={cafeId} />
            </div>
            <div>
              <h4 className="font-bold mb-2">Option 2: Direct USB Printing</h4>
              <p className="text-xs text-gray-600 mb-2">Direct browser printing (may have page size issues)</p>
              <SimplePrinterConfig />
            </div>
          </div>
        </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Stock Warnings Banner */}
        {enableDailyStock && (() => {
          const lowStockItems = menuItems?.filter((item: any) => 
            item.daily_stock_quantity !== null && 
            item.current_stock_quantity !== null &&
            (item.current_stock_quantity <= 5 || item.current_stock_quantity < 0)
          ) || [];
          
          const criticalStockItems = lowStockItems.filter((item: any) => 
            item.current_stock_quantity < -10 || item.current_stock_quantity <= 0
          );
          
          if (lowStockItems.length > 0) {
            return (
              <div className={`rounded-lg p-4 border-2 ${
                criticalStockItems.length > 0 
                  ? 'bg-red-50 border-red-300' 
                  : 'bg-orange-50 border-orange-300'
              }`}>
                <div className="flex items-start gap-3">
                  <AlertCircle className={`h-5 w-5 mt-0.5 flex-shrink-0 ${
                    criticalStockItems.length > 0 ? 'text-red-600' : 'text-orange-600'
                  }`} />
                  <div className="flex-1">
                    <h3 className={`font-semibold mb-2 ${
                      criticalStockItems.length > 0 ? 'text-red-900' : 'text-orange-900'
                    }`}>
                      {criticalStockItems.length > 0 
                        ? `⚠️ Critical Stock Alert: ${criticalStockItems.length} item(s) out of stock or oversold beyond limit`
                        : `⚠️ Low Stock Alert: ${lowStockItems.length} item(s) running low`}
                    </h3>
                    <div className="space-y-2">
                      {lowStockItems.slice(0, 5).map((item: any) => (
                        <div key={item.id} className="flex items-center justify-between text-sm">
                          <span className="font-medium">{item.name}</span>
                          <Badge variant={item.current_stock_quantity < -10 ? 'destructive' : 'outline'} className="ml-2">
                            {item.current_stock_quantity < -10 
                              ? `Critical: ${item.current_stock_quantity}` 
                              : item.current_stock_quantity <= 0
                              ? `Out of Stock`
                              : `Only ${item.current_stock_quantity} left`}
                            {item.current_stock_quantity < 0 && item.current_stock_quantity >= -10 && (
                              <span className="ml-1 text-orange-600">(High cancellation risk)</span>
                            )}
                          </Badge>
                        </div>
                      ))}
                      {lowStockItems.length > 5 && (
                        <p className="text-sm text-muted-foreground">
                          ...and {lowStockItems.length - 5} more item(s). Check Inventory tab for details.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          }
          return null;
        })()}

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Total Orders ({formatDateRangeDisplay()})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{completedOrders.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Total Revenue ({formatDateRangeDisplay()})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                ₹{(
                  Math.round(
                    (completedOrders.reduce((sum, order) => sum + (Number(order.total_amount) || 0), 0) + Number.EPSILON) * 100
                  ) / 100
                ).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Pending Orders</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">
                {filteredOrders.filter(order => !['completed', 'cancelled'].includes(order.status)).length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Completed Orders</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {filteredOrders.filter(order => order.status === 'completed').length}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Navigation Tabs */}
        <Tabs 
          value={activeTab} 
          onValueChange={(value) => {
            setActiveTab(value);
            scrollToTopOnTabChange(value);
          }} 
          className="w-full"
        >
          {/* Mobile: Horizontal Scrollable Tabs | Desktop: Grid Layout */}
          <div className="w-full overflow-x-auto scrollbar-hide -mx-3 sm:mx-0 px-3 sm:px-0">
            <TabsList className="flex w-max sm:w-full gap-1 sm:gap-1 sm:flex-wrap">
              <TabsTrigger value="orders" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 sm:px-2">
                <Receipt className="w-3 h-3 sm:w-4 sm:h-4" />
                <span>Orders</span>
              </TabsTrigger>
              <TabsTrigger value="staff" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 sm:px-2">
                <Users className="w-3 h-3 sm:w-4 sm:h-4" />
                <span>Staff</span>
              </TabsTrigger>
              <TabsTrigger value="manual-order" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 sm:px-2">
                <Plus className="w-3 h-3 sm:w-4 sm:h-4" />
                <span>Manual</span>
              </TabsTrigger>
              <TabsTrigger value="reports" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 sm:px-2">
                <BarChart3 className="w-3 h-3 sm:w-4 sm:h-4" />
                <span>Reports</span>
              </TabsTrigger>
              <TabsTrigger value="analytics" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 sm:px-2">
                <BarChart3 className="w-3 h-3 sm:w-4 sm:h-4" />
                <span>Analytics</span>
              </TabsTrigger>
              <TabsTrigger value="database" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 sm:px-2">
                <Database className="w-3 h-3 sm:w-4 sm:h-4" />
                <span>Database</span>
              </TabsTrigger>
              <TabsTrigger value="inventory" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 sm:px-2">
                <Package className="w-3 h-3 sm:w-4 sm:h-4" />
                <span>Inventory</span>
              </TabsTrigger>
              <TabsTrigger value="customers" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 sm:px-2">
                <Users className="w-3 h-3 sm:w-4 sm:h-4" />
                <span>Customers</span>
              </TabsTrigger>
              <TabsTrigger value="print" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 sm:px-2">
                <Receipt className="w-3 h-3 sm:w-4 sm:h-4" />
                <span>Print</span>
              </TabsTrigger>
              <TabsTrigger value="cafe-details" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 sm:px-2">
                <Store className="w-3 h-3 sm:w-4 sm:h-4" />
                <span>Cafe</span>
              </TabsTrigger>
              <TabsTrigger value="offers" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 sm:px-2">
                <Tag className="w-3 h-3 sm:w-4 sm:h-4" />
                <span>Offers</span>
              </TabsTrigger>
              <TabsTrigger value="settings" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 px-3 sm:px-2">
                <Settings className="w-3 h-3 sm:w-4 sm:h-4" />
                <span>Settings</span>
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Orders Tab */}
          <TabsContent value="orders" className="space-y-6">
            {/* Pending Payments Badge - Smart Filtering */}
            {(() => {
              const pendingPaymentsCount = orders.filter(order => {
                const isDineIn = order.order_type === 'dine_in' || order.order_type === 'table_order';
                return order.payment_status === 'pending' && !isDineIn && !['cancelled', 'completed'].includes(order.status);
              }).length;

              // Always show the banner, even when count is 0 (so users know the feature exists)
              return (
                <div className={`flex items-center justify-between rounded-lg p-3 sm:p-4 ${
                  pendingPaymentsCount > 0 
                    ? 'bg-yellow-50 border border-yellow-200' 
                    : 'bg-gray-50 border border-gray-200'
                }`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      pendingPaymentsCount > 0 ? 'bg-yellow-100' : 'bg-gray-100'
                    }`}>
                      <Clock className={`w-4 h-4 ${
                        pendingPaymentsCount > 0 ? 'text-yellow-600' : 'text-gray-400'
                      }`} />
                    </div>
                    <div>
                      <h3 className={`font-semibold ${
                        pendingPaymentsCount > 0 ? 'text-yellow-800' : 'text-gray-600'
                      }`}>
                        {pendingPaymentsCount} Pending Payment{pendingPaymentsCount !== 1 ? 's' : ''}
                      </h3>
                      <p className={`text-sm ${
                        pendingPaymentsCount > 0 ? 'text-yellow-700' : 'text-gray-500'
                      }`}>
                        {pendingPaymentsCount > 0 
                          ? (showPendingPayments 
                              ? 'Showing orders waiting for payment confirmation' 
                              : 'Orders with pending payments are hidden')
                          : 'No pending payments. Orders with pending payments are hidden by default.'}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant={showPendingPayments ? "default" : "outline"}
                    size="sm"
                    onClick={() => setShowPendingPayments(!showPendingPayments)}
                    className="flex items-center gap-2"
                    disabled={pendingPaymentsCount === 0}
                  >
                    {showPendingPayments ? (
                      <>
                        <EyeOff className="w-4 h-4" />
                        Hide
                      </>
                    ) : (
                      <>
                        <Eye className="w-4 h-4" />
                        {pendingPaymentsCount > 0 ? `Show (${pendingPaymentsCount})` : 'Show Pending'}
                      </>
                    )}
                  </Button>
                </div>
              );
            })()}

            {/* Chatkara Auto-Print Notice */}
            {profile?.cafe_id === 'chatkara' && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                    <Receipt className="w-4 h-4 text-green-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-green-800">PIXEL DP80 Auto-Print Enabled</h3>
                    <p className="text-sm text-green-700">
                      Receipts will automatically print when new orders are received. 
                      Make sure your PIXEL DP80 thermal printer is connected and set as default.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Layout Toggle */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-blue-50 p-3 sm:p-4 rounded-lg border border-blue-200 gap-3 sm:gap-0">
              <div className="flex items-center space-x-2">
                <Button
                  variant={useCompactLayout ? "default" : "outline"}
                  size="sm"
                  onClick={() => setUseCompactLayout(true)}
                >
                  <Grid className="w-4 h-4 mr-2" />
                  Compact Grid
                </Button>
                <Button
                  variant={!useCompactLayout ? "default" : "outline"}
                  size="sm"
                  onClick={() => setUseCompactLayout(false)}
                >
                  <List className="w-4 h-4 mr-2" />
                  Detailed List
                </Button>
              </div>
              <div className="text-sm text-muted-foreground">
                {useCompactLayout ? 'Grid view for high-volume orders' : 'Detailed view for individual orders'}
              </div>
            </div>

            {/* Date Range Filter */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-blue-800">📅 Date Range:</span>
                  <span className="text-sm text-blue-700 bg-blue-100 px-2 py-1 rounded">
                    {formatDateRangeDisplay()}
                  </span>
                </div>
                
                <div className="flex flex-wrap items-center gap-2">
                  {/* Quick Date Range Buttons */}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant={dateRange === 'today' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setDateRange('today')}
                      className="text-xs"
                    >
                      Today
                    </Button>
                    <Button
                      variant={dateRange === 'yesterday' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setDateRange('yesterday')}
                      className="text-xs"
                    >
                      Yesterday
                    </Button>
                    <Button
                      variant={dateRange === 'this_week' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setDateRange('this_week')}
                      className="text-xs"
                    >
                      This Week
                    </Button>
                    <Button
                      variant={dateRange === 'last_week' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setDateRange('last_week')}
                      className="text-xs"
                    >
                      Last Week
                    </Button>
                    <Button
                      variant={dateRange === 'this_month' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setDateRange('this_month')}
                      className="text-xs"
                    >
                      This Month
                    </Button>
                    <Button
                      variant={dateRange === 'all' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setDateRange('all')}
                      className="text-xs"
                    >
                      All Time
                    </Button>
                  </div>
                  
                  {/* Custom Date Range */}
                  <div className="flex items-center gap-2">
                    <Button
                      variant={dateRange === 'custom' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setDateRange('custom')}
                      className="text-xs"
                    >
                      Custom
                    </Button>
                  </div>
                </div>
              </div>
              
              {/* Custom Date Range Inputs */}
              {dateRange === 'custom' && (
                <div className="mt-4 pt-4 border-t border-blue-200">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="start-date" className="text-sm font-medium text-blue-800">
                        Start Date
                      </Label>
                      <Input
                        id="start-date"
                        type="date"
                        value={customDateRange.startDate}
                        onChange={(e) => setCustomDateRange(prev => ({
                          ...prev,
                          startDate: e.target.value
                        }))}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="end-date" className="text-sm font-medium text-blue-800">
                        End Date
                      </Label>
                      <Input
                        id="end-date"
                        type="date"
                        value={customDateRange.endDate}
                        onChange={(e) => setCustomDateRange(prev => ({
                          ...prev,
                          endDate: e.target.value
                        }))}
                        className="mt-1"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Enhanced Search and Filter Controls */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-6">
              <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center">
                {/* Search Bar */}
                <div className="relative flex-1 min-w-0">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search orders, customers, or items..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-10"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
                      className="absolute right-3 top-3 h-4 w-4 text-muted-foreground hover:text-foreground"
                    >
                      ×
                    </button>
                  )}
                </div>

                {/* Filter Controls */}
                <div className="flex flex-wrap gap-2 items-center">
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-32">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="received">Received</SelectItem>
                      <SelectItem value="confirmed">Confirmed</SelectItem>
                      <SelectItem value="preparing">Preparing</SelectItem>
                      <SelectItem value="ready">Ready for Pickup</SelectItem>
                      <SelectItem value="on_the_way">Out for Delivery</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={orderTypeFilter} onValueChange={(value: 'all' | 'delivery' | 'dine_in' | 'takeaway') => setOrderTypeFilter(value)}>
                    <SelectTrigger className="w-36">
                      <SelectValue placeholder="Order Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="delivery">Delivery</SelectItem>
                      <SelectItem value="dine_in">Dine In</SelectItem>
                      <SelectItem value="takeaway">Takeaway</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="w-32">
                      <SelectValue placeholder="Sort by" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="created_at">Date</SelectItem>
                      <SelectItem value="order_number">Order Number</SelectItem>
                      <SelectItem value="total_amount">Amount</SelectItem>
                      <SelectItem value="user">Customer</SelectItem>
                      <SelectItem value="status">Status</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={sortOrder} onValueChange={(value: 'asc' | 'desc') => setSortOrder(value)}>
                    <SelectTrigger className="w-32">
                      <SelectValue placeholder="Order" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="desc">Newest First</SelectItem>
                      <SelectItem value="asc">Oldest First</SelectItem>
                    </SelectContent>
                  </Select>

                  {/* Quick Actions */}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearchTerm('');
                      setStatusFilter('all');
                      setOrderTypeFilter('all');
                      setSortBy('created_at');
                      setSortOrder('desc');
                    }}
                    className="text-xs"
                  >
                    Clear All
                  </Button>
                </div>
              </div>
            </div>

            {/* Quick Stats Bar */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-3 mb-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-6">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                    <span className="text-sm font-medium text-gray-700">
                      Active: <span className="text-orange-600 font-semibold">{filteredOrders.filter(o => ['received', 'confirmed', 'preparing', 'on_the_way'].includes(o.status)).length}</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-sm font-medium text-gray-700">
                      Completed: <span className="text-green-600 font-semibold">{filteredOrders.filter(o => o.status === 'completed').length}</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <span className="text-sm font-medium text-gray-700">
                      Revenue: <span className="text-blue-600 font-semibold">₹{filteredOrders.reduce((sum, order) => sum + (order.total_amount || 0), 0).toFixed(2)}</span>
                    </span>
                  </div>
                </div>
                <div className="text-sm text-gray-500">
                  {filteredOrders.length} orders found
                </div>
              </div>
            </div>

            {/* Table Map (collapsible) */}
            {cafeId && cafeName && (
              <Collapsible>
                <CollapsibleTrigger asChild>
                  <Button variant="outline" size="sm" className="mb-2 gap-1.5 text-xs">
                    <Grid className="w-3 h-3" />
                    Table Map
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <Card className="mb-4">
                    <CardContent className="p-4">
                      <TableManagement cafeId={cafeId} cafeName={cafeName} />
                    </CardContent>
                  </Card>
                </CollapsibleContent>
              </Collapsible>
            )}

            {/* Enhanced Grid View */}
            {useCompactLayout && (
            <EnhancedOrderGrid
              onOrderUpdated={fetchOrders}
              onItemsUpdated={(orderId, items) => {
                setOrderItems(prev => ({ ...prev, [orderId]: items }));
              }}
              orders={filteredOrders}
              orderItems={orderItems}
              onOrderSelect={handleOrderSelect}
              onStatusUpdate={handleCompactStatusUpdate}
              onPaymentReceived={markPaymentReceived}
              loading={loading}
              staff={staff}
              onStaffUpdate={updateOrderStaff}
              getStaffDisplayName={getStaffDisplayName}
                cafeId={cafeId}
              />
            )}

            {/* Detailed List View */}
            {!useCompactLayout && (
              <div className="space-y-4">
                {['received', 'confirmed', 'preparing', 'on_the_way', 'completed'].map((status) => (
                  <div key={status} className="space-y-4">
                    <h3 className="text-lg font-semibold capitalize">{status.replace('_', ' ')} Orders</h3>
                    {filterOrdersByStatus(status).length === 0 ? (
                      <Card>
                        <CardContent className="text-center py-8">
                          <Clock className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                          <p className="text-muted-foreground">No {status.replace('_', ' ')} orders</p>
                        </CardContent>
                      </Card>
                    ) : (
                      filterOrdersByStatus(status).map((order) => {
                        const StatusIcon = getStatusIcon(order.status);
                        const nextStatus = getNextStatus(order);
                        const items = orderItems[order.id] || [];

                        return (
                          <Card key={order.id} className="food-card">
                            <CardHeader>
                              <div className="flex items-center justify-between">
                                <div>
                                  <CardTitle className="flex items-center flex-wrap gap-2">
                                    <span>Order #{order.order_number}</span>
                                    <Badge className={`${getStatusColor(order.status)}`}>
                                      <StatusIcon className="w-4 h-4 mr-1" />
                                      {order.status.toUpperCase()}
                                    </Badge>
                                    {/* Order Type Badge */}
                                    {(() => {
                                      const orderType = order.order_type || 'delivery';
                                      const orderTypeConfig: Record<string, { label: string; color: string; icon: string }> = {
                                        'delivery': { label: 'Delivery', color: 'bg-blue-300 hover:bg-blue-400', icon: '🚚' },
                                        'dine_in': { label: 'Dine In', color: 'bg-purple-300 hover:bg-purple-400', icon: '🍽️' },
                                        'takeaway': { label: 'Takeaway', color: 'bg-orange-300 hover:bg-orange-400', icon: '📦' },
                                        'table_order': { label: 'Dine In', color: 'bg-purple-300 hover:bg-purple-400', icon: '🍽️' }
                                      };
                                      const config = orderTypeConfig[orderType] || orderTypeConfig['delivery'];
                                      return (
                                        <Badge className={`${config.color} text-gray-800`}>
                                          <span className="mr-1">{config.icon}</span>
                                          {config.label}
                                        </Badge>
                                      );
                                    })()}
                                    {/* Payment Method Badge */}
                                    {(() => {
                                      const paymentMethod = (order.payment_method || 'cod').toLowerCase();
                                      const paymentStatus = order.payment_status || 'paid';
                                      const isSplit = paymentMethod.startsWith('split');
                                      const paymentConfig: Record<string, { label: string; color: string; icon: string }> = {
                                        'cod': { label: 'COD', color: 'bg-gray-400 hover:bg-gray-500', icon: '💵' },
                                        'cash': { label: 'Cash', color: 'bg-green-300 hover:bg-green-400', icon: '💵' },
                                        'upi': { label: 'UPI', color: 'bg-purple-300 hover:bg-purple-400', icon: '📱' },
                                        'card': { label: 'Card', color: 'bg-blue-300 hover:bg-blue-400', icon: '💳' },
                                        'razorpay': { label: 'Razorpay', color: paymentStatus === 'pending' ? 'bg-yellow-300 hover:bg-yellow-400' : paymentStatus === 'refunded' ? 'bg-red-300 hover:bg-red-400' : 'bg-indigo-300 hover:bg-indigo-400', icon: '💳' },
                                        'phonepe': { label: 'PhonePe', color: paymentStatus === 'pending' ? 'bg-yellow-300 hover:bg-yellow-400' : paymentStatus === 'refunded' ? 'bg-red-300 hover:bg-red-400' : 'bg-teal-300 hover:bg-teal-400', icon: '📱' }
                                      };
                                      if (isSplit) {
                                        return (<Badge className="bg-amber-300 hover:bg-amber-400 text-gray-800"><span className="mr-1">🔀</span>Split</Badge>);
                                      }
                                      const config = paymentConfig[paymentMethod] || paymentConfig['cod'];
                                      return (
                                        <Badge className={`${config.color} text-gray-800`}>
                                          <span className="mr-1">{config.icon}</span>
                                          {config.label}
                                          {paymentStatus === 'pending' && (
                                            <span className="ml-1 text-xs">(Pending)</span>
                                          )}
                                          {paymentStatus === 'refunded' && (
                                            <span className="ml-1 text-xs">(Refunded)</span>
                                          )}
                                        </Badge>
                                      );
                                    })()}
                                  </CardTitle>
                                  <p className="text-sm text-muted-foreground mt-2">
                                    {formatTime(order.created_at)}
                                    {order.phone_number && (
                                      <span className="ml-2">• 📞 {order.phone_number}</span>
                                    )}
                                  </p>
                                  {/* Special Instructions / Delivery Notes */}
                                  {(order.delivery_notes && order.delivery_notes.trim()) && (
                                    <p className="text-sm text-orange-600 font-medium mt-1 flex items-start">
                                      <span className="mr-1">📝</span>
                                      <span>{order.delivery_notes.trim()}</span>
                                    </p>
                                  )}
                                </div>
                                <div className="text-right">
                                  <p className="font-semibold text-lg">₹{order.total_amount}</p>
                                  {/* Only show for delivery/takeaway orders with pending payment (not dine-in, where payment happens after eating) */}
                                  {order.payment_status === 'pending' && 
                                   order.order_type !== 'dine_in' && 
                                   order.order_type !== 'table_order' && (
                                    <p className="text-xs text-yellow-600 font-medium mt-1">
                                      ⚠️ Payment Pending
                                    </p>
                                  )}
                                  {order.payment_status === 'refunded' && (
                                    <p className="text-xs text-red-600 font-medium mt-1">
                                      💰 Refunded
                                    </p>
                                  )}
                                </div>
                              </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                              {/* Order Items */}
                              <div className="space-y-2">
                                <h4 className="font-semibold">Order Items ({items.length} items):</h4>
                                {items.length > 0 ? (
                                  items.map((item) => (
                                    <div key={item.id} className="flex justify-between items-center text-sm">
                                      <div>
                                        <span className="font-medium">{item.quantity}x {item.menu_item.name}</span>
                                        {item.special_instructions && (
                                          <p className="text-muted-foreground text-xs">
                                            Note: {item.special_instructions}
                                          </p>
                                        )}
                                      </div>
                                      <span>₹{item.total_price}</span>
                                    </div>
                                  ))
                                ) : (
                                  <div className="text-center py-4 text-muted-foreground">
                                    <p>No items found for this order</p>
                                    <p className="text-xs mt-1">Order total: ₹{order.total_amount}</p>
                                  </div>
                                )}
                              </div>

                              {/* Order Breakdown */}
                              {items.length > 0 && (() => {
                                const itemsSubtotal = items.reduce((sum, item) => sum + (item.total_price || 0), 0);
                                const discountAmount = order.discount_amount || 0;
                                
                                // Get cafe info from order (from join) or fallback
                                const cafe = (order as any).cafe || null;
                                
                                // Calculate delivery charge — only show for self-delivery cafes
                                const isDelivery = order.order_type === 'delivery';
                                const isSelfDelivery = cafe?.self_delivery === true;
                                const isSWJOrder = order.delivery_block?.startsWith('CLASS') || false;
                                let deliveryCharge = 0;
                                if (isDelivery && !isSWJOrder && isSelfDelivery) {
                                  if (cafe?.delivery_charge != null && cafe.delivery_charge > 0) {
                                    deliveryCharge = cafe.delivery_charge;
                                  } else {
                                    deliveryCharge = cafe?.location_scope === 'off_campus' ? 25 : 10;
                                  }
                                }
                                
                                // GST in POS: only show for dine-in orders at cafes with enable_gst = true
                                // Delivery/takeaway GST is handled by Food Club, not the cafe
                                const orderType = order.order_type || '';
                                const isDineIn = orderType === 'dine_in' || orderType === 'table_order';
                                const cafeChargesGST = cafe?.enable_gst === true && isDineIn;
                                const { totalTax } = cafeChargesGST
                                  ? calculateGSTFromOrder(order, cafe?.name, cafe?.enable_gst, cafe?.gst_rate, 0)
                                  : { totalTax: 0 };
                                
                                return (
                                  <div className="space-y-2 pt-3 border-t">
                                    <h4 className="font-semibold text-sm">Order Summary:</h4>
                                    <div className="space-y-1 text-sm">
                                      <div className="flex justify-between font-medium">
                                        <span>Item Total:</span>
                                        <span>₹{itemsSubtotal.toFixed(2)}</span>
                                      </div>
                                      
                                      {discountAmount > 0 && (
                                        <div className="flex justify-between text-green-600">
                                          <span>Discount:</span>
                                          <span>-₹{discountAmount.toFixed(2)}</span>
                                        </div>
                                      )}
                                      
                                      {order.points_redeemed && order.points_redeemed > 0 && (
                                        <div className="flex justify-between text-purple-600">
                                          <span>Points Redeemed:</span>
                                          <span>-₹{order.points_redeemed.toFixed(2)}</span>
                                        </div>
                                      )}
                                      
                                      {cafeChargesGST && totalTax > 0 && (
                                        <div className="flex justify-between">
                                          <span className="text-muted-foreground">Govt. Taxes:</span>
                                          <span>+₹{totalTax.toFixed(2)}</span>
                                        </div>
                                      )}
                                      
                                      {deliveryCharge > 0 && (
                                        <div className="flex justify-between">
                                          <span className="text-muted-foreground">Delivery Charge:</span>
                                          <span>+₹{deliveryCharge.toFixed(2)}</span>
                                        </div>
                                      )}
                                      
                                      <div className="flex justify-between pt-2 border-t font-semibold">
                                        <span>Total:</span>
                                        <span>₹{order.total_amount.toFixed(2)}</span>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })()}

                              {/* Action Buttons */}
                              <div className="flex space-x-2">
                                {nextStatus && (
                                  <Button
                                    onClick={() => updateOrderStatus(order.id, nextStatus)}
                                    disabled={updatingOrder === order.id}
                                    className="flex-1"
                                  >
                                    {updatingOrder === order.id ? (
                                      <>
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                        Updating...
                                      </>
                                    ) : (
                                      <>
                                        <CheckCircle className="w-4 h-4 mr-2" />
                                        Mark as {nextStatus.replace('_', ' ')}
                                      </>
                                    )}
                                  </Button>
                                )}
                                {order.status === 'received' && (
                                  <CafeCancellationDialog
                                    orderId={order.id}
                                    orderNumber={order.order_number}
                                    onCancel={fetchOrders}
                                    trigger={
                                      <Button
                                        variant="destructive"
                                        disabled={updatingOrder === order.id}
                                      >
                                        Cancel Order
                                      </Button>
                                    }
                                  />
                                )}
                              </div>

                              {/* Staff Assignment Dropdown */}
                              {(order.status === 'completed' || order.status === 'on_the_way') && (
                                <div className="space-y-2">
                                  <Label className="text-sm font-medium">Delivered By:</Label>
                                  <Select
                                    value={order.delivered_by_staff_id || 'none'}
                                    onValueChange={(value) => updateOrderStaff(order.id, value === 'none' ? null : value)}
                                  >
                                    <SelectTrigger>
                                      <SelectValue placeholder="Select staff member" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="none">Not Assigned</SelectItem>
                                      {staff.map((member) => (
                                        <SelectItem key={member.id} value={member.id}>
                                          {getStaffDisplayName(member)}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        );
                      })
                    )}
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Staff Management Tab */}
          <TabsContent value="staff" className="space-y-6">
            {cafeId ? (
              <StaffManagement cafeId={cafeId} />
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Please select a cafe to manage staff</p>
              </div>
            )}
          </TabsContent>

          {/* Manual Order Tab */}
          <TabsContent value="manual-order" className="space-y-6">
            {cafeId ? (
              <ManualOrderEntry cafeId={cafeId} />
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Plus className="h-5 w-5" />
                    Manual Order Entry
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Loading cafe information...
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Reports Tab */}
          <TabsContent value="reports" className="space-y-6">
            {cafeId ? (
              <POSReports cafeId={cafeId} />
            ) : (
              <Card>
                <CardContent className="p-8 text-center text-gray-500">Loading cafe information...</CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            <Suspense fallback={
              <div className="flex items-center justify-center p-8">
                <div className="text-center">
                  <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-2 text-primary" />
                  <p className="text-sm text-muted-foreground">Loading analytics...</p>
                </div>
              </div>
            }>
              <POSAnalytics 
                orders={orders}
                orderItems={orderItems}
                loading={loading}
                dateRange={dateRange}
                customDateRange={customDateRange}
                onDateRangeChange={(newDateRange, newCustomRange) => {
                  setDateRange(newDateRange as any);
                  if (newCustomRange) {
                    setCustomDateRange(newCustomRange);
                  }
                }}
              />
            </Suspense>
          </TabsContent>

          {/* Database Tab */}
          <TabsContent value="database" className="space-y-6">
            <PasswordProtectedSection
              title="Database Management"
              description="Export data and view database statistics"
              passwordKey="database_access"
            >
              <Card>
                <CardHeader>
                  <CardTitle>Database Management</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg">Export Data</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <Button 
                          className="w-full" 
                          variant="outline"
                          onClick={() => {
                            toast({
                              title: "Export Started",
                              description: "Data export functionality will be implemented",
                            });
                          }}
                        >
                          <Download className="h-4 w-4 mr-2" />
                          Export Orders
                        </Button>
                        <Button 
                          className="w-full" 
                          variant="outline"
                          onClick={() => {
                            toast({
                              title: "Export Started",
                              description: "Customer data export functionality will be implemented",
                            });
                          }}
                        >
                          <Download className="h-4 w-4 mr-2" />
                          Export Customers
                        </Button>
                      </CardContent>
                    </Card>
                    
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg">Database Stats</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="flex justify-between">
                          <span>Total Orders:</span>
                          <Badge variant="secondary">{filteredOrders.length}</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>Completed Orders:</span>
                          <Badge variant="secondary">
                            {completedOrders.length}
                          </Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>Pending Orders:</span>
                          <Badge variant="secondary">
                            {filteredOrders.filter(o => ['received', 'confirmed', 'preparing', 'on_the_way'].includes(o.status)).length}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </CardContent>
              </Card>
            </PasswordProtectedSection>
          </TabsContent>

          {/* Inventory/Menu Management Tab */}
          <TabsContent value="inventory" className="space-y-6">
            <MenuManagement cafeId={cafeId} />
          </TabsContent>

          {/* Customers Tab */}
          <TabsContent value="customers" className="space-y-6">
            {cafeId ? (
              <POSCustomers cafeId={cafeId} />
            ) : (
              <Card>
                <CardContent className="p-8 text-center text-gray-500">Loading cafe information...</CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Cafe Details Tab */}
          <TabsContent value="cafe-details" className="space-y-6">
            {cafeId ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Store className="h-5 w-5" />
                    Cafe Details & Visibility
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Cafe Information Section */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Cafe Information</h3>
                    
                    {/* Cafe Name */}
                    <div className="space-y-2">
                      <Label htmlFor="cafe-name">Cafe Name *</Label>
                      <Input
                        id="cafe-name"
                        value={cafeDetails.name}
                        onChange={(e) => setCafeDetails({ ...cafeDetails, name: e.target.value })}
                        placeholder="Enter cafe name"
                      />
                    </div>

                    {/* Phone Number */}
                    <div className="space-y-2">
                      <Label htmlFor="cafe-phone">Phone Number</Label>
                      <Input
                        id="cafe-phone"
                        value={cafeDetails.phone}
                        onChange={(e) => setCafeDetails({ ...cafeDetails, phone: e.target.value })}
                        placeholder="+91-XXXXXXXXXX"
                      />
                    </div>

                    {/* Location */}
                    <div className="space-y-2">
                      <Label htmlFor="cafe-location">Location (Text)</Label>
                      <Input
                        id="cafe-location"
                        value={cafeDetails.location}
                        onChange={(e) => setCafeDetails({ ...cafeDetails, location: e.target.value })}
                        placeholder="Enter cafe location (e.g., Block 1, GHS)"
                      />
                    </div>

                    {/* Google Maps Link */}
                    <div className="space-y-2">
                      <Label htmlFor="cafe-google-maps">Google Maps Link</Label>
                      <div className="flex gap-2">
                        <Input
                          id="cafe-google-maps"
                          value={cafeDetails.google_maps_link}
                          onChange={(e) => setCafeDetails({ ...cafeDetails, google_maps_link: e.target.value })}
                          placeholder="https://maps.google.com/..."
                        />
                        {cafeDetails.google_maps_link && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.open(cafeDetails.google_maps_link, '_blank')}
                            className="flex-shrink-0"
                          >
                            <LinkIcon className="h-4 w-4 mr-1" />
                            Test
                          </Button>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Paste a Google Maps link. If provided, this will be used instead of text location when users click the location button.
                      </p>
                    </div>

                    {/* Description */}
                    <div className="space-y-2">
                      <Label htmlFor="cafe-description">Description</Label>
                      <textarea
                        id="cafe-description"
                        value={cafeDetails.description}
                        onChange={(e) => setCafeDetails({ ...cafeDetails, description: e.target.value })}
                        placeholder="Enter cafe description"
                        className="w-full min-h-[100px] px-3 py-2 border rounded-md"
                      />
                    </div>

                    {/* Image Upload */}
                    <div className="space-y-2">
                      <Label htmlFor="cafe-image">Cafe Image</Label>
                      <div className="flex flex-col gap-3">
                        {/* Upload Button */}
                        <div className="flex gap-2">
                          <input
                            type="file"
                            id="cafe-image-upload"
                            accept="image/*"
                            onChange={handleImageFileSelect}
                            className="hidden"
                            disabled={uploadingImage}
                          />
                          <label htmlFor="cafe-image-upload">
                            <Button
                              type="button"
                              variant="outline"
                              disabled={uploadingImage}
                              className="cursor-pointer"
                              asChild
                            >
                              <span>
                                <Upload className="h-4 w-4 mr-2" />
                                {uploadingImage ? 'Uploading...' : 'Upload & Crop Image'}
                              </span>
                            </Button>
                          </label>
                          {uploadingImage && (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <RefreshCw className="h-4 w-4 animate-spin" />
                              Uploading...
                            </div>
                          )}
                        </div>

                        {/* Image URL Input (Manual) */}
                        <div className="flex gap-2">
                          <Input
                            id="cafe-image-url"
                            value={cafeDetails.image_url}
                            onChange={(e) => setCafeDetails({ ...cafeDetails, image_url: e.target.value })}
                            placeholder="Or enter ImageKit path (e.g., /cafe_image.jpg) or Supabase URL"
                          />
                        </div>

                        {/* Image Preview */}
                        {cafeDetails.image_url && (
                          <div className="relative w-32 h-32 rounded-lg overflow-hidden border">
                            <img
                              src={
                                cafeDetails.image_url.startsWith('http')
                                  ? cafeDetails.image_url // Full URL (Supabase)
                                  : cafeDetails.image_url.startsWith('/')
                                  ? `https://ik.imagekit.io/${import.meta.env.VITE_IMAGEKIT_URL_ENDPOINT?.split('//')[1]?.split('/')[0] || ''}${cafeDetails.image_url}` // ImageKit path
                                  : cafeDetails.image_url // Fallback
                              }
                              alt="Cafe preview"
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                target.style.display = 'none';
                              }}
                            />
                            <Button
                              variant="destructive"
                              size="sm"
                              className="absolute top-1 right-1 h-6 w-6 p-0"
                              onClick={() => setCafeDetails({ ...cafeDetails, image_url: '' })}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Upload an image to crop and adjust, or enter an ImageKit URL or Supabase Storage URL manually
                      </p>
                    </div>

                    {/* Cuisine Type */}
                    <div className="space-y-2">
                      <Label htmlFor="cafe-type">Cuisine Type</Label>
                      <Input
                        id="cafe-type"
                        value={cafeDetails.type}
                        onChange={(e) => setCafeDetails({ ...cafeDetails, type: e.target.value })}
                        placeholder="e.g., North Indian & Tandoor"
                      />
                    </div>
                  </div>

                  {/* Visibility Settings Section */}
                  <div className="space-y-4 border-t pt-6">
                    <h3 className="text-lg font-semibold">Visibility Settings</h3>
                    <p className="text-sm text-muted-foreground">
                      Control which information is displayed on your cafe detail card
                    </p>

                    <div className="space-y-3">
                      {/* Show Name */}
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          {cafeVisibility.show_name ? (
                            <Eye className="h-5 w-5 text-green-600" />
                          ) : (
                            <EyeOff className="h-5 w-5 text-gray-400" />
                          )}
                          <div>
                            <Label htmlFor="show-name" className="font-medium">Show Cafe Name</Label>
                            <p className="text-xs text-muted-foreground">Display cafe name on detail card</p>
                          </div>
                        </div>
                        <Switch
                          id="show-name"
                          checked={cafeVisibility.show_name}
                          onCheckedChange={(checked) =>
                            setCafeVisibility({ ...cafeVisibility, show_name: checked })
                          }
                        />
                      </div>

                      {/* Show Rating */}
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          {cafeVisibility.show_rating ? (
                            <Eye className="h-5 w-5 text-green-600" />
                          ) : (
                            <EyeOff className="h-5 w-5 text-gray-400" />
                          )}
                          <div>
                            <Label htmlFor="show-rating" className="font-medium">Show Rating</Label>
                            <p className="text-xs text-muted-foreground">Display rating and review count</p>
                          </div>
                        </div>
                        <Switch
                          id="show-rating"
                          checked={cafeVisibility.show_rating}
                          onCheckedChange={(checked) =>
                            setCafeVisibility({ ...cafeVisibility, show_rating: checked })
                          }
                        />
                      </div>

                      {/* Show Phone */}
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          {cafeVisibility.show_phone ? (
                            <Eye className="h-5 w-5 text-green-600" />
                          ) : (
                            <EyeOff className="h-5 w-5 text-gray-400" />
                          )}
                          <div>
                            <Label htmlFor="show-phone" className="font-medium">Show Phone Button</Label>
                            <p className="text-xs text-muted-foreground">Display call button on detail card</p>
                          </div>
                        </div>
                        <Switch
                          id="show-phone"
                          checked={cafeVisibility.show_phone}
                          onCheckedChange={(checked) =>
                            setCafeVisibility({ ...cafeVisibility, show_phone: checked })
                          }
                        />
                      </div>

                      {/* Show Location */}
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          {cafeVisibility.show_location ? (
                            <Eye className="h-5 w-5 text-green-600" />
                          ) : (
                            <EyeOff className="h-5 w-5 text-gray-400" />
                          )}
                          <div>
                            <Label htmlFor="show-location" className="font-medium">Show Location Button</Label>
                            <p className="text-xs text-muted-foreground">Display location button on detail card</p>
                          </div>
                        </div>
                        <Switch
                          id="show-location"
                          checked={cafeVisibility.show_location}
                          onCheckedChange={(checked) =>
                            setCafeVisibility({ ...cafeVisibility, show_location: checked })
                          }
                        />
                      </div>

                      {/* Show Description */}
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          {cafeVisibility.show_description ? (
                            <Eye className="h-5 w-5 text-green-600" />
                          ) : (
                            <EyeOff className="h-5 w-5 text-gray-400" />
                          )}
                          <div>
                            <Label htmlFor="show-description" className="font-medium">Show Description</Label>
                            <p className="text-xs text-muted-foreground">Display cafe description on detail card</p>
                          </div>
                        </div>
                        <Switch
                          id="show-description"
                          checked={cafeVisibility.show_description}
                          onCheckedChange={(checked) =>
                            setCafeVisibility({ ...cafeVisibility, show_description: checked })
                          }
                        />
                      </div>

                      {/* Show Image */}
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          {cafeVisibility.show_image ? (
                            <Eye className="h-5 w-5 text-green-600" />
                          ) : (
                            <EyeOff className="h-5 w-5 text-gray-400" />
                          )}
                          <div>
                            <Label htmlFor="show-image" className="font-medium">Show Cafe Image</Label>
                            <p className="text-xs text-muted-foreground">Display cafe image on detail card</p>
                          </div>
                        </div>
                        <Switch
                          id="show-image"
                          checked={cafeVisibility.show_image}
                          onCheckedChange={(checked) =>
                            setCafeVisibility({ ...cafeVisibility, show_image: checked })
                          }
                        />
                      </div>

                      {/* Show Cuisine Type */}
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          {cafeVisibility.show_cuisine_type ? (
                            <Eye className="h-5 w-5 text-green-600" />
                          ) : (
                            <EyeOff className="h-5 w-5 text-gray-400" />
                          )}
                          <div>
                            <Label htmlFor="show-cuisine-type" className="font-medium">Show Cuisine Type</Label>
                            <p className="text-xs text-muted-foreground">Display cuisine type on detail card</p>
                          </div>
                        </div>
                        <Switch
                          id="show-cuisine-type"
                          checked={cafeVisibility.show_cuisine_type}
                          onCheckedChange={(checked) =>
                            setCafeVisibility({ ...cafeVisibility, show_cuisine_type: checked })
                          }
                        />
                      </div>
                    </div>
                  </div>

                  {/* Save Button */}
                  <div className="flex justify-end pt-4 border-t">
                    <Button
                      onClick={async () => {
                        if (!cafeId) return;
                        if (!cafeDetails.name.trim()) {
                          toast({
                            title: 'Error',
                            description: 'Cafe name is required',
                            variant: 'destructive',
                          });
                          return;
                        }

                        setSavingCafeDetails(true);
                        try {
                          // Fetch current cafe data to preserve required fields
                          const { data: currentCafe } = await supabase
                            .from('cafes')
                            .select('type')
                            .eq('id', cafeId)
                            .single();

                          // Build update object, only including fields that should be updated
                          const updateData: any = {
                            name: cafeDetails.name,
                            phone: cafeDetails.phone || null,
                            location: cafeDetails.location || null,
                            google_maps_link: cafeDetails.google_maps_link || null,
                            description: cafeDetails.description || null,
                            image_url: cafeDetails.image_url || null,
                            // Preserve existing type if new one is empty, otherwise use new value or default
                            type: cafeDetails.type?.trim() || currentCafe?.type || 'Restaurant',
                            show_name: cafeVisibility.show_name,
                            show_rating: cafeVisibility.show_rating,
                            show_phone: cafeVisibility.show_phone,
                            show_location: cafeVisibility.show_location,
                            show_description: cafeVisibility.show_description,
                            show_image: cafeVisibility.show_image,
                            show_cuisine_type: cafeVisibility.show_cuisine_type,
                          };

                          const { error } = await supabase
                            .from('cafes')
                            .update(updateData)
                            .eq('id', cafeId);

                          if (error) throw error;

                          toast({
                            title: 'Success',
                            description: 'Cafe details updated successfully',
                          });

                          // Update cafe name in local state
                          setCafeName(cafeDetails.name);
                        } catch (error: any) {
                          toast({
                            title: 'Error',
                            description: error.message || 'Failed to update cafe details',
                            variant: 'destructive',
                          });
                        } finally {
                          setSavingCafeDetails(false);
                        }
                      }}
                      disabled={savingCafeDetails}
                      className="min-w-[120px]"
                    >
                      {savingCafeDetails ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4 mr-2" />
                          Save Changes
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle>Cafe Details</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">Please select a cafe to manage details</p>
                </CardContent>
              </Card>
            )}

            {/* Image Cropper Modal */}
            {showImageCropper && imageToCrop && (
              <ImageCropper
                imageSrc={imageToCrop}
                onCropComplete={handleCropComplete}
                onCancel={() => {
                  setShowImageCropper(false);
                  setImageToCrop(null);
                }}
                aspect={16 / 9} // Cafe image aspect ratio
              />
            )}
          </TabsContent>

          {/* Offers Tab */}
          <TabsContent value="offers" className="space-y-6">
            {cafeId ? (
              <>
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2">
                        <Tag className="h-5 w-5" />
                        Offers & Discounts
                      </CardTitle>
                      <Button onClick={handleCreateOffer}>
                        <Plus className="h-4 w-4 mr-2" />
                        Create Offer
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {loadingOffers ? (
                      <div className="text-center py-8">
                        <RefreshCw className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
                        <p className="mt-2 text-sm text-muted-foreground">Loading offers...</p>
                      </div>
                    ) : offers.length === 0 ? (
                      <div className="text-center py-8">
                        <Tag className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                        <p className="text-muted-foreground">No offers created yet</p>
                        <Button onClick={handleCreateOffer} className="mt-4">
                          <Plus className="h-4 w-4 mr-2" />
                          Create Your First Offer
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {offers.map((offer) => (
                          <Card key={offer.id} className={!offer.is_active ? 'opacity-60' : ''}>
                            <CardHeader>
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-2">
                                    <CardTitle className="text-lg">{offer.name}</CardTitle>
                                    {!offer.is_active && (
                                      <Badge variant="secondary">Inactive</Badge>
                                    )}
                                    <Badge variant="outline">
                                      {offer.offer_type === 'flat_item' && 'Flat Item'}
                                      {offer.offer_type === 'flat_category' && 'Flat Category'}
                                      {offer.offer_type === 'bogo' && 'BOGO'}
                                      {offer.offer_type === 'min_order' && 'Min Order'}
                                      {offer.offer_type === 'combination' && 'Combination'}
                                    </Badge>
                                  </div>
                                  {offer.description && (
                                    <p className="text-sm text-muted-foreground mb-2">
                                      {offer.description}
                                    </p>
                                  )}
                                  <div className="flex flex-wrap items-center gap-4 text-sm">
                                    <div className="flex items-center gap-1">
                                      <Percent className="h-4 w-4 text-muted-foreground" />
                                      <span className="font-medium">
                                        {offer.discount_type === 'percentage'
                                          ? `${offer.discount_value}% off`
                                          : `₹${offer.discount_value} off`}
                                      </span>
                                    </div>
                                    {offer.priority > 0 && (
                                      <div className="flex items-center gap-1">
                                        <span className="text-muted-foreground">Priority:</span>
                                        <span className="font-medium">{offer.priority}</span>
                                      </div>
                                    )}
                                    {offer.menu_type && (
                                      <div className="flex items-center gap-1">
                                        <span className="text-muted-foreground">Menu:</span>
                                        <span className="font-medium">
                                          {offer.menu_type === 'both' ? 'Both Menus' : 
                                           offer.menu_type === 'regular' ? 'Regular Only' : 
                                           'Table Only'}
                                        </span>
                                      </div>
                                    )}
                                    {(offer.start_date || offer.end_date) && (
                                      <div className="flex items-center gap-1">
                                        <Calendar className="h-4 w-4 text-muted-foreground" />
                                        <span className="text-muted-foreground">
                                          {offer.start_date
                                            ? new Date(offer.start_date).toLocaleDateString()
                                            : 'Any'}
                                          {' - '}
                                          {offer.end_date
                                            ? new Date(offer.end_date).toLocaleDateString()
                                            : 'Any'}
                                        </span>
                                      </div>
                                    )}
                                    {offer.max_total_uses && (
                                      <div className="flex items-center gap-1">
                                        <span className="text-muted-foreground">Uses:</span>
                                        <span className="font-medium">
                                          {offer.current_uses}/{offer.max_total_uses}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleEditOffer(offer)}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => setDeletingOffer(offer)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>
                            </CardHeader>
                          </Card>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Create/Edit Offer Dialog */}
                <Dialog open={isOfferDialogOpen} onOpenChange={setIsOfferDialogOpen}>
                  <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>
                        {editingOffer ? 'Edit Offer' : 'Create New Offer'}
                      </DialogTitle>
                      <DialogDescription>
                        Configure discounts and promotions for your cafe
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      {/* Basic Info */}
                      <div className="space-y-2">
                        <Label htmlFor="offer-name">Offer Name *</Label>
                        <Input
                          id="offer-name"
                          value={offerFormData.name || ''}
                          onChange={(e) =>
                            setOfferFormData({ ...offerFormData, name: e.target.value })
                          }
                          placeholder="e.g., 20% Off on Pizza"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="offer-description">Description</Label>
                        <Textarea
                          id="offer-description"
                          value={offerFormData.description || ''}
                          onChange={(e) =>
                            setOfferFormData({ ...offerFormData, description: e.target.value })
                          }
                          placeholder="Optional description for this offer"
                          rows={2}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="offer-type">Offer Type *</Label>
                          <Select
                            value={offerFormData.offer_type}
                            onValueChange={(value: any) =>
                              setOfferFormData({ ...offerFormData, offer_type: value })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="flat_item">Flat Discount (Items)</SelectItem>
                              <SelectItem value="flat_category">Flat Discount (Category)</SelectItem>
                              <SelectItem value="bogo">Buy One Get One (BOGO)</SelectItem>
                              <SelectItem value="min_order">Minimum Order Discount</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="discount-type">Discount Type *</Label>
                          <Select
                            value={offerFormData.discount_type}
                            onValueChange={(value: any) =>
                              setOfferFormData({ ...offerFormData, discount_type: value })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="percentage">Percentage (%)</SelectItem>
                              <SelectItem value="fixed_amount">Fixed Amount (₹)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      {/* Discount Value - Only show for non-BOGO offers */}
                      {offerFormData.offer_type !== 'bogo' && (
                        <div className="space-y-2">
                          <Label htmlFor="discount-value">
                            Discount Value *{' '}
                            {offerFormData.discount_type === 'percentage' ? '(%)' : '(₹)'}
                          </Label>
                          <Input
                            id="discount-value"
                            type="number"
                            min="0"
                            step={offerFormData.discount_type === 'percentage' ? '1' : '1'}
                            value={offerFormData.discount_value || ''}
                            onChange={(e) =>
                              setOfferFormData({
                                ...offerFormData,
                                discount_value: parseFloat(e.target.value) || 0,
                              })
                            }
                            placeholder={
                              offerFormData.discount_type === 'percentage' ? '10' : '50'
                            }
                          />
                        </div>
                      )}

                      {/* Flat Item/Category Specific Fields */}
                      {(offerFormData.offer_type === 'flat_item' || offerFormData.offer_type === 'flat_category') && (
                        <div className="space-y-2 border-t pt-4">
                          <Label>Apply To *</Label>
                          <Select
                            value={offerFormData.applicable_to_type || 'item'}
                            onValueChange={(value: any) => {
                              setOfferFormData({
                                ...offerFormData,
                                applicable_to_type: value,
                                // Clear selections when switching to 'all'
                                applicable_to_ids: value === 'all' ? null : offerFormData.applicable_to_ids,
                                applicable_to_categories: value === 'all' ? null : offerFormData.applicable_to_categories,
                              });
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {offerFormData.offer_type === 'flat_item' && (
                                <>
                                  <SelectItem value="all">All Items (Entire Order)</SelectItem>
                                  <SelectItem value="item">Specific Items</SelectItem>
                                </>
                              )}
                              {offerFormData.offer_type === 'flat_category' && (
                                <>
                                  <SelectItem value="all">All Categories (Entire Order)</SelectItem>
                                  <SelectItem value="category">Specific Categories</SelectItem>
                                </>
                              )}
                            </SelectContent>
                          </Select>
                          {offerFormData.applicable_to_type === 'all' && (
                            <p className="text-xs text-muted-foreground">
                              This discount will apply to all items in the order
                            </p>
                          )}
                          
                          {/* Category Selection for Flat Category Offers */}
                          {offerFormData.offer_type === 'flat_category' && 
                           offerFormData.applicable_to_type === 'category' && (
                            <div className="space-y-2 mt-4">
                              <Label>Select Categories *</Label>
                              <div className="border rounded-lg p-4 max-h-60 overflow-y-auto">
                                {loadingOffers ? (
                                  <p className="text-sm text-muted-foreground">Loading categories...</p>
                                ) : menuCategories.length === 0 ? (
                                  <p className="text-sm text-muted-foreground">No categories found</p>
                                ) : (
                                  <div className="space-y-2">
                                    {menuCategories.map((category) => (
                                      <div key={category} className="flex items-center space-x-2">
                                        <input
                                          type="checkbox"
                                          id={`category-${category}`}
                                          checked={offerFormData.applicable_to_categories?.includes(category) || false}
                                          onChange={(e) => {
                                            const currentCategories = offerFormData.applicable_to_categories || [];
                                            if (e.target.checked) {
                                              setOfferFormData({
                                                ...offerFormData,
                                                applicable_to_categories: [...currentCategories, category],
                                              });
                                            } else {
                                              setOfferFormData({
                                                ...offerFormData,
                                                applicable_to_categories: currentCategories.filter(c => c !== category),
                                              });
                                            }
                                          }}
                                          className="h-4 w-4 text-orange-600 focus:ring-orange-500 border-gray-300 rounded"
                                        />
                                        <label
                                          htmlFor={`category-${category}`}
                                          className="text-sm font-medium text-gray-700 cursor-pointer"
                                        >
                                          {category}
                                        </label>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                              {offerFormData.applicable_to_categories && offerFormData.applicable_to_categories.length > 0 && (
                                <p className="text-xs text-muted-foreground">
                                  {offerFormData.applicable_to_categories.length} categor{offerFormData.applicable_to_categories.length === 1 ? 'y' : 'ies'} selected
                                </p>
                              )}
                              {(!offerFormData.applicable_to_categories || offerFormData.applicable_to_categories.length === 0) && (
                                <p className="text-xs text-orange-600">
                                  Please select at least one category
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* BOGO Specific Fields */}
                      {offerFormData.offer_type === 'bogo' && (
                        <div className="space-y-4 border-t pt-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="bogo-buy">Buy Quantity *</Label>
                              <Input
                                id="bogo-buy"
                                type="number"
                                min="1"
                                value={offerFormData.bogo_buy_quantity || 1}
                                onChange={(e) =>
                                  setOfferFormData({
                                    ...offerFormData,
                                    bogo_buy_quantity: parseInt(e.target.value) || 1,
                                  })
                                }
                                placeholder="1"
                              />
                              <p className="text-xs text-muted-foreground">
                                Number of items customer must buy
                              </p>
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="bogo-get">Get Quantity (Free) *</Label>
                              <Input
                                id="bogo-get"
                                type="number"
                                min="1"
                                value={offerFormData.bogo_get_quantity || 1}
                                onChange={(e) =>
                                  setOfferFormData({
                                    ...offerFormData,
                                    bogo_get_quantity: parseInt(e.target.value) || 1,
                                  })
                                }
                                placeholder="1"
                              />
                              <p className="text-xs text-muted-foreground">
                                Number of items customer gets free
                              </p>
                            </div>
                          </div>

                          {/* BOGO Apply To Selection */}
                          <div className="space-y-2">
                            <Label>Apply To *</Label>
                            <Select
                              value={offerFormData.applicable_to_type || 'all'}
                              onValueChange={(value: any) => {
                                setOfferFormData({
                                  ...offerFormData,
                                  applicable_to_type: value,
                                  // Clear selections when switching to 'all'
                                  applicable_to_ids: value === 'all' ? null : offerFormData.applicable_to_ids,
                                  applicable_to_categories: value === 'all' ? null : offerFormData.applicable_to_categories,
                                });
                              }}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Items (Entire Order)</SelectItem>
                                <SelectItem value="item">Specific Items</SelectItem>
                                <SelectItem value="category">Specific Categories</SelectItem>
                              </SelectContent>
                            </Select>
                            {offerFormData.applicable_to_type === 'all' && (
                              <p className="text-xs text-muted-foreground">
                                BOGO will apply to all items in the order
                              </p>
                            )}
                            {offerFormData.applicable_to_type === 'category' && (
                              <p className="text-xs text-muted-foreground">
                                Select categories below to apply BOGO only to those categories
                              </p>
                            )}
                            {offerFormData.applicable_to_type === 'item' && (
                              <p className="text-xs text-muted-foreground">
                                Select specific items below to apply BOGO only to those items
                              </p>
                            )}
                          </div>

                          {/* Category Selection for BOGO */}
                          {offerFormData.applicable_to_type === 'category' && (
                            <div className="space-y-2">
                              <Label>Select Categories *</Label>
                              <div className="border rounded-lg p-4 max-h-60 overflow-y-auto">
                                {loadingOffers ? (
                                  <p className="text-sm text-muted-foreground">Loading categories...</p>
                                ) : menuCategories.length === 0 ? (
                                  <p className="text-sm text-muted-foreground">No categories found</p>
                                ) : (
                                  <div className="space-y-2">
                                    {menuCategories.map((category) => (
                                      <div key={category} className="flex items-center space-x-2">
                                        <input
                                          type="checkbox"
                                          id={`bogo-category-${category}`}
                                          checked={offerFormData.applicable_to_categories?.includes(category) || false}
                                          onChange={(e) => {
                                            const currentCategories = offerFormData.applicable_to_categories || [];
                                            if (e.target.checked) {
                                              setOfferFormData({
                                                ...offerFormData,
                                                applicable_to_categories: [...currentCategories, category],
                                              });
                                            } else {
                                              setOfferFormData({
                                                ...offerFormData,
                                                applicable_to_categories: currentCategories.filter(c => c !== category),
                                              });
                                            }
                                          }}
                                          className="h-4 w-4 text-orange-600 focus:ring-orange-500 border-gray-300 rounded"
                                        />
                                        <label
                                          htmlFor={`bogo-category-${category}`}
                                          className="text-sm font-medium text-gray-700 cursor-pointer"
                                        >
                                          {category}
                                        </label>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                              {offerFormData.applicable_to_categories && offerFormData.applicable_to_categories.length > 0 && (
                                <p className="text-xs text-muted-foreground">
                                  {offerFormData.applicable_to_categories.length} categor{offerFormData.applicable_to_categories.length === 1 ? 'y' : 'ies'} selected
                                </p>
                              )}
                              {(!offerFormData.applicable_to_categories || offerFormData.applicable_to_categories.length === 0) && (
                                <p className="text-xs text-orange-600">
                                  Please select at least one category
                                </p>
                              )}
                            </div>
                          )}

                          {/* Cheapest Free Option */}
                          <div className="flex items-center space-x-2 border rounded-lg p-3">
                            <input
                              type="checkbox"
                              id="bogo-cheapest-free"
                              checked={offerFormData.bogo_cheapest_free ?? true}
                              onChange={(e) =>
                                setOfferFormData({
                                  ...offerFormData,
                                  bogo_cheapest_free: e.target.checked,
                                })
                              }
                              className="h-4 w-4 text-orange-600 focus:ring-orange-500 border-gray-300 rounded"
                            />
                            <label htmlFor="bogo-cheapest-free" className="text-sm font-medium text-gray-700 cursor-pointer">
                              Apply discount to cheapest items first
                            </label>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            When enabled, free items will be the cheapest ones. When disabled, free items will be the most expensive ones.
                          </p>
                        </div>
                      )}

                      {/* Min Order Specific Fields */}
                      {offerFormData.offer_type === 'min_order' && (
                        <div className="space-y-2 border-t pt-4">
                          <Label htmlFor="min-order-amount">Minimum Order Amount (₹) *</Label>
                          <Input
                            id="min-order-amount"
                            type="number"
                            min="0"
                            value={offerFormData.min_order_amount || ''}
                            onChange={(e) =>
                              setOfferFormData({
                                ...offerFormData,
                                min_order_amount: parseFloat(e.target.value) || null,
                              })
                            }
                            placeholder="500"
                          />
                        </div>
                      )}

                      {/* Menu Type Selection */}
                      <div className="space-y-2 border-t pt-4">
                        <Label htmlFor="menu-type">Apply To Menu *</Label>
                        <Select
                          value={offerFormData.menu_type || 'both'}
                          onValueChange={(value: any) =>
                            setOfferFormData({ ...offerFormData, menu_type: value })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="both">Both Menus (Regular & Table)</SelectItem>
                            <SelectItem value="regular">Regular Menu Only</SelectItem>
                            <SelectItem value="table">Table Menu Only</SelectItem>
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">
                          Select which menu this offer applies to. "Both Menus" means the offer works for regular orders and table orders.
                        </p>
                      </div>

                      {/* Date Range */}
                      <div className="grid grid-cols-2 gap-4 border-t pt-4">
                        <div className="space-y-2">
                          <Label htmlFor="start-date">Start Date</Label>
                          <Input
                            id="start-date"
                            type="date"
                            value={offerFormData.start_date || ''}
                            onChange={(e) =>
                              setOfferFormData({ ...offerFormData, start_date: e.target.value })
                            }
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="end-date">End Date</Label>
                          <Input
                            id="end-date"
                            type="date"
                            value={offerFormData.end_date || ''}
                            onChange={(e) =>
                              setOfferFormData({ ...offerFormData, end_date: e.target.value })
                            }
                          />
                        </div>
                      </div>

                      {/* Usage Limits */}
                      <div className="grid grid-cols-2 gap-4 border-t pt-4">
                        <div className="space-y-2">
                          <Label htmlFor="max-uses-per-customer">
                            Max Uses Per Customer (leave empty for unlimited)
                          </Label>
                          <Input
                            id="max-uses-per-customer"
                            type="number"
                            min="1"
                            value={offerFormData.max_uses_per_customer || ''}
                            onChange={(e) =>
                              setOfferFormData({
                                ...offerFormData,
                                max_uses_per_customer: e.target.value
                                  ? parseInt(e.target.value)
                                  : null,
                              })
                            }
                            placeholder="Unlimited"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="max-total-uses">
                            Max Total Uses (leave empty for unlimited)
                          </Label>
                          <Input
                            id="max-total-uses"
                            type="number"
                            min="1"
                            value={offerFormData.max_total_uses || ''}
                            onChange={(e) =>
                              setOfferFormData({
                                ...offerFormData,
                                max_total_uses: e.target.value ? parseInt(e.target.value) : null,
                              })
                            }
                            placeholder="Unlimited"
                          />
                        </div>
                      </div>

                      {/* Priority & Active Status */}
                      <div className="grid grid-cols-2 gap-4 border-t pt-4">
                        <div className="space-y-2">
                          <Label htmlFor="priority">Priority (higher = shown first)</Label>
                          <Input
                            id="priority"
                            type="number"
                            value={offerFormData.priority || 0}
                            onChange={(e) =>
                              setOfferFormData({
                                ...offerFormData,
                                priority: parseInt(e.target.value) || 0,
                              })
                            }
                          />
                        </div>
                        <div className="flex items-center justify-between border rounded-lg p-4">
                          <div>
                            <Label htmlFor="is-active">Active</Label>
                            <p className="text-xs text-muted-foreground">
                              Offer will be visible and applicable
                            </p>
                          </div>
                          <Switch
                            id="is-active"
                            checked={offerFormData.is_active ?? true}
                            onCheckedChange={(checked) =>
                              setOfferFormData({ ...offerFormData, is_active: checked })
                            }
                          />
                        </div>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button
                        variant="outline"
                        onClick={() => setIsOfferDialogOpen(false)}
                        disabled={savingOffer}
                      >
                        Cancel
                      </Button>
                      <Button onClick={handleSaveOffer} disabled={savingOffer}>
                        {savingOffer ? (
                          <>
                            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Save className="h-4 w-4 mr-2" />
                            {editingOffer ? 'Update' : 'Create'} Offer
                          </>
                        )}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                {/* Delete Confirmation Dialog */}
                <AlertDialog
                  open={!!deletingOffer}
                  onOpenChange={(open) => !open && setDeletingOffer(null)}
                >
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Offer</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to delete "{deletingOffer?.name}"? This action
                        cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={handleDeleteOffer} className="bg-destructive">
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </>
            ) : (
              <Card>
                <CardContent className="py-8 text-center">
                  <p className="text-muted-foreground">Please select a cafe first</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Print Tab */}
          <TabsContent value="print" className="space-y-6">
            <ThermalPrinter 
              order={selectedOrder ? {
                id: selectedOrder.id,
                order_number: selectedOrder.order_number,
                customer_name: selectedOrder.customer_name || selectedOrder.user?.full_name || 'Walk-in Customer',
                customer_phone: selectedOrder.phone_number || selectedOrder.user?.phone || 'N/A',
                items: (orderItems[selectedOrder.id] || []).map(item => ({
                  id: item.id,
                  name: item.menu_item?.name || 'Unknown Item',
                  quantity: item.quantity,
                  price: item.unit_price,
                  total: item.total_price
                })),
                total_amount: selectedOrder.total_amount,
                order_time: selectedOrder.created_at,
                status: selectedOrder.status,
                table_number: selectedOrder.table_number,
                delivery_block: selectedOrder.delivery_block
              } : null}
              onClose={() => setSelectedOrder(null)}
            />
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>POS Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Sound Notifications */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Sound Notifications</h3>
                  <OrderNotificationSound
                    isEnabled={soundEnabled}
                    onToggle={toggleSound}
                    volume={soundVolume}
                    onVolumeChange={setVolume}
                    soundOption={soundOption}
                    onSoundOptionChange={setSoundOption}
                  />
                </div>

                {/* Sound Debugger */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Sound Debugger</h3>
                </div>

                {/* Daily Stock Management Settings */}
                <div className="space-y-4 border-t pt-6">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <Package className="h-5 w-5" />
                    Daily Stock Management
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Enable daily stock tracking for menu items. Stock automatically resets at the specified time each day.
                  </p>
                  
                  <div className="space-y-4">
                    {/* Enable Daily Stock Toggle */}
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <Label htmlFor="enable-daily-stock" className="text-base font-medium">
                          Enable Daily Stock Tracking
                        </Label>
                        <p className="text-sm text-muted-foreground mt-1">
                          When enabled, you can set daily stock quantities for menu items. Stock automatically deducts when orders reach "preparing" status.
                        </p>
                      </div>
                      <Switch
                        id="enable-daily-stock"
                        checked={enableDailyStock}
                        onCheckedChange={async (checked) => {
                          if (!cafeId) return;
                          setUpdatingStockSettings(true);
                          try {
                            const { error } = await supabase
                              .from('cafes')
                              .update({ enable_daily_stock: checked })
                              .eq('id', cafeId);

                            if (error) throw error;

                            setEnableDailyStock(checked);
                            toast({
                              title: 'Success',
                              description: checked 
                                ? 'Daily stock tracking enabled' 
                                : 'Daily stock tracking disabled',
                            });
                          } catch (error: any) {
                            toast({
                              title: 'Error',
                              description: error.message || 'Failed to update stock settings',
                              variant: 'destructive',
                            });
                          } finally {
                            setUpdatingStockSettings(false);
                          }
                        }}
                        disabled={updatingStockSettings}
                      />
                    </div>

                    {/* Stock Reset Time */}
                    {enableDailyStock && (
                      <div className="p-4 border rounded-lg space-y-3">
                        <div>
                          <Label htmlFor="stock-reset-time" className="text-base font-medium">
                            Daily Stock Reset Time
                          </Label>
                          <p className="text-sm text-muted-foreground mt-1">
                            Stock will automatically reset to daily quantities at this time each day. Default is 11:00 AM.
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <Input
                            id="stock-reset-time"
                            type="time"
                            value={stockResetTime}
                            onChange={(e) => setStockResetTime(e.target.value)}
                            className="w-40"
                            disabled={updatingStockSettings}
                          />
                          <Button
                            onClick={async () => {
                              if (!cafeId) return;
                              setUpdatingStockSettings(true);
                              try {
                                // Convert HH:MM to TIME format (HH:MM:SS)
                                const timeValue = `${stockResetTime}:00`;
                                
                                const { error } = await supabase
                                  .from('cafes')
                                  .update({ stock_reset_time: timeValue })
                                  .eq('id', cafeId);

                                if (error) throw error;

                                toast({
                                  title: 'Success',
                                  description: `Stock reset time updated to ${stockResetTime}`,
                                });
                              } catch (error: any) {
                                toast({
                                  title: 'Error',
                                  description: error.message || 'Failed to update reset time',
                                  variant: 'destructive',
                                });
                              } finally {
                                setUpdatingStockSettings(false);
                              }
                            }}
                            disabled={updatingStockSettings}
                            size="sm"
                          >
                            Save Time
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Current reset time: {stockResetTime || 'Not set'} (24-hour format)
                        </p>
                      </div>
                    )}

                    {/* Tuesday Non-Veg Restriction (Banna's Chowki only) */}
                    {cafeName?.toLowerCase().includes('banna') && (
                      <div className="space-y-4 border-t pt-6 mt-6">
                        <h3 className="text-lg font-semibold flex items-center gap-2">
                          <ChefHat className="h-5 w-5" />
                          Tuesday Non-Veg Restriction
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          When enabled, all non-vegetarian items will be automatically marked as out of stock on Tuesdays. A banner will be shown to customers on the menu page.
                        </p>
                        
                        <div className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="flex-1">
                            <Label htmlFor="tuesday-nonveg-disabled" className="text-base font-medium">
                              Disable Non-Veg on Tuesdays
                            </Label>
                            <p className="text-sm text-muted-foreground mt-1">
                              Enable this to automatically mark all non-vegetarian items as out of stock every Tuesday.
                            </p>
                          </div>
                          <Switch
                            id="tuesday-nonveg-disabled"
                            checked={tuesdayNonVegDisabled}
                            onCheckedChange={async (checked) => {
                              if (!cafeId) return;
                              setUpdatingTuesdaySetting(true);
                              try {
                                const { error } = await supabase
                                  .from('cafes')
                                  .update({ tuesday_nonveg_disabled: checked })
                                  .eq('id', cafeId);

                                if (error) throw error;

                                setTuesdayNonVegDisabled(checked);
                                toast({
                                  title: 'Success',
                                  description: checked 
                                    ? 'Tuesday non-veg restriction enabled' 
                                    : 'Tuesday non-veg restriction disabled',
                                });
                              } catch (error: any) {
                                toast({
                                  title: 'Error',
                                  description: error.message || 'Failed to update Tuesday setting',
                                  variant: 'destructive',
                                });
                              } finally {
                                setUpdatingTuesdaySetting(false);
                              }
                            }}
                            disabled={updatingTuesdaySetting}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Counter Management */}
                {cafeId && (
                  <Card className="mb-4">
                    <CardContent className="p-4">
                      <POSCounterManager cafeId={cafeId} activeCounterId={activeCounterId} onCounterChange={setActiveCounterId} />
                    </CardContent>
                  </Card>
                )}

                {/* Print Settings */}
                <Collapsible open={isSettingsPrinterOpen} onOpenChange={setIsSettingsPrinterOpen}>
                  <CollapsibleTrigger asChild>
                    <Button 
                      variant="outline" 
                      className="w-full justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">Print Settings</span>
                        <Badge variant="secondary" className="text-xs">Click to expand</Badge>
                      </div>
                      <ChevronDown className={`h-4 w-4 transition-transform ${isSettingsPrinterOpen ? 'rotate-180' : ''}`} />
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="space-y-4 mt-4">
                    <BluetoothPrinterSetup />
                    <PrintNodeStatus cafeId={cafeId} />
                  </CollapsibleContent>
                </Collapsible>

                {/* Layout Settings */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Layout Settings</h3>
                  <div className="flex items-center space-x-4">
                    <span>Order View:</span>
                    <Button
                      variant={useCompactLayout ? "default" : "outline"}
                      size="sm"
                      onClick={() => setUseCompactLayout(true)}
                    >
                      <Grid className="h-4 w-4 mr-2" />
                      Compact Grid
                    </Button>
                    <Button
                      variant={!useCompactLayout ? "default" : "outline"}
                      size="sm"
                      onClick={() => setUseCompactLayout(false)}
                    >
                      <List className="h-4 w-4 mr-2" />
                      Detailed List
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Notification Center */}
        <NotificationCenter
          isOpen={isNotificationOpen}
          onClose={() => setIsNotificationOpen(false)}
          userType="cafe_staff"
          cafeId={cafeId}
        />

        {/* Simple POS Debugger - Temporarily disabled due to React error */}
        {/* <SimplePOSDebugger cafeId={cafeId} /> */}
        
        {/* Manual Cafe Override for Testing */}
        {!cafeId && (
          <div className="fixed top-4 right-4 z-50 bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
            <p className="font-bold">No Cafe ID Found</p>
            <p className="text-sm">Click to use a cafe for testing:</p>
            <div className="flex flex-col gap-2 mt-2">
              <button 
                onClick={() => {
                  console.log('🔧 Manual override: Setting Punjabi Tadka cafe ID');
                  setCafeId('6097276a-f9c2-4a1e-b95d-eda66b3f6cc3');
                }}
                className="bg-green-500 text-white px-3 py-1 rounded text-sm hover:bg-green-600"
              >
                Use Punjabi Tadka (6097276a-f9c2-4a1e-b95d-eda66b3f6cc3)
              </button>
              <button 
                onClick={() => {
                  console.log('🔧 Manual override: Setting Chatkara cafe ID');
                  setCafeId('25d0b247-0731-4e52-a0fb-023526adfa34');
                }}
                className="bg-yellow-500 text-white px-3 py-1 rounded text-sm hover:bg-yellow-600"
              >
                Use Chatkara (25d0b247-0731-4e52-a0fb-023526adfa34)
              </button>
            </div>
          </div>
        )}

        {/* Manual Fetch Orders Button for Testing */}
        {cafeId && orders.length === 0 && showNoOrdersNotification && (
          <div className="fixed top-20 right-4 z-[9999] bg-blue-100 border border-blue-400 text-blue-700 px-4 py-3 rounded shadow-lg sm:top-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="font-bold">No Orders Found</p>
                <p className="text-sm">Cafe ID: {cafeId}</p>
                <div className="flex gap-2 mt-2">
                  <button 
                    onClick={() => {
                      console.log('🔧 Manual fetch: Triggering fetchOrders manually');
                      fetchOrders(true);
                    }}
                    className="bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600"
                  >
                    Force Fetch Orders
                  </button>
                  <button 
                    onClick={() => {
                      console.log('🔧 SIMPLE TEST: Querying orders with user data for', cafeId);
                      supabase
                        .from('orders')
                        .select(`
                          *,
                          user:profiles(full_name, phone, block)
                        `)
                        .eq('cafe_id', cafeId)
                        .order('created_at', { ascending: false })
                        .then(({ data, error }) => {
                          if (error) {
                            console.error('❌ Test error:', error);
                          } else {
                            console.log('✅ Test result:', data?.length || 0, 'orders');
                            console.log('✅ Sample order with user data:', data?.[0]);
                            setOrders(data as Order[] || []);
                          }
                        });
                    }}
                    className="bg-green-500 text-white px-3 py-1 rounded text-sm hover:bg-green-600"
                  >
                    Simple Test
                  </button>
                </div>
              </div>
              <button 
                onClick={() => setShowNoOrdersNotification(false)}
                className="ml-2 text-blue-700 hover:text-blue-900 text-xl font-bold leading-none"
                title="Close notification"
              >
                ×
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default POSDashboard;
