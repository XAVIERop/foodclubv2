import React, { useState, useEffect, useMemo } from 'react';
import { Search, Filter, Heart, ShoppingCart, MapPin, Clock, Star, Plus, Minus, ChevronDown, ChevronUp, ArrowLeft, Phone, UtensilsCrossed, Info, X, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import PromotionalBanner from '@/components/PromotionalBanner';
import { promotionalBannerService, PromotionalBannerData } from '@/services/promotionalBannerService';
import FloatingMenuButton from '@/components/FloatingMenuButton';
import { useFavorites } from '@/hooks/useFavorites';
import { useAuth } from '@/hooks/useAuth';
import { useCart } from '@/hooks/useCart';
import { supabase } from '@/integrations/supabase/client';
import { useLocation, useNavigate } from 'react-router-dom';
import { getCafeImage } from '@/utils/cafeImageHelper';
import { getProminentOffer, formatOfferDisplay, CafeOffer } from '@/hooks/useCafeOffers';
import { Tag, Percent } from 'lucide-react';
import { calculateCartDiscounts, getCartDiscountAmount } from '@/utils/offerCalculations';
import ItemCustomizationModal from '@/components/ItemCustomizationModal';
import { LoyaltyCardBadge } from '@/components/LoyaltyCard';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { MessageSquare } from 'lucide-react';
import CafeReviewsSection from '@/components/CafeReviewsSection';

interface ModernMenuLayoutProps {
  // Search and filters
  searchQuery: string;
  onSearchChange: (query: string) => void;
  categories: string[];
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  selectedBrand?: string;
  onBrandChange?: (brand: string) => void;
  
  // Menu items
  menuItems: any[];
  onAddToCart: (item: any, selectedPortion?: string) => void;
  onRemoveFromCart: (item: any) => void;
  getCartQuantity: (itemId: string) => number;
  
  // Cart
  cart: any;
  getTotalAmount: () => number;
  getCartItemCount: () => number;
  onCheckout: () => void;
  
  // Cafe info
  cafe: any;
  
  // Category order
  categoryOrders?: Map<string, number>;
  
  // Offers
  offers?: any[];
  isTableOrder?: boolean; // Whether this is a table order (affects offer filtering)
  
  // Pizza crust options (for New York Pizzeria)
  pizzaCrustOptions?: any[];
  
  // Favorites
  onToggleFavorite?: (itemId: string) => void;
  isFavorite?: (itemId: string) => boolean;
  
  // Modal/Popup state
  hideFloatingMenu?: boolean;
}

const ModernMenuLayout: React.FC<ModernMenuLayoutProps> = ({
  searchQuery,
  onSearchChange,
  categories,
  selectedCategory,
  onCategoryChange,
  selectedBrand = 'all',
  onBrandChange,
  menuItems,
  onAddToCart,
  onRemoveFromCart,
  getCartQuantity,
  cart,
  getTotalAmount,
  getCartItemCount,
  onCheckout,
  cafe,
  categoryOrders,
  offers = [],
  isTableOrder = false,
  pizzaCrustOptions = [],
  onToggleFavorite,
  isFavorite,
  hideFloatingMenu = false
}) => {
  // Add navigation hook
  const navigate = useNavigate();
  // Add favorites functionality
  const { toggleFavorite, isFavorite: isCafeFavorite } = useFavorites();
  const { profile } = useAuth(); // Get user profile for banner filtering
  
  const trackCafeCall = () => {
    if (!cafe?.id) return;
    supabase.from('cafe_call_logs').insert({
      cafe_id: cafe.id,
      user_id: profile?.id || null,
    }).then(() => {});
  };

  const handleFavoriteToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (cafe?.id) {
      toggleFavorite(cafe.id);
    }
  };

  // Temporary compatibility shim: if any legacy JSX still references
  // handleAddPastaClick, route it to the standard onAddToCart handler.
  const handleAddPastaClick = (item: any, selectedPortion?: string) => {
    onAddToCart(item, selectedPortion);
  };
  
  // showCart state removed - using floating cart on mobile instead
  const [promotionalBanners, setPromotionalBanners] = useState<PromotionalBannerData[]>([]);
  const [reviewsDialogOpen, setReviewsDialogOpen] = useState(false);

  // Helper function to format category name for display
  const formatCategoryName = (category: string): string => {
    if (category === 'all') return 'All';
    if (category === 'veg') return 'Veg';
    if (category === 'non-veg') return 'Non Veg';
    return category;
  };

  // Calculate category counts for floating menu
  const getCategoryCounts = () => {
    const counts: { name: string; count: number }[] = [];
    
    // All items count
    counts.push({ name: 'all', count: menuItems.length });
    
    // Only show Veg/Non Veg when menu has a mix of both types
    const vegCount = menuItems.filter(item => item.is_vegetarian === true).length;
    const nonVegCount = menuItems.filter(item => item.is_vegetarian === false).length;
    if (vegCount > 0 && nonVegCount > 0) {
      counts.push({ name: 'veg', count: vegCount });
      counts.push({ name: 'non-veg', count: nonVegCount });
    }
    
    // Menu categories count
    const categoryMap = new Map<string, number>();
    menuItems.forEach(item => {
      const category = item.category;
      categoryMap.set(category, (categoryMap.get(category) || 0) + 1);
    });
    
    categoryMap.forEach((count, category) => {
      counts.push({ name: category, count });
    });
    
    return counts;
  };

  // Auto-show cart logic removed - using floating cart on mobile instead

  // Load promotional banners
  useEffect(() => {
    const loadBanners = async () => {
      try {
        console.log('Loading promotional banners for cafe:', cafe?.id);
        
        // Try to load from database first, filtered by user's email domain
        const userEmail = profile?.email || null;
        const banners = await promotionalBannerService.getActiveBanners(cafe?.id, userEmail);
        console.log('Database banners:', banners);
        
        if (banners.length > 0) {
          setPromotionalBanners(banners);
        } else {
          // Fallback to default banners for demo
          const defaultBanners = promotionalBannerService.getDefaultBanners();
          console.log('Using default banners:', defaultBanners);
          setPromotionalBanners(defaultBanners);
        }
      } catch (error) {
        console.error('Error loading promotional banners:', error);
        // Fallback to default banners
        const defaultBanners = promotionalBannerService.getDefaultBanners();
        console.log('Error fallback - using default banners:', defaultBanners);
        setPromotionalBanners(defaultBanners);
      }
    };

    loadBanners();
  }, [cafe?.id, profile?.email]);

  // Get cafe image for header background
  const getCafeHeaderImage = () => {
    return getCafeImage(cafe);
  };

  const [imageError, setImageError] = useState(false);
  const [imageSrc, setImageSrc] = useState(() => getCafeHeaderImage());

  // Update image source when cafe changes
  useEffect(() => {
    const newImageSrc = getCafeHeaderImage();
    setImageSrc(newImageSrc);
    setImageError(false);
  }, [cafe?.image_url, cafe?.name]);

  const handleImageError = () => {
    if (!imageError) {
      console.warn('⚠️ Image failed to load:', imageSrc);
      setImageError(true);
      // Fallback to menu_hero.png if image fails
      setImageSrc('/menu_hero.png');
    }
  };

  // Calculate delivery time and fees (using placeholders if not available)
  const deliveryTime = cafe?.delivery_time || "15' - 30'";
  const minOrder = cafe?.min_order || "₹50";
  const deliveryFee = cafe?.delivery_fee || "₹10";
  const cuisineType = cafe?.type || cafe?.cuisine_type || "Multi-cuisine";

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50">
      {/* Cafe Closed Banner */}
      {cafe?.accepting_orders === false && (
        <div className="bg-red-50 border-b-2 border-red-300 px-4 py-3 relative z-20">
          <div className="flex items-center gap-3 text-center justify-center">
            <div className="w-5 h-5 rounded-full bg-red-500 flex-shrink-0 flex items-center justify-center">
              <span className="text-white text-xs font-bold">!</span>
            </div>
            <p className="text-sm font-semibold text-red-800">
              This cafe is currently not accepting orders. Browse the menu but items cannot be added to cart.
            </p>
          </div>
        </div>
      )}

      {/* Banna's Chowki Tuesday Non-Veg Unavailable Banner */}
      {(() => {
        const isTuesday = new Date().getDay() === 2; // 0 = Sunday, 2 = Tuesday
        const isBannasChowki = cafe?.name?.toLowerCase().includes('banna');
        const tuesdayNonVegDisabled = (cafe as any)?.tuesday_nonveg_disabled || false;
        return isTuesday && isBannasChowki && tuesdayNonVegDisabled ? (
          <div className="bg-orange-50 border-b-2 border-orange-300 px-4 py-3 relative z-20">
            <div className="flex items-center gap-3 text-center justify-center">
              <div className="w-5 h-5 rounded-full bg-orange-500 flex-shrink-0 flex items-center justify-center">
                <span className="text-white text-xs font-bold">!</span>
              </div>
              <p className="text-sm font-semibold text-orange-800">
                Non Veg Not Available - Only for Tuesdays
              </p>
            </div>
          </div>
        ) : null;
      })()}

      {/* Dev Sweets Ordering Notice Banner */}
      {cafe?.name && (cafe.name.toLowerCase().includes('dev') && cafe.name.toLowerCase().includes('sweet')) && (
        <div className="bg-blue-50 border-b-2 border-blue-200 px-4 py-3 relative z-20">
          <div className="flex items-center gap-3 text-center justify-center">
            <Phone className="w-5 h-5 text-blue-600 flex-shrink-0" />
            <p className="text-sm font-semibold text-blue-800">
              Cafe accepting orders on call only. Please call to place your order.
            </p>
          </div>
        </div>
      )}

      {/* Mobile View: Cafe Image - Full screen width, outside container */}
      <div className="lg:hidden">
        {cafe?.show_image !== false && (
          <div className="relative w-full h-64 overflow-hidden bg-gradient-to-br from-yellow-400 via-orange-400 to-orange-500 rounded-b-3xl">
        <img
          src={imageSrc}
          alt={cafe?.name || 'Cafe'}
              className="w-full h-full object-cover rounded-b-3xl"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            if (target && !target.src.includes('placeholder')) {
              target.src = '/placeholder.svg';
              target.onerror = null;
            }
          }}
            />
            {/* Dark gradient overlay at bottom for text readability */}
            <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black/70 via-black/50 to-transparent rounded-b-3xl" />
            
            {/* Back Arrow Button - Top Left */}
            <div className="absolute top-4 left-4 z-10">
            <button 
                className="bg-white rounded-full p-2 shadow-lg hover:bg-gray-100 transition-colors"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  navigate(-1);
                }}
              >
                <ArrowLeft className="w-5 h-5 text-gray-700" />
            </button>
            </div>
            {/* Favorite Icon - Top Right */}
            <div className="absolute top-4 right-4 z-10">
            <button 
                className="bg-white rounded-full p-2 shadow-lg hover:bg-gray-100 transition-colors"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (cafe?.id) {
                    toggleFavorite(cafe.id);
                  }
                }}
              >
                <Heart 
                  className={`w-5 h-5 transition-colors ${
                    cafe?.id && isCafeFavorite(cafe.id)
                      ? 'text-red-500 fill-red-500' 
                      : 'text-gray-700'
                  }`} 
                />
            </button>
          </div>
          
            {/* Cafe Name and Contact Info - Overlaid at bottom of image */}
            <div className="absolute bottom-0 left-0 right-0 z-10 px-4 pb-4">
              {/* Cafe Name */}
              {cafe?.show_name !== false && (
                <h1 className="text-2xl font-bold text-white drop-shadow-lg mb-3">
              {cafe?.name}
            </h1>
              )}
              
              {/* Bottom Row: Left (Phone/Location) and Right (Ratings) */}
              <div className="flex items-start justify-between gap-4">
                {/* Left Side: Phone Number and Location */}
                <div className="flex-1 min-w-0">
                  {/* Phone Number - Clickable text */}
                  {cafe?.show_phone !== false && cafe?.phone && (
                    <button
                      onClick={() => { trackCafeCall(); window.location.href = `tel:${cafe.phone}`; }}
                      className="flex items-center gap-2 text-white text-sm font-medium mb-2 hover:underline drop-shadow-lg w-full"
                    >
                      <Phone className="w-4 h-4 flex-shrink-0" />
                      <span className="text-left truncate">{cafe.phone}</span>
                    </button>
                  )}
                  
                  {/* Address - Clickable text */}
                  {cafe?.show_location !== false && (cafe?.location || cafe?.google_maps_link) && (
                <button 
                      onClick={() => {
                        // Use Google Maps link if available, otherwise create search URL
                        if (cafe.google_maps_link) {
                          window.open(cafe.google_maps_link, '_blank');
                        } else if (cafe.location) {
                          const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cafe.location)}`;
                          window.open(mapsUrl, '_blank');
                        }
                      }}
                      className="flex items-center gap-2 text-white text-sm font-medium hover:underline drop-shadow-lg w-full"
                    >
                      <MapPin className="w-4 h-4 flex-shrink-0" />
                      <span className="text-left line-clamp-2">{cafe.location || 'View Location'}</span>
                </button>
              )}

                  {/* Menu Card - Clickable text */}
                  {cafe?.menu_card_url && (
                    <button
                      onClick={() => window.open(cafe.menu_card_url, '_blank')}
                      className="flex items-center gap-2 text-white text-sm font-medium hover:underline drop-shadow-lg w-full mt-1"
                    >
                      <FileText className="w-4 h-4 flex-shrink-0" />
                      <span className="text-left">View Menu Card</span>
                    </button>
                  )}
            </div>
                
                {/* Right Side: Ratings - Always visible on mobile */}
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {cafe?.show_rating !== false && cafe?.average_rating != null && cafe.average_rating > 0 && cafe.total_ratings != null && cafe.total_ratings > 0 ? (
                    <>
                      <Star className="w-4 h-4 text-yellow-400 fill-yellow-400 drop-shadow-lg" />
                      <div className="flex flex-col items-end">
                        <span className="text-white text-sm font-bold drop-shadow-lg leading-tight">
                          {cafe.average_rating.toFixed(1)}
                        </span>
                        <span className="text-white text-xs drop-shadow-lg leading-tight">
                          ({cafe.total_ratings})
                        </span>
          </div>
                    </>
                  ) : (
                    <div className="flex flex-col items-end">
                      <span className="text-white text-xs drop-shadow-lg leading-tight opacity-75">
                        {cafe?.show_rating === false ? '—' : 'No ratings'}
                      </span>
        </div>
                  )}
      </div>
            </div>
          </div>
        </div>
      )}
      </div>

      {/* Two-Column Layout: Left (70%) = Cafe Details + Categories + Menu, Right (30%) = Cart */}
      <div className="container mx-auto px-4 py-6 pt-4 lg:pt-20">
        <div className="flex gap-6">
          {/* Left Column - Full width on mobile, 70% on desktop */}
          <div className="w-full lg:w-[70%] flex flex-col gap-6">
            {/* Mobile View: Cafe Info Section - Full width, no card */}
            <div className="lg:hidden">
              {/* Cafe Image, Name, and Buttons removed from here - moved above container for full screen width */}
              
              {/* Description - Hidden on mobile, only visible on desktop when enabled */}
              {cafe?.show_description !== false && cafe?.description && (
                <div className="hidden lg:block text-sm text-gray-700 mb-3">
                  <p>{cafe.description}</p>
              </div>
              )}

              {/* Service Details - Cuisine Type - Hidden on mobile, only visible on desktop when enabled */}
              {cafe?.show_cuisine_type !== false && cuisineType && (
                <div className="hidden lg:block text-sm text-gray-700">
                  <span>{cuisineType}</span>
            </div>
              )}
          </div>

            {/* Desktop View: Cafe Details Card - Full width of left column (70% of screen) */}
            <Card className="hidden lg:block overflow-hidden">
              {/* Cafe Image - Check visibility */}
              {cafe?.show_image !== false && (
                <div className="relative h-64 md:h-80 overflow-hidden bg-gradient-to-br from-yellow-400 via-orange-400 to-orange-500">
                  <img
                    src={imageSrc}
                    alt={cafe?.name || 'Cafe'}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      if (target && !target.src.includes('placeholder')) {
                        target.src = '/placeholder.svg';
                        target.onerror = null;
                      }
                    }}
                  />
                  {/* Favorite Icon - Top Right */}
                  <div className="absolute top-4 right-4 z-10">
                    <button 
                      className="bg-white rounded-full p-2 shadow-lg hover:bg-gray-100 transition-colors"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (cafe?.id) {
                          toggleFavorite(cafe.id);
                        }
                      }}
                    >
                      <Heart 
                        className={`w-5 h-5 transition-colors ${
                          cafe?.id && isCafeFavorite(cafe.id)
                            ? 'text-red-500 fill-red-500' 
                            : 'text-gray-700'
                        }`} 
                      />
                    </button>
          </div>
        </div>
              )}
              <CardContent className="p-4 md:p-6">
                <div className="flex items-start gap-3">
                  {/* Restaurant Name and Details */}
                  <div className="flex-1 min-w-0">
                    {/* Cafe Name - Check visibility */}
                    {cafe?.show_name !== false && (
                      <h1 className="text-xl md:text-2xl lg:text-3xl font-bold text-gray-900 mb-1 leading-tight">
                        {cafe?.name}
                      </h1>
                    )}
                    
                    {/* Rating with Call and Location Buttons */}
                    <div className="flex items-center gap-3 mt-1">
                      {/* Rating - Check visibility - Only show if rating > 0 AND total_ratings > 0 */}
                      {cafe?.show_rating !== false && cafe?.average_rating != null && cafe.average_rating > 0 && cafe.total_ratings != null && cafe.total_ratings > 0 && (
                        <div className="flex items-center gap-1">
                          <Star className="w-4 h-4 md:w-5 md:h-5 text-green-500 fill-green-500" />
                          <span className="text-sm md:text-base font-semibold text-gray-900">
                            {cafe.average_rating.toFixed(1)}
                          </span>
                          <span className="text-xs md:text-sm text-gray-600 ml-0.5">
                            ({cafe.total_ratings})
                          </span>
                        </div>
                      )}
                      
                      {/* Call Button - Check visibility */}
                      {cafe?.show_phone !== false && cafe?.phone && (
            <Button
                          variant="outline"
              size="sm"
                          className="h-8 px-3 text-xs md:text-sm border-gray-300 hover:bg-gray-50"
                          onClick={() => { trackCafeCall(); window.location.href = `tel:${cafe.phone}`; }}
            >
                          <Phone className="w-3 h-3 md:w-4 md:h-4 mr-1.5" />
                          Call
            </Button>
                      )}
                      
                      {/* Location Button - Check visibility */}
                      {cafe?.show_location !== false && (cafe?.location || cafe?.google_maps_link) && (
                  <Button
                          variant="outline"
                    size="sm"
                          className="h-8 px-3 text-xs md:text-sm border-gray-300 hover:bg-gray-50"
                          onClick={() => {
                            // Use Google Maps link if available, otherwise create search URL
                            if (cafe.google_maps_link) {
                              window.open(cafe.google_maps_link, '_blank');
                            } else if (cafe.location) {
                              const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cafe.location)}`;
                              window.open(mapsUrl, '_blank');
                            }
                          }}
                        >
                          <MapPin className="w-3 h-3 md:w-4 md:h-4 mr-1.5" />
                          Location
                  </Button>
                      )}

                      {/* Menu Card Button */}
                      {cafe?.menu_card_url && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 px-3 text-xs md:text-sm border-gray-300 hover:bg-gray-50"
                          onClick={() => window.open(cafe.menu_card_url, '_blank')}
                        >
                          <FileText className="w-3 h-3 md:w-4 md:h-4 mr-1.5" />
                          Menu Card
                        </Button>
                      )}
              </div>
                    
                    {/* Description - Check visibility */}
                    {cafe?.show_description !== false && cafe?.description && (
                      <div className="text-sm text-gray-700 mt-2">
                        <p>{cafe.description}</p>
            </div>
          )}

                    {/* Service Details - Cuisine Type - Check visibility */}
                    {cafe?.show_cuisine_type !== false && cuisineType && (
                      <div className="text-xs md:text-sm text-gray-700 mt-2">
                        <span>{cuisineType}</span>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Compact Review Summary Bar */}
            {cafe && (
              <button
                onClick={() => setReviewsDialogOpen(true)}
                className="w-full flex items-center gap-3 px-4 py-3 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors text-left"
              >
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                  <span className="text-base font-bold text-gray-900">
                    {cafe.average_rating && cafe.average_rating > 0 ? cafe.average_rating.toFixed(1) : '—'}
                  </span>
                </div>
                <span className="text-sm text-gray-500">
                  {cafe.total_ratings && cafe.total_ratings > 0
                    ? `${cafe.total_ratings} rating${cafe.total_ratings !== 1 ? 's' : ''}`
                    : 'No reviews yet'}
                </span>
                <span className="ml-auto text-sm font-medium text-orange-500 flex items-center gap-1 flex-shrink-0">
                  <MessageSquare className="w-4 h-4" />
                  {cafe.total_ratings && cafe.total_ratings > 0 ? 'See reviews' : 'Write a review'}
                </span>
              </button>
            )}

            {/* Active Offers Section */}
            {offers && offers.length > 0 && (
              <div className="flex items-center gap-3 overflow-x-auto py-2 scrollbar-hide">
                {offers.map((offer: any) => {
                  const offerText = formatOfferDisplay(offer);
                  const isBOGO = offer.offer_type === 'bogo';
                  return (
                    <div
                      key={offer.id}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-full border border-gray-200 bg-white whitespace-nowrap flex-shrink-0"
                    >
                      <Tag className="h-3.5 w-3.5 text-orange-500" />
                      <span className="text-sm font-semibold text-gray-800">
                        {offerText}
                      </span>
                      {offer.description && (
                        <span className="text-xs text-gray-400">
                          | {offer.description.length > 30 ? offer.description.slice(0, 30) + '...' : offer.description}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Loyalty Card Badge */}
            <LoyaltyCardBadge cafeId={cafe?.id || null} />

            {/* Row 2: Categories (20% of screen) + Menu Items (50% of screen) */}
            <div className="flex gap-6">
              {/* Categories Sidebar - 20% of total screen width */}
              <div className="hidden lg:block w-[28.57%] flex-shrink-0">
                <div className="sticky top-16 max-h-[calc(100vh-5rem)] overflow-y-auto space-y-1 pr-2">
            {categories.map((category) => (
                    <button
                key={category}
                onClick={() => onCategoryChange(category)}
                className={cn(
                        "w-full text-left px-4 py-2 rounded-lg text-sm font-medium transition-colors",
                  selectedCategory === category
                          ? "bg-orange-100 text-orange-700 border-l-4 border-orange-500"
                          : "text-gray-700 hover:bg-gray-100"
                )}
              >
                      {formatCategoryName(category)}
                    </button>
            ))}
          </div>
        </div>

              {/* Main Content Area - Menu Items - 50% of total screen width */}
              <div className="flex-1 min-w-0">
            {/* Promotional Banner - HIDDEN FOR NOW */}
            {false && promotionalBanners.length > 0 && (
              <PromotionalBanner 
                banners={promotionalBanners}
                onDismiss={(bannerId) => {
                  setPromotionalBanners(prev => 
                    prev.filter(banner => banner.id !== bannerId)
                  );
                }}
              />
            )}
            
            {/* Debug: Show banner count - HIDDEN */}
            {false && process.env.NODE_ENV === 'development' && (
              <div className="mb-4 p-2 bg-blue-100 text-blue-800 text-sm rounded">
                Debug: {promotionalBanners.length} promotional banners loaded
              </div>
            )}

            {/* Search Bar for Menu Items */}
            <div className="mb-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <Input
                  type="text"
                  placeholder="Search items, categories..."
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="pl-10 pr-4 py-3 w-full border-gray-300 focus:border-orange-500 focus:ring-orange-500 rounded-lg"
                />
                {searchQuery && (
                  <button
                    onClick={() => onSearchChange('')}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>
              {searchQuery && (() => {
                const query = searchQuery.toLowerCase();
                const filteredCount = menuItems.filter(item => {
                  const name = (item.baseName || item.name || '').toLowerCase();
                  const description = (item.description || '').toLowerCase();
                  const category = (item.category || '').toLowerCase();
                  return name.includes(query) || description.includes(query) || category.includes(query);
                }).length;
                return (
                  <p className="mt-2 text-sm text-gray-600">
                    {filteredCount} result{filteredCount !== 1 ? 's' : ''} found
                  </p>
                );
              })()}
            </div>

            {/* Menu Items - Grouped by Category */}
            <MenuCategorySections
              menuItems={menuItems}
              searchQuery={searchQuery}
              onAddToCart={onAddToCart}
              onRemoveFromCart={onRemoveFromCart}
              getCartQuantity={getCartQuantity}
              onToggleFavorite={onToggleFavorite}
              isFavorite={isFavorite}
              selectedCategory={selectedCategory}
              cafe={cafe}
              categoryOrders={categoryOrders}
              offers={offers}
              pizzaCrustOptions={pizzaCrustOptions}
            />
              </div>
            </div>
          </div>

          {/* Floating Cart Panel - Hidden on mobile, shown on desktop, hidden for Dev Sweets */}
          {cafe?.name && !(cafe.name.toLowerCase().includes('dev') && cafe.name.toLowerCase().includes('sweet')) && (
            <div className="hidden lg:block w-[30%] flex-shrink-0 flex flex-col">
              <ModernCartPanel
                cart={cart}
                getTotalAmount={getTotalAmount}
                getCartItemCount={getCartItemCount}
                onCheckout={onCheckout}
                onRemoveFromCart={onRemoveFromCart}
                cafe={cafe}
                offers={offers}
                isTableOrder={isTableOrder}
                menuItems={menuItems}
              />
            </div>
          )}
        </div>
      </div>

      {/* Mobile Cart Button - Removed, replaced with floating cart in App.tsx */}

      {/* Floating Menu Button - Hidden for Dev Sweets and when modal is open */}
      {cafe?.name && !(cafe.name.toLowerCase().includes('dev') && cafe.name.toLowerCase().includes('sweet')) && !hideFloatingMenu && (
        <FloatingMenuButton
          categories={getCategoryCounts()}
          selectedCategory={selectedCategory}
          onCategorySelect={onCategoryChange}
          totalItems={menuItems.length}
        />
      )}

      {/* Bottom Spacing for Mobile Navigation - Extra padding to clear bottom nav bar */}
      <div className="h-32 pb-20 pb-safe lg:hidden" />

      {/* Reviews Dialog */}
      {cafe && (
        <Dialog open={reviewsDialogOpen} onOpenChange={setReviewsDialogOpen}>
          <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto p-0">
            <CafeReviewsSection
              cafeId={cafe.id}
              cafeName={cafe.name}
              averageRating={cafe.average_rating}
              totalRatings={cafe.total_ratings}
            />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

// Utility function to check if an item is covered by an offer
const isItemCoveredByOffer = (item: any, offer: any): boolean => {
  if (!offer || !item) return false;

  // Check offer type
  switch (offer.applicable_to_type) {
    case 'item':
      // Check if item ID is in the applicable_to_ids array
      if (offer.applicable_to_ids && Array.isArray(offer.applicable_to_ids)) {
        // For grouped items, check all portion IDs
        if (item.portions && Array.isArray(item.portions)) {
          return item.portions.some((portion: any) => 
            offer.applicable_to_ids.includes(portion.id)
          );
        }
        // For regular items, check item ID
        return offer.applicable_to_ids.includes(item.id);
      }
      return false;

    case 'category':
      // Check if item category is in the applicable_to_categories array
      if (offer.applicable_to_categories && Array.isArray(offer.applicable_to_categories)) {
        return offer.applicable_to_categories.includes(item.category);
      }
      return false;

    case 'all':
      // Offer applies to all items
      return true;

    case 'min_order':
      // Min order offers apply at checkout, not to individual items
      return false;

    default:
      return false;
  }
};

// Get applicable offers for an item
const getApplicableOffersForItem = (item: any, offers: any[]): any[] => {
  if (!offers || offers.length === 0 || !item) return [];
  return offers.filter(offer => isItemCoveredByOffer(item, offer));
};

// Menu Category Sections Component (Swiggy-style)
const MenuCategorySections: React.FC<{
  menuItems: any[];
  searchQuery?: string;
  onAddToCart: (item: any, selectedPortion?: string) => void;
  onRemoveFromCart: (item: any) => void;
  getCartQuantity: (itemId: string) => number;
  onToggleFavorite?: (itemId: string) => void;
  isFavorite?: (itemId: string) => boolean;
  selectedCategory: string;
  cafe?: any;
  categoryOrders?: Map<string, number>;
  offers?: any[];
  pizzaCrustOptions?: any[];
}> = ({ menuItems, searchQuery = '', onAddToCart, onRemoveFromCart, getCartQuantity, onToggleFavorite, isFavorite, selectedCategory, cafe, categoryOrders, offers = [], pizzaCrustOptions = [] }) => {
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  // Filter menu items based on search query
  const filteredMenuItems = useMemo(() => {
    if (!searchQuery || searchQuery.trim() === '') {
      return menuItems;
    }
    
    const query = searchQuery.toLowerCase();
    return menuItems.filter(item => {
      const name = (item.baseName || item.name || '').toLowerCase();
      const description = (item.description || '').toLowerCase();
      const category = (item.category || '').toLowerCase();
      
      return name.includes(query) || 
             description.includes(query) || 
             category.includes(query);
    });
  }, [menuItems, searchQuery]);

  // Group menu items by category
  const groupedItems = filteredMenuItems.reduce((acc, item) => {
    const category = item.category;
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(item);
    return acc;
  }, {} as Record<string, any[]>);

  // Sort items within each category by display_order, then alphabetically by baseName
  Object.keys(groupedItems).forEach(category => {
    groupedItems[category].sort((a, b) => {
      // First sort by display_order (if available)
      const orderA = a.display_order ?? 9999;
      const orderB = b.display_order ?? 9999;
      if (orderA !== orderB) {
        return orderA - orderB;
      }
      // Fallback to alphabetical by baseName
      const nameA = (a.baseName || a.name || '').toLowerCase();
      const nameB = (b.baseName || b.name || '').toLowerCase();
      return nameA.localeCompare(nameB);
    });
  });

  // Sort categories by order from menu_categories table, then alphabetically
  const sortedCategories = Object.entries(groupedItems).sort(([a], [b]) => {
    if (categoryOrders) {
      const orderA = categoryOrders.get(a) ?? 9999;
      const orderB = categoryOrders.get(b) ?? 9999;
      if (orderA !== orderB) {
        return orderA - orderB;
      }
    }
    // Fallback to alphabetical
    return a.localeCompare(b);
  });

  // Auto-expand the first category on initial load
  useEffect(() => {
    if (sortedCategories.length > 0 && expandedCategories.size === 0) {
      const firstCategory = sortedCategories[0][0];
      setExpandedCategories(new Set([firstCategory]));
    }
  }, [sortedCategories.length]);

  // Toggle category expansion
  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(category)) {
        newSet.delete(category);
      } else {
        newSet.add(category);
      }
      return newSet;
    });
  };

  // Scroll to category section
  const scrollToCategory = (category: string) => {
    const categoryElement = document.querySelector(`[data-category="${category}"]`);
    if (categoryElement) {
      categoryElement.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'start' // This ensures it scrolls to the TOP of the category section
      });
    }
  };

  // Auto-expand and scroll to category when selected
  useEffect(() => {
    if (selectedCategory && selectedCategory !== 'all' && selectedCategory !== 'veg' && selectedCategory !== 'non-veg') {
      // Expand the category if it's not already expanded
      setExpandedCategories(prev => {
        if (!prev.has(selectedCategory)) {
          const newSet = new Set(prev);
          newSet.add(selectedCategory);
          return newSet;
        }
        return prev;
      });
      
      // Scroll to the category section
      setTimeout(() => {
        scrollToCategory(selectedCategory);
      }, 100); // Small delay to ensure the category is expanded first
    }
  }, [selectedCategory]);

  return (
    <div className="space-y-4">
      {sortedCategories.map(([category, items]) => {
        const isExpanded = expandedCategories.has(category);
        const itemCount = (items as any[]).length;

        return (
          <div key={category} data-category={category} className="bg-white rounded-lg border border-orange-100 shadow-sm">
            {/* Category Header */}
            <button
              onClick={() => toggleCategory(category)}
              className="w-full flex items-center justify-between p-4 hover:bg-orange-50 transition-colors duration-200 rounded-t-lg"
            >
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-semibold text-gray-900">
                  {category}
                </h3>
                <Badge className="bg-orange-100 text-orange-700 text-xs px-2 py-1">
                  {itemCount}
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500">
                  {isExpanded ? 'Hide' : 'Show'}
                </span>
                {isExpanded ? (
                  <ChevronUp className="w-5 h-5 text-gray-400" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-gray-400" />
                )}
              </div>
            </button>

            {/* Category Items */}
            {isExpanded && (
              <div className="border-t border-orange-100 p-4">
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {(items as any[]).map((item, index) => (
                    <ModernFoodCard
                      key={item.baseName || item.id || index}
                      item={item}
                      onAddToCart={onAddToCart}
                      onRemoveFromCart={onRemoveFromCart}
                      getCartQuantity={getCartQuantity}
                      onToggleFavorite={onToggleFavorite}
                      isFavorite={isFavorite}
                      cafe={cafe}
                      offers={offers}
                      pizzaCrustOptions={pizzaCrustOptions}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

// Modern Food Card Component with Size Selector
const ModernFoodCard: React.FC<{
  item: any;
  onAddToCart: (item: any, selectedPortion?: string) => void;
  onRemoveFromCart: (item: any) => void;
  getCartQuantity: (itemId: string) => number;
  onToggleFavorite?: (itemId: string) => void;
  isFavorite?: (itemId: string) => boolean;
  cafe?: any;
  offers?: any[];
  pizzaCrustOptions?: any[];
}> = ({ item, onAddToCart, onRemoveFromCart, getCartQuantity, onToggleFavorite, isFavorite, cafe, offers = [], pizzaCrustOptions = [] }) => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { addToCart: addToCartContext } = useCart();
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [isCustomizationModalOpen, setIsCustomizationModalOpen] = useState(false);
  
  // Check if we're on a table order page (where sign-in is not required)
  const isTableOrderPage = location.pathname.includes('/table-order');
  const shouldShowSignInPrompt = !user && !isTableOrderPage;
  
  // Check if this is a pizza item from New York Pizzeria
  const isNewYorkPizzeria = cafe?.name?.toLowerCase().includes('new york pizzeria') || 
                            cafe?.name?.toLowerCase().includes('newyork pizzeria');
  const isPizzaItem = item.category?.toLowerCase().includes('pizza') || 
                      item.baseName?.toLowerCase().includes('pizza');
  const shouldShowCrustSelector = isNewYorkPizzeria && isPizzaItem && pizzaCrustOptions.length > 0;

  // Check if this is a Shake Stories combo item needing customization
  const isShakeStories = cafe?.name?.toLowerCase().includes('shake stories');
  const itemNameLower = item.baseName?.toLowerCase() || '';
  const isChaapCombo = itemNameLower.includes('chaap combo') || itemNameLower.includes('chaap party');
  const isPastaMealCombo = itemNameLower.includes('pasta meal');
  const isSnackShakeCombo = itemNameLower.includes('snack') && itemNameLower.includes('shake');
  const shouldShowShakeStoriesModal = isShakeStories && (isChaapCombo || isPastaMealCombo || isSnackShakeCombo);

  // Check if this is a House of Tikka's item needing sauce selection
  const isHouseOfTikkas = cafe?.name?.toLowerCase().includes('house of tikka');
  const isArrabiataPasta = itemNameLower.includes('pasta arrabiata') || (itemNameLower.includes('arrabiata') && itemNameLower.includes('red/white'));
  const isChilliPaneerCombo = itemNameLower.includes('chilli paneer combo');
  const isCholeyChawalCombo = itemNameLower.includes('choley chawal combo');
  const isPaneerButterCombo = isHouseOfTikkas && itemNameLower.includes('paneer butter masala combo');
  const isVegManchurianCombo = itemNameLower.includes('veg manchurian combo');
  const isNoodleRiceChoice = isHouseOfTikkas && itemNameLower.includes('noodle/rice');
  const isDryGravyChoice = isHouseOfTikkas && itemNameLower.includes('dry/gravy');
  const isTandooriParantha = isHouseOfTikkas && itemNameLower.includes('tandoori parantha');
  const shouldShowTikkasModal = isHouseOfTikkas && (isArrabiataPasta || isChilliPaneerCombo || isCholeyChawalCombo || isPaneerButterCombo || isVegManchurianCombo || isNoodleRiceChoice || isDryGravyChoice || isTandooriParantha);

  // Whether to force open modal on add
  const shouldOpenModalOnAdd = shouldShowCrustSelector || shouldShowShakeStoriesModal || shouldShowTikkasModal;

  // Dedupe portions by size name (e.g., multiple "Half" variants) keeping the cheapest
  const uniquePortions = useMemo(() => {
    if (!item.portions || item.portions.length === 0) return [] as any[];
    const map = new Map<string, any>();
    for (const p of item.portions) {
      const key = (p.name || '').toLowerCase().trim();
      const existing = map.get(key);
      if (!existing) {
        map.set(key, p);
      } else {
        // Keep the cheaper available option for the same size name
        const pick = (() => {
          if (existing.out_of_stock && !p.out_of_stock) return p;
          if (!existing.out_of_stock && p.out_of_stock) return existing;
          return (p.price ?? Number.MAX_SAFE_INTEGER) < (existing.price ?? Number.MAX_SAFE_INTEGER)
            ? p
            : existing;
        })();
        map.set(key, pick);
      }
    }
    return Array.from(map.values());
  }, [item.portions]);
  
  // Initialize selected size to the first available (in-stock) portion, or first portion if all are out of stock
  useEffect(() => {
    if (uniquePortions.length > 0 && !selectedSize) {
      // Try to find first in-stock portion
      const inStockPortion = uniquePortions.find((p: any) => p.out_of_stock !== true);
      // If no in-stock portion, use first available (might be out of stock)
      const defaultPortion = inStockPortion || uniquePortions[0];
      if (defaultPortion) {
        setSelectedSize(defaultPortion.id);
      }
    }
  }, [uniquePortions, selectedSize]);

  const selectedPortion = (item.portions || []).find((p: any) => p.id === selectedSize) || uniquePortions[0];
  const cartQuantity = getCartQuantity(selectedPortion?.id || item.id);
  const hasMultipleSizes = uniquePortions && uniquePortions.length > 1;

  // Check if item is out of stock - for grouped items, check the selected portion's out_of_stock status
  // GroupedMenuItem objects have out_of_stock only in portions array, not at the top level
  // Handle null/undefined by treating as false (in stock)
  // Also check all portions - if all are out of stock, mark item as out of stock
  const selectedPortionOutOfStock = selectedPortion?.out_of_stock === true;
  const allPortionsOutOfStock = item.portions && item.portions.length > 0 && 
    item.portions.every((p: any) => p.out_of_stock === true);
  const isOutOfStock = selectedPortionOutOfStock || (allPortionsOutOfStock && !selectedPortion);
  
  // Check if this is Dev Sweets cafe (no online ordering)
  const isDevSweets = cafe?.name && (cafe.name.toLowerCase().includes('dev') && cafe.name.toLowerCase().includes('sweet'));
  
  // Get applicable offers for this item
  const applicableOffers = getApplicableOffersForItem(item, offers);
  const hasOffers = applicableOffers.length > 0;
  const prominentOffer = hasOffers ? getProminentOffer(applicableOffers) : null;
  const offerDisplayText = formatOfferDisplay(prominentOffer);
  
  const originalPrice = selectedPortion?.price || item.price || 0;
  const discountedPrice = (() => {
    if (!prominentOffer || prominentOffer.offer_type === 'bogo') return null;
    if (prominentOffer.discount_type === 'percentage') {
      return Math.round(originalPrice * (1 - prominentOffer.discount_value / 100));
    } else if (prominentOffer.discount_type === 'fixed_amount') {
      return Math.max(0, originalPrice - prominentOffer.discount_value);
    }
    return null;
  })();
  
  // Debug logging for out-of-stock items
  if (isOutOfStock) {
    console.log('🔍 Out of Stock Item:', {
      itemName: item.baseName || item.name,
      selectedPortionOutOfStock: selectedPortion?.out_of_stock,
      selectedPortionId: selectedPortion?.id,
      selectedPortionName: selectedPortion?.name,
      selectedSize,
      isOutOfStock,
      allPortions: item.portions?.map((p: any) => ({ id: p.id, name: p.name, out_of_stock: p.out_of_stock })),
      allPortionsOutOfStock: item.portions?.every((p: any) => p.out_of_stock === true)
    });
  }

  return (
    <Card className={cn(
      "group bg-white shadow-sm hover:shadow-md transition-all duration-300",
      isOutOfStock ? 'opacity-60' : '',
      'border border-orange-100'
    )}>
      <CardContent className="p-4">
        {/* Item Image - Show if available */}
        {item.image_url && (
          <div className="w-full h-48 rounded-lg overflow-hidden mb-3 bg-gradient-to-br from-orange-100 to-red-100 flex items-center justify-center">
            <img 
              src={item.image_url} 
              alt={item.baseName || item.name}
              className="w-full h-full object-cover"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                if (target && !target.src.includes('placeholder')) {
                  target.src = '/placeholder.svg';
                  target.onerror = null;
                }
              }}
            />
          </div>
        )}
        
        {/* Food Details Header */}
        <div className="flex items-start justify-between mb-3">
          <div className={`flex-1 ${item.category === 'Thali' ? 'min-h-[120px]' : ''}`}>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <h3 className="font-semibold text-gray-900 text-lg">
                {item.baseName || item.name}
              </h3>
              {item.average_rating > 0 && item.total_ratings > 0 && (
                <span className="inline-flex items-center gap-0.5 text-xs bg-green-50 text-green-700 px-1.5 py-0.5 rounded-full font-medium">
                  <Star className="w-3 h-3 fill-green-600 text-green-600" />
                  {Number(item.average_rating).toFixed(1)}
                  <span className="text-green-500 font-normal">({item.total_ratings})</span>
                </span>
              )}
              {hasOffers && offerDisplayText && prominentOffer?.offer_type === 'bogo' && (
                <Badge className="text-xs px-2 py-1 font-bold bg-gradient-to-r from-orange-500 to-red-500 text-white">
                  🍕 {offerDisplayText}
                </Badge>
              )}
              {isOutOfStock && (
                <span className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded-full font-medium">
                  Out of Stock
                </span>
              )}
              {/* Stock Display - Only show if cafe has daily stock enabled and item has stock tracking */}
              {(() => {
                const shouldShowStock = cafe?.enable_daily_stock && 
                  item.daily_stock_quantity !== null &&
                  item.daily_stock_quantity !== undefined &&
                  item.current_stock_quantity !== null && 
                  item.current_stock_quantity !== undefined;
                
                // Debug logging (remove in production if needed)
                if (item.daily_stock_quantity !== null && !shouldShowStock) {
                  console.log('🔍 Stock indicator debug:', {
                    itemName: item.baseName || item.name,
                    enable_daily_stock: cafe?.enable_daily_stock,
                    daily_stock_quantity: item.daily_stock_quantity,
                    current_stock_quantity: item.current_stock_quantity,
                    shouldShow: shouldShowStock
                  });
                }
                
                return shouldShowStock;
              })() && (
                <span className={`text-xs sm:text-sm px-2.5 py-1.5 rounded-full font-semibold ${
                  item.current_stock_quantity <= 0 
                    ? 'bg-red-100 text-red-800 border border-red-300' 
                    : item.current_stock_quantity <= 5 
                    ? 'bg-orange-100 text-orange-800 border border-orange-300'
                    : 'bg-green-100 text-green-800 border border-green-300'
                }`}>
                  {item.current_stock_quantity <= 0 
                    ? item.current_stock_quantity < -10
                      ? '⚠️ Critical Stock'
                      : item.current_stock_quantity < 0
                      ? `⚠️ Oversold by ${Math.abs(item.current_stock_quantity)}`
                      : '❌ Out of Stock'
                    : item.current_stock_quantity <= 5
                    ? `⚠️ Only ${item.current_stock_quantity} left!`
                    : `✅ ${item.current_stock_quantity} available`}
                </span>
              )}
              {shouldOpenModalOnAdd && (
                <span className="bg-purple-100 text-purple-700 text-[10px] px-2 py-0.5 rounded-full font-semibold border border-purple-200">
                  Customizable
                </span>
              )}
            </div>
            <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">
              {item.description}
            </p>
          </div>
          
          {/* Favorite Button */}
          {onToggleFavorite && (
            <Button
              variant="ghost"
              size="sm"
              className="w-8 h-8 p-0 hover:bg-orange-50 rounded-full"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(item.id);
              }}
            >
              <Heart 
                className={cn(
                  "w-4 h-4",
                  isFavorite?.(item.id) ? "text-red-500 fill-current" : "text-gray-400"
                )} 
              />
            </Button>
          )}
        </div>

        {/* Size Selector - Only show if multiple sizes available */}
        {hasMultipleSizes && (
          <div className="mb-3">
            <div className="flex flex-wrap gap-2">
              {uniquePortions.map((portion: any) => {
                const isPortionOutOfStock = portion.out_of_stock;
                return (
                  <Button
                    key={portion.id}
                    variant={selectedSize === portion.id ? "default" : "outline"}
                    size="sm"
                    onClick={() => !isPortionOutOfStock && setSelectedSize(portion.id)}
                    disabled={isPortionOutOfStock}
                    className={cn(
                      "text-xs px-2 py-1 rounded-full transition-all duration-200 flex-shrink-0",
                      isPortionOutOfStock
                        ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
                        : selectedSize === portion.id
                        ? "bg-orange-100 text-orange-700 border border-orange-300 shadow-sm"
                        : "bg-white text-gray-600 border-orange-200 hover:bg-orange-50"
                    )}
                  >
                    {portion.name} - ₹{portion.price} {isPortionOutOfStock && "(Out of Stock)"}
                  </Button>
                );
              })}
            </div>
          </div>
        )}
        
        {/* Price and Controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {discountedPrice !== null ? (
              <>
                <span className="text-xl font-bold text-gray-900">
                  ₹{discountedPrice}
                </span>
                <span className="text-sm text-gray-400 line-through">
                  ₹{originalPrice}
                </span>
              </>
            ) : (
              <span className="text-xl font-bold text-gray-900">
                ₹{originalPrice}
              </span>
            )}
          </div>
          
          {/* Quantity Controls */}
          <div className="flex items-center gap-2">
            {isOutOfStock ? (
              <Button
                disabled
                className="bg-gray-300 text-gray-500 px-6 py-2 rounded-full text-sm font-medium cursor-not-allowed"
              >
                Out of Stock
              </Button>
            ) : isDevSweets ? (
              <Badge className="bg-blue-100 text-blue-800 px-4 py-2 rounded-full text-sm font-medium">
                📞 Call to Order
              </Badge>
            ) : cafe?.accepting_orders === false ? (
              <Badge className="bg-gray-100 text-gray-600 px-4 py-2 rounded-full text-sm font-medium border border-gray-300">
                Closed
              </Badge>
            ) : shouldShowSignInPrompt ? (
              <Button
                onClick={() => navigate('/auth')}
                className="bg-gray-100 hover:bg-gray-200 text-gray-700 border-2 border-gray-300 px-6 py-2 rounded-full text-sm font-medium shadow-sm"
              >
                Sign in to Order
              </Button>
            ) : cartQuantity > 0 ? (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-8 h-8 p-0 rounded-full border-orange-200 hover:bg-orange-50"
                  onClick={() => {
                    // Create a cart item structure for removal
                    const cartItem = {
                      item: {
                        id: selectedPortion?.id || item.id,
                        name: item.baseName || item.name,
                        description: item.description,
                        price: selectedPortion?.price || item.price,
                        category: item.category,
                        preparation_time: item.preparation_time,
                        is_available: !selectedPortion?.out_of_stock && !item.out_of_stock
                      },
                      selectedPortion: selectedPortion?.id || item.id,
                      quantity: cartQuantity,
                      notes: ''
                    };
                    onRemoveFromCart(cartItem);
                  }}
                >
                  <Minus className="w-3 h-3" />
                </Button>
                <span className="text-sm font-medium w-6 text-center">
                  {cartQuantity}
                </span>
                {shouldShowSignInPrompt ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-8 h-8 p-0 rounded-full border-gray-300 hover:bg-gray-100"
                    onClick={() => navigate('/auth')}
                  >
                    <Plus className="w-3 h-3 text-gray-600" />
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-8 h-8 p-0 rounded-full border-orange-200 hover:bg-orange-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    onClick={() => {
                      if (cafe?.accepting_orders !== false) {
                        // For items needing customization, open modal. Otherwise, add directly.
                        if (shouldOpenModalOnAdd) {
                          setIsCustomizationModalOpen(true);
                        } else {
                          onAddToCart(item, selectedSize || uniquePortions[0]?.id);
                        }
                      }
                    }}
                    disabled={cafe?.accepting_orders === false}
                  >
                    <Plus className="w-3 h-3" />
                  </Button>
                )}
              </div>
            ) : (
              <Button
                onClick={() => {
                  // For items needing customization, open modal. Otherwise, add directly.
                  if (shouldOpenModalOnAdd) {
                    setIsCustomizationModalOpen(true);
                  } else {
                    onAddToCart(item, selectedSize || uniquePortions[0]?.id);
                  }
                }}
                className="bg-white hover:bg-orange-50 text-orange-600 border-2 border-orange-500 px-6 py-2 rounded-full text-sm font-medium shadow-sm"
              >
                Add
              </Button>
            )}
          </div>
        </div>
      </CardContent>
      
      {/* Customization Modal for Pizza Crust / Chaap Type Selection */}
      {shouldOpenModalOnAdd && (
        <ItemCustomizationModal
          isOpen={isCustomizationModalOpen}
          onClose={() => setIsCustomizationModalOpen(false)}
          item={item}
          addOns={[]}
          pizzaCrustOptions={pizzaCrustOptions}
          selectedPortionSize={selectedPortion?.name || uniquePortions[0]?.name}
          cafe={cafe}
          onAddToCart={(item, selectedPortionId, selectedAddOns, quantity, notes) => {
            // Find the selected portion
            const portion = item.portions.find((p: any) => p.id === selectedPortionId);
            if (!portion) return;
            
            // Determine portion size for crust matching
            const portionName = portion.name.toLowerCase();
            const isRegular = portionName.includes('regular') || portionName.includes('reg');
            const isMedium = portionName.includes('medium') || portionName.includes('med');
            const portionSize = isRegular ? 'Regular' : isMedium ? 'Medium' : '';
            
            // Extract crust price from notes if crust is selected
            let crustPrice = 0;
            if (notes && notes.includes('Crust:')) {
              const crustMatch = notes.match(/Crust:\s*([^;]+)/);
              if (crustMatch) {
                const crustName = crustMatch[1].trim();
                // Match crust by both name AND size to get the correct price
                const selectedCrust = pizzaCrustOptions.find((c: any) => 
                  c.name === crustName && c.size === portionSize
                );
                if (selectedCrust) {
                  crustPrice = selectedCrust.price || 0;
                }
              }
            }
            
            // Create menu item with updated price (base price + crust price)
            const menuItem = {
              id: portion.id,
              name: item.baseName,
              description: item.description,
              price: portion.price + crustPrice, // Add crust price to base price
              category: item.category,
              preparation_time: item.preparation_time,
              is_available: portion.is_available,
              cafe_id: cafe?.id,
              cafe_name: cafe?.name
            };
            
            // Add to cart with notes and quantity
            addToCartContext(menuItem, quantity, notes || '');
            setIsCustomizationModalOpen(false);
          }}
        />
      )}
    </Card>
  );
};

// Modern Cart Panel Component - Foody Style
const ModernCartPanel: React.FC<{
  cart: any;
  getTotalAmount: () => number;
  getCartItemCount: () => number;
  onCheckout: () => void;
  onRemoveFromCart: (item: any) => void;
  cafe: any;
  offers?: any[];
  menuItems?: any[];
  isTableOrder?: boolean;
}> = ({ cart, getTotalAmount, getCartItemCount, onCheckout, onRemoveFromCart, cafe, offers = [], menuItems = [], isTableOrder = false }) => {
  const cartItems = Object.values(cart);
  // Get cart context for add/remove functionality
  const { addToCart, removeFromCart: removeFromCartContext } = useCart();
  
  // Calculate delivery charge from database or fallback to location_scope defaults
  // Priority: cafe.delivery_charge (from DB) > location_scope defaults (GHS: ₹10, Off-campus: ₹25)
  // SWJ orders: No delivery charge
  const getDeliveryCharge = (): number => {
    // SWJ orders have no delivery charge
    
    // If cafe has a custom delivery_charge set in database, use it
    if (cafe?.delivery_charge != null && cafe.delivery_charge > 0) {
      return cafe.delivery_charge;
    }
    
    // Fallback to location_scope defaults
    if (cafe?.location_scope === 'off_campus') {
      return 25; // Off-campus cafes: ₹25
    }
    return 10; // GHS cafes (or null): ₹10
  };
  
  const deliveryFee = getDeliveryCharge(); // Delivery charge based on location_scope
  const packagingCharges = cafe?.packaging_charges || 0; // Packaging charges from cafe settings
  // Platform fee should come from app settings or cafe settings - currently always free
  // If you need to charge platform fee, add it to cafe settings or app_settings table
  const platformFee = cafe?.platform_fee || 0; // Platform fee from cafe settings (default: 0/free)
  const minimumOrder = cafe?.minimum_order || 50;
  const originalSubtotal = getTotalAmount();
  
  // Calculate discounts - use isTableOrder prop to filter offers correctly
  const discountCalculation = calculateCartDiscounts(cart, offers, menuItems, isTableOrder);
  const discountAmount = discountCalculation.discountAmount;
  const subtotal = discountCalculation.finalTotal; // Subtotal after discounts
  
  // Always show the actual delivery fee - don't make it free based on minimum order
  // The delivery fee will be calculated correctly based on cafe settings (delivery_charge or location_scope)
  const finalDeliveryFee = deliveryFee;
  const finalPackagingCharges = packagingCharges;
  const total = subtotal + finalDeliveryFee + finalPackagingCharges; // Platform fee is free, so not added

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 sticky top-20 h-[calc(100vh-5rem)] flex flex-col">
      {/* Cart Header - Foody Style */}
      <div className="p-4 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900">Cart</h3>
      </div>

      {/* Cart Items - Scrollable */}
      <div className="flex-1 overflow-y-auto p-4">
        {cartItems.length === 0 ? (
          <div className="text-center py-12">
            <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-sm">Your cart is empty</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Cafe Info Badge */}
            <div className="flex items-center gap-2 text-sm text-gray-700 pb-2 border-b border-gray-100">
              <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
              <span className="font-medium">Items from {cafe?.name || 'Cafe'}</span>
            </div>

            {/* Cart Items */}
       {Object.entries(cart)
         .filter(([_, cartItem]: [string, any]) => cartItem?.item) // Filter out invalid cart items
         .map(([cartKey, cartItem]: [string, any], index) => {
         const itemName = cartItem.item?.baseName || cartItem.item?.name || '';
         const isFreeBogoItem = itemName.startsWith('FREE ') && (cartItem.item?.price || cartItem.item?.portions?.[0]?.price) === 0;
         const itemPrice = cartItem.item?.price || cartItem.item?.portions?.[0]?.price || 0;
         const itemTotal = itemPrice * cartItem.quantity;
         
         return (
           <div 
             key={index} 
                  className={`flex gap-3 pb-4 border-b border-gray-100 last:border-0 ${!cartItem.item.image_url ? 'items-start' : ''}`}
                >
                  {/* Item Image - Only show if image exists */}
                  {cartItem.item.image_url && (
                    <div className="w-16 h-16 rounded-lg flex-shrink-0 bg-gradient-to-br from-orange-100 to-red-100 flex items-center justify-center overflow-hidden">
                      <img 
                        src={cartItem.item.image_url} 
                        alt={itemName}
                        className="w-full h-full object-cover"
                      />
             </div>
                  )}
                  
                  {/* Item Details */}
                  <div className={`flex-1 min-w-0 ${!cartItem.item.image_url ? '' : ''}`}>
                    <h4 className={`text-sm font-medium text-gray-900 mb-1 ${
                      isFreeBogoItem ? 'text-green-800' : ''
                 }`}>
                   {itemName}
                 </h4>
                    {cartItem.item.description && (
                      <p className="text-xs text-gray-500 line-clamp-2 mb-2">
                        {cartItem.item.description}
                      </p>
                    )}
                    
                    {/* Quantity Selector */}
                    <div className="flex items-center gap-2 mt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-6 h-6 p-0 rounded border-gray-300"
                        onClick={() => {
                          // Decrease quantity using cart context — use the cart key (may be composite)
                          removeFromCartContext(cartKey);
                        }}
                      >
                        <Minus className="w-3 h-3" />
                      </Button>
                      <span className="text-sm font-medium w-6 text-center">{cartItem.quantity}</span>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-6 h-6 p-0 rounded border-gray-300"
                        onClick={() => {
                          // Add one more using cart context
                          if (cartItem.item) {
                            addToCart(cartItem.item, 1, cartItem.notes || '');
                          }
                        }}
                      >
                        <Plus className="w-3 h-3" />
                      </Button>
               </div>
             </div>
                  
                  {/* Price and Remove */}
                  <div className="flex flex-col items-end justify-between">
                    <p className={`text-sm font-semibold ${
                 isFreeBogoItem ? 'text-green-600' : 'text-gray-900'
               }`}>
                      {isFreeBogoItem ? 'FREE' : `₹${itemTotal.toFixed(2)}`}
               </p>
               <Button
                 variant="ghost"
                 size="sm"
                 onClick={() => onRemoveFromCart(cartItem)}
                      className="text-red-500 hover:text-red-600 hover:bg-red-50 p-1 h-auto text-xs mt-2"
               >
                 Remove
               </Button>
             </div>
           </div>
         );
       })}
          </div>
        )}
      </div>

      {/* Cart Summary - Foody Style */}
      {cartItems.length > 0 && (
        <div className="p-4 border-t border-gray-200 bg-gray-50">
          <div className="space-y-3 text-sm mb-4">
            {/* Delivery Fee */}
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Delivery fee</span>
              <span className="font-medium text-gray-900">
                {finalDeliveryFee === 0 ? 'Free' : `₹${finalDeliveryFee.toFixed(2)}`}
              </span>
            </div>
            
            {/* Packaging Charges */}
            {finalPackagingCharges > 0 && (
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Packaging charges</span>
                <span className="font-medium text-gray-900">₹{finalPackagingCharges.toFixed(2)}</span>
              </div>
            )}
            
            {/* Platform Fee - Only show if there's a platform fee configured */}
            {platformFee > 0 ? (
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Platform fee</span>
                <span className="font-medium text-gray-900">₹{platformFee.toFixed(2)}</span>
              </div>
            ) : (
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Platform fee</span>
                <span className="font-medium text-green-600">Free</span>
              </div>
            )}
          </div>
          
          {/* Discount Applied */}
          {discountAmount > 0 && (
            <div className="flex justify-between items-center text-green-600">
              <span className="font-medium">Discount</span>
              <span className="font-semibold">-₹{discountAmount.toFixed(2)}</span>
            </div>
          )}
          
          {/* Order Total */}
          <div className="flex justify-between items-center pt-2 border-t border-gray-200">
            <span className="font-semibold text-gray-900">Order total</span>
            <span className="font-bold text-lg text-gray-900">₹{total.toFixed(2)}</span>
          </div>
          
          {/* Minimum Order Warning */}
          {originalSubtotal < minimumOrder && (
            <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-xs text-yellow-800">
                You need ₹{(minimumOrder - originalSubtotal).toFixed(2)} more to reach the minimum order value.
              </p>
            </div>
          )}
          
          {/* Continue Button - Foody Style */}
          <Button
            onClick={onCheckout}
            className="w-full bg-green-500 hover:bg-green-600 text-white py-4 rounded-lg font-semibold text-base shadow-md flex items-center justify-center gap-2"
            disabled={originalSubtotal < minimumOrder}
          >
            <span className="bg-white text-green-600 rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">
              {getCartItemCount()}
            </span>
            <span>Continue</span>
            <span className="ml-auto">₹{total.toFixed(2)}</span>
          </Button>
        </div>
      )}
    </div>
  );
};

export default ModernMenuLayout;

