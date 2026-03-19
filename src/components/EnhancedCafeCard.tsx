import React, { memo, useCallback } from 'react';
import { Star, MapPin, Clock, Heart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { useFavorites } from '../hooks/useFavorites';
import { useToast } from '../hooks/use-toast';
import DirectPdfViewer from './DirectPdfViewer';
import { getCafeImage as getCafeImageHelper } from '@/utils/cafeImageHelper';
import { getProminentOffer, formatOfferDisplay } from '@/hooks/useCafeOffers';
import { getCafeStatus } from '@/utils/cafeStatus';
interface CafeOffer {
  id: string;
  name: string;
  offer_type: 'flat_item' | 'flat_category' | 'bogo' | 'min_order' | 'combination';
  discount_type: 'percentage' | 'fixed_amount';
  discount_value: number;
  bogo_buy_quantity?: number | null;
  bogo_get_quantity?: number | null;
  priority: number;
}

interface Cafe {
  id: string;
  name: string;
  slug?: string;
  type: string;
  description: string;
  location: string;
  phone: string;
  hours: string;
  accepting_orders: boolean;
  accept_delivery_orders?: boolean;
  accept_table_orders?: boolean;
  average_rating: number | null;
  total_ratings: number | null;
  cuisine_categories: string[] | null;
  priority: number | null;
  menu_pdf_url?: string | null;
  image_url?: string | null;
  location_scope?: 'ghs' | 'off_campus';
  offers?: CafeOffer[]; // Active offers for this cafe
  loyalty_points_enabled?: boolean; // Whether this cafe offers loyalty points
  menu_card_url?: string | null; // URL to the cafe's menu card image/PDF
}

// Using shared cafeStatus utility for consistent status checking

interface EnhancedCafeCardProps {
  cafe: Cafe;
  showAll?: boolean;
}

export const EnhancedCafeCard: React.FC<EnhancedCafeCardProps> = memo(({ cafe, showAll = false }) => {
  const navigate = useNavigate();
  const { toggleFavorite, isFavorite } = useFavorites();
  const { toast } = useToast();
  const cafeStatus = getCafeStatus(cafe);

  const getCafeImage = () => {
    // Use centralized helper function with ImageKit support
    return getCafeImageHelper(cafe);
  };

  // Get the most prominent offer for display
  const prominentOffer = cafe.offers && cafe.offers.length > 0 
    ? getProminentOffer(cafe.offers as any)
    : null;
  const offerDisplayText = formatOfferDisplay(prominentOffer);

  // Determine badge styling based on offer type
  const getOfferBadgeClasses = () => {
    if (!prominentOffer) return '';
    
    if (prominentOffer.offer_type === 'bogo') {
      return 'bg-gradient-to-r from-orange-500 to-red-500 text-white font-bold text-xs px-2 py-1 shadow-lg border border-orange-400 hover:shadow-orange-400/60 hover:scale-110 transition-all duration-200 hover:bg-gradient-to-r hover:from-orange-600 hover:to-red-600';
    }
    // Default styling for percentage/fixed discounts
    return 'bg-gradient-to-r from-green-500 to-green-600 text-white font-bold text-xs px-2 py-1 shadow-lg border border-green-400 hover:shadow-green-400/60 hover:scale-110 transition-all duration-200 hover:bg-gradient-to-r hover:from-green-600 hover:to-green-700';
  };

  const handleViewMenu = (cafeId: string) => {
    const identifier = cafe.slug || cafeId;
    navigate(`/menu/${identifier}`);
  };

  const handleOpenMenuCard = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (cafe.menu_card_url) {
      window.open(cafe.menu_card_url, '_blank');
    }
  };

  const handleOrderNow = (cafeId: string) => {
    // Allow orders for cafes that are not closed
    if (cafeStatus.isOpen) {
      const identifier = cafe.slug || cafeId;
      navigate(`/menu/${identifier}`);
    } else {
      // Show coming soon message for cafes not accepting orders
      toast({
        title: "Coming Soon!",
        description: `${cafe.name} will be available for ordering soon.`,
        variant: "default",
      });
    }
  };

  const handleFavoriteToggle = (e: React.MouseEvent, cafeId: string) => {
    e.stopPropagation();
    toggleFavorite(cafeId);
  };

  return (
    <div 
      className={`relative bg-white rounded-xl shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden group cursor-pointer border border-gray-200 ${
        !cafeStatus.isOpen ? 'opacity-75 grayscale' : ''
      }`}
      onClick={() => handleViewMenu(cafe.id)}
    >
      {/* Closed Badge - Most Prominent */}
      {!cafeStatus.isOpen && (
        <div className="absolute top-3 left-3 z-30">
          <Badge className="bg-gradient-to-r from-red-500 to-red-600 text-white font-bold text-xs px-3 py-1 shadow-lg border border-red-400">
            🔴 CLOSED
          </Badge>
        </div>
      )}

      {/* Closed Cafe Overlay */}
      {!cafeStatus.isOpen && (
        <div className="absolute inset-0 bg-black/10 z-10 pointer-events-none" />
      )}

      {/* Image Section with Dark Overlay */}
      <div className="relative h-48 overflow-hidden bg-gray-200">
        <img
          src={getCafeImage()}
          alt={`${cafe.name} Food`}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          onLoad={() => console.log(`✅ Image loaded successfully for ${cafe.name}:`, getCafeImage())}
          onError={(e) => {
            console.error(`❌ Image failed to load for ${cafe.name}:`, getCafeImage());
            // Set fallback placeholder
            const target = e.target as HTMLImageElement;
            if (target && !target.src.includes('placeholder')) {
              target.src = '/placeholder.svg';
              target.onerror = null; // Prevent infinite loop
            }
          }}
        />
        
        {/* Dark Overlay */}
        <div className="absolute inset-0 bg-black/40" />
        
        {/* Favorite Button - Top Right */}
        <button
          onClick={(e) => handleFavoriteToggle(e, cafe.id)}
          className={`absolute top-3 right-3 p-2 rounded-full transition-all duration-200 z-20 ${
            isFavorite(cafe.id)
              ? 'bg-red-500 text-white shadow-lg scale-110'
              : 'bg-white/90 text-gray-600 hover:bg-white hover:text-red-500 hover:scale-110'
          }`}
        >
          <Heart
            className={`w-4 h-4 ${
              isFavorite(cafe.id) ? 'fill-current' : ''
            }`}
          />
        </button>
        
        {/* Cafe Name and Rating - Bottom Left */}
        <div className="absolute bottom-3 left-3 right-3">
          <h3 className="text-xl font-bold text-white mb-1 transition-colors group-hover:text-orange-300">
            {cafe.slug === 'grabit' ? 'Grabit (24/7 Departmental Store)' : cafe.name}
          </h3>
          <div className="flex items-center gap-2">
            {/* Dynamic Offer Badge from Database */}
            {offerDisplayText && (
              <Badge className={getOfferBadgeClasses()}>
                {prominentOffer?.offer_type === 'bogo' && '🍕 '}
                {offerDisplayText}
              </Badge>
            )}
            
            {/* Call Only Badge for Dev Sweets (keeping this as it's not an offer/discount) */}
            {(cafe.name.toLowerCase().includes('dev') && cafe.name.toLowerCase().includes('sweet')) && (
              <Badge className="bg-gradient-to-r from-blue-500 to-blue-600 text-white font-bold text-xs px-2 py-1 shadow-lg border border-blue-400 hover:shadow-blue-400/60 hover:scale-110 transition-all duration-200 hover:bg-gradient-to-r hover:from-blue-600 hover:to-blue-700">
                📞 Call Only
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* Information Section */}
      <div className="p-3">
        {/* Location, Timing, and Open Status - All in One Row */}
        <div className="flex justify-between items-center mb-3">
          {/* Left Side - Location and Timing */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <MapPin className="w-4 h-4 text-orange-500" />
              <span>{cafe.location}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Clock className="w-4 h-4 text-orange-500" />
              <span>{cafe.hours}</span>
            </div>
          </div>
          
          {/* Right Side - Rating and Open Status */}
          <div className="text-right flex flex-col items-end gap-2">
            {/* Rating Display - Only show if rating > 0 AND total_ratings > 0 */}
            {cafe.average_rating != null && cafe.average_rating > 0 && cafe.total_ratings != null && cafe.total_ratings > 0 && (
              <div className="flex items-center gap-1">
                <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                <span className="text-sm font-semibold text-gray-800">
                  {cafe.average_rating.toFixed(1)}
                </span>
                <span className="text-xs text-gray-500">
                  ({cafe.total_ratings})
                </span>
              </div>
            )}
            <Badge
              variant={!cafeStatus.isOpen ? "destructive" : "default"}
              className="text-xs px-3 py-1"
            >
              {!cafeStatus.isOpen ? "Closed" : "Open"}
            </Badge>
          </div>
        </div>

        {/* Action Buttons - Swiggy Style */}
        <div className="space-y-3">
          {/* Primary Actions */}
          <div className="grid grid-cols-2 gap-2">
            {cafe.menu_card_url ? (
              <Button
                variant="outline"
                size="sm"
                onClick={handleOpenMenuCard}
                className="text-xs font-medium hover:bg-orange-50 hover:text-orange-600 hover:border-orange-300 transition-all duration-200"
              >
                View Menu
              </Button>
            ) : (cafe.name.toLowerCase().includes('chatkara') || cafe.name.toLowerCase().includes('cook house') || cafe.name.toLowerCase().includes('havmor')) ? (
              <DirectPdfViewer 
                cafeName={cafe.name} 
                menuPdfUrl={
                  cafe.name.toLowerCase().includes('chatkara') ? "/chatkaramenu.pdf" : 
                  cafe.name.toLowerCase().includes('cook house') ? "/cookhousemenu.pdf" :
                  cafe.name.toLowerCase().includes('havmor') ? "/havmormenu.pdf" : ""
                }
              >
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs font-medium hover:bg-orange-50 hover:text-orange-600 hover:border-orange-300 transition-all duration-200"
                >
                  View Menu
                </Button>
              </DirectPdfViewer>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleViewMenu(cafe.id)}
                className="text-xs font-medium hover:bg-orange-50 hover:text-orange-600 hover:border-orange-300 transition-all duration-200"
              >
                View Menu
              </Button>
            )}
            <Button
              size="sm"
              onClick={() => handleOrderNow(cafe.id)}
              disabled={!cafeStatus.isOpen}
              className={`text-xs font-medium ${
                cafeStatus.isOpen
                  ? "bg-orange-100 hover:bg-orange-200 text-orange-600 hover:text-orange-700"
                  : "bg-gray-400 hover:bg-gray-400 cursor-not-allowed text-gray-600"
              } disabled:bg-gray-400 disabled:cursor-not-allowed disabled:text-gray-600`}
            >
              {!cafeStatus.isOpen ? "Closed" : "Order Now"}
            </Button>
          </div>

          {/* Contact Actions */}
          {cafe.name.toLowerCase().includes('havmor') && (
            <div className="flex gap-2">
              <DirectPdfViewer 
                cafeName={cafe.name} 
                menuPdfUrl="/havmormenu.pdf"
              >
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs text-gray-600 hover:text-orange-600 hover:bg-orange-50"
                >
                  View Menu
                </Button>
              </DirectPdfViewer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}, (prevProps, nextProps) => {
  // Custom comparison function for memo
  return (
    prevProps.showAll === nextProps.showAll &&
    prevProps.cafe.id === nextProps.cafe.id &&
    prevProps.cafe.name === nextProps.cafe.name &&
    prevProps.cafe.average_rating === nextProps.cafe.average_rating &&
    prevProps.cafe.accepting_orders === nextProps.cafe.accepting_orders &&
    prevProps.cafe.accept_delivery_orders === nextProps.cafe.accept_delivery_orders &&
    prevProps.cafe.accept_table_orders === nextProps.cafe.accept_table_orders
  );
});



