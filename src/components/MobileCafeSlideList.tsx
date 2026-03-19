import React, { useRef } from 'react';
import { Star, MapPin, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Link } from 'react-router-dom';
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
  description: string;
  location: string;
  hours: string;
  accepting_orders: boolean;
  accept_delivery_orders?: boolean;
  accept_table_orders?: boolean;
  average_rating: number | null;
  total_ratings: number | null;
  priority: number | null;
  image_url?: string | null;
  offers?: CafeOffer[];
}

// Using shared cafeStatus utility for consistent status checking

interface MobileCafeSlideListProps {
  cafes: Cafe[];
}

const MobileCafeSlideList: React.FC<MobileCafeSlideListProps> = ({ cafes }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  // First, get the top 10 cafes by priority (regardless of open/closed status)
  const top10Cafes = cafes.sort((a, b) => (a.priority || 99) - (b.priority || 99)).slice(0, 10);
  
  // Then reorder within those 10: open cafes first, then closed cafes
  const openCafes = top10Cafes.filter(cafe => getCafeStatus(cafe).isOpen).sort((a, b) => (a.priority || 99) - (b.priority || 99));
  const closedCafes = top10Cafes.filter(cafe => !getCafeStatus(cafe).isOpen).sort((a, b) => (a.priority || 99) - (b.priority || 99));
  const featuredCafes = [...openCafes, ...closedCafes];

  if (featuredCafes.length === 0) {
    return null;
  }

  // Use centralized helper function
  const getCafeImage = (cafe: Cafe): string => {
    return getCafeImageHelper(cafe);
  };

  return (
    <div className="bg-white px-4 py-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-gray-900">Featured Cafes</h3>
        <Badge variant="outline" className="text-orange-600 border-orange-200">
          {featuredCafes.length} Available
        </Badge>
      </div>

      {/* Cafes Scroll Container - Simple scroll like food categories */}
      <div 
        ref={scrollRef}
        className="flex space-x-4 overflow-x-auto scrollbar-hide"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {featuredCafes.map((cafe) => {
          // Special route for Banna's Chowki
          const menuPath = (cafe.name.toLowerCase().includes('banna') && cafe.name.toLowerCase().includes('chowki'))
            ? '/bannaschowki'
            : `/menu/${cafe.slug || cafe.id}`;
          const cafeStatus = getCafeStatus(cafe);
          
          return (
          <Link
            to={menuPath}
            key={cafe.id}
            className="min-w-[240px] bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
          >
            {/* Real Cafe Image */}
            <div className="h-32 relative overflow-hidden bg-gray-200">
              <img
                src={getCafeImage(cafe)}
                alt={`${cafe.name} Food`}
                className="w-full h-full object-cover"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  if (target && !target.src.includes('placeholder')) {
                    target.src = '/placeholder.svg';
                    target.onerror = null;
                  }
                }}
              />
              <div className="absolute inset-0 bg-black/20" />
              
              {/* Open/Closed Status Badge */}
              <div className="absolute top-2 right-2">
                <Badge
                  variant={!cafeStatus.isOpen ? "destructive" : "default"}
                  className={`text-xs px-2 py-1 font-semibold ${
                    cafeStatus.isOpen 
                      ? "bg-green-500 hover:bg-green-600 text-white shadow-lg" 
                      : "bg-red-500 hover:bg-red-600 text-white shadow-lg"
                  }`}
                >
                  {!cafeStatus.isOpen ? "Closed" : "Open"}
                </Badge>
              </div>
            </div>

            {/* Cafe Info */}
            <div className="p-3">
              <div className="mb-2">
                <h4 className="font-bold text-gray-900 text-sm truncate">
                  {cafe.name}
                </h4>
                
                {/* Dynamic Offer Badges from Database */}
                <div className="flex flex-wrap gap-1 mt-1">
                  {(() => {
                    const prominentOffer = cafe.offers && cafe.offers.length > 0 
                      ? getProminentOffer(cafe.offers as any)
                      : null;
                    const offerDisplayText = formatOfferDisplay(prominentOffer);
                    
                    return (
                      <>
                        {offerDisplayText && (
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-bold text-white shadow-sm ${
                            prominentOffer?.offer_type === 'bogo'
                              ? 'bg-gradient-to-r from-orange-500 to-red-500'
                              : 'bg-gradient-to-r from-green-500 to-green-600'
                          }`}>
                            {prominentOffer?.offer_type === 'bogo' && '🍕 '}
                            {offerDisplayText}
                          </span>
                        )}
                        
                        {/* Call Only Badge for Dev Sweets (keeping this as it's not an offer/discount) */}
                        {(cafe.name.toLowerCase().includes('dev') && cafe.name.toLowerCase().includes('sweet')) && (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-bold bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-sm">
                            📞 Call Only
                          </span>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>

              <div className="space-y-1 mb-3">
                <div className="flex items-center space-x-1 text-xs text-gray-500">
                  <MapPin className="w-3 h-3" />
                  <span className="truncate">{cafe.location}</span>
                </div>
                <div className="flex items-center space-x-1 text-xs text-gray-500">
                  <Clock className="w-3 h-3" />
                  <span>{cafe.hours}</span>
                </div>
              </div>

              <Button
                size="sm"
                className={`w-full text-xs font-medium ${
                  !cafeStatus.isOpen
                    ? "bg-gray-500 hover:bg-gray-600 cursor-not-allowed text-white"
                    : "bg-orange-100 hover:bg-orange-200 text-orange-600 hover:text-orange-700"
                }`}
                disabled={!cafeStatus.isOpen}
              >
                {!cafeStatus.isOpen ? "Closed" : "Order Now"}
              </Button>
            </div>
          </Link>
          );
        })}
      </div>
    </div>
  );
};

export default MobileCafeSlideList;
