import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ChevronLeft, ChevronRight, Star, Truck, CheckCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { getImageUrl } from '@/utils/imageSource';
import { shouldUserSeeCafe, getUserResidency } from '@/utils/residencyUtils';
import { useAuth } from '@/hooks/useAuth';
import { getCafeStatus } from '@/utils/cafeStatus';

interface Cafe {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  rating: number | null;
  total_reviews: number | null;
  type: string;
  location: string;
  slug?: string | null;
  priority?: number | null;
  accepting_orders?: boolean;
  location_scope?: 'ghs' | 'off_campus';
}

interface HeroBanner {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  ctaText: string;
  ctaAction: string;
  backgroundImage?: string;
  backgroundColor: string;
  textColor: string;
  rating?: number;
  ratingCount?: number;
  features: string[];
  imageUrl?: string;
  cafeId?: string;
}

interface PromotionalCard {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  backgroundColor: string;
  discount?: string;
  price?: string;
  ctaText: string;
  ctaAction: string;
}

const HeroBannerSection: React.FC = () => {
  const navigate = useNavigate();
  const [currentBannerIndex, setCurrentBannerIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [cafes, setCafes] = useState<Cafe[]>([]);
  const [loading, setLoading] = useState(true);
  const [preloadedImages, setPreloadedImages] = useState<Set<string>>(new Set());
  const { profile } = useAuth();
  const { scope: userScope, canSeeGHSContent } = getUserResidency(profile);

  // Fetch cafes data
  useEffect(() => {
    const fetchCafes = async () => {
      try {
        // Use the RPC function for consistent ordering
        const { data, error } = await supabase
          .rpc('get_cafes_ordered');

        if (error) {
          console.error('Error fetching cafes:', error);
          // Fallback to direct table query if RPC fails
          const { data: fallbackData, error: fallbackError } = await supabase
            .from('cafes')
            .select('id, name, description, image_url, rating, total_reviews, type, location, slug, location_scope')
            .eq('is_active', true)
            .order('priority', { ascending: true })
            .limit(6);

          if (fallbackError) {
            console.error('Fallback query also failed:', fallbackError);
          } else {
            const filteredFallback = (fallbackData || []).filter((cafe) =>
              shouldUserSeeCafe(profile, cafe)
            );
            setCafes(filteredFallback);
          }
        } else {
          const scopedData = (data || []).filter((cafe: any) =>
            shouldUserSeeCafe(profile, cafe)
          );

          if (scopedData.length === 0) {
            setCafes([]);
            setLoading(false);
            return;
          }

          // First, get the top 10 cafes by priority (regardless of open/closed status)
          const top10Cafes = scopedData.sort((a: Cafe, b: Cafe) => (a.priority || 99) - (b.priority || 99)).slice(0, 10);
          
          // Then reorder within those 10: open cafes first, then closed cafes
          const openCafes = top10Cafes.filter(cafe => getCafeStatus(cafe).isOpen).sort((a, b) => (a.priority || 99) - (b.priority || 99));
          const closedCafes = top10Cafes.filter(cafe => !getCafeStatus(cafe).isOpen).sort((a, b) => (a.priority || 99) - (b.priority || 99));
          
          // Combine: open cafes first, then closed cafes (all within the top 10)
          const reorderedCafes = [...openCafes, ...closedCafes];
          setCafes(reorderedCafes);
        }
      } catch (error) {
        console.error('Error fetching cafes:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCafes();
  }, [profile]);

  // Get cafe card image mapping (same as EnhancedCafeCard)
  const getCafeCardImage = (cafeName: string): string => {
    const cafeImages: { [key: string]: string } = {
      'Dialog': '/dialog_card.jpg',
      'Chatkara': '/chatkara_bb.png',
      'CHATKARA': '/chatkara_bb.png',
      'Mini Meals': '/minimeals_bb.png',
      'MINI MEALS': '/minimeals_bb.png',
      'Cook House': '/cookhouse_card.png',
      'COOK HOUSE': '/cookhouse_card.png',
      'Dev Sweets & Snacks': '/devsweets_card.png',
      'DEV SWEETS & SNACKS': '/devsweets_card.png',
      'Taste of India': '/tasteofindia_card.jpg',
      'Food Court': '/cookhouse_bb.png',
      'The Kitchen Curry': '/thekitchencurry_logo.png',
      'The Kitchen & Curry': '/thekitchencurry_logo.png',
      'Havmor': '/havmor_card.jpg',
      'Stardom': '/stardom_card.webp',
      'STARDOM Café & Lounge': '/stardom_card.webp',
      'Waffle Fit & Fresh': '/wafflefitnfresh_card.jpeg',
      'Waffle Fit N Fresh': '/wafflefitnfresh_card.jpeg',
      'The Crazy Chef': '/crazychef_logo.png',
      'Zero Degree Cafe': '/zerodegreecafe_logo.jpg',
      'ZERO DEGREE CAFE': '/zerodegreecafe_logo.jpg',
      'Zaika Restaurant': '/zaika_logo.png',
      'ZAIKA': '/zaika_logo.png',
      'Italian Oven': '/italainoven_card.jpg',
    };

    return cafeImages[cafeName] || cafeImages[cafeName.toUpperCase()] || '/menu_hero.png';
  };

  // Fetch hero banners from database
  const [heroBannersData, setHeroBannersData] = useState<HeroBanner[]>([]);
  
  useEffect(() => {
    const fetchHeroBanners = async () => {
      try {
        // Determine location scope for filtering (default to GHS for unauthenticated users)
        let locationScope = 'ghs';
        if (profile) {
          const { scope } = getUserResidency(profile);
          if (scope === 'off_campus') {
            locationScope = 'off_campus';
          }
        }

        // Determine view type (desktop or mobile)
        const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024;
        const viewType = isDesktop ? 'desktop' : 'mobile';
        
        // Build query - filter by current view type + 'both'
        let query = supabase
          .from('banners')
          .select('*')
          .eq('banner_type', 'hero')
          .eq('is_active', true)
          .in('view_type', ['both', viewType]) // Only show banners matching current device
          .order('display_order', { ascending: true });
        
        const { data, error } = await query;
        
        if (error) {
          console.error('Error fetching hero banners:', error);
          return;
        }
        
        // Filter by location scope on client side (since Supabase .in() doesn't handle null well)
        let filteredData = data || [];
        if (locationScope) {
          filteredData = filteredData.filter((banner: any) => 
            !banner.location_scope || 
            banner.location_scope === 'all' || 
            banner.location_scope === locationScope
          );
        }
        
        // Transform database banners to HeroBanner format
        const transformedBanners: HeroBanner[] = filteredData.map((banner: any) => ({
          id: banner.id,
          title: banner.title || 'Discover Amazing Food',
          subtitle: banner.subtitle || 'Delicious Food',
          description: banner.description || 'Fresh ingredients, authentic flavors, student-friendly prices.',
          ctaText: banner.button_text || 'Order Now',
          ctaAction: banner.button_action || 'scroll_to_cafes',
          backgroundColor: banner.background_color || 'bg-gradient-to-r from-blue-600 to-purple-700',
          textColor: banner.text_color || 'text-white',
          rating: 4.5, // Default, can be fetched from cafe if needed
          ratingCount: 100, // Default
          features: ['Fresh Food', 'Fast Service', 'Great Prices'], // Default
          imageUrl: banner.image_url 
            ? (banner.image_url.startsWith('http://') || banner.image_url.startsWith('https://'))
              ? banner.image_url // Already a full URL, use as-is
              : getImageUrl(banner.image_url) // Path, process through ImageKit
            : undefined,
          cafeId: banner.cafe_slug || banner.cafe_id || undefined
        }));
        
        setHeroBannersData(transformedBanners);
      } catch (error) {
        console.error('Error fetching hero banners:', error);
      }
    };
    
    fetchHeroBanners();
    
    // Re-fetch on window resize to handle desktop/mobile switch
    const handleResize = () => {
      fetchHeroBanners();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [profile, canSeeGHSContent]);

  // Use banners from database (already filtered by location scope in fetch)
  // Hide banners without images entirely
  const heroBanners: HeroBanner[] = useMemo(() => {
    return heroBannersData.filter(banner => banner.imageUrl);
  }, [heroBannersData]);

  // Preload next banner image
  useEffect(() => {
    const preloadNextImage = () => {
      const nextIndex = (currentBannerIndex + 1) % heroBanners.length;
      const nextBanner = heroBanners[nextIndex];
      
      if (nextBanner?.imageUrl && !preloadedImages.has(nextBanner.imageUrl)) {
        const img = new Image();
        img.onload = () => {
          setPreloadedImages(prev => new Set([...prev, nextBanner.imageUrl!]));
        };
        img.src = nextBanner.imageUrl;
      }
    };

    preloadNextImage();
  }, [currentBannerIndex, heroBanners, preloadedImages]);

  // Fetch promotional cards from database
  const [promotionalCardsData, setPromotionalCardsData] = useState<PromotionalCard[]>([]);
  
  useEffect(() => {
    const fetchPromotionalCards = async () => {
      try {
        // Only fetch on desktop (promotional cards are desktop-only)
        if (typeof window !== 'undefined' && window.innerWidth < 1024) {
          setPromotionalCardsData([]);
          return;
        }
        
        // Determine location scope for filtering (default to GHS for unauthenticated users)
        let locationScope = 'ghs';
        if (profile) {
          const { scope } = getUserResidency(profile);
          if (scope === 'off_campus') {
            locationScope = 'off_campus';
          }
        }
        
        // Build query
        let query = supabase
          .from('banners')
          .select('*')
          .eq('banner_type', 'promotional_card')
          .eq('is_active', true)
          .in('view_type', ['desktop', 'both'])
          .order('display_order', { ascending: true });
        
        const { data, error } = await query;
        
        // Filter by location scope on client side
        let filteredData = (data || []).filter((banner: any) => 
          !banner.location_scope || 
          banner.location_scope === 'all' || 
          banner.location_scope === locationScope
        );
        
        if (error) {
          console.error('Error fetching promotional cards:', error);
          return;
        }
        
        // Transform database banners to PromotionalCard format
        const transformedCards: PromotionalCard[] = filteredData.map((banner: any) => ({
          id: banner.id,
          title: banner.title || 'Special Offer',
          description: banner.description || 'Check out our amazing deals',
          backgroundColor: banner.background_color || 'bg-gradient-to-br from-orange-400 to-yellow-500',
          imageUrl: banner.image_url 
            ? (banner.image_url.startsWith('http://') || banner.image_url.startsWith('https://'))
              ? banner.image_url // Already a full URL, use as-is
              : getImageUrl(banner.image_url) // Path, process through ImageKit
            : undefined,
          discount: undefined, // Can be added to database if needed
          price: undefined, // Can be added to database if needed
          ctaText: banner.button_text || 'Order Now →',
          ctaAction: banner.button_action || 'scroll_to_cafes'
        }));
        
        setPromotionalCardsData(transformedCards);
      } catch (error) {
        console.error('Error fetching promotional cards:', error);
      }
    };
    
    fetchPromotionalCards();
    
    // Re-fetch on window resize to handle desktop/mobile switch
    const handleResize = () => {
      fetchPromotionalCards();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [profile, canSeeGHSContent]);
  
  const promotionalCards: PromotionalCard[] = useMemo(() => {
    // Limit to only 3 promotional cards and hide cards without images
    return promotionalCardsData.filter(card => card.imageUrl).slice(0, 3);
  }, [promotionalCardsData]);

  // Auto-rotation logic
  useEffect(() => {
    if (!isAutoPlaying) return;

    const interval = setInterval(() => {
      setCurrentBannerIndex((prev) => 
        prev === heroBanners.length - 1 ? 0 : prev + 1
      );
    }, 5000); // 5 seconds

    return () => clearInterval(interval);
  }, [isAutoPlaying, heroBanners.length]);

  const currentBanner = heroBanners[currentBannerIndex] || heroBanners[0] || {
    id: '',
    title: '',
    subtitle: '',
    description: '',
    ctaText: 'Order Now',
    ctaAction: 'scroll_to_cafes',
    backgroundColor: 'bg-gradient-to-r from-blue-600 to-purple-700',
    textColor: 'text-white',
    rating: 4.5,
    ratingCount: 100,
    features: [],
    imageUrl: undefined,
    cafeId: undefined
  };

  const handlePrevious = () => {
    setCurrentBannerIndex((prev) => 
      prev === 0 ? heroBanners.length - 1 : prev - 1
    );
  };

  const handleNext = () => {
    setCurrentBannerIndex((prev) => 
      prev === heroBanners.length - 1 ? 0 : prev + 1
    );
  };

  const handleBannerClick = (index: number) => {
    setCurrentBannerIndex(index);

    const banner = heroBanners[index];
    
    // Check if banner has a button_action (like navigate_to_swj)
    if (banner?.ctaAction) {
      handleCtaClick(banner.ctaAction);
      return;
    }
    
    if (banner?.cafeId) {
      // Special handling for known cafes
      const cafeIdLower = banner.cafeId.toLowerCase().trim();
      
      // Check UUIDs first (exact match)
      if (cafeIdLower === '48cabbce-6b24-4be6-8be6-f2f01f21752b') {
        navigate('/menu/48cabbce-6b24-4be6-8be6-f2f01f21752b'); // Cook House
        return;
      }
      
      if (cafeIdLower === '6097276a-f9c2-4a1e-b95d-eda66b3f6cc3') {
        navigate('/menu/6097276a-f9c2-4a1e-b95d-eda66b3f6cc3'); // Punjabi Tadka
        return;
      }
      
      if (cafeIdLower === '9fb950ad-fa96-495a-809f-d112d4933ede') {
        navigate('/menu/9fb950ad-fa96-495a-809f-d112d4933ede'); // Pizza Bakers
        return;
      }
      
      // Name-based matching
      if (cafeIdLower.includes('chatkara')) {
        navigate('/menu/chatkara');
      } else if (cafeIdLower.includes('banna') && cafeIdLower.includes('chowki')) {
        navigate('/bannaschowki');
      } else if ((cafeIdLower.includes('cook') && cafeIdLower.includes('house')) || cafeIdLower === 'cook house') {
        navigate('/menu/48cabbce-6b24-4be6-8be6-f2f01f21752b'); // Cook House
      } else if (cafeIdLower.includes('grabit') || cafeIdLower === 'grabit' || cafeIdLower.includes('24') || cafeIdLower.includes('grocery')) {
        navigate('/grabit');
      } else {
        navigate(`/menu/${banner.cafeId}`);
      }
    }
  };

  const handleCtaClick = (action: string) => {
    switch (action) {
      case 'scroll_to_cafes':
        document.querySelector('.cafe-grid')?.scrollIntoView({ behavior: 'smooth' });
        break;
      case 'navigate_to_chatkara':
        navigate('/menu/chatkara');
        break;
      case 'navigate_to_food_court':
        navigate('/menu/food-court');
        break;
      case 'navigate_to_mini_meals':
        navigate('/menu/mini-meals');
        break;
      case 'navigate_to_grabit':
      case 'menu_grabit':
        navigate('/grabit');
        break;
      case 'navigate_to_swj':
        // SWJ event is over, redirect to cafes
        navigate('/cafes');
        break;
      case 'navigate_to_points':
        navigate('/points');
        break;
      default:
        // Handle cafe-specific actions
        if (action.startsWith('menu_')) {
          const cafeId = action.replace('menu_', '');
          const cafeIdLower = cafeId.toLowerCase().trim();
          
          // Check UUIDs first
          if (cafeIdLower === '48cabbce-6b24-4be6-8be6-f2f01f21752b' || 
              (cafeIdLower.includes('cook') && cafeIdLower.includes('house'))) {
            navigate('/menu/48cabbce-6b24-4be6-8be6-f2f01f21752b'); // Cook House
          } else if (cafeIdLower === '6097276a-f9c2-4a1e-b95d-eda66b3f6cc3' ||
                     (cafeIdLower.includes('punjabi') && cafeIdLower.includes('tadka'))) {
            navigate('/menu/6097276a-f9c2-4a1e-b95d-eda66b3f6cc3'); // Punjabi Tadka
          } else if (cafeIdLower === '9fb950ad-fa96-495a-809f-d112d4933ede' ||
                     (cafeIdLower.includes('pizza') && cafeIdLower.includes('bakers'))) {
            navigate('/menu/9fb950ad-fa96-495a-809f-d112d4933ede'); // Pizza Bakers
          } else if (cafeIdLower.includes('banna') || cafeIdLower.includes('bannaschowki')) {
            navigate('/bannaschowki');
          } else if (cafeIdLower.includes('grabit') || cafeIdLower.includes('24') || cafeIdLower.includes('grocery')) {
            navigate('/grabit');
          } else {
            navigate(`/menu/${cafeId}`);
          }
        } else {
          console.log('CTA action:', action);
        }
    }
  };

  // Show loading state while fetching cafes
  if (loading) {
    return (
      <div className="w-full mb-8 space-y-6">
        <div className="relative overflow-hidden rounded-xl shadow-lg w-full bg-gradient-to-r from-purple-600 to-indigo-700">
          <div className="relative p-6 lg:p-8">
            <div className="flex items-center justify-center h-64">
              <div className="text-white text-xl">Loading cafes...</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Hide banner section entirely if there are no banners to show
  // For outside users, only show banners marked as 'off_campus' in the database
  // When off-campus banners are added to the database, they'll automatically appear
  if (heroBanners.length === 0 && promotionalCards.length === 0) {
    return null;
  }

  return (
    <div className="w-full mb-8">
      {/* Desktop: Side-by-side layout, Mobile: Stacked layout */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Main Hero Banner - Left side on desktop */}
      <div 
        className={cn(
            "relative overflow-hidden rounded-xl shadow-lg flex-1 lg:flex-[2] cursor-pointer min-h-[400px] lg:h-[600px]",
          currentBanner?.backgroundColor || 'bg-gradient-to-r from-blue-600 to-purple-700',
          currentBanner?.textColor || 'text-white'
        )}
          onClick={() => handleBannerClick(currentBannerIndex)}
      >
          {/* Banner image rendered as <img> for better SVG/image support */}
          {currentBanner.imageUrl && (
            <img
              src={currentBanner.imageUrl}
              alt={currentBanner.title || 'Banner'}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
          <div className="relative p-6 lg:p-8 h-full min-h-[400px]">
          {/* Navigation Arrows */}
          <Button
            variant="ghost"
            size="sm"
              onClick={(e) => {
                e.stopPropagation();
                handlePrevious();
              }}
            onMouseEnter={() => setIsAutoPlaying(false)}
            onMouseLeave={() => setIsAutoPlaying(true)}
            className="absolute left-2 top-1/2 transform -translate-y-1/2 text-white hover:bg-white/20 w-8 h-8 p-0 z-10"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
              onClick={(e) => {
                e.stopPropagation();
                handleNext();
              }}
            onMouseEnter={() => setIsAutoPlaying(false)}
            onMouseLeave={() => setIsAutoPlaying(true)}
            className="absolute right-2 top-1/2 transform -translate-y-1/2 text-white hover:bg-white/20 w-8 h-8 p-0 z-10"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>

            <div className="flex flex-col justify-between h-full">
            {/* Content */}
              <div className="text-center lg:text-left">
              </div>

              {/* Navigation Dots - Bottom */}
              <div className="flex items-center justify-center pb-4 space-x-2">
            {heroBanners.map((_, index) => (
              <button
                key={index}
                onClick={(e) => {
                  e.stopPropagation();
                  handleBannerClick(index);
                }}
                className={cn(
                  "w-2 h-2 rounded-full transition-all duration-200",
                  index === currentBannerIndex
                    ? "bg-white w-6"
                    : "bg-white/40 hover:bg-white/60"
                )}
              />
            ))}
              </div>
          </div>
        </div>
      </div>

        {/* Promotional Cards - Right side on desktop, stacked vertically */}
        {promotionalCards.length > 0 && (
        <div className="flex flex-col gap-4 lg:flex-1 lg:h-[600px]">
        {promotionalCards.map((card) => (
          <div
            key={card.id}
            className={cn(
                "rounded-lg shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer relative overflow-hidden flex-1",
              card?.backgroundColor || 'bg-gradient-to-br from-orange-400 to-yellow-500'
            )}
            onClick={() => handleCtaClick(card?.ctaAction || 'scroll_to_cafes')}
          >
            {card.imageUrl ? (
              <img
                src={card.imageUrl}
                alt={card.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full" />
            )}
              {/* Only show discount badge - no overlay text */}
                {card.discount && (
                <div className="absolute top-2 right-2 z-10">
                  <Badge className="bg-red-500 text-white text-xs">
                    {card.discount}
                  </Badge>
              </div>
              )}
            </div>
          ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default HeroBannerSection;
