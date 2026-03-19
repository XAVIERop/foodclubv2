import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Clock, 
  CheckCircle, 
  ChefHat, 
  Truck, 
  AlertCircle,
  User,
  MapPin,
  Phone,
  Mail,
  Receipt,
  Calendar,
  Package,
  X,
  MessageSquare,
  CreditCard,
  Star,
  Tag,
  Building2,
  Bike,
  Utensils,
  ShoppingBag,
  Ban,
  IndianRupee,
  Percent,
  Gift,
  ArrowRight,
  Copy
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { calculateGSTFromOrder } from '@/utils/gstUtils';
import { calculateDeliveryChargeByDistance } from '@/utils/distanceUtils';
import { useToast } from '@/hooks/use-toast';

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

interface OrderDetailsModalProps {
  order: Order | null;
  open: boolean;
  onClose: () => void;
  onStatusUpdate?: (orderId: string, newStatus: Order['status']) => void;
  onAddNote?: (orderId: string, note: string) => void;
}

const formatCurrency = (amount: number) => `₹${amount.toFixed(2)}`;

const OrderDetailsModal = ({ 
  order, 
  open, 
  onClose, 
  onStatusUpdate,
  onAddNote 
}: OrderDetailsModalProps) => {
  const [note, setNote] = useState('');
  const [addingNote, setAddingNote] = useState(false);
  const [showTaxBreakdown, setShowTaxBreakdown] = useState(false);
  const { toast } = useToast();

  if (!order) return null;

  // Get status badge color
  const getStatusColor = (status: Order['status']) => {
    switch (status) {
      case 'received': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'confirmed': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'preparing': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'on_the_way': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'completed': return 'bg-green-100 text-green-800 border-green-200';
      case 'cancelled': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Get status icon
  const getStatusIcon = (status: Order['status']) => {
    switch (status) {
      case 'received': return <Clock className="w-4 h-4" />;
      case 'confirmed': return <CheckCircle className="w-4 h-4" />;
      case 'preparing': return <ChefHat className="w-4 h-4" />;
      case 'on_the_way': return <Truck className="w-4 h-4" />;
      case 'completed': return <CheckCircle className="w-4 h-4" />;
      case 'cancelled': return <AlertCircle className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  // Get order type icon & label
  const getOrderTypeInfo = (orderType?: string, deliveryBlock?: string) => {
    const type = orderType || (deliveryBlock === 'DINE_IN' ? 'dine_in' : deliveryBlock === 'TAKEAWAY' ? 'takeaway' : 'delivery');
    switch (type) {
      case 'delivery': return { icon: <Bike className="w-4 h-4" />, label: 'Delivery', color: 'bg-blue-50 text-blue-700' };
      case 'takeaway': return { icon: <ShoppingBag className="w-4 h-4" />, label: 'Takeaway', color: 'bg-amber-50 text-amber-700' };
      case 'dine_in': return { icon: <Utensils className="w-4 h-4" />, label: 'Dine In', color: 'bg-emerald-50 text-emerald-700' };
      case 'table_order': return { icon: <Utensils className="w-4 h-4" />, label: 'Table Order', color: 'bg-emerald-50 text-emerald-700' };
      default: return { icon: <Package className="w-4 h-4" />, label: type || 'Unknown', color: 'bg-gray-50 text-gray-700' };
    }
  };

  // Get payment status badge
  const getPaymentStatusBadge = (status?: string) => {
    switch (status) {
      case 'paid': return <Badge className="bg-green-100 text-green-700 border-green-200">Paid</Badge>;
      case 'pending': return <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200">Pending</Badge>;
      case 'failed': return <Badge className="bg-red-100 text-red-700 border-red-200">Failed</Badge>;
      case 'refunded': return <Badge className="bg-purple-100 text-purple-700 border-purple-200">Refunded</Badge>;
      default: return <Badge className="bg-gray-100 text-gray-600 border-gray-200">{status || 'N/A'}</Badge>;
    }
  };

  // Calculate time in status
  const getTimeInStatus = () => {
    if (!order.status_updated_at) return 'N/A';
    return formatDistanceToNow(new Date(order.status_updated_at), { addSuffix: true });
  };

  // Get next status options
  const getNextStatusOptions = (): Order['status'][] => {
    switch (order.status) {
      case 'received': return ['confirmed', 'cancelled'];
      case 'confirmed': return ['preparing', 'cancelled'];
      case 'preparing': return ['on_the_way', 'cancelled'];
      case 'on_the_way': return ['completed', 'cancelled'];
      case 'completed':
      case 'cancelled': return [];
      default: return [];
    }
  };

  const handleStatusUpdate = (newStatus: Order['status']) => {
    if (onStatusUpdate) {
      onStatusUpdate(order.id, newStatus);
    }
  };

  const handleAddNote = async () => {
    if (!note.trim() || !onAddNote) return;
    setAddingNote(true);
    try {
      await onAddNote(order.id, note);
      setNote('');
    } catch (error) {
      console.error('Error adding note:', error);
    } finally {
      setAddingNote(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: 'Copied', description: `${label} copied to clipboard` });
  };

  const nextStatusOptions = getNextStatusOptions();
  const customerName = order.user?.full_name || order.customer_name || 'Guest';
  const customerEmail = order.user?.email || 'N/A';
  const customerPhone = order.user?.phone || order.phone_number || 'N/A';
  const orderTypeInfo = getOrderTypeInfo(order.order_type, order.delivery_block);
  
  // Format delivery info
  const isSWJOrder = order.delivery_block?.startsWith('CLASS') || false;
  const formatSWJClass = (block: string | null | undefined): string => {
    if (!block || !block.startsWith('CLASS')) return 'MUJ';
    return `Class ${block.replace('CLASS', '')}`;
  };
  
  const deliveryInfo = isSWJOrder 
    ? formatSWJClass(order.delivery_block)
    : (order.delivery_address || (order.delivery_block === 'OFF_CAMPUS' ? 'Off Campus / PG' : order.delivery_block) || 'N/A');

  // Determine if this is a delivery order
  const isDeliveryOrder = order.order_type === 'delivery' || (!order.order_type && order.delivery_block !== 'DINE_IN' && order.delivery_block !== 'TAKEAWAY');
  
  // Estimate delivery charge using same logic as checkout
  // Priority: 1) Cafe's DB override → 2) Distance-based (off-campus) → 3) Fixed ₹10 (GHS) → 4) Default ₹25
  const estimateDeliveryCharge = (): number => {
    if (!isDeliveryOrder) return 0;
    
    // If cafe has a specific delivery_charge set in DB, use it
    if (order.cafe?.delivery_charge != null) {
      return Number(order.cafe.delivery_charge);
    }
    
    // GHS cafes: Fixed ₹10
    if (order.cafe?.location_scope !== 'off_campus') {
      return 10;
    }
    
    // Off-campus: distance-based calculation
    if (order.delivery_distance_km != null && order.delivery_distance_km > 0) {
      return calculateDeliveryChargeByDistance(order.delivery_distance_km);
    }
    
    // Fallback: Default for off-campus
    return 25;
  };
  const deliveryCharge = estimateDeliveryCharge();

  // Calculate GST (includes delivery charge — composite supply)
  const { cgst, sgst, totalTax } = calculateGSTFromOrder(
    order,
    order.cafe?.name,
    order.cafe?.enable_gst,
    order.cafe?.gst_rate,
    deliveryCharge
  );

  // Calculate price breakdown
  const itemsSubtotal = order.order_items?.reduce((sum, item) => sum + item.total_price, 0) || 0;
  const originalTotal = order.original_total_amount || itemsSubtotal;
  const discountAmount = order.discount_amount || 0;
  const pointsRedeemed = order.points_redeemed || 0;
  const teamMemberCredit = order.team_member_credit || 0;
  const commissionAmount = order.commission_amount || 0;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
            <DialogTitle className="text-2xl font-bold">
                {order.order_number}
            </DialogTitle>
              <Badge className={orderTypeInfo.color}>
                <span className="flex items-center gap-1">
                  {orderTypeInfo.icon}
                  {orderTypeInfo.label}
                </span>
              </Badge>
              <Badge className={getStatusColor(order.status)}>
                <span className="flex items-center gap-1">
                  {getStatusIcon(order.status)}
                  {order.status.replace('_', ' ').toUpperCase()}
                </span>
              </Badge>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            {format(new Date(order.created_at), 'PPpp')} · {order.cafe?.name || 'Unknown Cafe'}
          </p>
        </DialogHeader>

        <Tabs defaultValue="details" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="items">Items & Billing</TabsTrigger>
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
            <TabsTrigger value="notes">Notes</TabsTrigger>
          </TabsList>

          {/* Details Tab */}
          <TabsContent value="details" className="space-y-4">
            {/* Status + Actions */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm font-medium text-gray-700">Order Status</Label>
                  <div className="mt-1 flex items-center gap-3">
                  <Badge className={getStatusColor(order.status)}>
                    <span className="flex items-center gap-2">
                      {getStatusIcon(order.status)}
                      {order.status.replace('_', ' ').toUpperCase()}
                    </span>
                  </Badge>
                  <span className="text-sm text-gray-500">
                      {getTimeInStatus()}
                  </span>
                  </div>
                </div>
                <div className="text-right">
                  <Label className="text-sm font-medium text-gray-700">Payment</Label>
                  <div className="mt-1 flex items-center gap-2">
                    <Badge variant="outline" className="font-medium">
                      <CreditCard className="w-3 h-3 mr-1" />
                      {order.payment_method?.toUpperCase()}
                    </Badge>
                    {getPaymentStatusBadge(order.payment_status)}
                  </div>
                </div>
              </div>

              {/* Cancel reason */}
              {order.status === 'cancelled' && order.cancellation_reason && (
                <div className="bg-red-50 p-3 rounded-lg border border-red-200">
                  <p className="text-sm text-red-700">
                    <strong>Cancellation Reason:</strong> {order.cancellation_reason}
                  </p>
                  {order.cancelled_at && (
                    <p className="text-xs text-red-500 mt-1">
                      Cancelled at: {format(new Date(order.cancelled_at), 'PPpp')}
                    </p>
                  )}
                </div>
              )}

              {/* Status Actions */}
              {nextStatusOptions.length > 0 && (
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-2 block">
                    Update Status
                  </Label>
                  <div className="flex gap-2 flex-wrap">
                    {nextStatusOptions.map((status) => (
                      <Button
                        key={status}
                        variant={status === 'cancelled' ? 'destructive' : 'default'}
                        size="sm"
                        onClick={() => handleStatusUpdate(status)}
                      >
                        {status === 'cancelled' ? 'Cancel Order' : `Mark as ${status.replace('_', ' ')}`}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Separator />

            {/* Customer Information */}
            <div className="space-y-3">
              <h3 className="font-semibold text-lg flex items-center gap-2">
                <User className="w-5 h-5" />
                Customer Information
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm text-gray-600">Name</Label>
                  <p className="font-medium">{customerName}</p>
                </div>
                <div>
                  <Label className="text-sm text-gray-600">Email</Label>
                  <p className="font-medium flex items-center gap-1">
                    <Mail className="w-3 h-3" />
                    {customerEmail}
                  </p>
                </div>
                <div>
                  <Label className="text-sm text-gray-600">Phone</Label>
                  <p className="font-medium flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    {customerPhone}
                    {customerPhone !== 'N/A' && (
                      <button onClick={() => copyToClipboard(customerPhone, 'Phone')} className="ml-1 text-gray-400 hover:text-gray-600">
                        <Copy className="w-3 h-3" />
                      </button>
                    )}
                  </p>
                </div>
                <div>
                  <Label className="text-sm text-gray-600">{isSWJOrder ? 'Class' : 'Block'}</Label>
                  <p className="font-medium">
                    {isSWJOrder 
                      ? formatSWJClass(order.delivery_block)
                      : (order.user?.block || 'N/A')}
                  </p>
                </div>
              </div>
            </div>

            <Separator />

            {/* Order Information */}
            <div className="space-y-3">
              <h3 className="font-semibold text-lg flex items-center gap-2">
                <Receipt className="w-5 h-5" />
                Order Information
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm text-gray-600">Cafe</Label>
                  <p className="font-medium flex items-center gap-1">
                    <Building2 className="w-3 h-3" />
                    {order.cafe?.name || 'Unknown Cafe'}
                  </p>
                  {order.cafe?.location_scope && (
                    <Badge variant="outline" className="mt-1 text-xs">
                      {order.cafe.location_scope === 'ghs' ? 'GHS (On-Campus)' : 'Off Campus'}
                    </Badge>
                  )}
                </div>
                <div>
                  <Label className="text-sm text-gray-600">Order Type</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge className={orderTypeInfo.color}>
                      <span className="flex items-center gap-1">
                        {orderTypeInfo.icon}
                        {orderTypeInfo.label}
                      </span>
                    </Badge>
                    {order.table_number && (
                      <span className="text-sm text-gray-600">Table #{order.table_number}</span>
                    )}
                </div>
                </div>
                <div>
                  <Label className="text-sm text-gray-600">Created</Label>
                  <p className="font-medium flex items-center gap-1 text-sm">
                    <Calendar className="w-3 h-3" />
                    {format(new Date(order.created_at), 'PPpp')}
                  </p>
                </div>
                {order.estimated_delivery && (
                  <div>
                    <Label className="text-sm text-gray-600">ETA</Label>
                    <p className="font-medium text-sm">
                      {format(new Date(order.estimated_delivery), 'PPpp')}
                    </p>
                  </div>
                )}
                {order.completed_at && (
                  <div>
                    <Label className="text-sm text-gray-600">Completed</Label>
                    <p className="font-medium text-sm text-green-600">
                      {format(new Date(order.completed_at), 'PPpp')}
                    </p>
                  </div>
                )}
                {order.referral_code_used && (
                  <div>
                    <Label className="text-sm text-gray-600">Referral Code</Label>
                    <p className="font-medium flex items-center gap-1">
                      <Gift className="w-3 h-3 text-purple-500" />
                      {order.referral_code_used}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <Separator />

            {/* Delivery Information */}
            <div className="space-y-3">
              <h3 className="font-semibold text-lg flex items-center gap-2">
                <MapPin className="w-5 h-5" />
                Delivery Information
              </h3>
              <div className="grid grid-cols-2 gap-4">
              <div>
                  <Label className="text-sm text-gray-600">Delivery To</Label>
                <p className="font-medium">{deliveryInfo}</p>
                </div>
                {order.delivery_distance_km != null && order.delivery_distance_km > 0 && (
                  <div>
                    <Label className="text-sm text-gray-600">Distance</Label>
                    <p className="font-medium">{order.delivery_distance_km.toFixed(1)} km</p>
                  </div>
                )}
              </div>
              {order.delivery_notes && (
                <div>
                  <Label className="text-sm text-gray-600">Delivery Notes</Label>
                  <p className="text-sm bg-gray-50 p-2 rounded">{order.delivery_notes}</p>
                </div>
              )}
              {order.special_instructions && (
                <div>
                  <Label className="text-sm text-gray-600">Special Instructions</Label>
                  <p className="text-sm bg-yellow-50 p-2 rounded text-yellow-800">{order.special_instructions}</p>
                </div>
              )}
            </div>

            <Separator />

            {/* Quick Price Summary */}
            <div className="bg-gray-50 p-4 rounded-lg border space-y-2">
              <h3 className="font-semibold flex items-center gap-2 mb-3">
                <IndianRupee className="w-5 h-5" />
                Price Summary
              </h3>
              
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Items Subtotal</span>
                <span>{formatCurrency(itemsSubtotal)}</span>
              </div>

              {/* Individual Applied Offers */}
              {order.order_applied_offers && order.order_applied_offers.length > 0 && order.order_applied_offers.map((offer: any, idx: number) => (
                <div key={idx} className="flex justify-between text-sm text-green-600">
                  <span className="flex items-center gap-1">
                    <Tag className="w-3 h-3" />
                    {offer.offer_name || 'Offer'}
                  </span>
                  <span>-{formatCurrency(offer.discount_amount || 0)}</span>
                </div>
              ))}

              {/* Generic discount (only if no individual offers shown) */}
              {discountAmount > 0 && (!order.order_applied_offers || order.order_applied_offers.length === 0) && (
                <div className="flex justify-between text-sm text-green-600">
                  <span className="flex items-center gap-1">
                    <Tag className="w-3 h-3" />
                    Discount
                  </span>
                  <span>-{formatCurrency(discountAmount)}</span>
                </div>
              )}

              {/* Coupon Code */}
              {order.coupon_code_used && (
                <div className="flex justify-between text-sm text-orange-600">
                  <span className="flex items-center gap-1">
                    <Gift className="w-3 h-3" />
                    Coupon: {order.coupon_code_used}
                  </span>
                  <span className="text-xs text-orange-500">Applied</span>
                </div>
              )}

              {pointsRedeemed > 0 && (
                <div className="flex justify-between text-sm text-purple-600">
                  <span className="flex items-center gap-1">
                    <Star className="w-3 h-3" />
                    Points Redeemed ({pointsRedeemed} pts)
                  </span>
                  <span>-{formatCurrency(pointsRedeemed)}</span>
                </div>
              )}

              {teamMemberCredit > 0 && (
                <div className="flex justify-between text-sm text-indigo-600">
                  <span>Team Credit</span>
                  <span>-{formatCurrency(teamMemberCredit)}</span>
                </div>
              )}

              {totalTax > 0 && (
                <div>
                  <div
                    className="flex justify-between text-sm text-gray-600 cursor-pointer"
                    onClick={() => setShowTaxBreakdown(!showTaxBreakdown)}
                  >
                    <span className="flex items-center gap-1">
                      <Percent className="w-3 h-3" />
                      Govt. Taxes
                      <svg className={`w-3 h-3 transition-transform ${showTaxBreakdown ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </span>
                    <span>+{formatCurrency(totalTax)}</span>
                  </div>
                  {showTaxBreakdown && (
                    <div className="ml-6 mt-1 space-y-1 text-xs text-gray-500">
                      <div className="flex justify-between">
                        <span>CGST @{((order.cafe?.gst_rate || 5) / 2).toFixed(1)}%</span>
                        <span>{formatCurrency(cgst)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>SGST @{((order.cafe?.gst_rate || 5) / 2).toFixed(1)}%</span>
                        <span>{formatCurrency(sgst)}</span>
                      </div>
                      {order.cafe?.gstin && (
                        <p className="text-xs text-gray-400">GSTIN: {order.cafe.gstin}</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {isDeliveryOrder && deliveryCharge > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 flex items-center gap-1">
                    <Bike className="w-3 h-3" />
                    Delivery Charge
                  </span>
                  <span>+{formatCurrency(deliveryCharge)}</span>
              </div>
            )}

              {isDeliveryOrder && deliveryCharge === 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 flex items-center gap-1">
                    <Bike className="w-3 h-3" />
                    Delivery Charge
                </span>
                  <span className="text-green-600">Free</span>
                </div>
              )}

              <Separator />

              <div className="flex justify-between font-bold text-lg pt-1">
                <span>Total Paid</span>
                <span className="text-green-600">{formatCurrency(order.total_amount)}</span>
              </div>

              {order.points_earned > 0 && (
                <div className="flex justify-between text-sm text-amber-600 pt-1">
                  <span className="flex items-center gap-1">
                    <Star className="w-3 h-3" />
                    Points Earned
                  </span>
                  <span>+{order.points_earned} pts</span>
                </div>
              )}
            </div>

            {/* Platform Economics (admin-only info) */}
            {(commissionAmount > 0 || order.payment_split_applied) && (
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 space-y-2">
                <h3 className="font-semibold text-sm text-blue-800 flex items-center gap-2">
                  <Building2 className="w-4 h-4" />
                  Platform Economics
                </h3>
                
                {commissionAmount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-blue-700">Commission</span>
                    <span className="text-blue-800 font-medium">{formatCurrency(commissionAmount)}</span>
                  </div>
                )}

                {isDeliveryOrder && deliveryCharge > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-blue-700">Delivery Revenue</span>
                    <span className="text-blue-800 font-medium">{formatCurrency(deliveryCharge)}</span>
                  </div>
                )}

                {order.cafe_payment_amount != null && (
                  <div className="flex justify-between text-sm">
                    <span className="text-blue-700">Cafe Payout</span>
                    <span className="text-blue-800 font-medium">{formatCurrency(order.cafe_payment_amount)}</span>
                  </div>
                )}

                {order.platform_payment_amount != null && (
                  <div className="flex justify-between text-sm">
                    <span className="text-blue-700">Platform Revenue</span>
                    <span className="text-blue-800 font-medium">{formatCurrency(order.platform_payment_amount)}</span>
                  </div>
                )}

                {order.payment_split_applied && (
                  <div className="flex items-center gap-2 mt-1">
                    <Badge className="bg-green-100 text-green-700 text-xs">Auto-Split ✓</Badge>
                    {order.razorpay_transfer_id && (
                      <span className="text-xs text-blue-500 font-mono">{order.razorpay_transfer_id}</span>
                    )}
                  </div>
                )}
              </div>
            )}
          </TabsContent>

          {/* Items & Billing Tab */}
          <TabsContent value="items" className="space-y-4">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <Package className="w-5 h-5" />
              Order Items ({order.order_items?.length || 0})
            </h3>
            
            {order.order_items && order.order_items.length > 0 ? (
              <div className="space-y-3">
                {order.order_items.map((item, index) => (
                  <div
                    key={item.id}
                    className="border rounded-lg p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs bg-gray-100 text-gray-600 rounded px-2 py-0.5 font-mono">
                            #{index + 1}
                          </span>
                        <p className="font-medium">{item.menu_item.name}</p>
                        </div>
                        {item.menu_item.description && (
                          <p className="text-sm text-gray-600 mt-1 ml-8">
                            {item.menu_item.description}
                          </p>
                        )}
                        <p className="text-xs text-gray-400 mt-1 ml-8">
                          {item.menu_item.category}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">{formatCurrency(item.total_price)}</p>
                        <p className="text-sm text-gray-500">
                          {formatCurrency(item.unit_price)} × {item.quantity}
                        </p>
                      </div>
                    </div>
                    {item.special_instructions && (
                      <div className="mt-2 pt-2 border-t ml-8">
                        <p className="text-sm text-amber-700 bg-amber-50 p-2 rounded">
                          📝 {item.special_instructions}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
                
                <Separator className="my-4" />
                
                {/* Full Price Breakdown */}
                <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                  <h4 className="font-semibold text-sm text-gray-700 mb-3">Full Breakdown</h4>
                  
                  {/* Items subtotal */}
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Items Subtotal ({order.order_items.length} items)</span>
                    <span>{formatCurrency(itemsSubtotal)}</span>
                  </div>

                  {/* Original total if different */}
                  {originalTotal > 0 && originalTotal !== itemsSubtotal && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Original Total</span>
                      <span className="line-through text-gray-400">{formatCurrency(originalTotal)}</span>
                    </div>
                  )}

                  {/* Individual Applied Offers */}
                  {order.order_applied_offers && order.order_applied_offers.length > 0 && order.order_applied_offers.map((offer: any, idx: number) => (
                    <div key={idx} className="flex justify-between text-sm text-green-600">
                      <span className="flex items-center gap-1">
                        <Tag className="w-3 h-3" />
                        {offer.offer_name || 'Offer'}
                      </span>
                      <span className="font-medium">-{formatCurrency(offer.discount_amount || 0)}</span>
                    </div>
                  ))}

                  {/* Generic discount (only if no individual offers) */}
                  {discountAmount > 0 && (!order.order_applied_offers || order.order_applied_offers.length === 0) && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span className="flex items-center gap-1">
                        <Tag className="w-3 h-3" />
                        Discount Applied
                      </span>
                      <span className="font-medium">-{formatCurrency(discountAmount)}</span>
                    </div>
                  )}

                  {/* Coupon Code */}
                  {order.coupon_code_used && (
                    <div className="flex justify-between text-sm text-orange-600">
                      <span className="flex items-center gap-1">
                        <Gift className="w-3 h-3" />
                        Coupon: {order.coupon_code_used}
                      </span>
                      <span className="text-xs text-orange-500">Applied</span>
                    </div>
                  )}

                  {/* Points Redeemed */}
                  {pointsRedeemed > 0 && (
                    <div className="flex justify-between text-sm text-purple-600">
                      <span className="flex items-center gap-1">
                        <Star className="w-3 h-3" />
                        Points Redeemed ({pointsRedeemed} pts = ₹{pointsRedeemed})
                      </span>
                      <span className="font-medium">-{formatCurrency(pointsRedeemed)}</span>
                    </div>
                  )}

                  {/* Team member credit */}
                  {teamMemberCredit > 0 && (
                    <div className="flex justify-between text-sm text-indigo-600">
                      <span>Team Member Credit</span>
                      <span className="font-medium">-{formatCurrency(teamMemberCredit)}</span>
                    </div>
                  )}

                  {/* Govt. Taxes */}
                  {totalTax > 0 && (
                    <>
                      <Separator className="my-1" />
                      <div
                        className="flex justify-between text-sm cursor-pointer"
                        onClick={() => setShowTaxBreakdown(!showTaxBreakdown)}
                      >
                        <span className="text-gray-600 flex items-center gap-1">
                          Govt. Taxes
                          <svg className={`w-3 h-3 transition-transform ${showTaxBreakdown ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </span>
                        <span>+{formatCurrency(totalTax)}</span>
                      </div>
                      {showTaxBreakdown && (
                        <div className="ml-4 space-y-1 text-xs text-gray-500">
                          <div className="flex justify-between">
                            <span>CGST @{((order.cafe?.gst_rate || 5) / 2).toFixed(1)}%</span>
                            <span>{formatCurrency(cgst)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>SGST @{((order.cafe?.gst_rate || 5) / 2).toFixed(1)}%</span>
                            <span>{formatCurrency(sgst)}</span>
                          </div>
                          {order.cafe?.gstin && (
                            <p className="text-xs text-gray-400">GSTIN: {order.cafe.gstin}</p>
                          )}
                        </div>
                      )}
                    </>
                  )}

                  {/* Delivery charge */}
                  {isDeliveryOrder && (
                    <>
                      <Separator className="my-1" />
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600 flex items-center gap-1">
                          <Bike className="w-3 h-3" />
                          Delivery Charge
                          {order.delivery_distance_km != null && order.delivery_distance_km > 0 && (
                            <span className="text-xs text-gray-400">({order.delivery_distance_km.toFixed(1)} km)</span>
                          )}
                        </span>
                        {deliveryCharge > 0 ? (
                          <span>+{formatCurrency(deliveryCharge)}</span>
                        ) : (
                          <span className="text-green-600">Free</span>
                        )}
                      </div>
                    </>
                  )}

                  {/* Final Total */}
                  <Separator className="my-1" />
                  <div className="flex justify-between font-bold text-lg pt-1">
                    <span>Grand Total</span>
                    <span className="text-green-600">{formatCurrency(order.total_amount)}</span>
                  </div>

                  {/* Payment method */}
                  <div className="flex justify-between text-sm pt-2 border-t mt-2">
                    <span className="text-gray-600 flex items-center gap-1">
                      <CreditCard className="w-3 h-3" />
                      Payment Method
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{order.payment_method?.toUpperCase()}</span>
                      {getPaymentStatusBadge(order.payment_status)}
                    </div>
                  </div>

                  {/* Points earned */}
                  {order.points_earned > 0 && (
                    <div className="flex justify-between text-sm text-amber-600">
                      <span className="flex items-center gap-1">
                        <Star className="w-3 h-3" />
                        Points Earned
                      </span>
                      <span className="font-medium">+{order.points_earned} pts</span>
                    </div>
                  )}

                  {/* Referral code */}
                  {order.referral_code_used && (
                    <div className="flex justify-between text-sm text-purple-600">
                      <span className="flex items-center gap-1">
                        <Gift className="w-3 h-3" />
                        Referral Code Used
                      </span>
                      <span className="font-mono font-medium">{order.referral_code_used}</span>
                    </div>
                  )}
                </div>

                {/* Commission info (admin) */}
                {commissionAmount > 0 && (
                  <div className="bg-blue-50 rounded-lg p-4 space-y-2 mt-3">
                    <h4 className="font-semibold text-sm text-blue-800">Platform Split</h4>
                    <div className="flex justify-between text-sm">
                      <span className="text-blue-700">Commission ({commissionAmount > 0 ? `₹${commissionAmount.toFixed(2)}` : '0'})</span>
                      <span className="text-blue-800 font-medium">{formatCurrency(commissionAmount)}</span>
                    </div>
                    {isDeliveryOrder && deliveryCharge > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-blue-700">Delivery Revenue</span>
                        <span className="text-blue-800 font-medium">{formatCurrency(deliveryCharge)}</span>
                      </div>
                    )}
                    <Separator className="my-1" />
                    <div className="flex justify-between text-sm font-medium">
                      <span className="text-blue-700">
                        <ArrowRight className="w-3 h-3 inline mr-1" />
                        Cafe Gets
                      </span>
                      <span className="text-blue-800">
                        {formatCurrency(order.total_amount - commissionAmount - (isDeliveryOrder ? deliveryCharge : 0))}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm font-medium">
                      <span className="text-blue-700">
                        <ArrowRight className="w-3 h-3 inline mr-1" />
                        Platform Gets
                      </span>
                      <span className="text-blue-800">
                        {formatCurrency(commissionAmount + (isDeliveryOrder ? deliveryCharge : 0))}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-8">No items found</p>
            )}
          </TabsContent>

          {/* Timeline Tab */}
          <TabsContent value="timeline" className="space-y-4">
            <h3 className="font-semibold text-lg">Order Timeline</h3>
            <div className="space-y-0">
              {/* Order Created */}
              <div className="flex items-start gap-4">
                <div className="flex flex-col items-center">
                  <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center">
                    <Clock className="w-4 h-4 text-white" />
                  </div>
                  <div className="w-0.5 h-12 bg-gray-200"></div>
                </div>
                <div className="flex-1 pb-4">
                  <p className="font-medium">Order Placed</p>
                  <p className="text-sm text-gray-500">
                    {format(new Date(order.created_at), 'PPpp')}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    {order.payment_method?.toUpperCase()} · {formatCurrency(order.total_amount)}
                  </p>
                </div>
              </div>
              
              {/* Status Updated */}
              {order.status !== 'received' && order.status_updated_at && (
                <div className="flex items-start gap-4">
                  <div className="flex flex-col items-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      order.status === 'cancelled' ? 'bg-red-500' : 
                      order.status === 'completed' ? 'bg-green-500' : 'bg-yellow-500'
                    }`}>
                      {getStatusIcon(order.status)}
                    </div>
                    <div className="w-0.5 h-12 bg-gray-200"></div>
                  </div>
                  <div className="flex-1 pb-4">
                    <p className="font-medium">
                      {order.status === 'cancelled' ? 'Order Cancelled' :
                       order.status === 'completed' ? 'Order Completed' :
                       `Status: ${order.status.replace('_', ' ').toUpperCase()}`}
                    </p>
                    <p className="text-sm text-gray-500">
                      {format(new Date(order.status_updated_at), 'PPpp')}
                    </p>
                    {order.cancellation_reason && (
                      <p className="text-sm text-red-600 mt-1">
                        Reason: {order.cancellation_reason}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Completed At */}
              {order.completed_at && order.status === 'completed' && (
                <div className="flex items-start gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center">
                      <CheckCircle className="w-4 h-4 text-white" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-green-700">Delivered / Completed</p>
                    <p className="text-sm text-gray-500">
                      {format(new Date(order.completed_at), 'PPpp')}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      Total time: {formatDistanceToNow(new Date(order.created_at), { addSuffix: false })}
                    </p>
                  </div>
                </div>
              )}

              {/* Cancelled At */}
              {order.cancelled_at && order.status === 'cancelled' && (
                <div className="flex items-start gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-8 h-8 rounded-full bg-red-500 flex items-center justify-center">
                      <Ban className="w-4 h-4 text-white" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-red-700">Cancelled</p>
                    <p className="text-sm text-gray-500">
                      {format(new Date(order.cancelled_at), 'PPpp')}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Order IDs for debugging */}
            <div className="mt-6 p-3 bg-gray-50 rounded-lg">
              <h4 className="text-xs font-medium text-gray-500 mb-2">Technical Info</h4>
              <div className="grid grid-cols-2 gap-2 text-xs text-gray-400 font-mono">
                <div>Order ID: {order.id.slice(0, 8)}...</div>
                <div>Cafe ID: {order.cafe_id.slice(0, 8)}...</div>
                <div>User ID: {order.user_id?.slice(0, 8) || 'Guest'}...</div>
                {order.razorpay_transfer_id && (
                  <div>Transfer: {order.razorpay_transfer_id}</div>
                )}
              </div>
            </div>
          </TabsContent>

          {/* Notes Tab */}
          <TabsContent value="notes" className="space-y-4">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <MessageSquare className="w-5 h-5" />
              Internal Notes
            </h3>
            
            <div className="space-y-3">
              <div>
                <Label htmlFor="note">Add Note</Label>
                <Textarea
                  id="note"
                  placeholder="Add an internal note about this order..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={4}
                />
              </div>
              <Button
                onClick={handleAddNote}
                disabled={!note.trim() || addingNote}
                size="sm"
              >
                {addingNote ? 'Adding...' : 'Add Note'}
              </Button>
            </div>

            <div className="mt-6">
              <p className="text-sm text-gray-500">No notes yet. Notes will appear here.</p>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default OrderDetailsModal;
