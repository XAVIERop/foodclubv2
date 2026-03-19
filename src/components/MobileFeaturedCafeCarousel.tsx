import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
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
  type?: string;
  offers?: CafeOffer[];
}

interface MobileFeaturedCafeCarouselProps {
  cafes: Cafe[];
  title?: string;
}

const MobileFeaturedCafeCarousel: React.FC<MobileFeaturedCafeCarouselProps> = ({
  cafes,
  title = "Featured this week"
}) => {
  const [current, setCurrent] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const autoplayIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // First, get the top cafes by priority (regardless of open/closed status)
  const topCafes = cafes.sort((a, b) => (a.priority || 99) - (b.priority || 99)).slice(0, 10);
  
  // Then reorder within those: open cafes first, then closed cafes
  const openCafes = topCafes.filter(cafe => getCafeStatus(cafe).isOpen).sort((a, b) => (a.priority || 99) - (b.priority || 99));
  const closedCafes = topCafes.filter(cafe => !getCafeStatus(cafe).isOpen).sort((a, b) => (a.priority || 99) - (b.priority || 99));
  const featuredCafes = [...openCafes, ...closedCafes];

  // Use centralized helper function
  const getCafeImage = (cafe: Cafe): string => {
    return getCafeImageHelper(cafe);
  };

  // Get discount badge text for cafe from offers
  const getDiscountBadge = (cafe: Cafe): string | null => {
    if (cafe.offers && cafe.offers.length > 0) {
      const prominentOffer = getProminentOffer(cafe.offers as any);
      return formatOfferDisplay(prominentOffer);
    }
    // Fallback: Call Only badge for Dev Sweets (not an offer)
    if (cafe.name.toLowerCase().includes('dev') && cafe.name.toLowerCase().includes('sweet')) {
      return '📞 Call Only';
    }
    return null;
  };
  
  // Get badge styling based on offer type
  const getBadgeClasses = (cafe: Cafe): string => {
    if (cafe.offers && cafe.offers.length > 0) {
      const prominentOffer = getProminentOffer(cafe.offers as any);
      if (prominentOffer?.offer_type === 'bogo') {
        return 'bg-gradient-to-r from-orange-500 to-red-500';
      }
    }
    if (cafe.name.toLowerCase().includes('dev') && cafe.name.toLowerCase().includes('sweet')) {
      return 'bg-gradient-to-r from-blue-500 to-blue-600';
    }
    return 'bg-gradient-to-r from-green-500 to-green-600';
  };

  // Navigate to next/previous
  const goToNext = () => {
    setCurrent((prev) => (prev + 1) % featuredCafes.length);
  };

  const goToPrev = () => {
    setCurrent((prev) => (prev - 1 + featuredCafes.length) % featuredCafes.length);
  };

  const goToSlide = (index: number) => {
    setCurrent(index);
    setIsAutoPlaying(false);
  };

  // Auto-play functionality
  useEffect(() => {
    if (autoplayIntervalRef.current) {
      clearInterval(autoplayIntervalRef.current);
      autoplayIntervalRef.current = null;
    }

    if (!isAutoPlaying || featuredCafes.length <= 1) {
      return;
    }

    autoplayIntervalRef.current = setInterval(() => {
      goToNext();
    }, 5000);

    return () => {
      if (autoplayIntervalRef.current) {
        clearInterval(autoplayIntervalRef.current);
        autoplayIntervalRef.current = null;
      }
    };
  }, [isAutoPlaying, featuredCafes.length]);

  // Touch/swipe handlers
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    
    const distance = touchStartX.current - touchEndX.current;
    const minSwipeDistance = 50;

    if (distance > minSwipeDistance) {
      goToNext(); // Swipe left, go to next
    } else if (distance < -minSwipeDistance) {
      goToPrev(); // Swipe right, go to previous
    }
  };

  if (featuredCafes.length === 0) {
    return null;
  }

  // Get visible cards (current, prev, next)
  const getVisibleCards = () => {
    const cards = [];
    for (let i = -1; i <= 1; i++) {
      let index = current + i;
      if (index < 0) index = featuredCafes.length + index;
      if (index >= featuredCafes.length) index = index - featuredCafes.length;
      cards.push({ index, cafe: featuredCafes[index], position: i });
    }
    return cards;
  };

  const visibleCards = getVisibleCards();

  return (
    <div className="w-full bg-white py-4 overflow-hidden">
      {/* Section Title */}
      <div className="px-4 mb-4">
        <h3 className="text-lg font-bold text-gray-900">{title}</h3>
      </div>

      {/* Custom Carousel Container - Playing Card Style with 3D Effect */}
      <div 
        ref={containerRef}
        className="relative w-full h-[360px] overflow-visible"
        style={{ zIndex: 1, isolation: 'isolate', backgroundColor: 'white' }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseEnter={() => setIsAutoPlaying(false)}
        onMouseLeave={() => setIsAutoPlaying(true)}
      >
        {/* Background fill to prevent black screens on sides - extends beyond container */}
        <div 
          className="absolute bg-white pointer-events-none" 
          style={{ 
            zIndex: -1, 
            top: 0, 
            bottom: 0, 
            left: '-50%', 
            width: '200%',
            height: '100%'
          }} 
        />
        {/* Render visible cards with 3D positioning */}
        {visibleCards.map(({ index, cafe, position }) => {
          const isActive = position === 0;
          const isPrev = position === -1;
          const isNext = position === 1;

          return (
            <Link
              key={`${cafe.id}-${index}`}
              to={`/menu/${cafe.slug || cafe.id}`}
              className="absolute inset-0 flex items-center justify-center"
              onClick={() => setIsAutoPlaying(false)}
              style={{
                transform: isActive 
                  ? 'translateX(0) scale(1) translateZ(0)' 
                  : isPrev 
                    ? 'translateX(-60px) scale(0.85) translateZ(-20px)' 
                    : 'translateX(60px) scale(0.85) translateZ(-20px)',
                zIndex: isActive ? 1 : isPrev ? 0 : 0,
                opacity: isActive ? 1 : 0.7,
                pointerEvents: isActive ? 'auto' : 'none',
                transition: 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
                width: '85%',
                left: isActive ? '7.5%' : isPrev ? '0%' : '15%',
              }}
            >
              <div 
                className={cn(
                  "relative w-full h-[320px] rounded-2xl overflow-hidden shadow-2xl transition-all duration-500",
                  isActive && "shadow-2xl",
                  (isPrev || isNext) && "shadow-xl"
                )}
                style={{
                  transform: isActive 
                    ? 'perspective(1000px) rotateY(0deg)' 
                    : isPrev 
                      ? 'perspective(1000px) rotateY(15deg)' 
                      : 'perspective(1000px) rotateY(-15deg)',
                }}
              >
                {/* Large Cafe Image */}
                <img
                  src={getCafeImage(cafe)}
                  alt={cafe.name}
                  className="w-full h-full object-cover"
                />
                
                {/* Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                
                {/* Open/Closed Badge - Top Right */}
                <div className="absolute top-3 right-3 z-10">
                  <span
                    className={cn(
                      "px-3 py-1.5 rounded-full text-xs font-semibold shadow-lg backdrop-blur-sm",
                      getCafeStatus(cafe).isOpen
                        ? "bg-green-500/90 text-white"
                        : "bg-red-500/90 text-white"
                    )}
                  >
                    {getCafeStatus(cafe).isOpen ? "Open" : "Closed"}
                  </span>
                </div>

                {/* Discount Badge - Top Left */}
                {getDiscountBadge(cafe) && (
                  <div className="absolute top-3 left-3 z-10">
                    <span className={cn(
                      "px-3 py-1.5 rounded-full text-xs font-bold text-white shadow-lg",
                      getBadgeClasses(cafe)
                    )}>
                      {getDiscountBadge(cafe)}
                    </span>
                  </div>
                )}

                {/* Text Overlay - Bottom (White Box) */}
                <div className="absolute bottom-0 left-0 right-0">
                  <div className="bg-white rounded-t-2xl p-4 shadow-2xl">
                    <h4 className="text-2xl font-bold text-gray-900 mb-2">{cafe.name}</h4>
                    <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600 mb-2">
                      <span>{cafe.location}</span>
                      <span className="w-1 h-1 rounded-full bg-gray-400"></span>
                      <span>{cafe.type || 'Multi Cuisine'}</span>
                      {cafe.accepting_orders && (
                        <>
                          <span className="w-1 h-1 rounded-full bg-gray-400"></span>
                          <span>Order Now</span>
                        </>
                      )}
                    </div>
                    {getDiscountBadge(cafe) && (
                      <div className="mt-1">
                        <span className={cn(
                          "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-white shadow-md",
                          getBadgeClasses(cafe)
                        )}>
                          <span className="w-2 h-2 rounded-full bg-white"></span>
                          {getDiscountBadge(cafe)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Pagination Dots */}
      <div className="flex items-center justify-center mt-6 gap-2">
        {featuredCafes.map((_, index) => (
          <button
            key={index}
            onClick={() => goToSlide(index)}
            className={cn(
              "transition-all duration-300 rounded-full",
              index === current
                ? "w-8 h-2 bg-orange-500"
                : "w-2 h-2 bg-gray-300 hover:bg-gray-400"
            )}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>

      {/* Current Slide Indicator */}
      <div className="flex items-center justify-center mt-3">
        <span className="text-xs text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
          {current + 1} / {featuredCafes.length}
        </span>
      </div>
    </div>
  );
};

export default MobileFeaturedCafeCarousel;

