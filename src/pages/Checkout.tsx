import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation as useRouterLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ArrowLeft, MapPin, Clock, Banknote, AlertCircle, Plus, Minus, Gift, User, ClipboardList, MoreVertical, Smartphone, Check, ChevronDown, ChevronUp, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useCart } from '@/hooks/useCart';
import { useLocation } from '@/contexts/LocationContext';
import { useToast } from '@/hooks/use-toast';
import { ORDER_CONSTANTS } from '@/lib/constants';
import { calculateCartDiscounts } from '@/utils/offerCalculations';
import { useCafeOffers, formatOfferDisplay } from '@/hooks/useCafeOffers';
// Timing checks now come from database cafe configuration
import { generateDailyOrderNumber } from '@/utils/orderNumberGenerator';
import { getCafeTableOptions } from '@/utils/tableMapping';
import { WhatsAppService } from '@/services/whatsappService';
import { orderPushNotificationService } from '@/services/orderPushNotificationService';
import { emailService } from '@/services/emailService';
import { phonePeService } from '@/services/phonePeService';
import { razorpayService } from '@/services/razorpayService';
import { shouldShowGST, calculateGST } from '@/utils/gstUtils';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { referralService, ReferralValidation } from '@/services/referralService';
import { couponService, CouponValidation } from '@/services/couponService';
import { getUserResidency, shouldUserOrderFromCafe, isOffCampusUser } from '@/utils/residencyUtils';
import { SavedAddressList } from '@/components/SavedAddressList';
import { SavedAddress, savedAddressService } from '@/services/savedAddressService';
import { AddressMapModal, SavedAddressData } from '@/components/AddressMapModal';
import { calculateDistanceKm, calculateDeliveryChargeByDistance, calculateCommission } from '@/utils/distanceUtils';
import { getCafeStatus } from '@/utils/cafeStatus';
import { calculateETA, formatETARange } from '@/utils/etaCalculator';
import { InsiderRewardsCheckoutBadge } from '@/components/InsiderRewardsCard';
import { LoyaltyCardCheckout } from '@/components/LoyaltyCard';

// Helper function to get dropdown options based on order type and cafe
const getLocationOptions = (orderType: string, cafeName: string, residencyScope: 'ghs' | 'off_campus') => {
  if (orderType === 'dine_in') {
    // For dine-in, show table numbers
    const tableOptions = getCafeTableOptions(cafeName);
    return tableOptions.map(table => ({
      value: table.label, // "Table 1", "Table 2", etc.
      label: table.label
    }));
  } else if (orderType === 'delivery') {
    // For regular GHS orders, show GHS blocks
    if (residencyScope === 'ghs') {
    return [
      { value: 'B1', label: 'B1' },
      { value: 'B2', label: 'B2' },
      { value: 'B3', label: 'B3' },
      { value: 'B4', label: 'B4' },
      { value: 'B5', label: 'B5' },
      { value: 'B6', label: 'B6' },
      { value: 'B7', label: 'B7' },
      { value: 'B8', label: 'B8' },
      { value: 'B9', label: 'B9' },
      { value: 'B10', label: 'B10' },
      { value: 'B11', label: 'B11' },
      { value: 'B12', label: 'B12' },
      { value: 'G1', label: 'G1' },
      { value: 'G2', label: 'G2' },
      { value: 'G3', label: 'G3' },
      { value: 'G4', label: 'G4' },
      { value: 'G5', label: 'G5' },
      { value: 'G6', label: 'G6' },
      { value: 'G7', label: 'G7' },
      { value: 'G8', label: 'G8' }
      ];
    }

    return [
      { value: 'OFF_CAMPUS', label: 'Off Campus / PG' },
      { value: 'GHS_GATE', label: 'Deliver to GHS Gate' },
      { value: 'PG', label: 'PG / Hostel Outside' }
    ];
  } else if (orderType === 'takeaway') {
    // For takeaway, show takeaway option
    return [{ value: 'TAKEAWAY', label: 'Takeaway' }];
  }
  return [];
};

interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  preparation_time: number;
  is_available: boolean;
}

interface Cafe {
  id: string;
  name: string;
  slug?: string | null;
  type: string;
  description: string;
  location: string;
  phone: string;
  hours: string;
  rating: number;
  total_reviews: number;
  accepting_orders: boolean;
  accept_delivery_orders?: boolean;
  accept_table_orders?: boolean;
  location_scope?: string | null;
  // Timing configuration
  delivery_enabled?: boolean;
  delivery_start_time?: string;
  delivery_end_time?: string;
  delivery_crosses_midnight?: boolean;
  dine_in_enabled?: boolean;
  dine_in_start_time?: string;
  dine_in_end_time?: string;
  takeaway_enabled?: boolean;
  takeaway_start_time?: string;
  takeaway_end_time?: string;
}

interface CartItem {
  item: MenuItem;
  quantity: number;
  notes: string;
}

const Checkout = () => {
  const navigate = useNavigate();
  const location = useRouterLocation();
  const { user, profile, refreshProfile } = useAuth();
  const { cart, cafe, getTotalAmount, addToCart, removeFromCart, clearCart, menuItems } = useCart();
  const { selectedBlock, setSelectedBlock } = useLocation();
  const { toast } = useToast();

  // Calculate delivery charge
  // Priority: 0) Free delivery reward → 1) Database override (delivery_charge column) → 2) Distance-based (off-campus) → 3) Fixed ₹10 (GHS)
  const getDeliveryCharge = (): number => {
    if (deliveryDetails.orderType !== 'delivery') return 0;
    
    // Free delivery reward: every 5th delivery order
    if (isFreeDeliveryReward) return 0;
    
    // If cafe has a specific delivery_charge set in DB (including 0 for free delivery), use it
    const cafeDeliveryCharge = (cafe as any)?.delivery_charge;
    if (cafeDeliveryCharge !== null && cafeDeliveryCharge !== undefined) {
      return Number(cafeDeliveryCharge);
    }
    
    // GHS cafes: Fixed ₹10
    if (cafe?.location_scope !== 'off_campus') {
      return 10;
    }
    
    // Off-campus cafes: Distance-based delivery charge
    if (deliveryDistanceKm !== null && deliveryDistanceKm > 0) {
      return calculateDeliveryChargeByDistance(deliveryDistanceKm);
    }
    
    // Fallback: If distance not calculated yet, use default ₹25
    return 25;
  };
  const { scope: userResidency } = getUserResidency(profile);
  const isOffCampusResident = userResidency === 'off_campus';
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [cafeAcceptingOrders, setCafeAcceptingOrders] = useState<boolean | null>(null);
  const [cafeAcceptDeliveryOrders, setCafeAcceptDeliveryOrders] = useState<boolean | null>(null);
  const [cafeAcceptTableOrders, setCafeAcceptTableOrders] = useState<boolean | null>(null);
  const [isCheckingCafeStatus, setIsCheckingCafeStatus] = useState(false);
  
  // Track if validation has been attempted (show errors only after first submit attempt)
  const [hasValidationAttempted, setHasValidationAttempted] = useState(false);
  
  // CRITICAL: Ref to prevent duplicate order submissions
  const isProcessingOrderRef = useRef(false);

  // Free delivery reward: every 5th delivery order gets free delivery
  const FREE_DELIVERY_EVERY = 5;
  const [completedDeliveryCount, setCompletedDeliveryCount] = useState<number | null>(null);
  const isFreeDeliveryReward = completedDeliveryCount !== null && (completedDeliveryCount + 1) % FREE_DELIVERY_EVERY === 0 && completedDeliveryCount > 0;
  const ordersUntilFreeDelivery = completedDeliveryCount !== null ? (FREE_DELIVERY_EVERY - ((completedDeliveryCount) % FREE_DELIVERY_EVERY)) : null;

  // Fetch completed delivery order count for free delivery reward
  useEffect(() => {
    const fetchDeliveryCount = async () => {
      if (!user?.id) return;
      const { count, error } = await supabase
        .from('orders')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('order_type', 'delivery')
        .eq('status', 'completed');
      if (!error && count !== null) {
        setCompletedDeliveryCount(count);
      }
    };
    fetchDeliveryCount();
  }, [user?.id]);

  // Helper function to get cart's cafe name
  const getCartCafeName = () => {
    const cartItems = Object.values(cart);
    if (cartItems.length === 0) return '';
    
    // Get the first item's cafe name (assuming all items are from same cafe)
    const firstItem = cartItems[0] as any;
    return firstItem.item.cafe_name || '';
  };

  // Helper function to get cart's cafe ID (CRITICAL: Use this instead of cart context cafe.id)
  const getCartCafeId = () => {
    const cartItems = Object.values(cart);
    if (cartItems.length === 0) return null;
    
    // Get the first item's cafe_id (assuming all items are from same cafe)
    const firstItem = cartItems[0] as any;
    return firstItem.item.cafe_id || null;
  };
  
  // Get cafe ID for fetching offers
  const cartCafeId = getCartCafeId();
  const { offers: cafeOffers = [] } = useCafeOffers(cartCafeId || null);
  
  // Debug: Log offers and cart
  useEffect(() => {
    if (cafeOffers.length > 0) {
      console.log('🎁 Offers fetched:', cafeOffers);
      console.log('🛒 Cart items:', Object.keys(cart).length);
    }
  }, [cafeOffers, cart]);
  
  // Calculate discounts - Checkout is always regular menu (not table order)
  const discountCalculation = calculateCartDiscounts(cart, cafeOffers, menuItems || [], false);
  const originalTotal = discountCalculation.originalTotal;
  const offerDiscountAmount = discountCalculation.discountAmount; // Offer discounts (separate from Food Club discount)
  const finalTotal = discountCalculation.finalTotal;
  const appliedOffers = discountCalculation.appliedOffers;
  
  // Debug: Log discount calculation
  useEffect(() => {
    if (offerDiscountAmount > 0) {
      console.log('💰 Discount Calculation:', {
        originalTotal,
        offerDiscountAmount,
        finalTotal,
        appliedOffers: appliedOffers.map(ao => ({
          offerName: ao.offer.name,
          discountAmount: ao.discountAmount,
          applicableToType: ao.offer.applicable_to_type
        }))
      });
    }
  }, [offerDiscountAmount, originalTotal, finalTotal, appliedOffers]);
  
  // Calculate total amount from global cart (for backward compatibility, but we'll use discountCalculation)
  const totalAmount = getTotalAmount();

  // Check if this is a grocery order (24 Seven Mart only - Grabit is now a regular cafe)
  const isGroceryOrder = () => {
    const cartCafeName = getCartCafeName();
    return cartCafeName?.toLowerCase().includes('24 seven') || 
           cartCafeName?.toLowerCase().includes('grocery') ||
           cafe?.name?.toLowerCase().includes('24 seven') ||
           cafe?.name?.toLowerCase().includes('grocery') ||
           cafe?.type === 'grocery';
  };

  // Check if this is a Grabit order (to hide takeaway/dine-in options)
  const isGrabitOrder = () => {
    const cartCafeName = getCartCafeName();
    return cartCafeName?.toLowerCase().includes('grabit') ||
           cafe?.name?.toLowerCase().includes('grabit') ||
           cafe?.slug === 'grabit';
  };

  // Check if this is Banna's Chowki cafe
  const isBannasChowki = () => {
    const cartCafeName = getCartCafeName();
    return cartCafeName?.toLowerCase().includes('banna') ||
           cafe?.name?.toLowerCase().includes('banna') ||
           cafe?.slug === 'bannaschowki';
  };

  // Check if guest ordering is allowed (Banna's Chowki dine-in only)
  const isGuestOrderingAllowed = () => {
    return isBannasChowki() && deliveryDetails.orderType === 'dine_in';
  };

  // Helper function to check if current IST time is within a time window
  const isTimeWithinWindow = (
    startTime: string | undefined,
    endTime: string | undefined,
    crossesMidnight: boolean = false
  ): boolean => {
    // If no timings configured, allow (backward compatibility)
    if (!startTime || !endTime) return true;

    // Get current IST time
    const nowIST = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const currentHour = nowIST.getHours();
    const currentMinute = nowIST.getMinutes();
    const currentTimeMinutes = currentHour * 60 + currentMinute;

    // Parse start and end times (format: "HH:MM:SS" or "HH:MM")
    const parseTime = (timeStr: string): number => {
      const parts = timeStr.split(':');
      const hours = parseInt(parts[0], 10);
      const minutes = parseInt(parts[1], 10);
      return hours * 60 + minutes;
    };

    const startMinutes = parseTime(startTime);
    const endMinutes = parseTime(endTime);

    // Special case: 24/7 cafes (00:00:00 to 23:59:59)
    if (startMinutes === 0 && endMinutes >= 1439) {
      return true; // Always open
    }

    if (crossesMidnight) {
      // Window crosses midnight (e.g., 23:00 to 02:00)
      // Current time is valid if: >= start OR <= end
      return currentTimeMinutes >= startMinutes || currentTimeMinutes <= endMinutes;
    } else {
      // Normal window (e.g., 11:00 to 23:00)
      return currentTimeMinutes >= startMinutes && currentTimeMinutes <= endMinutes;
    }
  };

  // Get cafe status using shared utility (includes IST timing checks)
  const cafeStatus = getCafeStatus(cafe);
  
  // Helper function to check if an order type is allowed (using shared status utility)
  const isOrderTypeAllowed = (orderType: 'delivery' | 'dine_in' | 'takeaway'): boolean => {
    if (!cafe) return false;
    console.log('🔍 isOrderTypeAllowed called:', { orderType, cafe, status: cafeStatus });
    
    // Use shared status utility which already includes all checks (flags + IST timing)
    if (orderType === 'delivery') return cafeStatus.openFor.delivery;
    if (orderType === 'dine_in') return cafeStatus.openFor.dine_in;
    if (orderType === 'takeaway') return cafeStatus.openFor.takeaway;
    
    return false;
  };

  // Check if cafe is outside campus (for delivery address requirement)
  const isOutsideCafe = () => {
    return cafe?.location_scope === 'off_campus';
  };

  // Saved address state
  const [selectedSavedAddress, setSelectedSavedAddress] = useState<SavedAddress | null>(null);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [addressModalMode, setAddressModalMode] = useState<'gps' | 'map' | 'quick'>('gps');
  
  // Collapsible sections state (mobile only)
  const [isDeliveryAddressOpen, setIsDeliveryAddressOpen] = useState(true); // Expanded by default
  const [isPaymentMethodOpen, setIsPaymentMethodOpen] = useState(false);

  // Handle saved address selection
  const handleSelectSavedAddress = (address: SavedAddress) => {
    setSelectedSavedAddress(address);
    
    // Pre-fill delivery details with saved address
    const formattedAddress = savedAddressService.formatAddress(address);
    
    setDeliveryDetails(prev => ({
      ...prev,
      orderType: 'delivery', // Saved addresses are for delivery
      deliveryAddress: formattedAddress,
      deliveryCoordinates: {
        lat: address.latitude,
        lng: address.longitude
      },
      block: isOffCampusResident ? 'OFF_CAMPUS' : prev.block
    }));
    
    toast({
      title: 'Address selected',
      description: `Delivering to ${address.label}`,
    });
  };

  // Handle address save from AddressMapModal
  const handleSaveAddress = async (addressData: SavedAddressData) => {
    try {
      // Save the address to saved addresses
      const newAddress = await savedAddressService.createAddress({
        label: addressData.label,
        address_type: addressData.address_type,
        latitude: addressData.latitude,
        longitude: addressData.longitude,
        flat_number: addressData.flat_number,
        building_name: addressData.building_name,
        landmark: addressData.landmark,
        complete_address: addressData.complete_address,
        is_default: false,
      });

      if (newAddress) {
        // Auto-select the newly added address
        handleSelectSavedAddress(newAddress);
        setShowAddressModal(false);
        toast({
          title: 'Address saved!',
          description: 'Your delivery address has been saved and selected.',
        });
      }
    } catch (error) {
      console.error('Error saving address:', error);
      toast({
        title: 'Error saving address',
        description: 'Please try again',
        variant: 'destructive',
      });
    }
  };

  // Form states
  const [deliveryDetails, setDeliveryDetails] = useState({
    orderType: 'delivery', // 'delivery', 'takeaway', or 'dine_in'
    block: isOffCampusResident ? 'OFF_CAMPUS' : selectedBlock,
    deliveryNotes: '',
    deliveryAddress: '', // For outside cafe delivery orders
    deliveryCoordinates: null as { lat: number; lng: number } | null, // GPS coordinates
    paymentMethod: 'cod',
    phoneNumber: profile?.phone || ''
  });

  // Points state
  const [availablePoints, setAvailablePoints] = useState<number>(0);
  const [pointsExpiryDays, setPointsExpiryDays] = useState<number | null>(null);
  const [pointsUsed, setPointsUsed] = useState<number>(0);
  const [isLoadingPoints, setIsLoadingPoints] = useState(false);

  // Fetch available points for the cafe
  useEffect(() => {
    const fetchAvailablePoints = async () => {
      // Only fetch if user is logged in and cafe is loaded
      if (!user?.id || !cafe?.id || isGuestOrderingAllowed()) {
        setAvailablePoints(0);
        setPointsExpiryDays(null);
        return;
      }

      setIsLoadingPoints(true);
      try {
        const { data, error } = await supabase.rpc('get_available_points', {
          p_user_id: user.id,
          p_cafe_id: cafe.id
        });

        if (error) {
          console.error('Error fetching available points:', error);
          setAvailablePoints(0);
          setPointsExpiryDays(null);
          return;
        }

        if (data && data.length > 0) {
          const pointsData = data[0];
          setAvailablePoints(pointsData.total_points || 0);
          setPointsExpiryDays(pointsData.days_until_expiry);
        } else {
          setAvailablePoints(0);
          setPointsExpiryDays(null);
        }
      } catch (error) {
        console.error('Error fetching points:', error);
        setAvailablePoints(0);
        setPointsExpiryDays(null);
      } finally {
        setIsLoadingPoints(false);
      }
    };

    fetchAvailablePoints();
  }, [user?.id, cafe?.id, isGuestOrderingAllowed()]);

  // Calculate final amount - declare BEFORE using in functions
  const [finalAmount, setFinalAmount] = useState(totalAmount);
  
  // Tax and delivery charges - declare BEFORE using in functions
  const [cgst, setCgst] = useState(0);
  const [sgst, setSgst] = useState(0);
  const [totalTax, setTotalTax] = useState(0);
  const [deliveryFee, setDeliveryFee] = useState(0);
  const [showTaxBreakdown, setShowTaxBreakdown] = useState(false);
  
  // Distance and commission tracking - declare BEFORE using in functions
  const [deliveryDistanceKm, setDeliveryDistanceKm] = useState<number | null>(null);
  const [commissionAmount, setCommissionAmount] = useState<number>(0);
  
  // Referral system states - declare BEFORE using in functions
  const [referralCode, setReferralCode] = useState('');
  const [referralDiscount, setReferralDiscount] = useState(0);
  const [referralValidation, setReferralValidation] = useState<ReferralValidation | null>(null);
  
  // Coupon system states
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponValidation, setCouponValidation] = useState<CouponValidation | null>(null);
  const [promoCode, setPromoCode] = useState('');
  const [promoError, setPromoError] = useState('');
  const [isApplyingPromo, setIsApplyingPromo] = useState(false);

  // Unified promo selection: apply exactly one best promo (referral OR coupon)
  const hasValidReferralPromo = Boolean(
    referralValidation?.isValid &&
    isUserVerified &&
    cafe?.location_scope === 'off_campus' &&
    referralDiscount > 0
  );
  const hasValidCouponPromo = Boolean(
    couponValidation?.isValid &&
    couponValidation?.coupon &&
    couponDiscount > 0
  );

  const activePromoType: 'referral' | 'coupon' | null = hasValidReferralPromo && hasValidCouponPromo
    ? (couponDiscount >= referralDiscount ? 'coupon' : 'referral')
    : hasValidReferralPromo
      ? 'referral'
      : hasValidCouponPromo
        ? 'coupon'
        : null;

  const activePromoDiscount = activePromoType === 'referral'
    ? referralDiscount
    : activePromoType === 'coupon'
      ? couponDiscount
      : 0;
  const hasActivePromo = activePromoDiscount > 0;

  // Force delivery for grocery orders and Grabit
  useEffect(() => {
    if (isGroceryOrder() || isGrabitOrder()) {
      // Force delivery order type
      if (deliveryDetails.orderType !== 'delivery') {
        setDeliveryDetails(prev => ({ ...prev, orderType: 'delivery' }));
      }
    }
  }, [isGroceryOrder(), isGrabitOrder(), deliveryDetails.orderType]);

  // Handle points toggle
  const handleTogglePoints = (usePoints: boolean) => {
    if (usePoints && availablePoints > 0) {
      // Calculate current order total dynamically (before points deduction)
      // Use current state values to calculate order total
      const currentDeliveryCharge = deliveryDetails.orderType === 'delivery' 
        ? (cafe?.location_scope !== 'off_campus' ? 10 : (deliveryDistanceKm !== null && deliveryDistanceKm > 0 ? calculateDeliveryChargeByDistance(deliveryDistanceKm) : 25))
        : 0;
      
      // Calculate GST using database flag (includes delivery charge — composite supply)
      const cafeEnableGst = (cafe as any)?.enable_gst;
      const cafeGstRate = (cafe as any)?.gst_rate;
      const { totalTax: currentTax } = shouldShowGST(cafe?.name, cafeEnableGst)
        ? calculateGST(originalTotal, cafeGstRate, currentDeliveryCharge)
        : { totalTax: 0 };
      
      const orderTotalBeforePoints = finalTotal + currentTax + currentDeliveryCharge - activePromoDiscount;
      
      // Calculate max points that can be used (can't exceed order total)
      const maxPointsToUse = Math.min(availablePoints, Math.max(0, orderTotalBeforePoints));
      setPointsUsed(maxPointsToUse);
      
      // For off-campus cafes, switch to online payment when points are used
      // GHS cafes can use COD even with points
      if (cafe?.location_scope === 'off_campus') {
        if (razorpayService.isConfigured()) {
          setDeliveryDetails(prev => ({ ...prev, paymentMethod: 'razorpay' }));
        } else if (phonePeService.isConfigured()) {
          setDeliveryDetails(prev => ({ ...prev, paymentMethod: 'phonepe' }));
        }
      }
    } else {
      setPointsUsed(0);
    }
  };

  // Update points used when order total changes (to ensure points don't exceed order total)
  useEffect(() => {
    if (pointsUsed > 0) {
      // Calculate current order total (before points deduction)
      const currentDeliveryCharge = deliveryDetails.orderType === 'delivery' 
        ? (cafe?.location_scope !== 'off_campus' ? 10 : (deliveryDistanceKm !== null && deliveryDistanceKm > 0 ? calculateDeliveryChargeByDistance(deliveryDistanceKm) : 25))
        : 0;
      
      // Calculate GST using database flag (includes delivery charge — composite supply)
      const cafeEnableGst = (cafe as any)?.enable_gst;
      const cafeGstRate = (cafe as any)?.gst_rate;
      const { totalTax: currentTax } = shouldShowGST(cafe?.name, cafeEnableGst)
        ? calculateGST(originalTotal, cafeGstRate, currentDeliveryCharge)
        : { totalTax: 0 };
      
      const orderTotalBeforePoints = finalTotal + currentTax + currentDeliveryCharge - activePromoDiscount;
      
      if (pointsUsed > orderTotalBeforePoints) {
        const maxPointsToUse = Math.min(availablePoints, Math.max(0, orderTotalBeforePoints));
        setPointsUsed(maxPointsToUse);
      }
    }
  }, [finalTotal, originalTotal, activePromoDiscount, deliveryDetails.orderType, deliveryDistanceKm, cafe?.location_scope, cafe?.name, pointsUsed, availablePoints]);

  // Auto-set block to 'TAKEAWAY' for takeaway orders
  useEffect(() => {
    if (deliveryDetails.orderType === 'takeaway' && deliveryDetails.block !== 'TAKEAWAY') {
      setDeliveryDetails(prev => ({ ...prev, block: 'TAKEAWAY' }));
    }
  }, [deliveryDetails.orderType]);
  
  // Food Club discount
  // Removed hardcoded discount logic - discounts should come from cafe_offers table
  
  // Guest ordering states (for Banna's Chowki dine-in)
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  
  // Check if user is verified (email confirmed)
  const isUserVerified = user?.email_confirmed_at !== null;

  // Minimum order amount validation
  const isMinimumOrderMet = totalAmount >= ORDER_CONSTANTS.MINIMUM_ORDER_AMOUNT;
  const amountNeededForMinimum = Math.max(0, ORDER_CONSTANTS.MINIMUM_ORDER_AMOUNT - totalAmount);
  
  // Check if all required fields are filled
  const isAllRequiredInfoProvided = () => {
    // Guest ordering (Banna's Chowki dine-in) has its own required fields
    const isGuestOrder = isGuestOrderingAllowed() && (!user || !profile);
    if (isGuestOrder) {
      if (!guestName || guestName.trim().length === 0) return false;
      const cleanGuestPhone = guestPhone?.replace(/\D/g, '');
      if (!cleanGuestPhone || cleanGuestPhone.length !== 10) return false;
      // Guest ordering is dine-in only, still requires table selection
      if (deliveryDetails.orderType === 'dine_in' && !deliveryDetails.block) return false;
      return true;
    }

    // Regular orders: Check phone number (allow 10 digits, or 12 digits with country code)
    const cleanPhone = deliveryDetails.phoneNumber?.replace(/\D/g, '');
    if (!cleanPhone || (cleanPhone.length !== 10 && cleanPhone.length !== 12)) {
      return false;
    }
    
    // Check delivery address/block based on order type
    if (deliveryDetails.orderType === 'delivery') {
      if (isOutsideCafe()) {
        // For off-campus cafes, need delivery address
        if (!deliveryDetails.deliveryAddress && !selectedSavedAddress) {
          return false;
        }
      } else {
        // For GHS cafes, need block
        if (!deliveryDetails.block) {
          return false;
        }
      }
    } else if (deliveryDetails.orderType === 'dine_in') {
      // Need table number
      if (!deliveryDetails.block) {
        return false;
      }
    }
    
    // Payment method is always required (has default)
    return true;
  };
  
  const allRequiredInfoProvided = isAllRequiredInfoProvided();

  // Redirect if no cart data
  useEffect(() => {
    console.log('🛒 Checkout cart data:', cart);
    console.log('🏪 Cafe data:', cafe);
    console.log('💰 Total amount:', totalAmount);
    
    if (!cart || Object.keys(cart).length === 0 || !cafe) {
      console.log('❌ No cart data or cafe, redirecting to cafes');
      navigate('/cafes');
      return;
    }

    // Skip residency check for guest orders (Banna's Chowki dine-in when not logged in)
    const isGuestOrder = isBannasChowki() && (!user || !profile);
    
    // Only check residency for logged-in users (skip for guest orders)
    if (!isGuestOrder && !shouldUserOrderFromCafe(profile, cafe)) {
      toast({
        title: 'Unavailable Cafe',
        description: 'This cafe is available only for GHS residents.',
        variant: 'destructive'
      });
      navigate('/cafes');
      return;
    }
  }, [cart, cafe, navigate, totalAmount, profile, toast, user]);

  // Update phone number when profile changes
  useEffect(() => {
    if (profile?.phone) {
      setDeliveryDetails(prev => ({ ...prev, phoneNumber: profile.phone }));
    }
  }, [profile?.phone]);
  // Always fetch latest accepting_orders state from Supabase to avoid stale cached data
  useEffect(() => {
    const fetchLatestCafeStatus = async () => {
      const cafeId = getCartCafeId();
      if (!cafeId) {
        setCafeAcceptingOrders(null);
        return;
      }

      try {
        setIsCheckingCafeStatus(true);
        const { data, error: cafeStatusError } = await supabase
          .from('cafes')
          .select('accepting_orders, accept_delivery_orders, accept_table_orders')
          .eq('id', cafeId)
          .single();

        if (cafeStatusError) {
          console.warn('⚠️ Failed to fetch latest cafe status:', cafeStatusError);
          setCafeAcceptingOrders(null);
          setCafeAcceptDeliveryOrders(null);
          setCafeAcceptTableOrders(null);
          return;
        }

        setCafeAcceptingOrders(data?.accepting_orders ?? null);
        setCafeAcceptDeliveryOrders(data?.accept_delivery_orders ?? null);
        setCafeAcceptTableOrders(data?.accept_table_orders ?? null);
      } catch (statusError) {
        console.warn('⚠️ Unexpected error while fetching cafe status:', statusError);
        setCafeAcceptingOrders(null);
        setCafeAcceptDeliveryOrders(null);
        setCafeAcceptTableOrders(null);
      } finally {
        setIsCheckingCafeStatus(false);
      }
    };

    fetchLatestCafeStatus();
    // We intentionally depend on cart and cafe?.id to refresh status when the cart or cafe changes
  }, [cart, cafe?.id]);


  useEffect(() => {
    if (isOffCampusResident) {
      setDeliveryDetails(prev => {
        const current = prev.block;
        if (current === 'OFF_CAMPUS' || current === 'GHS_GATE' || current === 'PG') {
          return prev;
        }
        return { ...prev, block: 'OFF_CAMPUS' };
      });
      if (selectedBlock !== 'OFF_CAMPUS') {
        setSelectedBlock('OFF_CAMPUS');
      }
    }
  }, [isOffCampusResident, selectedBlock, setSelectedBlock]);

  // Calculate distance from cafe to delivery location (for off-campus cafes)
  useEffect(() => {
    if (
      cafe?.location_scope === 'off_campus' &&
      deliveryDetails.orderType === 'delivery' &&
      deliveryDetails.deliveryCoordinates &&
      cafe.latitude &&
      cafe.longitude
    ) {
      const distance = calculateDistanceKm(
        cafe.latitude,
        cafe.longitude,
        deliveryDetails.deliveryCoordinates.lat,
        deliveryDetails.deliveryCoordinates.lng
      );
      setDeliveryDistanceKm(distance);
      console.log('📍 Calculated delivery distance:', distance, 'km');
    } else {
      setDeliveryDistanceKm(null);
    }
  }, [
    cafe?.location_scope,
    cafe?.latitude,
    cafe?.longitude,
    deliveryDetails.orderType,
    deliveryDetails.deliveryCoordinates
  ]);

  // Calculate commission for off-campus cafes (10% of final order total after all discounts & points, excluding GST & delivery)
  useEffect(() => {
    if (cafe?.location_scope === 'off_campus') {
      // Commission = 10% of (items after discount - referral - coupon - points)
      // Points are a cafe-funded discount, so commission is on what the cafe actually earns
      const itemTotalAfterDiscount = finalTotal - activePromoDiscount - pointsUsed;
      const commission = calculateCommission(Math.max(0, itemTotalAfterDiscount), true);
      setCommissionAmount(commission);
      console.log('💰 Calculated commission:', commission, 'for item total (after discount & points):', itemTotalAfterDiscount);
    } else {
      setCommissionAmount(0);
    }
  }, [cafe?.location_scope, finalTotal, activePromoDiscount, pointsUsed]);

  // Calculate delivery charges
  useEffect(() => {
    // Use finalTotal (which includes offer discounts) as the base subtotal
    const subtotal = finalTotal; // This already has offer discounts applied
    const deliveryCharge = getDeliveryCharge();
    
    // Removed hardcoded Food Club discount - discounts should come from cafe_offers table
    const discount = 0;
    
    // Calculate GST using database flag
    // GST is a composite supply — includes food + delivery charge
    const cafeEnableGst = (cafe as any)?.enable_gst;
    const cafeGstRate = (cafe as any)?.gst_rate;
    let cgstAmount = 0;
    let sgstAmount = 0;
    let totalTaxAmount = 0;
    
    if (shouldShowGST(cafe?.name, cafeEnableGst)) {
      // GST is calculated on original total + delivery charge (composite supply)
      const { cgst: c, sgst: s, totalTax: t } = calculateGST(originalTotal, cafeGstRate, deliveryCharge);
      cgstAmount = c;
      sgstAmount = s;
      totalTaxAmount = t;
    }
    
    // finalTotal already has offer discounts applied, so use it as base
    // Then add GST, delivery, and subtract referral discount and coupon discount
    const finalAmountWithDelivery = finalTotal + totalTaxAmount + deliveryCharge - activePromoDiscount;
    
    // Subtract points used (points can't exceed order total)
    const finalAmountAfterPoints = Math.max(0, finalAmountWithDelivery - pointsUsed);
    
    setCgst(cgstAmount);
    setSgst(sgstAmount);
    setTotalTax(totalTaxAmount);
    setDeliveryFee(deliveryCharge);
    setFinalAmount(Math.max(0, finalAmountAfterPoints));
  }, [finalTotal, originalTotal, deliveryDetails.orderType, activePromoDiscount, deliveryDistanceKm, cafe?.location_scope, pointsUsed]);

  // Set default payment method based on cafe type
  // For off-campus: Razorpay is default (COD available as option if order < ₹1000 and no points)
  // For GHS: COD is default
  useEffect(() => {
    if (cafe?.location_scope === 'off_campus') {
      // Set Razorpay as default for off-campus cafes
      if (deliveryDetails.paymentMethod === 'cod') {
        setDeliveryDetails(prev => ({ ...prev, paymentMethod: razorpayService.isConfigured() ? 'razorpay' : (phonePeService.isConfigured() ? 'phonepe' : 'cod') }));
      }
    }
  }, [cafe?.location_scope]); // Only run when cafe loads

  // Recalculate referral discount when subtotal changes (since it's % based now)
  useEffect(() => {
    if (referralValidation?.isValid && isUserVerified && cafe?.location_scope === 'off_campus' && finalTotal > 0) {
      const { discountAmount } = referralService.calculateDiscount(finalTotal);
      setReferralDiscount(discountAmount);
    }
  }, [finalTotal, referralValidation?.isValid, isUserVerified, cafe?.location_scope]);

  // Recalculate coupon discount when finalTotal changes
  useEffect(() => {
    if (couponValidation?.isValid && couponValidation.coupon) {
      const discount = couponService.calculateDiscount(couponValidation.coupon, finalTotal);
      setCouponDiscount(discount);
    }
  }, [finalTotal, couponValidation]);

  const resetPromoState = () => {
    setReferralCode('');
    setReferralDiscount(0);
    setReferralValidation(null);
    setCouponCode('');
    setCouponDiscount(0);
    setCouponValidation(null);
    setPromoError('');
  };

  const handleApplyPromoCode = async () => {
    const code = promoCode.trim().toUpperCase();
    if (!code) return;
    if (cafe?.location_scope !== 'off_campus') {
      setPromoError('Promo codes are available only for off-campus cafes.');
      return;
    }

    setIsApplyingPromo(true);
    setPromoError('');
    resetPromoState();

    try {
      // Try referral first
      const referral = await referralService.validateReferralCode(code, user?.id);
      if (referral?.isValid) {
        if (!isUserVerified) {
          setPromoError('Please verify your email to use referral codes.');
        } else if (cafe?.location_scope !== 'off_campus') {
          setPromoError('Referral codes are only valid for off-campus cafes.');
        } else {
          const { discountAmount } = referralService.calculateDiscount(finalTotal);
          setReferralCode(code);
          setReferralValidation(referral);
          setReferralDiscount(discountAmount);
          if (cafe?.location_scope === 'off_campus' && deliveryDetails.paymentMethod === 'cod') {
            if (razorpayService.isConfigured()) {
              setDeliveryDetails(prev => ({ ...prev, paymentMethod: 'razorpay' }));
            } else if (phonePeService.isConfigured()) {
              setDeliveryDetails(prev => ({ ...prev, paymentMethod: 'phonepe' }));
            }
          }
          return;
        }
      }

      // Fallback to coupon
      const coupon = await couponService.validateCouponCode(
        code,
        cafe?.location_scope || null,
        finalTotal,
        cafe?.id
      );

      if (coupon.isValid && coupon.coupon) {
        setCouponCode(code);
        setCouponValidation(coupon);
        setCouponDiscount(couponService.calculateDiscount(coupon.coupon, finalTotal));
        if (cafe?.location_scope === 'off_campus' && deliveryDetails.paymentMethod === 'cod') {
          if (razorpayService.isConfigured()) {
            setDeliveryDetails(prev => ({ ...prev, paymentMethod: 'razorpay' }));
          } else if (phonePeService.isConfigured()) {
            setDeliveryDetails(prev => ({ ...prev, paymentMethod: 'phonepe' }));
          }
        }
        return;
      }

      setPromoError(
        coupon.error ||
        (referral?.isValid ? 'Promo is not applicable for this order.' : referral?.error) ||
        'Invalid promo code'
      );
    } catch (error) {
      console.error('Error applying promo code:', error);
      setPromoError('Failed to validate promo code');
    } finally {
      setIsApplyingPromo(false);
    }
  };

  // Keep promo state scoped to off-campus only
  useEffect(() => {
    if (cafe?.location_scope !== 'off_campus') {
      setPromoCode('');
      setReferralCode('');
      setReferralDiscount(0);
      setReferralValidation(null);
      setCouponCode('');
      setCouponDiscount(0);
      setCouponValidation(null);
      setPromoError('');
    }
  }, [cafe?.location_scope]);

  const handlePlaceOrder = async () => {
    // CRITICAL: Prevent duplicate submissions - check at the very start
    if (isProcessingOrderRef.current || isLoading) {
      console.log('⚠️ Order already being processed, ignoring duplicate click');
      return;
    }

    // LAYER 2: localStorage time-window guard (prevents duplicates even across re-renders/network issues)
    const lastOrderTime = localStorage.getItem('lastOrderCreatedAt');
    if (lastOrderTime && (Date.now() - parseInt(lastOrderTime)) < 15000) {
      console.log('⚠️ Order was placed less than 15 seconds ago, blocking duplicate');
      toast({
        title: "Please wait",
        description: "Your previous order is still being processed.",
        variant: "destructive"
      });
      return;
    }

    // Set processing flag immediately to prevent duplicate clicks
    isProcessingOrderRef.current = true;
    setIsLoading(true);
    setError('');
    
    // Mark that validation has been attempted (show inline errors from now on)
    setHasValidationAttempted(true);

    try {
    // Allow guest ordering for Banna's Chowki dine-in orders
    const isGuestOrder = isGuestOrderingAllowed() && (!user || !profile);
    
    if (!isGuestOrder && (!user || !profile)) {
      setError('Please sign in to place an order');
        isProcessingOrderRef.current = false;
        setIsLoading(false);
      return;
    }

    // Validate guest information if it's a guest order
    if (isGuestOrder) {
      if (!guestName || guestName.trim().length === 0) {
        setError('Please enter your name');
        isProcessingOrderRef.current = false;
        setIsLoading(false);
        return;
      }
      if (!guestPhone || guestPhone.length !== 10) {
        setError('Please enter a valid 10-digit phone number');
        isProcessingOrderRef.current = false;
        setIsLoading(false);
        return;
      }
    }

    // Check if cafe is accepting the specific order type
    const orderType = deliveryDetails.orderType;
    let isCafeAcceptingThisOrderType = true;
    let errorMessage = '';

    if (orderType === 'delivery') {
      isCafeAcceptingThisOrderType = cafeAcceptDeliveryOrders ?? cafe?.accept_delivery_orders ?? true;
      if (!isCafeAcceptingThisOrderType) {
        errorMessage = 'This cafe is not currently accepting delivery orders. Please try table orders or check back later.';
      }
    } else if (orderType === 'dine_in') {
      isCafeAcceptingThisOrderType = cafeAcceptTableOrders ?? cafe?.accept_table_orders ?? true;
      if (!isCafeAcceptingThisOrderType) {
        errorMessage = 'This cafe is not currently accepting table/dine-in orders. Please try delivery orders or check back later.';
      }
    } else {
      // For takeaway, check if either delivery or table is available (takeaway is flexible)
      const acceptsDelivery = cafeAcceptDeliveryOrders ?? cafe?.accept_delivery_orders ?? true;
      const acceptsTable = cafeAcceptTableOrders ?? cafe?.accept_table_orders ?? true;
      isCafeAcceptingThisOrderType = acceptsDelivery || acceptsTable;
      if (!isCafeAcceptingThisOrderType) {
        errorMessage = 'This cafe is not currently accepting orders. Please check back later.';
      }
    }

    // Fallback to old accepting_orders check if new fields are not available
    if (cafeAcceptDeliveryOrders === null && cafeAcceptTableOrders === null) {
      const isCafeCurrentlyAcceptingOrders = cafeAcceptingOrders ?? cafe?.accepting_orders ?? true;
      if (!isCafeCurrentlyAcceptingOrders) {
        setError('This cafe is temporarily not accepting orders. They will resume service in the next 2 days.');
        isProcessingOrderRef.current = false;
        setIsLoading(false);
        return;
      }
    } else if (!isCafeAcceptingThisOrderType) {
      setError(errorMessage);
      isProcessingOrderRef.current = false;
      setIsLoading(false);
      return;
    }

    // Check if the selected order type is currently available
    // Skip time restrictions for grocery orders and Grabit
    // Note: Time restriction messages removed - orders will be blocked silently if not available
    if (!isGroceryOrder() && !isGrabitOrder()) {
      if (deliveryDetails.orderType === 'delivery' && !cafeStatus.openFor.delivery) {
        isProcessingOrderRef.current = false;
        setIsLoading(false);
        return;
      }
      
      if (deliveryDetails.orderType === 'dine_in' && !cafeStatus.openFor.dine_in) {
        isProcessingOrderRef.current = false;
        setIsLoading(false);
        return;
      }
      
      if (deliveryDetails.orderType === 'takeaway' && !cafeStatus.openFor.takeaway) {
        isProcessingOrderRef.current = false;
        setIsLoading(false);
        return;
      }
    }

    // Validate phone number (use guest phone for guest orders, otherwise use delivery details)
    // For logged-in users, always use profile phone as fallback if deliveryDetails.phoneNumber is empty
    // For guest orders, use guestPhone
    const phoneNumberToUse = isGuestOrder 
      ? guestPhone 
      : (deliveryDetails.phoneNumber || profile?.phone || '');
    // Strip out non-digit characters for validation
    const cleanPhone = phoneNumberToUse?.replace(/\D/g, '');
    // Accept 10 digits or 12 digits (with country code 91)
    if (!cleanPhone || (cleanPhone.length !== 10 && cleanPhone.length !== 12)) {
      setError('Please enter a valid 10-digit phone number');
      isProcessingOrderRef.current = false;
      setIsLoading(false);
      return;
    }

    // Validate location selection for all order types (except outside cafe delivery)
    // For outside cafe delivery, we use the delivery address instead
    if (!deliveryDetails.block && !(isOutsideCafe() && deliveryDetails.orderType === 'delivery')) {
      if (deliveryDetails.orderType === 'dine_in') {
        setError('Please select a table number for dine-in orders');
        isProcessingOrderRef.current = false;
        setIsLoading(false);
        return;
      } else if (deliveryDetails.orderType === 'delivery') {
        setError('Please select a block for delivery orders');
        isProcessingOrderRef.current = false;
        setIsLoading(false);
        return;
      } else if (deliveryDetails.orderType === 'takeaway') {
        // Takeaway orders don't need location selection - automatically set to TAKEAWAY
        // No validation needed
      }
    }

    // Validate delivery address for outside cafe delivery orders
    if (isOutsideCafe() && deliveryDetails.orderType === 'delivery') {
      if (!deliveryDetails.deliveryAddress || deliveryDetails.deliveryAddress.trim() === '') {
        setError('Please provide your delivery address');
        isProcessingOrderRef.current = false;
        setIsLoading(false);
        return;
      }
    }

    if (!isMinimumOrderMet) {
      setError(`Minimum order amount is ₹${ORDER_CONSTANTS.MINIMUM_ORDER_AMOUNT}`);
      isProcessingOrderRef.current = false;
      setIsLoading(false);
      return;
    }

    // CRITICAL FIX: Get cafe_id from cart items, not from cart context
    // This ensures orders go to the correct cafe even if cart context is stale
    const cartCafeId = getCartCafeId();
    if (!cartCafeId) {
      setError('Cafe information is missing from cart items. Please try again.');
      isProcessingOrderRef.current = false;
      setIsLoading(false);
      return;
    }

    // Validate cafe exists (still check cart context for other info, but use cart item's cafe_id)
    if (!cafe || !cafe.id) {
      setError('Cafe information is missing. Please try again.');
      isProcessingOrderRef.current = false;
      setIsLoading(false);
      return;
    }

    // Verify that cart context cafe matches cart items cafe (safety check)
    if (cafe.id !== cartCafeId) {
      console.warn('⚠️ WARNING: Cart context cafe.id does not match cart items cafe_id!', {
        contextCafeId: cafe.id,
        contextCafeName: cafe.name,
        cartItemsCafeId: cartCafeId,
        cartItemsCafeName: getCartCafeName()
      });
      // Use the cart items cafe_id (more reliable)
    }

    // Helper function to prepare order data (without creating it)
    const prepareOrderData = () => {
      // Handle delivery_block based on order type
      let deliveryBlock;
      let tableNumber = null;
      
      if (deliveryDetails.orderType === 'dine_in') {
        // For dine-in, store table number separately and use 'DINE_IN' for delivery_block
        tableNumber = deliveryDetails.block.replace('Table ', ''); // Extract "1" from "Table 1"
        deliveryBlock = 'DINE_IN';
      } else if (deliveryDetails.orderType === 'takeaway') {
        deliveryBlock = 'TAKEAWAY';
      } else {
        // For delivery orders, use the block directly (B1, B2, etc.)
        // For outside cafes, use 'OFF_CAMPUS' since they don't have block selection
        deliveryBlock = isOutsideCafe() ? 'OFF_CAMPUS' : deliveryDetails.block;
      }

      const orderData = {
        user_id: isGuestOrder ? null : user.id, // NULL for guest orders
        cafe_id: cartCafeId, // CRITICAL FIX: Use cafe_id from cart items, not context
        order_number: null, // Let the function generate it atomically to prevent race conditions
          total_amount: finalAmount,
          order_type: deliveryDetails.orderType,
          delivery_block: deliveryBlock,
          table_number: tableNumber,
          delivery_notes: deliveryDetails.deliveryNotes || '',
        delivery_address: isOutsideCafe() && deliveryDetails.orderType === 'delivery' 
          ? deliveryDetails.deliveryAddress.trim() 
          : null,
        delivery_latitude: isOutsideCafe() && deliveryDetails.orderType === 'delivery' && deliveryDetails.deliveryCoordinates
          ? deliveryDetails.deliveryCoordinates.lat
          : null,
        delivery_longitude: isOutsideCafe() && deliveryDetails.orderType === 'delivery' && deliveryDetails.deliveryCoordinates
          ? deliveryDetails.deliveryCoordinates.lng
          : null,
        delivery_maps_link: isOutsideCafe() && deliveryDetails.orderType === 'delivery' && deliveryDetails.deliveryCoordinates
          ? `https://www.google.com/maps?q=${deliveryDetails.deliveryCoordinates.lat},${deliveryDetails.deliveryCoordinates.lng}`
          : null,
          payment_method: deliveryDetails.paymentMethod,
        phone_number: phoneNumberToUse || (isGuestOrder ? null : profile?.phone) || '', // Always include phone: guest phone, delivery phone, or profile phone (for logged-in users)
        customer_name: isGuestOrder ? guestName.trim() : (profile?.full_name || user?.email?.split('@')[0] || 'Customer'), // Always include customer name
        points_earned: 0, // Will be calculated after order completion
        points_redeemed: pointsUsed, // Points used in this order
          status: 'received',
          estimated_delivery: calculateETA({
            cartItems: Object.values(cart),
            orderType: deliveryDetails.orderType as 'delivery' | 'takeaway' | 'dine_in' | 'table_order',
            isOffCampus: isOutsideCafe(),
            deliveryDistanceKm,
          }).estimatedDelivery.toISOString(),
        referral_code_used: isGuestOrder ? null : (activePromoType === 'referral' ? referralCode : null), // No referral for guest orders
        discount_amount: (isGuestOrder ? 0 : activePromoDiscount) + offerDiscountAmount, // One promo + offer discounts
        original_total_amount: originalTotal, // Store original total before discounts (for points calculation)
        team_member_credit: 0 // No team member credit for guest orders
      };

      // Prepare order items for atomic creation
      const orderItemsForRPC = Object.values(cart)
        .filter((cartItem) => cartItem?.item) // Filter out invalid cart items
        .map((cartItem) => {
        if (!cartItem.item?.id) {
          console.error('❌ Missing menu_item_id for item:', cartItem.item);
          const itemName = cartItem.item?.name || cartItem.item?.baseName || 'Unknown item';
          throw new Error(`Missing menu item ID for "${itemName}". Please remove this item and try again.`);
        }
        return {
          menu_item_id: cartItem.item.id,
          quantity: cartItem.quantity || 0,
          unit_price: cartItem.item.price || 0,
          total_price: (cartItem.item.price || 0) * (cartItem.quantity || 0),
          special_instructions: cartItem.notes || null
        };
      });

      return { orderData, orderItemsForRPC };
    };

    // Helper function to handle background operations after order creation
    const handleBackgroundOperations = async (order: any, orderData: any, orderItemsForRPC: any[]) => {
      // Run all non-critical operations in the background (non-blocking)
      Promise.all([
        // Save applied offers (non-blocking)
        appliedOffers.length > 0 ? (async () => {
          try {
            const orderAppliedOffers = appliedOffers.map(({ offer, discountAmount: appliedDiscount }) => ({
              order_id: order.id,
              offer_id: offer.id,
              discount_applied: appliedDiscount,
              offer_snapshot: offer
            }));
            
            const { error: offersError } = await supabase
              .from('order_applied_offers')
              .insert(orderAppliedOffers);
            
            if (offersError) {
              console.error('⚠️ Error saving applied offers:', offersError);
      } else {
              console.log('✅ Applied offers saved:', appliedOffers.length);
            }
          } catch (error) {
            console.error('⚠️ Error saving applied offers:', error);
          }
        })() : Promise.resolve(),

        // Send email (non-blocking)
        (async () => {
          try {
        const userEmail = isGuestOrder ? null : user?.email || profile?.email;
        if (userEmail) {
              const { data: emailOrderData, error: emailFetchError } = await supabase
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
              .eq('id', order.id)
              .single();
            
              if (!emailFetchError && emailOrderData) {
              const emailResult = await emailService.sendOrderConfirmation(
                  emailOrderData,
                  emailOrderData.order_items || []
              );

              if (emailResult.success) {
                  console.log('✅ Order confirmation email sent successfully');
              } else {
                  console.warn('⚠️ Failed to send order confirmation email:', emailResult.error);
                }
              }
        }
      } catch (emailError) {
            console.error('❌ Email notification error:', emailError);
      }
        })(),

        // Track referral usage + reward referrer (non-blocking)
        (!isGuestOrder && user?.id && activePromoType === 'referral' && referralCode && referralValidation?.isValid) ? (async () => {
        try {
          const result = await referralService.applyReferralReward(
            referralCode,
            user.id,
            order.id,
            activePromoDiscount
          );
          if (result.success) {
            console.log('✅ Referral reward applied successfully:', referralCode);
          } else {
            console.warn('⚠️ Referral reward failed:', result.error);
          }
        } catch (error) {
            console.error('⚠️ Error tracking referral usage:', error);
          }
        })() : Promise.resolve(),

        // Apply coupon to order (non-blocking)
        (activePromoType === 'coupon' && couponCode && couponValidation?.isValid && couponValidation.coupon) ? (async () => {
        try {
          const result = await couponService.applyCouponToOrder(
            couponValidation.coupon!.id,
            order.id,
            activePromoDiscount
          );
          if (result.success) {
            console.log('✅ Coupon applied successfully:', couponCode);
          } else {
            console.error('⚠️ Error applying coupon:', result.error);
          }
        } catch (error) {
          console.error('⚠️ Error applying coupon to order:', error);
        }
        })() : Promise.resolve(),

        // Send WhatsApp notification (non-blocking)
        (async () => {
          try {
        const whatsappService = WhatsAppService.getInstance();
            const whatsappOrderData = {
          id: order.id,
          order_number: order.order_number,
          customer_name: isGuestOrder ? guestName.trim() : (profile?.full_name || user?.email?.split('@')[0] || 'Customer'),
          phone_number: phoneNumberToUse || (isGuestOrder ? null : profile?.phone) || '+91 0000000000',
          delivery_block: deliveryDetails.block || 'N/A',
          total_amount: order.total_amount,
          created_at: order.created_at,
              items_text: Object.values(cart)
                .filter((item) => item?.item)
                .map(item => {
                  const itemName = item.item?.name || item.item?.baseName || 'Unknown item';
                  const itemPrice = (item.item?.price || 0) * (item.quantity || 0);
                  return `• ${itemName} x${item.quantity || 0} - ₹${itemPrice.toFixed(2)}`;
                })
                .join('\n'),
          delivery_notes: deliveryDetails.deliveryNotes || '',
          delivery_address: order.delivery_address || undefined,
          delivery_latitude: order.delivery_latitude || undefined,
          delivery_longitude: order.delivery_longitude || undefined,
          frontend_url: window.location.origin,
          order_items: Object.values(cart).map(item => ({
            quantity: item.quantity,
            menu_item: {
                  name: item.item?.name || item.item?.baseName || 'Unknown item',
                  price: item.item?.price || 0
            },
            total_price: item.item.price * item.quantity
          }))
        };
        
            const whatsappSuccess = await whatsappService.sendOrderNotification(cafe?.id || '', whatsappOrderData);
        if (whatsappSuccess) {
              console.log('✅ WhatsApp notification sent successfully');
        }
      } catch (whatsappError) {
            console.error('❌ WhatsApp notification error:', whatsappError);
      }
        })(),

        // Send push notifications (non-blocking)
        (!isGuestOrder && user?.id) ? (async () => {
        try {
            await Promise.all([
              orderPushNotificationService.sendNewOrderNotificationToCafe({
              orderId: order.id,
              orderNumber: order.order_number,
              userId: user.id,
              cafeId: cartCafeId,
              status: 'received',
              totalAmount: order.total_amount,
              customerName: profile?.full_name || 'Customer',
              }),
              // NOTE: We intentionally do NOT send sendOrderStatusNotification for 'received'
              // here — the customer just placed the order and is on the confirmation page,
              // so a push notification saying "Order Received" is redundant and annoying.
              // Status push notifications to customers are sent for subsequent updates
              // (confirmed, preparing, on_the_way, completed, cancelled) from the POS/ops side.

              // Notify operations team (super admins)
              orderPushNotificationService.sendNewOrderNotificationToOps({
              orderId: order.id,
              orderNumber: order.order_number,
              userId: user.id,
              cafeId: cartCafeId,
              status: 'received',
              totalAmount: order.total_amount,
              customerName: profile?.full_name || 'Customer',
              cafeName: cafe?.name || 'Cafe',
              }),
            ]);
            console.log('✅ Push notifications sent');
        } catch (pushError) {
          console.error('❌ Push notification error:', pushError);
          }
        })() : Promise.resolve()
      ]).catch(error => {
        console.error('❌ Error in background operations:', error);
      });
    };

    // Helper function to create order in database
    const createOrder = async (orderData: any, orderItemsForRPC: any[]) => {
      console.log('🛒 Creating order in database...');
      console.log('🛒 Order data:', JSON.stringify(orderData, null, 2));
      console.log('🛒 Order items count:', orderItemsForRPC.length);
      
      // Use atomic RPC function to create order + items in single transaction
      // Note: Parameter order matters - required params first, then optional ones
      const { data: rpcResult, error: rpcError } = await supabase
        .rpc('create_order_with_items', {
          // Required parameters (must come first - matching function signature)
          p_user_id: orderData.user_id,
          p_cafe_id: orderData.cafe_id,
          p_total_amount: finalAmount, // Use final amount including delivery charge, GST, and discounts
          p_delivery_block: orderData.delivery_block,
          p_order_items: orderItemsForRPC,
          // Optional parameters (all have defaults)
          p_order_type: orderData.order_type,
          p_table_number: orderData.table_number,
          p_delivery_address: orderData.delivery_address,
          p_delivery_latitude: orderData.delivery_latitude,
          p_delivery_longitude: orderData.delivery_longitude,
          p_delivery_notes: orderData.delivery_notes || null,
          p_customer_name: orderData.customer_name,
          p_phone_number: orderData.phone_number,
          p_payment_method: orderData.payment_method,
          p_points_earned: orderData.points_earned,
          p_points_redeemed: orderData.points_redeemed || 0, // Points redeemed in this order
          p_original_total_amount: orderData.original_total_amount || orderData.total_amount, // Original amount before discounts (for points calculation)
          p_referral_code_used: orderData.referral_code_used,
          p_discount_amount: orderData.discount_amount,
          p_team_member_credit: orderData.team_member_credit,
          p_estimated_delivery: orderData.estimated_delivery,
          p_order_number: orderData.order_number, // Order number (optional, will be generated if not provided)
          p_commission_amount: commissionAmount, // Commission (10% for off-campus cafes)
          p_delivery_distance_km: deliveryDistanceKm, // Distance in km
          p_delivery_charge: deliveryFee // Delivery charge for this order (stored for commission invoicing)
        });

      if (rpcError) {
        console.error('❌ Atomic order creation error:', rpcError);
        console.error('❌ RPC error details:', {
          message: rpcError.message,
          details: rpcError.details,
          hint: rpcError.hint,
          code: rpcError.code
        });
        console.error('❌ Order data sent:', JSON.stringify(orderData, null, 2));
        console.error('❌ Order items count:', orderItemsForRPC.length);
        throw new Error(`Failed to create order: ${rpcError.message || 'Unknown database error'}`);
      }

      // Handle different response formats from Supabase RPC
      // RPC can return data directly, wrapped in array, or as null
      let orderResult = rpcResult;
      
      // If result is an array, get first element
      if (Array.isArray(rpcResult)) {
        orderResult = rpcResult[0];
        console.log('📦 RPC returned array, using first element:', orderResult);
      }
      
      // If result is still null/undefined, try to fetch the order from database as fallback
      if (!orderResult || !orderResult.id) {
        console.warn('⚠️ RPC result missing, attempting to fetch order from database...');
        console.log('📦 RPC Result type:', typeof rpcResult);
        console.log('📦 RPC Result:', JSON.stringify(rpcResult, null, 2));
        console.log('📦 Order data sent:', JSON.stringify(orderData, null, 2));
        
        // Fallback: Try to fetch the most recent order for this user/cafe
        // This handles cases where RPC succeeds but doesn't return data properly
        if (orderData.user_id && orderData.cafe_id) {
          const { data: recentOrder, error: fetchError } = await supabase
            .from('orders')
            .select('id, order_number, status, total_amount, created_at')
            .eq('user_id', orderData.user_id)
            .eq('cafe_id', orderData.cafe_id)
            .order('created_at', { ascending: false })
            .limit(1)
            .single();
          
          if (!fetchError && recentOrder && recentOrder.id) {
            console.log('✅ Found order in database (fallback):', recentOrder.order_number);
            orderResult = {
              id: recentOrder.id,
              order_number: recentOrder.order_number,
              items_inserted: orderItemsForRPC.length,
              success: true
            };
          } else {
            console.error('❌ Could not find order in database (fallback failed)');
            console.error('❌ Fetch error:', fetchError);
            throw new Error('Order creation failed - no order data returned from database');
          }
        } else {
          console.error('❌ Order was not created - no order data returned from RPC');
          console.error('❌ Order data sent:', JSON.stringify(orderData, null, 2));
          console.error('❌ Order items:', JSON.stringify(orderItemsForRPC, null, 2));
          throw new Error('Order creation failed - no order data returned from database');
        }
      }

      // Redeem points if any were used (only for logged-in users)
      if (orderData.points_redeemed > 0 && orderData.user_id && orderData.cafe_id) {
        try {
          console.log('💎 Redeeming points:', orderData.points_redeemed, 'for order:', orderResult.id);
          const { error: redeemError } = await supabase.rpc('redeem_points', {
            p_user_id: orderData.user_id,
            p_cafe_id: orderData.cafe_id,
            p_order_id: orderResult.id,
            p_points_to_redeem: orderData.points_redeemed
          });

          if (redeemError) {
            console.error('❌ Error redeeming points:', redeemError);
            // Don't fail the order if points redemption fails - log it for manual fix
          } else {
            console.log('✅ Points redeemed successfully');
          }
        } catch (redeemError) {
          console.error('❌ Exception redeeming points:', redeemError);
          // Don't fail the order - just log the error
        }
      }

      console.log('✅ Order and items created atomically:', orderResult.order_number, 'ID:', orderResult.id, 'Items:', orderResult.items_inserted || orderItemsForRPC.length);

      return {
        id: orderResult.id,
        order_number: orderResult.order_number,
        status: 'received',
        total_amount: finalAmount,
        created_at: new Date().toISOString(),
        delivery_address: orderData.delivery_address,
        delivery_latitude: orderData.delivery_latitude,
        delivery_longitude: orderData.delivery_longitude
      };
    };

    try {
      console.log('🛒 Starting order flow...');
      console.log('🛒 Payment method:', deliveryDetails.paymentMethod);
      
      // Prepare order data (but don't create it yet for online payments)
      const { orderData, orderItemsForRPC } = prepareOrderData();

      // For COD: Create order immediately
      if (deliveryDetails.paymentMethod === 'cod') {
        const order = await createOrder(orderData, orderItemsForRPC);
        
        // CRITICAL: Mark order creation time in localStorage to prevent duplicates
        localStorage.setItem('lastOrderCreatedAt', Date.now().toString());
        
        // Show success immediately
        toast({
          title: "Order Placed Successfully!",
          description: `Your order #${order.order_number} has been confirmed. Estimated delivery: 30 minutes.`,
        });

        // Clear the cart immediately
        clearCart();
        console.log('🛒 Cart cleared after successful order placement');

        // Navigate to order confirmation
        navigate(`/order-confirmation/${order.id}`);

        // Run background operations (non-blocking)
        handleBackgroundOperations(order, orderData, orderItemsForRPC);
        
        // DON'T reset processing flag here - keep it locked until component unmounts
        // The finally block will handle cleanup only for error cases
        return;
      }

      // For online payments (Razorpay/PhonePe): Create order FIRST, then initiate payment
      if (deliveryDetails.paymentMethod === 'phonepe' && phonePeService.isConfigured()) {
        try {
          console.log('📱 [CHECKOUT] Creating order BEFORE PhonePe payment...');
          
          // FIX: Create order FIRST with payment_status='pending'
          const order = await createOrder(orderData, orderItemsForRPC);
          console.log('✅ [CHECKOUT] Order created with payment_status=pending:', order.order_number);
          
          // Calculate total amount in paise (use finalAmount which includes delivery charge)
          const totalAmountPaise = Math.round(finalAmount * 100);
          
          // Get customer phone number
          const customerPhone = isGuestOrder ? guestPhone : (deliveryDetails.phoneNumber || profile?.phone || '');
          
          if (!customerPhone || customerPhone.length !== 10) {
            throw new Error('Valid phone number required for PhonePe payment');
          }

          // Initiate payment with REAL order_id (not 'pending')
          const paymentResult = await phonePeService.initiatePayment({
            orderId: order.id, // Use real order ID
            amount: totalAmountPaise,
            customerPhone: customerPhone,
            customerName: isGuestOrder ? guestName : (profile?.full_name || ''),
            customerEmail: isGuestOrder ? null : (user?.email || profile?.email || undefined),
            redirectUrl: `${window.location.origin}/payment/callback?orderId=${order.id}&paymentMethod=phonepe`,
            metadata: {
              cafeName: cafe?.name
            }
          });

          if (paymentResult.payment_url) {
            console.log('✅ [CHECKOUT] Payment initiated, redirecting to PhonePe...');
            // Mark order creation time to prevent duplicates
            localStorage.setItem('lastOrderCreatedAt', Date.now().toString());
            // Redirect to PhonePe payment page
            // PaymentCallback will update payment_status after payment
            window.location.href = paymentResult.payment_url;
            return;
          } else {
            throw new Error('Payment URL not received');
          }
        } catch (paymentError) {
          console.error('❌ [CHECKOUT] PhonePe payment initiation failed:', paymentError);
          toast({
            title: 'Payment Failed',
            description: paymentError instanceof Error ? paymentError.message : 'Failed to initiate payment. Please try again or use Cash on Delivery.',
            variant: 'destructive'
          });
          isProcessingOrderRef.current = false;
          setIsLoading(false);
          return;
        }
      }

      // Handle Razorpay payment if selected (off-campus cafes only)
      if (deliveryDetails.paymentMethod === 'razorpay' && razorpayService.isConfigured()) {
        try {
          console.log('💳 [CHECKOUT] Creating order BEFORE payment...');
          
          // Create order FIRST with payment_status='pending'
          const order = await createOrder(orderData, orderItemsForRPC);
          console.log('✅ [CHECKOUT] Order created with payment_status=pending:', order.order_number);
          
          // Get customer details
          const customerName = isGuestOrder ? guestName : (profile?.full_name || '');
          const customerEmail = isGuestOrder ? null : (user?.email || profile?.email || undefined);
          const customerPhone = isGuestOrder ? guestPhone : (deliveryDetails.phoneNumber || profile?.phone || '');

          // Initiate payment with REAL order_id
          await razorpayService.initiatePayment({
            orderId: order.id,
            amount: finalAmount,
            customerName: customerName,
            customerEmail: customerEmail || undefined,
            customerPhone: customerPhone || undefined,
            redirectUrl: `${window.location.origin}/payment/callback?orderId=${order.id}&paymentMethod=razorpay&status=success`,
            metadata: {
              cafeName: cafe?.name
            },
            onSuccess: async (paymentResponse: any) => {
              console.log('✅ [CHECKOUT] Payment successful, finalizing post-payment flow...');
              // Mark order creation time to prevent duplicates
              localStorage.setItem('lastOrderCreatedAt', Date.now().toString());
              try {
                // Send payment confirmation push notification (non-blocking)
                if (user?.id) {
                  orderPushNotificationService.sendPaymentConfirmationNotification(
                    user.id,
                    order.order_number,
                    finalAmount,
                    'razorpay',
                    order.id,
                  ).catch(e => console.error('❌ Payment confirmation push error:', e));
                }

                // Create Razorpay invoice for the customer (non-blocking)
                supabase.functions.invoke('razorpay-create-invoice', {
                  body: { orderId: order.id }
                }).then(({ data, error }) => {
                  if (error) {
                    console.warn('⚠️ Razorpay invoice creation failed:', error);
                  } else if (data?.success) {
                    console.log('✅ Razorpay invoice created:', data.invoice_url);
                  }
                }).catch(e => console.warn('⚠️ Razorpay invoice error:', e));
                
                clearCart();
                
                toast({
                  title: "Order Placed Successfully!",
                  description: `Your order #${order.order_number} has been confirmed. Estimated delivery: 30 minutes.`,
                });

                navigate(`/order-confirmation/${order.id}`);
                handleBackgroundOperations(order, orderData, orderItemsForRPC);
                isProcessingOrderRef.current = false;
              } catch (postPaymentError) {
                console.error('❌ [CHECKOUT] Error in post-payment flow:', postPaymentError);
                clearCart();
                navigate(`/order-confirmation/${order.id}`);
                isProcessingOrderRef.current = false;
              }
            },
            onDismiss: () => {
              console.log('💳 [CHECKOUT] Razorpay dialog dismissed by user, staying on checkout page');
              // Just reset loading state — user can try again or change payment method
              isProcessingOrderRef.current = false;
              setIsLoading(false);
            },
            onFailure: async () => {
              console.log('❌ [CHECKOUT] Payment failed; canonical status will be set by backend verification/webhook');
              
              toast({
                title: 'Payment Failed',
                description: 'You can retry payment from your Orders page.',
                variant: 'destructive'
              });
              
              // Navigate to order page where they can retry
              navigate(`/order-confirmation/${order.id}`);
              isProcessingOrderRef.current = false;
              setIsLoading(false);
            }
          });

          return;
        } catch (paymentError) {
          console.error('❌ [CHECKOUT] Razorpay payment initiation failed:', paymentError);
          toast({
            title: 'Payment Failed',
            description: paymentError instanceof Error ? paymentError.message : 'Failed to initiate payment. Please try again or use Cash on Delivery.',
            variant: 'destructive'
          });
          isProcessingOrderRef.current = false;
          setIsLoading(false);
          return;
        }
      }

      // If we reach here, payment method is not supported
      throw new Error('Selected payment method is not available. Please try Cash on Delivery.');
      } catch (error) {
      console.error('❌ Order placement error:', error);
      console.error('❌ Error details:', {
        error,
        errorType: typeof error,
        errorMessage: error instanceof Error ? error.message : String(error),
        errorStack: error instanceof Error ? error.stack : undefined
      });
      
      // Extract more detailed error message
      let errorMessage = 'Failed to place order';
      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (typeof error === 'object' && error !== null) {
        // Handle Supabase errors
        if ('message' in error) {
          errorMessage = String(error.message);
        } else if ('details' in error) {
          errorMessage = String(error.details) || errorMessage;
        } else if ('hint' in error) {
          errorMessage = String(error.hint) || errorMessage;
        }
      }
      
      setError(errorMessage || 'Failed to place order. Please check the console for details.');
      isProcessingOrderRef.current = false;
      setIsLoading(false);
    } // Close inner catch block
    } finally { // Close outer try block
      // Only reset loading state if it's still true (error cases)
      // DON'T reset isProcessingOrderRef here - it's managed by each code path above
      // This prevents the finally block from unlocking the guard after a successful order
      setIsLoading(false);
    }
  };


  if (!cart || Object.keys(cart).length === 0 || !cafe) {
    return (
      <div className="min-h-screen bg-background">
        {/* Header */}
        <div className="bg-white border-b sticky top-0 z-50">
          <div className="container mx-auto px-4 py-4 flex items-center">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="mr-2"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-xl font-semibold flex-1">My Cart</h1>
            <Button variant="ghost" size="icon" className="ml-2">
              <MoreVertical className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Empty Cart State */}
        <div className="flex flex-col items-center justify-center min-h-[calc(100vh-80px)] px-4 py-16">
          {/* Illustration - Two clipboards */}
          <div className="relative mb-8">
            <div className="relative w-48 h-48">
              {/* First clipboard (behind) */}
              <div className="absolute left-0 top-4 w-32 h-40 bg-gray-100 border-2 border-gray-300 rounded-lg transform rotate-[-8deg] shadow-md">
                <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-8 h-10 bg-green-500 rounded-b-lg">
                  <div className="absolute top-2 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-white rounded-full"></div>
                </div>
              </div>
              {/* Second clipboard (front) */}
              <div className="absolute right-0 top-0 w-32 h-40 bg-gray-100 border-2 border-gray-300 rounded-lg transform rotate-[8deg] shadow-md">
                <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-8 h-10 bg-green-500 rounded-b-lg">
                  <div className="absolute top-2 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-white rounded-full"></div>
                </div>
              </div>
            </div>
          </div>

          {/* Empty Text */}
          <h2 className="text-2xl font-bold text-foreground mb-2">Empty</h2>
          <p className="text-muted-foreground text-center mb-8 max-w-sm">
            You don't have any foods in cart at this time
          </p>

          {/* Browse Button */}
          <Button 
            onClick={() => navigate('/')}
            className="px-6"
          >
            Browse Cafes
          </Button>
        </div>
      </div>
    );
  }

  // Calculate estimated delivery time
  const getEstimatedDeliveryTime = () => {
    if (deliveryDetails.orderType === 'dine_in' || deliveryDetails.orderType === 'takeaway') {
      return '15-20 mins';
    }
    // For delivery, estimate based on cafe location and order type
    return '30-40 mins';
  };

  // Calculate total savings
  const totalSavings = offerDiscountAmount + activePromoDiscount;
  const originalTotalAmount = originalTotal + getDeliveryCharge() + totalTax;

  // Get delivery address display
  const getDeliveryAddressDisplay = () => {
    if (deliveryDetails.orderType === 'dine_in') {
      return deliveryDetails.block || 'Table selection';
    }
    if (deliveryDetails.orderType === 'takeaway') {
      return 'Takeaway';
    }
    if (isOutsideCafe() && selectedSavedAddress) {
      return savedAddressService.formatAddress(selectedSavedAddress);
    }
    if (isOutsideCafe() && deliveryDetails.deliveryAddress) {
      return deliveryDetails.deliveryAddress;
    }
    if (!isOutsideCafe() && deliveryDetails.block) {
      return `Block ${deliveryDetails.block}, GHS Hostel`;
    }
    return 'Select delivery address';
  };

  return (
    <div className="min-h-screen bg-background lg:pt-16 pb-24 lg:pb-8">
      <div className="hidden lg:block">
      <Header />
      </div>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 lg:py-8 py-0">
        <div className="max-w-4xl mx-auto">
          {/* Mobile-only Header Section - Zomato Style */}
          <div className="lg:hidden mb-4 pt-2">
            <div className="flex items-center gap-2">
            <Button 
              variant="ghost" 
                size="icon"
                onClick={() => {
                  if (window.history.length > 1) {
                    navigate(-1);
                  } else {
                    const cartCafeName = getCartCafeName();
                    if (cartCafeName?.toLowerCase().includes('24 seven') || cartCafeName?.toLowerCase().includes('grocery')) {
                      navigate('/grabit');
                    } else if (cafe?.slug || cafe?.id) {
                      navigate(`/menu/${cafe.slug || cafe.id}`);
                    } else {
                      navigate('/');
                    }
                  }
                }}
                className="h-8 w-8 -ml-2"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <h1 className="text-lg font-bold text-foreground">{cafe.name}</h1>
            </div>
          </div>

          {/* Desktop Header */}
          <div className="hidden lg:flex items-center mb-6">
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => {
                // Go back to previous page in browser history
                // This will take user back to where they came from (grocery, cafe menu, home, etc.)
                if (window.history.length > 1) {
                  navigate(-1);
                } else {
                  // Fallback: if no history, go to appropriate page based on cart context
                  const cartCafeName = getCartCafeName();
                  if (cartCafeName?.toLowerCase().includes('24 seven') || cartCafeName?.toLowerCase().includes('grocery')) {
                    navigate('/grabit');
                  } else if (cafe?.slug || cafe?.id) {
                    navigate(`/menu/${cafe.slug || cafe.id}`);
                  } else {
                    navigate('/');
                  }
                }
              }}
              className="mr-4"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Checkout</h1>
              <p className="text-muted-foreground">{cafe.name}</p>
            </div>
          </div>

          {/* Cafe Closed Warning */}
          {cafe?.accepting_orders === false && (
            <Alert variant="destructive" className="mb-6">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Cafe is Closed</AlertTitle>
              <AlertDescription className="flex flex-col gap-3">
                <span>
                  {cafe.name} is currently not accepting orders. You cannot proceed with checkout.
                </span>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => {
                      clearCart();
                      navigate('/cafes');
                    }}
                    className="bg-white hover:bg-gray-50"
                  >
                    Clear Cart & Browse Cafes
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => navigate(-1)}
                    className="bg-white hover:bg-gray-50"
                  >
                    Go Back
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          )}


          {/* Mobile-only Savings Banner */}
          {totalSavings > 0 && (
            <div className="lg:hidden mb-4 bg-blue-500 text-white px-4 py-3 rounded-lg flex items-center gap-2">
              <span className="text-lg">🎉</span>
              <span className="text-sm font-medium">You saved ₹{totalSavings.toFixed(2)}</span>
            </div>
          )}

          {/* Mobile: Order Summary First */}
          <div className="lg:hidden mb-6">
            <Card className="border border-gray-200 shadow-sm">
              <CardContent className="p-4">
                {/* Mobile-only Order Items Section - Zomato Style */}
                <div className="space-y-4 mb-6">
                  <h3 className="text-base font-semibold text-gray-900">Your Order</h3>
                  {Object.values(cart)
                    .filter((cartItem) => cartItem?.item) // Filter out invalid cart items
                    .map((cartItem) => {
                    const itemName = cartItem.item?.name || cartItem.item?.baseName || '';
                    const isFreeBogoItem = itemName.startsWith('FREE ') && (cartItem.item?.price || 0) === 0;
                    const itemPrice = (cartItem.item?.price || 0) * (cartItem.quantity || 0);
                    const originalItemPrice = (cartItem.item?.price || 0) * (cartItem.quantity || 0);
                    
                    return (
                      <div 
                        key={cartItem.item?.id || `cart-item-${Math.random()}`} 
                        className="border-b border-gray-200 pb-4 last:border-0"
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-gray-900">{itemName}</p>
                                {cartItem.notes && (
                                  <p className="text-xs text-gray-500 mt-0.5">Note: {cartItem.notes}</p>
                                )}
                                {isFreeBogoItem && (
                                  <p className="text-xs text-green-700 mt-0.5">BOGO Offer - Free Item</p>
                                )}
                              </div>
                              <div className="text-right flex-shrink-0">
                                {originalItemPrice > itemPrice ? (
                                  <>
                                    <p className="text-sm font-medium text-gray-400 line-through">₹{originalItemPrice.toFixed(2)}</p>
                                    <p className="text-base font-semibold text-gray-900">₹{itemPrice.toFixed(2)}</p>
                                  </>
                                ) : (
                                  <p className={`text-base font-semibold ${isFreeBogoItem ? 'text-green-600' : 'text-gray-900'}`}>
                                    {isFreeBogoItem ? 'FREE' : `₹${itemPrice.toFixed(2)}`}
                                  </p>
                                )}
                              </div>
                            </div>
                            
                            {/* Quantity Controls */}
                            <div className="flex items-center justify-between mt-3">
                              <div className="flex items-center gap-2">
                  <Button
                                  size="sm"
                    variant="outline"
                                  className={`h-8 w-8 p-0 ${isFreeBogoItem ? 'opacity-40 cursor-not-allowed' : ''}`}
                                  onClick={
                                    isFreeBogoItem || !cartItem.item?.id
                                      ? undefined
                                      : () => removeFromCart(cartItem.item.id)
                                  }
                                  disabled={isFreeBogoItem}
                                >
                                  <Minus className="h-4 w-4" />
                                </Button>
                                <span className="text-sm font-medium min-w-[24px] text-center">
                                  {cartItem.quantity}
                                </span>
                                <Button
                    size="sm"
                                  variant="outline"
                                  className={`h-8 w-8 p-0 ${isFreeBogoItem ? 'opacity-40 cursor-not-allowed' : ''}`}
                                  onClick={
                                    isFreeBogoItem
                                      ? undefined
                                      : () => addToCart(cartItem.item, 1, cartItem.notes)
                                  }
                                  disabled={isFreeBogoItem}
                                >
                                  <Plus className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  
                  {/* Add More Items Button */}
                  <Button
                    variant="outline"
                    className="w-full border-dashed"
                    onClick={() => {
                      if (cafe?.slug || cafe?.id) {
                        navigate(`/menu/${cafe.slug || cafe.id}`);
                      }
                    }}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add more items
                  </Button>
                </div>

                {/* Mobile Bill Summary */}
                <div className="border-t pt-4 space-y-3">
                  {/* Bill Breakdown */}
                  <div className="space-y-2 text-sm">
                    {/* Free Delivery Reward Badge */}
                    {deliveryDetails.orderType === 'delivery' && completedDeliveryCount !== null && (
                      <div className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium ${isFreeDeliveryReward ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-orange-50 text-orange-700 border border-orange-200'}`}>
                        <Gift className="w-3.5 h-3.5 flex-shrink-0" />
                        {isFreeDeliveryReward 
                          ? '🎉 Free delivery on this order! (Every 5th delivery order is free)' 
                          : `${ordersUntilFreeDelivery} more delivery order${ordersUntilFreeDelivery !== 1 ? 's' : ''} until free delivery!`
                        }
                      </div>
                    )}

                    {/* Insider Rewards Progress (Mobile) */}
                    <InsiderRewardsCheckoutBadge isOffCampus={cafe?.location_scope === 'off_campus'} />

                    {/* Loyalty Card Progress (Mobile) */}
                    {deliveryDetails.orderType === 'delivery' && (
                      <LoyaltyCardCheckout cafeId={cafe?.id || null} />
                    )}

                    {/* Delivery Charge */}
                    {deliveryDetails.orderType === 'delivery' && (
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Delivery Charge</span>
                        {isFreeDeliveryReward ? (
                          <span className="text-green-600 font-medium">FREE 🎉</span>
                        ) : (
                          <span className="text-gray-900">+₹{getDeliveryCharge()}</span>
                        )}
                      </div>
                    )}
                    
                    {/* Govt. Taxes — clickable to expand breakdown */}
                    {totalTax > 0 && (
                      <div>
                        <div
                          className="flex justify-between items-center cursor-pointer"
                          onClick={() => setShowTaxBreakdown(!showTaxBreakdown)}
                        >
                          <span className="text-gray-600 flex items-center gap-1">
                            Govt. Taxes
                            <svg className={`w-3 h-3 transition-transform ${showTaxBreakdown ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </span>
                          <span className="text-gray-900">+₹{totalTax.toFixed(2)}</span>
                        </div>
                        {showTaxBreakdown && (
                          <div className="ml-4 mt-1 space-y-1 text-xs text-gray-500">
                            <div className="flex justify-between">
                              <span>CGST @{((cafe as any)?.gst_rate || 5) / 2}%</span>
                              <span>₹{cgst.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>SGST @{((cafe as any)?.gst_rate || 5) / 2}%</span>
                              <span>₹{sgst.toFixed(2)}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    
                    {/* Platform Fee - Free */}
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Platform fee</span>
                      <div className="flex items-center gap-2">
                        <span className="text-gray-400 line-through">₹5.00</span>
                        <span className="text-green-600 font-medium">Free</span>
                      </div>
                    </div>

                    {/* Offer Discounts */}
                    {offerDiscountAmount > 0 && (
                      <div className="space-y-1 pt-1">
                        {appliedOffers.map(({ offer, discountAmount: appliedDiscount }, index) => (
                          <div key={offer.id || index} className="flex justify-between items-center">
                            <span className="text-green-600 font-medium text-xs">
                              {offer.name || formatOfferDisplay(offer) || 'Offer Discount'}
                            </span>
                            <span className="text-green-600 font-medium">-₹{appliedDiscount.toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Best Promo */}
                    {hasActivePromo && (
                      <div className="flex justify-between items-center pt-1">
                        <span className="text-green-600 font-medium text-sm">
                          Best Promo Applied
                        </span>
                        <span className="text-green-600 font-medium">-₹{activePromoDiscount.toFixed(2)}</span>
                      </div>
                    )}

                    {/* Points Used */}
                    {pointsUsed > 0 && (
                      <div className="flex justify-between items-center pt-1">
                        <span className="text-purple-600 font-medium text-sm flex items-center gap-1">
                          <Gift className="w-4 h-4" />
                          Points Redeemed
                        </span>
                        <span className="text-purple-600 font-medium">-₹{pointsUsed.toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex items-center justify-between pt-2 border-t">
                    <div className="flex items-center gap-2">
                      <ClipboardList className="w-4 h-4 text-gray-600" />
                      <span className="font-semibold text-gray-900">Total Bill</span>
                    </div>
                    <div className="text-right">
                      {originalTotalAmount > finalAmount ? (
                        <>
                          <p className="text-sm text-gray-400 line-through">₹{originalTotalAmount.toFixed(2)}</p>
                          <p className="text-lg font-bold text-gray-900">₹{finalAmount.toFixed(2)}</p>
                        </>
                      ) : (
                        <p className="text-lg font-bold text-gray-900">₹{finalAmount.toFixed(2)}</p>
                      )}
                    </div>
                  </div>
                  
                  {totalSavings > 0 && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-blue-900">You saved ₹{totalSavings.toFixed(2)}</span>
                      </div>
                    </div>
                  )}
                  
                  <p className="text-xs text-gray-500">Incl. taxes and charges</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr,1fr] gap-8">
            {/* Left Side - Step-by-Step Checkout Flow */}
            <div className="relative">
              {/* Step Indicators - Outside on the left (Desktop only) */}
              <div className="hidden lg:block absolute left-0 top-0 w-12">
                <div className="flex flex-col items-center">
                  {/* Step 1 Indicator */}
                  <div className="flex flex-col items-center">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500 ease-in-out ${
                      user && profile 
                        ? 'bg-green-500 text-white shadow-lg scale-110 ring-4 ring-green-100' 
                        : 'bg-gray-200 text-gray-500'
                    }`}>
                      <User className="w-5 h-5 transition-transform duration-300" />
                    </div>
                    {(user && profile) && (
                      <div className="w-0.5 h-32 border-l-2 border-dashed border-green-500 mt-3 animate-pulse"></div>
                    )}
                    {!(user && profile) && (
                      <div className="w-0.5 h-32 border-l-2 border-dashed border-gray-300 mt-3"></div>
                    )}
                  </div>

                  {/* Step 2 Indicator */}
                  {((user && profile) || isGuestOrderingAllowed()) && (
                    <div className="flex flex-col items-center -mt-2">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500 ease-in-out ${
                        (deliveryDetails.orderType === 'delivery' && isOutsideCafe() && (deliveryDetails.deliveryAddress || selectedSavedAddress)) ||
                        (deliveryDetails.orderType === 'delivery' && !isOutsideCafe() && deliveryDetails.block) ||
                        (deliveryDetails.orderType === 'dine_in' && deliveryDetails.block) ||
                        (deliveryDetails.orderType === 'takeaway')
                          ? 'bg-green-500 text-white shadow-lg scale-110 ring-4 ring-green-100' 
                          : 'bg-gray-200 text-gray-500'
                      }`}>
                        <MapPin className="w-5 h-5 transition-transform duration-300" />
                      </div>
                      {((user && profile) || isGuestOrderingAllowed()) && (
                        <div className={`w-0.5 h-32 border-l-2 border-dashed mt-3 transition-colors duration-500 ${
                          (deliveryDetails.orderType === 'delivery' && isOutsideCafe() && (deliveryDetails.deliveryAddress || selectedSavedAddress)) ||
                          (deliveryDetails.orderType === 'delivery' && !isOutsideCafe() && deliveryDetails.block) ||
                          (deliveryDetails.orderType === 'dine_in' && deliveryDetails.block) ||
                          (deliveryDetails.orderType === 'takeaway')
                            ? 'border-green-500 animate-pulse' 
                            : 'border-gray-300'
                        }`}></div>
                      )}
                    </div>
                  )}

                  {/* Step 3 Indicator */}
                  {((user && profile) || isGuestOrderingAllowed()) && (
                    <div className="flex flex-col items-center -mt-2">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500 ease-in-out ${
                        deliveryDetails.paymentMethod 
                          ? 'bg-green-500 text-white shadow-lg scale-110 ring-4 ring-green-100' 
                          : 'bg-gray-200 text-gray-500'
                      }`}>
                        <Banknote className="w-5 h-5 transition-transform duration-300" />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="lg:pl-16 space-y-4">
                {/* Step 1: Account/Login - Mobile: Only show if NOT logged in */}
                {(!user || !profile) && (
                  <Card className="lg:block hidden border border-gray-200 shadow-sm">
                    <CardContent className="p-6">
                      <div className="flex items-start">
                        <div className="flex-1">
                          <h3 className="text-base font-semibold text-gray-900 mb-1">Account</h3>
                          <div className="space-y-3 mt-2">
                            <p className="text-sm text-gray-600">
                              To place your order now, log in to your existing account or sign up.
                            </p>
                            <div className="flex gap-3">
                              <Button
                                variant="outline"
                                onClick={() => navigate('/auth')}
                                className="flex-1 border-green-500 text-green-600 hover:bg-green-50 h-9"
                              >
                                LOG IN
                              </Button>
                              <Button
                                onClick={() => navigate('/auth')}
                                className="flex-1 bg-green-600 hover:bg-green-700 text-white h-9"
                              >
                                SIGN UP
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
                {/* Mobile-only Login Card - Only if NOT logged in */}
                {(!user || !profile) && (
                  <Card className="lg:hidden border border-gray-200 shadow-sm">
                    <CardContent className="p-4">
                      <div className="space-y-3">
                        <p className="text-sm text-gray-600">
                          To place your order now, log in to your existing account or sign up.
                        </p>
                        <div className="flex gap-3">
                          <Button
                            variant="outline"
                            onClick={() => navigate('/auth')}
                            className="flex-1 border-green-500 text-green-600 hover:bg-green-50 h-9"
                          >
                            LOG IN
                          </Button>
                          <Button
                            onClick={() => navigate('/auth')}
                            className="flex-1 bg-green-600 hover:bg-green-700 text-white h-9"
                          >
                            SIGN UP
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Step 2: Delivery Address / Block Selection */}
                {(user && profile) || isGuestOrderingAllowed() ? (
                  <Card className="border border-gray-200 shadow-sm">
                    <CardContent className="lg:p-6 p-0">
                      {/* Mobile: Collapsible Header */}
                      <div className="lg:hidden">
                        <button
                          onClick={() => setIsDeliveryAddressOpen(!isDeliveryAddressOpen)}
                          className={`w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors ${
                            (deliveryDetails.orderType === 'delivery' && isOutsideCafe() && (deliveryDetails.deliveryAddress || selectedSavedAddress)) ||
                            (deliveryDetails.orderType === 'delivery' && !isOutsideCafe() && deliveryDetails.block) ||
                            (deliveryDetails.orderType === 'dine_in' && deliveryDetails.block) ||
                            (deliveryDetails.orderType === 'takeaway')
                              ? 'border-l-4 border-l-green-500 bg-green-50/30' 
                              : 'border-l-4 border-l-orange-500 bg-orange-50/30'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            {(deliveryDetails.orderType === 'delivery' && isOutsideCafe() && (deliveryDetails.deliveryAddress || selectedSavedAddress)) ||
                             (deliveryDetails.orderType === 'delivery' && !isOutsideCafe() && deliveryDetails.block) ||
                             (deliveryDetails.orderType === 'dine_in' && deliveryDetails.block) ||
                             (deliveryDetails.orderType === 'takeaway') ? (
                              <Check className="w-4 h-4 text-green-600" />
                            ) : (
                              <MapPin className="w-4 h-4 text-orange-600" />
                            )}
                            <span className="text-sm font-medium text-gray-900">
                              {getDeliveryAddressDisplay()}
                            </span>
                          </div>
                          {isDeliveryAddressOpen ? (
                            <ChevronUp className="w-4 h-4 text-gray-600" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-gray-600" />
                          )}
                        </button>
                      </div>
                      
                      <div className={`lg:block ${isDeliveryAddressOpen ? 'block' : 'hidden'}`}>
                        <div className="lg:p-0 p-4 pt-0">
                          <div className="flex items-start">
                            <div className="flex-1">
                              {/* Desktop: Show label */}
                              <div className="hidden lg:flex items-center justify-between mb-1">
                                <h3 className="text-base font-semibold text-gray-900">
                                  {deliveryDetails.orderType === 'delivery' && isOutsideCafe() 
                                    ? 'Delivery address *' 
                                    : deliveryDetails.orderType === 'delivery' && !isOutsideCafe()
                                    ? 'Delivery address'
                                    : deliveryDetails.orderType === 'dine_in'
                                    ? 'Table selection'
                                    : 'Location'}
                                </h3>
                            {((deliveryDetails.orderType === 'delivery' && isOutsideCafe() && (deliveryDetails.deliveryAddress || selectedSavedAddress)) ||
                              (deliveryDetails.orderType === 'delivery' && !isOutsideCafe() && deliveryDetails.block) ||
                              (deliveryDetails.orderType === 'dine_in' && deliveryDetails.block)) && (
                              <Button
                                variant="ghost"
                        size="sm"
                        onClick={() => {
                                  if (isOutsideCafe() && deliveryDetails.orderType === 'delivery') {
                      setSelectedSavedAddress(null);
                                  setAddressModalMode('gps');
                                  setShowAddressModal(true);
                                  }
                    }}
                                className="text-orange-600 hover:text-orange-700 h-7 px-2 text-xs font-medium"
                  >
                                CHANGE
                  </Button>
                )}
              </div>
              
                      {/* Show selected address/block info */}
                      {((deliveryDetails.orderType === 'delivery' && isOutsideCafe() && (deliveryDetails.deliveryAddress || selectedSavedAddress)) ||
                        (deliveryDetails.orderType === 'delivery' && !isOutsideCafe() && deliveryDetails.block) ||
                        (deliveryDetails.orderType === 'dine_in' && deliveryDetails.block)) && (
                        <div className="lg:mt-2">
                          {deliveryDetails.orderType === 'delivery' && isOutsideCafe() && selectedSavedAddress && (
                            <>
                              <div className="font-medium text-gray-900 text-sm">{selectedSavedAddress.label}</div>
                              <div className="text-sm text-gray-600 mt-0.5 leading-relaxed">{savedAddressService.formatAddress(selectedSavedAddress)}</div>
                            </>
                          )}
                          {deliveryDetails.orderType === 'delivery' && isOutsideCafe() && deliveryDetails.deliveryAddress && !selectedSavedAddress && (
                            <>
                              <div className="font-medium text-gray-900 text-sm">Selected Address</div>
                              <div className="text-sm text-gray-600 mt-0.5 leading-relaxed">{deliveryDetails.deliveryAddress}</div>
                            </>
                          )}
                          {deliveryDetails.orderType === 'delivery' && !isOutsideCafe() && deliveryDetails.block && (
                            <>
                              <div className="font-medium text-gray-900 text-sm">Block {deliveryDetails.block}</div>
                              <div className="text-sm text-gray-600 mt-0.5 leading-relaxed">GHS Hostel, Manipal University Jaipur</div>
                            </>
                          )}
                          {deliveryDetails.orderType === 'dine_in' && deliveryDetails.block && (
                            <>
                              <div className="font-medium text-gray-900 text-sm">{deliveryDetails.block}</div>
                              <div className="text-sm text-gray-600 mt-0.5 leading-relaxed">Dine-in at {cafe.name}</div>
                            </>
                          )}
                        </div>
                      )}
                      
                      {/* Delivery Address Validation Error - Show for off-campus delivery orders */}
                      {hasValidationAttempted && isOutsideCafe() && deliveryDetails.orderType === 'delivery' && 
                       !deliveryDetails.deliveryAddress && !selectedSavedAddress && (
                        <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-md">
                          <p className="text-red-600 text-sm font-medium">⚠️ Delivery address is required</p>
                          <p className="text-red-500 text-xs mt-1">Please select a saved address or add a new delivery address</p>
                        </div>
                      )}
                      
                      {/* Saved Addresses Section - Only show for authenticated users, delivery orders, and non-GHS cafes */}
                      {user && !isGuestOrderingAllowed() && cafe?.location_scope !== 'ghs' && deliveryDetails.orderType === 'delivery' && 
                       !(deliveryDetails.deliveryAddress || selectedSavedAddress) && (
                <>
                  <SavedAddressList 
                    onSelectAddress={handleSelectSavedAddress}
                    selectedAddressId={selectedSavedAddress?.id}
                  />
                  {isOutsideCafe() && deliveryDetails.orderType === 'delivery' && userResidency === 'ghs' && (
                    <>
                      <div className="flex items-center my-4">
                        <div className="flex-grow border-t border-dashed border-gray-300"></div>
                        <span className="px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">OR</span>
                        <div className="flex-grow border-t border-dashed border-gray-300"></div>
                      </div>
                      <Card 
                        className={`transition-all ${
                          deliveryDetails.deliveryAddress === 'GHS' || deliveryDetails.deliveryAddress === 'GHS Gate'
                            ? 'border-2 border-orange-500 shadow-md' 
                            : 'hover:border-gray-300'
                        }`}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="bg-orange-100 p-2 rounded-full">
                              <MapPin className="h-5 w-5 text-orange-600" />
                            </div>
                            <div className="flex-1">
                              <div className="font-medium text-gray-900">GHS</div>
                              <div className="text-sm text-gray-500">Manipal University Jaipur, GHS</div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                onClick={() => {
                                  const isSelected = deliveryDetails.deliveryAddress === 'GHS' || deliveryDetails.deliveryAddress === 'GHS Gate';
                                  if (isSelected) {
                                    setDeliveryDetails(prev => ({
                                      ...prev,
                                      deliveryAddress: '',
                                      deliveryCoordinates: null
                                    }));
                                    toast({
                                      title: 'GHS location unselected',
                                      description: 'Please select or enter a delivery address',
                                    });
                                  } else {
                                    setDeliveryDetails(prev => ({
                                      ...prev,
                                      deliveryAddress: 'GHS',
                                      deliveryCoordinates: {
                                                lat: 26.8432,
                                        lng: 75.5659
                                      }
                                    }));
                                    setSelectedSavedAddress(null);
                                    toast({
                                      title: 'GHS location selected',
                                      description: 'Delivering to GHS',
                                    });
                                  }
                                }}
                                className={
                                  (deliveryDetails.deliveryAddress === 'GHS' || deliveryDetails.deliveryAddress === 'GHS Gate')
                                    ? 'bg-gray-400 hover:bg-gray-500'
                                    : 'bg-orange-200 hover:bg-orange-300 text-orange-700'
                                }
                              >
                                {(deliveryDetails.deliveryAddress === 'GHS' || deliveryDetails.deliveryAddress === 'GHS Gate') ? 'Unselect' : 'Select'}
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </>
                  )}
                </>
                      )}

                      {/* Order Type Selection */}
                      <Card className="mt-4 border border-gray-200 shadow-sm">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Clock className="w-5 h-5 mr-2" />
                    Order Type
                  </CardTitle>
                </CardHeader>
                {/* Mobile: Always visible (no collapsible dropdown) */}
                <CardContent>
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4">
                      <div className="flex items-center space-x-2">
                        <input
                          type="radio"
                                  id="delivery-step2"
                                  name="orderType-step2"
                          value="delivery"
                          checked={deliveryDetails.orderType === 'delivery'}
                          onChange={(e) => setDeliveryDetails(prev => ({ ...prev, orderType: e.target.value, block: '' }))}
                          disabled={(!isGroceryOrder() && !isGrabitOrder() && !cafeStatus.openFor.delivery)}
                        />
                                <Label htmlFor="delivery-step2" className="flex items-center">
                          <MapPin className="w-4 h-4 mr-2" />
                          Delivery
                          {!isGroceryOrder() && !isGrabitOrder() && !cafeStatus.openFor.delivery && (
                            <Badge variant="secondary" className="ml-2">Not Available</Badge>
                          )}
                        </Label>
                  </div>

                      {/* Hide takeaway and dine-in for grocery orders and Grabit */}
                      {!isGroceryOrder() && !isGrabitOrder() && (
                        <>
                      <div className="flex items-center space-x-2">
                        <input
                          type="radio"
                                      id="takeaway-step2"
                                      name="orderType-step2"
                          value="takeaway"
                          checked={deliveryDetails.orderType === 'takeaway'}
                                      onChange={(e) => setDeliveryDetails(prev => ({ ...prev, orderType: e.target.value, block: 'TAKEAWAY' }))}
                          disabled={!cafeStatus.openFor.takeaway}
                        />
                                    <Label htmlFor="takeaway-step2" className="flex items-center">
                          <Clock className="w-4 h-4 mr-2" />
                          Takeaway
                          {!cafeStatus.openFor.takeaway && (
                            <Badge variant="secondary" className="ml-2">Not Available</Badge>
                          )}
                        </Label>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <input
                          type="radio"
                                      id="dine_in-step2"
                                      name="orderType-step2"
                          value="dine_in"
                          checked={deliveryDetails.orderType === 'dine_in'}
                          onChange={(e) => setDeliveryDetails(prev => ({ ...prev, orderType: e.target.value, block: '' }))}
                          disabled={!cafeStatus.openFor.dine_in}
                        />
                                    <Label htmlFor="dine_in-step2" className="flex items-center">
                          <Clock className="w-4 h-4 mr-2" />
                          Dine In
                          {!cafeStatus.openFor.dine_in && (
                            <Badge variant="secondary" className="ml-2">Not Available</Badge>
                          )}
                        </Label>
                      </div>
                        </>
                      )}
                        </div>
                  </div>
                </CardContent>
              </Card>

                      {/* Block/Table dropdown - Hide for outside cafe delivery orders and takeaway orders */}
                      {(
                        // Regular orders: Hide for outside cafe delivery orders and takeaway orders
                        !(isOutsideCafe() && deliveryDetails.orderType === 'delivery') && (deliveryDetails.orderType === 'delivery' || deliveryDetails.orderType === 'dine_in') && (
                          <div className="mt-4">
                            <Label htmlFor="location" className="flex items-center gap-2">
                              {deliveryDetails.orderType === 'delivery' ? 'Block *' : 
                               deliveryDetails.orderType === 'dine_in' ? 'Table Number *' : 
                               'Location'}
                              {deliveryDetails.block && (
                                <Check className="w-4 h-4 text-green-600" />
                              )}
                            </Label>
                            <Select 
                              value={deliveryDetails.block} 
                              onValueChange={(value) => {
                                setDeliveryDetails(prev => ({ ...prev, block: value }));
                                // Clear validation error when user selects a value
                                if (hasValidationAttempted) {
                                  setError('');
                                }
                              }}
                            >
                              <SelectTrigger className={
                                deliveryDetails.block 
                                  ? 'border-green-500 focus:border-green-500 focus:ring-green-500' 
                                  : hasValidationAttempted && !deliveryDetails.block
                                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                                  : ''
                              }>
                                <SelectValue placeholder={
                                  deliveryDetails.orderType === 'delivery' ? 'Select your block' :
                                  deliveryDetails.orderType === 'dine_in' ? 'Select table number' :
                                  'Select location'
                                } />
                              </SelectTrigger>
                              <SelectContent>
                                {getLocationOptions(
                                  deliveryDetails.orderType,
                                  cafe?.name || '',
                                  isOffCampusResident ? 'off_campus' : 'ghs'
                                ).map((option) => (
                                  <SelectItem key={option.value} value={option.value}>
                                    {option.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            {hasValidationAttempted && !deliveryDetails.block && (
                              <p className="text-red-500 text-sm mt-1">
                                {deliveryDetails.orderType === 'delivery' 
                                  ? 'Please select a block for delivery' 
                                  : deliveryDetails.orderType === 'dine_in'
                                  ? 'Please select a table number'
                                  : 'Please select a location'}
                              </p>
                            )}
                          </div>
                        )
                      )}

                    {/* Phone Number - Only show if not a guest order */}
                      {!(isGuestOrderingAllowed() && (!user || !profile)) && (deliveryDetails.orderType === 'delivery' || deliveryDetails.orderType === 'dine_in' || deliveryDetails.orderType === 'takeaway') && (
                        <div className="mt-4">
                          <Label htmlFor="phoneNumber-step2" className="flex items-center gap-2">
                            Phone Number <span className="text-red-500">*</span>
                            {deliveryDetails.phoneNumber && deliveryDetails.phoneNumber.replace(/\D/g, '').length === 10 && (
                              <Check className="w-4 h-4 text-green-600" />
                            )}
                          </Label>
                      <div className="relative">
                          <Input
                              id="phoneNumber-step2"
                          type="tel"
                          value={deliveryDetails.phoneNumber}
                          onChange={(e) => {
                            // Keep only digits, allow up to 12 (optional country code)
                            const digits = e.target.value.replace(/\D/g, '').slice(0, 12);
                            setDeliveryDetails(prev => ({ ...prev, phoneNumber: digits }));
                            // Clear validation error when user starts typing
                            if (hasValidationAttempted && error.includes('phone')) {
                              setError('');
                            }
                          }}
                          placeholder="10-digit phone number"
                          required
                          inputMode="numeric"
                          maxLength={12}
                          className={
                            deliveryDetails.phoneNumber && (() => {
                              const clean = deliveryDetails.phoneNumber.replace(/\D/g, '');
                              return clean.length === 10 || clean.length === 12;
                            })()
                              ? 'border-green-500 focus:border-green-500 focus:ring-green-500' 
                              : hasValidationAttempted && (() => {
                                const clean = deliveryDetails.phoneNumber?.replace(/\D/g, '') || '';
                                return clean.length === 0 || (clean.length !== 10 && clean.length !== 12);
                              })()
                              ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                              : deliveryDetails.phoneNumber && (() => {
                                const clean = deliveryDetails.phoneNumber.replace(/\D/g, '');
                                return clean.length !== 10 && clean.length !== 12;
                              })()
                              ? 'border-orange-500 focus:border-orange-500 focus:ring-orange-500'
                              : ''
                          }
                        />
                      </div>
                        {hasValidationAttempted && (
                          <>
                            {!deliveryDetails.phoneNumber && (
                              <p className="text-red-500 text-sm mt-1">Phone number is required</p>
                            )}
                            {deliveryDetails.phoneNumber && (() => {
                              const cleanPhone = deliveryDetails.phoneNumber.replace(/\D/g, '');
                              return cleanPhone.length !== 10 && cleanPhone.length !== 12;
                            })() && (
                              <p className="text-red-500 text-sm mt-1">Please enter a valid phone number</p>
                            )}
                          </>
                        )}
                        {!hasValidationAttempted && deliveryDetails.phoneNumber && (() => {
                          const cleanPhone = deliveryDetails.phoneNumber.replace(/\D/g, '');
                          return cleanPhone.length !== 10 && cleanPhone.length !== 12;
                        })() && (
                          <p className="text-orange-500 text-sm mt-1">Enter a valid phone number</p>
                        )}
                      </div>
                    )}

                      {/* Delivery Notes */}
                      {(deliveryDetails.orderType === 'delivery' || deliveryDetails.orderType === 'dine_in' || deliveryDetails.orderType === 'takeaway') && (
                        <div className="mt-4">
                          <Label htmlFor="deliveryNotes-step2">Delivery Notes (Optional)</Label>
                      <Textarea
                            id="deliveryNotes-step2"
                        value={deliveryDetails.deliveryNotes}
                        onChange={(e) => setDeliveryDetails(prev => ({ ...prev, deliveryNotes: e.target.value }))}
                        placeholder="Any special instructions for delivery"
                        rows={3}
                      />
                        </div>
                      )}
                    </div>
                    </div>
                        </div>
                  </div>
                </CardContent>
              </Card>
                ) : null}

              {/* Guest Order Form - Only for Banna's Chowki dine-in when not logged in */}
              {isGuestOrderingAllowed() && (!user || !profile) && (
                <Card className="border-2 border-orange-200 bg-orange-50/50">
                  <CardHeader>
                    <CardTitle className="flex items-center text-orange-800">
                      <User className="w-5 h-5 mr-2" />
                      Guest Order Information
                    </CardTitle>
                    <p className="text-sm text-orange-700 mt-1">
                      Enter your details to place a dine-in order
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="guestName">Your Name *</Label>
                      <Input
                        id="guestName"
                        type="text"
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        placeholder="Enter your full name"
                        required
                        className={
                          hasValidationAttempted && (!guestName || guestName.trim().length === 0)
                            ? 'bg-white border-red-500 focus:border-red-500 focus:ring-red-500'
                            : 'bg-white'
                        }
                      />
                      {hasValidationAttempted && (!guestName || guestName.trim().length === 0) && (
                        <p className="text-red-500 text-sm mt-1">Name is required</p>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="guestPhone">Phone Number *</Label>
                      <Input
                        id="guestPhone"
                        type="tel"
                        value={guestPhone}
                        onChange={(e) => setGuestPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="Enter your 10-digit phone number"
                        required
                        minLength={10}
                        maxLength={10}
                        className={
                          hasValidationAttempted && (!guestPhone || guestPhone.replace(/\D/g, '').length !== 10)
                            ? 'bg-white border-red-500 focus:border-red-500 focus:ring-red-500'
                            : 'bg-white'
                        }
                      />
                      {hasValidationAttempted && (
                        <>
                          {!guestPhone && (
                            <p className="text-red-500 text-sm mt-1">Phone number is required</p>
                          )}
                      {guestPhone && (() => {
                        const cleanPhone = guestPhone.replace(/\D/g, '');
                            return cleanPhone.length !== 10;
                      })() && (
                            <p className="text-red-500 text-sm mt-1">Please enter a valid 10-digit phone number</p>
                          )}
                        </>
                      )}
                      {!hasValidationAttempted && guestPhone && guestPhone.replace(/\D/g, '').length !== 10 && (
                        <p className="text-orange-500 text-sm mt-1">Phone number must be 10 digits</p>
                    )}
                  </div>
                </CardContent>
              </Card>
              )}


                  {/* Step 2.5: Loyalty Points - Always visible on mobile, before payment method */}
                  {user && profile && !isGuestOrderingAllowed() && (
                    <Card className="border border-gray-200 shadow-sm mb-4">
                      <CardContent className="lg:p-6 p-4">
                        {/* Points Info Section - Show even when points are 0 to explain the system */}
                        <div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                          <div className="flex items-start gap-2">
                            <Gift className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                            <div className="flex-1">
                              <p className="text-xs text-blue-900 font-medium mb-1">Loyalty Points Program</p>
                              <p className="text-xs text-blue-700">
                                <span className="font-medium">Earn:</span> {deliveryDetails.orderType === 'dine_in' ? '2.5' : '5'} points per ₹100 spent • 
                                <span className="font-medium"> Value:</span> 1 point = ₹1 • 
                                <span className="font-medium"> Expiry:</span> 7 days • 
                                <span className="font-medium"> Cafe-specific:</span> Points earned at {cafe?.name || 'this cafe'} can only be used here
                              </p>
                      </div>
                          </div>
                        </div>

                        {/* Points Section - Only show if user has points */}
                        {availablePoints > 0 && (
                          <div className="p-4 bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg border border-purple-200">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  <Gift className="w-5 h-5 text-purple-600" />
                                  <h3 className="text-base font-semibold text-gray-900">Your Points</h3>
                      </div>
                                <p className="text-sm text-gray-700 mb-1">
                                  Available: <span className="font-bold text-purple-600">{availablePoints} points</span> (₹{availablePoints})
                                </p>
                                <p className="text-xs text-gray-600 mb-1">
                                  <span className="font-medium">Cafe-specific:</span> These points can only be used at {cafe?.name || 'this cafe'}
                                </p>
                                {pointsExpiryDays !== null && pointsExpiryDays > 0 && (
                                  <p className="text-xs text-gray-600">
                                    Earliest expiry: {pointsExpiryDays} {pointsExpiryDays === 1 ? 'day' : 'days'}
                                  </p>
                                )}
                                {pointsExpiryDays !== null && pointsExpiryDays <= 3 && pointsExpiryDays > 0 && (
                                  <p className="text-xs text-orange-600 font-medium mt-1">
                                    ⚠️ Points expiring soon!
                                  </p>
                                )}
                                <div className="mt-2 pt-2 border-t border-purple-200">
                                  <p className="text-xs text-gray-600">
                                    <span className="font-medium">Earn:</span> {deliveryDetails.orderType === 'dine_in' ? '2.5' : '5'} points per ₹100 spent • <span className="font-medium">Value:</span> 1 point = ₹1
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  id="usePoints"
                                  checked={pointsUsed > 0}
                                  onChange={(e) => handleTogglePoints(e.target.checked)}
                                  className="w-5 h-5 text-purple-600 rounded focus:ring-purple-500"
                                />
                                <Label htmlFor="usePoints" className="cursor-pointer text-sm font-medium">
                                  Use {Math.min(availablePoints, Math.ceil(finalAmount))} points
                                </Label>
                    </div>
                              <p className="text-xs text-gray-500">You can use 1 promo + points together.</p>
                            </div>
                            {pointsUsed > 0 && (
                              <div className="mt-3 pt-3 border-t border-purple-200">
                                <p className="text-sm text-gray-700">
                                  Points used: <span className="font-bold text-purple-600">-₹{pointsUsed}</span>
                                </p>
                                <p className="text-xs text-gray-600 mt-1">
                                  Remaining amount: ₹{finalAmount}
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                  </CardContent>
                </Card>
                  )}

                  {/* Step 3: Payment Method */}
                  {((user && profile) || isGuestOrderingAllowed()) && (
                    <Card className="border border-gray-200 shadow-sm">
                      <CardContent className="lg:p-6 p-0">
                        {/* Mobile: Collapsible Header */}
                        <div className="lg:hidden">
                          <button
                            onClick={() => setIsPaymentMethodOpen(!isPaymentMethodOpen)}
                            className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors border-l-4 border-l-green-500 bg-green-50/30"
                          >
                            <div className="flex items-center gap-2">
                              <Check className="w-4 h-4 text-green-600" />
                              <Banknote className="w-4 h-4 text-gray-600" />
                              <span className="text-sm font-medium text-gray-900">
                                {deliveryDetails.paymentMethod === 'phonepe' ? 'PhonePe' : deliveryDetails.paymentMethod === 'razorpay' ? 'Razorpay' : 'Cash on Delivery'}
                              </span>
                      </div>
                            {isPaymentMethodOpen ? (
                              <ChevronUp className="w-4 h-4 text-gray-600" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-gray-600" />
                            )}
                          </button>
                      </div>
                        <div className={`lg:block ${isPaymentMethodOpen ? 'block' : 'hidden'}`}>
                          <div className="lg:p-0 p-4 pt-0">
                            <div className="flex items-start">
                              <div className="flex-1">
                                <h3 className="text-base font-semibold text-gray-900 mb-3 hidden lg:block">
                                  Choose payment method
                                </h3>

              {/* Unified Promo Code */}
              {!(isGuestOrderingAllowed() && (!user || !profile)) && cafe?.location_scope === 'off_campus' && (
                <div className="mb-4">
                  <Label htmlFor="promo-code" className="text-sm font-medium text-gray-700">
                    Promo Code (Optional)
                  </Label>
                  <div className="flex gap-2 mt-1">
                    <Input
                      id="promo-code"
                      value={promoCode}
                      onChange={(e) => {
                        setPromoCode(e.target.value.toUpperCase());
                        setPromoError('');
                      }}
                      placeholder="Enter referral or coupon code"
                      className="w-full"
                      disabled={isApplyingPromo}
                    />
                    {hasActivePromo ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setPromoCode('');
                          resetPromoState();
                        }}
                      >
                        Remove
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        onClick={handleApplyPromoCode}
                        disabled={!promoCode.trim() || isApplyingPromo}
                      >
                        {isApplyingPromo ? 'Checking...' : 'Apply'}
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">1 promo + points allowed. Best eligible promo is applied.</p>
                  {promoError && (
                    <p className="text-xs text-red-600 mt-1">{promoError}</p>
                  )}
                  {hasActivePromo && (
                    <p className="text-xs text-green-600 mt-1">
                      ✅ {activePromoType === 'referral' ? 'Referral' : 'Coupon'} applied. You save ₹{activePromoDiscount.toFixed(2)}.
                    </p>
                  )}
                </div>
              )}

              {/* Payment Method */}
                      <div className="space-y-3 mb-4">
                    {/* Off-campus cafes: Razorpay first (default), then COD as option */}
                    {cafe?.location_scope === 'off_campus' && razorpayService.isConfigured() && (
                      <div className="flex items-center space-x-2">
                        <input
                          type="radio"
                          id="razorpay"
                          name="paymentMethod"
                          value="razorpay"
                          checked={deliveryDetails.paymentMethod === 'razorpay'}
                          onChange={(e) => setDeliveryDetails(prev => ({ ...prev, paymentMethod: e.target.value }))}
                          className="w-4 h-4"
                        />
                        <Label htmlFor="razorpay" className="cursor-pointer flex items-center gap-2 text-sm">
                          <Banknote className="w-4 h-4" />
                          Razorpay (UPI/Cards/Wallets/Net Banking)
                        </Label>
                      </div>
                    )}
                    {/* COD Logic:
                        - GHS cafes: COD always available (even with points) - shown first
                        - Off-campus cafes: COD only if no points AND no promo AND order < ₹1000 - shown after Razorpay
                    */}
                    {(() => {
                      const isOffCampus = cafe?.location_scope === 'off_campus';
                      const isGHS = !isOffCampus;
                      const isOrderUnder1000 = finalAmount < 1000;
                      // GHS: Always show COD | Off-campus: Only if no points, no promo, and under ₹1000
                      const showCOD = isGHS || (pointsUsed === 0 && !hasActivePromo && isOrderUnder1000);
                      
                      return showCOD ? (
                        <div className="flex items-center space-x-2">
                          <input
                            type="radio"
                            id="cod"
                            name="paymentMethod"
                            value="cod"
                            checked={deliveryDetails.paymentMethod === 'cod'}
                            onChange={(e) => setDeliveryDetails(prev => ({ ...prev, paymentMethod: e.target.value }))}
                            className="w-4 h-4"
                          />
                          <Label htmlFor="cod" className="cursor-pointer text-sm">Cash on Delivery</Label>
                        </div>
                      ) : null;
                    })()}
                    {/* Show info when points are used with COD (GHS only) */}
                    {cafe?.location_scope !== 'off_campus' && pointsUsed > 0 && (
                      <div className="text-xs text-green-600 mb-2 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        {finalAmount > 0 
                          ? `Points applied! Pay remaining ₹${finalAmount.toFixed(2)} in cash.`
                          : 'Points cover your entire order! Nothing to pay at delivery.'}
                      </div>
                    )}
                    {/* Show message when COD is hidden due to points (off-campus only) */}
                    {cafe?.location_scope === 'off_campus' && pointsUsed > 0 && (
                      <div className="text-xs text-purple-600 mb-2 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        Cash on Delivery not available when using points.
                      </div>
                    )}
                    {/* Show message when COD is hidden due to promo (off-campus only) */}
                    {cafe?.location_scope === 'off_campus' && hasActivePromo && pointsUsed === 0 && (
                      <div className="text-xs text-purple-600 mb-2 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        Cash on Delivery not available when using a promo code.
                      </div>
                    )}
                    {/* Show message when COD is hidden for off-campus orders >= ₹1000 */}
                    {cafe?.location_scope === 'off_campus' && pointsUsed === 0 && finalAmount >= 1000 && (
                      <div className="text-xs text-orange-600 mb-2 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        Cash on Delivery available only for orders under ₹1000.
                      </div>
                    )}
                    {phonePeService.isConfigured() && (
                      <div className="flex items-center space-x-2">
                        <input
                          type="radio"
                          id="phonepe"
                          name="paymentMethod"
                          value="phonepe"
                          checked={deliveryDetails.paymentMethod === 'phonepe'}
                          onChange={(e) => setDeliveryDetails(prev => ({ ...prev, paymentMethod: e.target.value }))}
                              className="w-4 h-4"
                        />
                            <Label htmlFor="phonepe" className="cursor-pointer flex items-center gap-2 text-sm">
                          <Smartphone className="w-4 h-4" />
                          PhonePe (UPI/Cards/Wallets)
                        </Label>
                      </div>
                    )}
                      </div>
                          </div>
                        </div>
                      </div>
                  </div>
                </CardContent>
              </Card>
                  )}
                </div>
            </div>


            {/* Order Summary - Desktop Only */}
            <div className="hidden lg:block space-y-6">
              <Card className="sticky top-20 border border-gray-200 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg">Order Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Desktop Order Items */}
                  <div className="space-y-3">
                    <h3 className="text-base font-semibold text-gray-900">Your Order</h3>
                    {Object.values(cart)
                      .filter((cartItem) => cartItem?.item) // Filter out invalid cart items
                      .map((cartItem) => {
                      const itemName = cartItem.item?.name || cartItem.item?.baseName || '';
                      const isFreeBogoItem = itemName.startsWith('FREE ') && (cartItem.item?.price || 0) === 0;
                      const itemPrice = (cartItem.item?.price || 0) * (cartItem.quantity || 0);
                      const originalItemPrice = (cartItem.item?.price || 0) * (cartItem.quantity || 0); // For now, same as itemPrice (can be enhanced with offer discounts per item)
                      
                      return (
           <div 
                          key={cartItem.item?.id || `cart-item-${Math.random()}`} 
                          className="border-b border-gray-200 pb-4 last:border-0"
                        >
                          <div className="flex items-start gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-gray-900">{itemName}</p>
                                  {cartItem.notes && (
                                    <p className="text-xs text-gray-500 mt-0.5">Note: {cartItem.notes}</p>
                                  )}
                                  {isFreeBogoItem && (
                                    <p className="text-xs text-green-700 mt-0.5">BOGO Offer - Free Item</p>
                                  )}
                                </div>
                                <div className="text-right flex-shrink-0">
                                  {originalItemPrice > itemPrice ? (
                                    <>
                                      <p className="text-sm font-medium text-gray-400 line-through">₹{originalItemPrice.toFixed(2)}</p>
                                      <p className="text-base font-semibold text-gray-900">₹{itemPrice.toFixed(2)}</p>
                                    </>
                                  ) : (
                                    <p className={`text-base font-semibold ${isFreeBogoItem ? 'text-green-600' : 'text-gray-900'}`}>
                                      {isFreeBogoItem ? 'FREE' : `₹${itemPrice.toFixed(2)}`}
                                    </p>
                                  )}
               </div>
                              </div>
                              
                              {/* Quantity Controls */}
                              <div className="flex items-center justify-between mt-3">
                                <div className="flex items-center gap-2">
                   <Button
                     size="sm"
                     variant="outline"
                                    className={`h-8 w-8 p-0 ${isFreeBogoItem ? 'opacity-40 cursor-not-allowed' : ''}`}
                    onClick={
                                      isFreeBogoItem || !cartItem.item?.id
                        ? undefined
                        : () => removeFromCart(cartItem.item.id)
                    }
                    disabled={isFreeBogoItem}
                   >
                                    <Minus className="h-4 w-4" />
                   </Button>
                                  <span className="text-sm font-medium min-w-[24px] text-center">
                     {cartItem.quantity}
                   </span>
                   <Button
                     size="sm"
                     variant="outline"
                                    className={`h-8 w-8 p-0 ${isFreeBogoItem ? 'opacity-40 cursor-not-allowed' : ''}`}
                    onClick={
                      isFreeBogoItem
                        ? undefined
                        : () => addToCart(cartItem.item, 1, cartItem.notes)
                    }
                    disabled={isFreeBogoItem}
                   >
                                    <Plus className="h-4 w-4" />
                   </Button>
                 </div>
               </div>
             </div>
             </div>
           </div>
                      );
                    })}
                    
                    {/* Add More Items Button */}
                    <Button
                      variant="outline"
                      className="w-full border-dashed"
                      onClick={() => {
                        if (cafe?.slug || cafe?.id) {
                          navigate(`/menu/${cafe.slug || cafe.id}`);
                        }
                      }}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add more items
                    </Button>
                  </div>

                  {/* Desktop Bill Summary */}
                  <div className="hidden lg:block border-t pt-4 space-y-2">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>₹{totalAmount}</span>
                    </div>
                    
                    {/* Govt. Taxes — clickable to expand breakdown */}
                    {totalTax > 0 && (
                      <div>
                        <div
                          className="flex justify-between items-center text-black cursor-pointer"
                          onClick={() => setShowTaxBreakdown(!showTaxBreakdown)}
                        >
                          <span className="flex items-center gap-1">
                            Govt. Taxes
                            <svg className={`w-3 h-3 transition-transform ${showTaxBreakdown ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </span>
                          <span>+₹{totalTax.toFixed(2)}</span>
                        </div>
                        {showTaxBreakdown && (
                          <div className="ml-4 mt-1 space-y-1 text-xs text-gray-500">
                            <div className="flex justify-between">
                              <span>CGST @{((cafe as any)?.gst_rate || 5) / 2}%</span>
                              <span>₹{cgst.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>SGST @{((cafe as any)?.gst_rate || 5) / 2}%</span>
                              <span>₹{sgst.toFixed(2)}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    
                    {/* Free Delivery Reward Badge (Desktop) */}
                    {deliveryDetails.orderType === 'delivery' && completedDeliveryCount !== null && (
                      <div className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium ${isFreeDeliveryReward ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-orange-50 text-orange-700 border border-orange-200'}`}>
                        <Gift className="w-3.5 h-3.5 flex-shrink-0" />
                        {isFreeDeliveryReward 
                          ? '🎉 Free delivery on this order! (Every 5th delivery order is free)' 
                          : `${ordersUntilFreeDelivery} more delivery order${ordersUntilFreeDelivery !== 1 ? 's' : ''} until free delivery!`
                        }
                      </div>
                    )}

                    {/* Insider Rewards Progress */}
                    <InsiderRewardsCheckoutBadge isOffCampus={cafe?.location_scope === 'off_campus'} />

                    {/* Loyalty Card Progress (Desktop) */}
                    {deliveryDetails.orderType === 'delivery' && (
                      <LoyaltyCardCheckout cafeId={cafe?.id || null} />
                    )}

                    {deliveryDetails.orderType === 'delivery' && (
                      <div className="flex justify-between items-center text-black">
                        <span>Delivery Charge</span>
                        {isFreeDeliveryReward ? (
                          <span className="text-green-600 font-medium">FREE 🎉</span>
                        ) : (
                          <span>+₹{getDeliveryCharge()}</span>
                        )}
                      </div>
                    )}
                    
                    {/* Removed hardcoded Food Club Discount - discounts should come from cafe_offers table */}

                    {/* Best Promo Display */}
                    {hasActivePromo && (
                      <div className="flex justify-between items-center text-green-600">
                        <span className="font-bold">Best Promo Applied</span>
                        <span className="font-bold">-₹{activePromoDiscount.toFixed(2)}</span>
                      </div>
                    )}

                    {/* Offer Discounts Display */}
                    {offerDiscountAmount > 0 && (
                      <div className="space-y-1">
                        {appliedOffers.map(({ offer, discountAmount: appliedDiscount }, index) => (
                          <div key={offer.id || index} className="flex justify-between items-center text-green-600">
                            <span className="font-bold text-sm">
                              {offer.name || formatOfferDisplay(offer) || 'Offer Discount'}
                            </span>
                            <span className="font-bold">-₹{appliedDiscount.toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Points Used Display */}
                    {pointsUsed > 0 && (
                      <div className="flex justify-between items-center text-purple-600">
                        <span className="font-bold text-sm flex items-center gap-1">
                          <Gift className="w-4 h-4" />
                          Points Redeemed
                        </span>
                        <span className="font-bold">-₹{pointsUsed.toFixed(2)}</span>
                      </div>
                    )}
                    
                    <div className="border-t pt-2">
                      <div className="flex justify-between text-lg font-bold">
                        <span>Total</span>
                        <span>₹{finalAmount.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Estimated Time */}
                  {Object.keys(cart).length > 0 && (
                    <div className="mt-3 p-2.5 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-2">
                      <Clock className="w-4 h-4 text-amber-600 flex-shrink-0" />
                      <span className="text-sm text-amber-800 font-medium">
                        Estimated: {formatETARange(
                          calculateETA({
                            cartItems: Object.values(cart),
                            orderType: deliveryDetails.orderType as 'delivery' | 'takeaway' | 'dine_in' | 'table_order',
                            isOffCampus: isOutsideCafe(),
                            deliveryDistanceKm,
                          }).totalMinutes
                        )}
                      </span>
                    </div>
                  )}

                  {/* Phone Number Notice */}
                  {(() => {
                    const cleanPhone = deliveryDetails.phoneNumber?.replace(/\D/g, '') || '';
                    const isPhoneMissing = !cleanPhone || (cleanPhone.length !== 10 && cleanPhone.length !== 12);
                    return isPhoneMissing ? (
                      <Alert className="mt-4 border-orange-200 bg-orange-50">
                        <AlertCircle className="h-4 w-4 text-orange-600" />
                        <AlertDescription className="font-medium text-orange-800">
                          Please enter your phone number to place the order.
                        </AlertDescription>
                      </Alert>
                    ) : null;
                  })()}

                  {/* Minimum Order Notice */}
                  {!isMinimumOrderMet && (
                <Alert variant="destructive" className="mt-4">
                  <AlertCircle className="h-4 w-4" />
                      <AlertDescription className="font-medium">
                        Minimum order value is ₹{ORDER_CONSTANTS.MINIMUM_ORDER_AMOUNT}. Add ₹{amountNeededForMinimum.toFixed(2)} more to proceed.
                      </AlertDescription>
                </Alert>
              )}

                  {/* Order Confirmation Notice */}
                  {deliveryDetails.orderType === 'delivery' && (
                    <div className="mt-2 p-2 bg-green-50 rounded text-xs text-green-700">
                      <strong>Please double-check your order and address details.</strong>
                    </div>
                  )}
                  
                  {/* Takeaway Notice */}
                  {deliveryDetails.orderType === 'takeaway' && (
                    <div className="mt-2 p-2 bg-blue-50 rounded text-xs text-blue-700">
                      <strong>Takeaway:</strong> No delivery charge for takeaway orders
                    </div>
                  )}
                  
                  {/* Dine In Notice */}
                  {deliveryDetails.orderType === 'dine_in' && (
                    <div className="mt-2 p-2 bg-purple-50 rounded text-xs text-purple-700">
                      <strong>Dine In:</strong> No delivery charge for dine-in orders
                    </div>
                  )}

                  {/* PROCEED TO PAY Button - Desktop Only */}
              <Button 
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handlePlaceOrder();
                }}
                disabled={isLoading || isCheckingCafeStatus || !isMinimumOrderMet || 
                  (deliveryDetails.orderType === 'delivery' && (cafeAcceptDeliveryOrders === false || cafe?.accept_delivery_orders === false)) ||
                  (deliveryDetails.orderType === 'dine_in' && (cafeAcceptTableOrders === false || cafe?.accept_table_orders === false)) ||
                      (deliveryDetails.orderType === 'takeaway' && ((cafeAcceptDeliveryOrders === false && cafeAcceptTableOrders === false) || (cafe?.accept_delivery_orders === false && cafe?.accept_table_orders === false))) ||
                  (cafeAcceptingOrders === false && cafeAcceptDeliveryOrders === null && cafeAcceptTableOrders === null && cafe?.accepting_orders === false) ||
                  (!isGroceryOrder() && !isGrabitOrder() && deliveryDetails.orderType === 'delivery' && !cafeStatus.openFor.delivery) ||
                  (!isGroceryOrder() && !isGrabitOrder() && deliveryDetails.orderType === 'dine_in' && !cafeStatus.openFor.dine_in) ||
                  (!isGroceryOrder() && !isGrabitOrder() && deliveryDetails.orderType === 'takeaway' && !cafeStatus.openFor.takeaway)
                }
                    className="hidden lg:flex w-full bg-green-600 hover:bg-green-700 text-white font-semibold h-11 text-base mt-4"
                size="lg"
                type="button"
              >
                    {(deliveryDetails.orderType === 'delivery' && (cafeAcceptDeliveryOrders === false || cafe?.accept_delivery_orders === false)) ? 'Delivery Orders Not Available' :
                     (deliveryDetails.orderType === 'dine_in' && (cafeAcceptTableOrders === false || cafe?.accept_table_orders === false)) ? 'Table Orders Not Available' :
                     (cafeAcceptingOrders === false && cafeAcceptDeliveryOrders === null && cafeAcceptTableOrders === null && cafe?.accepting_orders === false) ? 'Cafe is Closed - Cannot Place Order' :
                     isCheckingCafeStatus ? 'Checking cafe status...' :
                     isLoading ? 'Placing Order...' :
                     !isMinimumOrderMet ? `Minimum Order ₹${ORDER_CONSTANTS.MINIMUM_ORDER_AMOUNT} Required` :
                     `PROCEED TO PAY - ₹${finalAmount.toFixed(2)}`}
              </Button>

                  {/* Show all errors including accepting_orders errors */}
                  {error && (
                    <Alert variant="destructive" className="mt-4">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}
                </CardContent>
              </Card>
          </div>
        </div>
      </div>
      
      {/* Footer - Desktop only (mobile has bottom nav) */}
      <div className="hidden lg:block">
        <Footer />
      </div>
      </div>

      {/* Mobile Fixed Bottom Payment Bar - Zomato Style */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-50">
        <div className="container mx-auto px-4 py-3">
          {/* Phone Number Warning - Show above payment bar */}
          {(() => {
            const cleanPhone = deliveryDetails.phoneNumber?.replace(/\D/g, '') || '';
            const isPhoneMissing = !cleanPhone || (cleanPhone.length !== 10 && cleanPhone.length !== 12);
            return isPhoneMissing ? (
              <div className="mb-2 p-2 bg-orange-50 border border-orange-200 rounded text-xs text-orange-800 text-center">
                <strong>Phone number required.</strong> Enter your 10-digit number to place order.
              </div>
            ) : null;
          })()}
          {/* Minimum Order Warning - Show above payment bar */}
          {!isMinimumOrderMet && (
            <div className="mb-2 p-2 bg-orange-50 border border-orange-200 rounded text-xs text-orange-800 text-center">
              <strong>Minimum order ₹{ORDER_CONSTANTS.MINIMUM_ORDER_AMOUNT}.</strong> Add ₹{amountNeededForMinimum.toFixed(2)} more.
            </div>
          )}
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="text-xs text-gray-500 uppercase tracking-wide mb-0.5">PAY USING</div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-900">
                  {deliveryDetails.paymentMethod === 'phonepe' ? 'PhonePe' : 
                   deliveryDetails.paymentMethod === 'razorpay' ? 'Razorpay' : 
                   'Cash on Delivery'}
                </span>
                <button
                  onClick={() => setIsPaymentMethodOpen(!isPaymentMethodOpen)}
                  className="text-gray-400"
                >
                  ▼
                </button>
              </div>
              {Object.keys(cart).length > 0 && (
                <div className="text-xs text-amber-700 mt-0.5 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {formatETARange(
                    calculateETA({
                      cartItems: Object.values(cart),
                      orderType: deliveryDetails.orderType as 'delivery' | 'takeaway' | 'dine_in' | 'table_order',
                      isOffCampus: isOutsideCafe(),
                      deliveryDistanceKm,
                    }).totalMinutes
                  )}
                </div>
              )}
            </div>
            <Button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handlePlaceOrder();
              }}
              disabled={isLoading || isCheckingCafeStatus || !isMinimumOrderMet || 
                (deliveryDetails.orderType === 'delivery' && (cafeAcceptDeliveryOrders === false || cafe?.accept_delivery_orders === false)) ||
                (deliveryDetails.orderType === 'dine_in' && (cafeAcceptTableOrders === false || cafe?.accept_table_orders === false)) ||
                (deliveryDetails.orderType === 'takeaway' && ((cafeAcceptDeliveryOrders === false && cafeAcceptTableOrders === false) || (cafe?.accept_delivery_orders === false && cafe?.accept_table_orders === false))) ||
                (cafeAcceptingOrders === false && cafeAcceptDeliveryOrders === null && cafeAcceptTableOrders === null && cafe?.accepting_orders === false) ||
                (!isGroceryOrder() && !isGrabitOrder() && deliveryDetails.orderType === 'delivery' && !cafeStatus.openFor.delivery) ||
                (!isGroceryOrder() && !isGrabitOrder() && deliveryDetails.orderType === 'dine_in' && !cafeStatus.openFor.dine_in) ||
                (!isGroceryOrder() && !isGrabitOrder() && deliveryDetails.orderType === 'takeaway' && !cafeStatus.openFor.takeaway)
              }
              className={`font-semibold h-12 px-6 flex items-center gap-2 ${
                !isMinimumOrderMet || !allRequiredInfoProvided
                  ? 'bg-gray-400 hover:bg-gray-400 cursor-not-allowed'
                  : 'bg-red-600 hover:bg-red-700'
              } text-white`}
              size="lg"
              type="button"
            >
              <div className="text-left">
                <div className="text-xs font-normal opacity-90">TOTAL</div>
                <div className="text-base font-bold">₹{finalAmount.toFixed(2)}</div>
              </div>
              <div className="flex items-center gap-1">
                <span>Place Order</span>
                <span>→</span>
              </div>
            </Button>
          </div>
        </div>
      </div>

      {/* Address Map Modal - Side Panel */}
      {isOutsideCafe() && deliveryDetails.orderType === 'delivery' && (
        <AddressMapModal
          isOpen={showAddressModal}
          onClose={() => setShowAddressModal(false)}
          onSave={handleSaveAddress}
          initialCoords={deliveryDetails.deliveryCoordinates}
          mode={addressModalMode}
        />
      )}
    </div>
  );
};

export default Checkout;
