import React, { memo, useCallback } from 'react';
import { Star, Phone, MessageCircle, MapPin, Clock, Heart, Gift } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { useFavorites } from '../hooks/useFavorites';
import { useToast } from '../hooks/use-toast';
import DirectPdfViewer from './DirectPdfViewer';
import { getCafeImage as getCafeImageHelper } from '@/utils/cafeImageHelper';
import { getCafeStatus } from '@/utils/cafeStatus';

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
  loyalty_points_enabled?: boolean; // Whether this cafe offers loyalty points
}

// Using shared cafeStatus utility for consistent status checking

interface HorizontalCafeCardProps {
  cafe: Cafe;
  showAll?: boolean;
}

export const HorizontalCafeCard: React.FC<HorizontalCafeCardProps> = memo(({ cafe, showAll = false }) => {
  const navigate = useNavigate();
  const { toggleFavorite, isFavorite } = useFavorites();
  const { toast } = useToast();
  const cafeStatus = getCafeStatus(cafe);

  const getCafeImage = () => {
    return getCafeImageHelper(cafe);
  };

  const handleViewMenu = (cafeId: string) => {
    // Special route for Banna's Chowki
    if (cafe.name.toLowerCase().includes('banna') && cafe.name.toLowerCase().includes('chowki')) {
      navigate('/bannaschowki');
      return;
    }
    const identifier = cafe.slug || cafeId;
    navigate(`/menu/${identifier}`);
  };

  const handleOrderNow = (cafeId: string) => {
    // Allow orders for cafes that are open
    if (cafeStatus.isOpen) {
      // Special route for Banna's Chowki
      if (cafe.name.toLowerCase().includes('banna') && cafe.name.toLowerCase().includes('chowki')) {
        navigate('/bannaschowki');
        return;
      }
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
      className={`relative bg-white rounded-lg shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden group cursor-pointer border border-gray-100 ${
        !cafeStatus.isOpen ? 'opacity-75 grayscale' : ''
      }`}
      onClick={() => handleViewMenu(cafe.id)}
    >

      {/* Horizontal Card Layout */}
      <div className="flex">
        {/* Image Section - Left Side */}
        <div className="relative w-20 h-20 flex-shrink-0">
          <img
            src={getCafeImage()}
            alt={`${cafe.name} Food`}
            className="w-full h-full object-cover"
            onLoad={() => console.log(`✅ Image loaded successfully for ${cafe.name}:`, getCafeImage())}
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              if (target && !target.src.includes('placeholder')) {
                target.src = '/placeholder.svg';
                target.onerror = null;
              }
              console.error(`❌ Image failed to load for ${cafe.name}:`, getCafeImage());
              console.error('Error details:', e);
            }}
          />
        </div>

        {/* Content Section - Right Side */}
        <div className="flex-1 p-3 flex flex-col justify-between">
          {/* Top Row - Name and Bookmark */}
          <div className="flex justify-between items-start mb-1">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <h3 className="text-base font-bold text-gray-900 truncate">
              {cafe.name}
            </h3>
              {/* Loyalty Points Badge - Compact for mobile */}
              {cafe.loyalty_points_enabled && (
                <Badge className="bg-amber-500 text-white text-[10px] px-1.5 py-0.5 flex-shrink-0">
                  <Gift className="w-2.5 h-2.5 mr-0.5 inline" />
                  Points
                </Badge>
              )}
            </div>
            <button
              onClick={(e) => handleFavoriteToggle(e, cafe.id)}
              className={`p-1 rounded transition-all duration-200 flex-shrink-0 ${
                isFavorite(cafe.id)
                  ? 'text-red-500'
                  : 'text-gray-400 hover:text-red-500'
              }`}
            >
              <Heart
                className={`w-4 h-4 ${
                  isFavorite(cafe.id) ? 'fill-current' : ''
                }`}
              />
            </button>
          </div>

          {/* Middle Row - Location */}
          <div className="flex items-center gap-1 mb-2">
            <MapPin className="w-3 h-3 text-gray-500" />
            <span className="text-sm text-gray-600 truncate">{cafe.location}</span>
          </div>

          {/* Bottom Row - Rating - Only show if rating > 0 AND total_ratings > 0 */}
          {cafe.average_rating != null && cafe.average_rating > 0 && cafe.total_ratings != null && cafe.total_ratings > 0 && (
            <div className="flex items-center gap-1">
              <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
              <span className="text-sm font-medium text-gray-800">
                {cafe.average_rating.toFixed(1)}
              </span>
              <span className="text-xs text-gray-500 ml-1">
                ({cafe.total_ratings})
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Closed Cafe Overlay */}
      {!cafeStatus.isOpen && (
        <div className="absolute inset-0 bg-black/10 z-10 pointer-events-none" />
      )}
    </div>
  );
}, (prevProps, nextProps) => {
  // Custom comparison function for memo
  return (
    prevProps.showAll === nextProps.showAll &&
    prevProps.cafe.id === nextProps.cafe.id &&
    prevProps.cafe.name === nextProps.cafe.name &&
    prevProps.cafe.average_rating === nextProps.cafe.average_rating &&
    prevProps.cafe.accepting_orders === nextProps.cafe.accepting_orders
  );
});

