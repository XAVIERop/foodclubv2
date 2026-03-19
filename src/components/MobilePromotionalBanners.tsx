import React, { useRef, useEffect, useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { getUserResidency } from '@/utils/residencyUtils';
import { getImageUrl } from '@/utils/imageSource';

interface PromotionalBanner {
  id: string;
  title: string;
  subtitle: string;
  buttonText: string;
  backgroundColor: string;
  textColor: string;
  badge?: string;
  badgeIcon?: string;
  cafeId: string;
  backgroundImage?: string;
}

interface VisibleCafe {
  id: string;
  slug?: string | null;
  name: string;
}

// Banners are now fetched from database - see useEffect below

const MobilePromotionalBanners: React.FC<{ visibleCafes?: VisibleCafe[] }> = ({ visibleCafes = [] }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [filteredBanners, setFilteredBanners] = useState<PromotionalBanner[]>([]);
  
  // Get user residency to determine which banners to show
  const { canSeeGHSContent } = getUserResidency(profile);
  const normalizeTarget = (value: string): string => value.toLowerCase().replace(/[^a-z0-9]/g, '');

  const visibleCafeKeys = useMemo(() => {
    const keys = new Set<string>();
    visibleCafes.forEach((cafe) => {
      keys.add(cafe.id.toLowerCase());
      if (cafe.slug) keys.add(cafe.slug.toLowerCase());
      keys.add(cafe.name.toLowerCase());
      keys.add(cafe.name.toLowerCase().replace(/\s+/g, '-'));
      keys.add(normalizeTarget(cafe.id));
      if (cafe.slug) keys.add(normalizeTarget(cafe.slug));
      keys.add(normalizeTarget(cafe.name));
    });
    return keys;
  }, [visibleCafes]);

  const isBannerTargetVisible = (identifier: string): boolean => {
    const raw = (identifier || '').toLowerCase().trim();
    if (!raw) return true; // Generic banners without a target are allowed

    // Generic/global CTAs should remain visible
    if (raw === 'scroll_to_cafes' || raw === 'navigate_to_points' || raw === 'navigate_to_swj') {
      return true;
    }

    // Handle actions like menu_<id|slug|name>
    if (raw.startsWith('menu_')) {
      const target = raw.replace('menu_', '').trim();
      return visibleCafeKeys.has(target) || visibleCafeKeys.has(normalizeTarget(target));
    }

    // Handle explicit cafe actions
    if (raw === 'navigate_to_chatkara') return visibleCafeKeys.has('chatkara');
    if (raw === 'navigate_to_food_court') return visibleCafeKeys.has('food-court') || visibleCafeKeys.has('food court');
    if (raw === 'navigate_to_mini_meals') return visibleCafeKeys.has('mini-meals') || visibleCafeKeys.has('mini meals');
    if (raw === 'navigate_to_grabit') return true; // Grabit is separate route, not in cafes table list
    if (raw.startsWith('navigate_to_')) {
      const target = raw.replace('navigate_to_', '').trim();
      return visibleCafeKeys.has(target) || visibleCafeKeys.has(normalizeTarget(target));
    }

    // Raw id/slug/name target
    return visibleCafeKeys.has(raw) || visibleCafeKeys.has(normalizeTarget(raw));
  };
  
  // Fetch mobile banners from database
  useEffect(() => {
    const fetchMobileBanners = async () => {
      try {
        // Only fetch on mobile (mobile banners are mobile-only)
        if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
          setFilteredBanners([]);
          return;
        }
        
        // Determine location scope for filtering
        let locationScope: string | null = null;
        if (profile) {
          const { scope } = getUserResidency(profile);
          if (scope === 'off_campus') {
            locationScope = 'off_campus';
          } else {
            locationScope = 'ghs';
          }
        }
        
        // Build query
        let query = supabase
          .from('banners')
          .select('*')
          .eq('banner_type', 'mobile')
          .eq('is_active', true)
          .in('view_type', ['mobile', 'both'])
          .order('display_order', { ascending: true });
        
        const { data, error } = await query;
        
        // Filter by location scope on client side
        let filteredData = data || [];
        if (locationScope) {
          // For logged-in users: only show banners matching their scope or 'all'
          filteredData = filteredData.filter((banner: any) => 
            banner.location_scope === 'all' || 
            banner.location_scope === locationScope
          );
        } else {
          // For guests (not logged in): only show 'all' banners, not GHS-specific ones
          filteredData = filteredData.filter((banner: any) => 
            !banner.location_scope || 
            banner.location_scope === 'all'
          );
        }
        
        if (error) {
          console.error('Error fetching mobile banners:', error);
          setFilteredBanners([]);
          return;
        }
        
        // Transform database banners to PromotionalBanner format
        const transformedBanners: PromotionalBanner[] = filteredData
          .map((banner: any) => ({
            id: banner.id,
            title: banner.title || '',
            subtitle: banner.subtitle || '',
            buttonText: banner.button_text || '',
            backgroundColor: banner.background_color || 'bg-red-600',
            textColor: banner.text_color || 'text-white',
            badge: banner.badge_text || undefined,
            badgeIcon: banner.badge_icon || undefined,
            cafeId: banner.button_action || banner.cafe_slug || banner.cafe_id || '', // Use button_action if available
            backgroundImage: banner.image_url 
              ? (banner.image_url.startsWith('http://') || banner.image_url.startsWith('https://'))
                ? banner.image_url // Already a full URL, use as-is
                : getImageUrl(banner.image_url) // Path, process through ImageKit
              : undefined
          }))
          .filter((banner) => isBannerTargetVisible(banner.cafeId))
          .filter(banner => banner.backgroundImage); // Hide banners without images
        
        setFilteredBanners(transformedBanners);
      } catch (error) {
        console.error('Error fetching mobile banners:', error);
        setFilteredBanners([]);
      }
    };
    
    fetchMobileBanners();
    
    // Re-fetch on window resize to handle desktop/mobile switch
    const handleResize = () => {
      fetchMobileBanners();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [profile, canSeeGHSContent, visibleCafeKeys]);

  const handleBannerClick = async (cafeIdentifier: string) => {
    try {
      // cafeIdentifier can be a slug, cafe_id (UUID), cafe name, or button_action
      if (!cafeIdentifier || cafeIdentifier.trim() === '') {
        console.warn('Banner clicked but no cafe identifier found');
        return; // Don't navigate anywhere if no identifier
      }
      
      // Check if it's a button_action (starts with 'navigate_to_' or 'menu_')
      if (cafeIdentifier.startsWith('navigate_to_')) {
        const action = cafeIdentifier;
        if (action === 'navigate_to_swj') {
          // SWJ event is over, redirect to cafes
          navigate('/cafes');
          return;
        } else if (action === 'navigate_to_chatkara') {
          navigate('/menu/chatkara');
          return;
        } else if (action === 'navigate_to_food_court') {
          navigate('/menu/food-court');
          return;
        } else if (action === 'navigate_to_mini_meals') {
          navigate('/menu/mini-meals');
          return;
        } else if (action === 'navigate_to_grabit') {
          navigate('/grabit');
          return;
        }
      }
      
      // Special handling for known cafes by name or UUID (case-insensitive)
      const identifierLower = cafeIdentifier.toLowerCase().trim();
      
      // Check UUIDs first (exact match)
      if (identifierLower === '48cabbce-6b24-4be6-8be6-f2f01f21752b') {
        navigate('/menu/48cabbce-6b24-4be6-8be6-f2f01f21752b'); // Cook House
        return;
      }
      
      if (identifierLower === '6097276a-f9c2-4a1e-b95d-eda66b3f6cc3') {
        navigate('/menu/6097276a-f9c2-4a1e-b95d-eda66b3f6cc3'); // Punjabi Tadka
        return;
      }
      
      if (identifierLower === '9fb950ad-fa96-495a-809f-d112d4933ede') {
        navigate('/menu/9fb950ad-fa96-495a-809f-d112d4933ede'); // Pizza Bakers
        return;
      }
      
      // Name-based matching (for slugs or names)
      if (identifierLower.includes('cook') && identifierLower.includes('house')) {
        navigate('/menu/48cabbce-6b24-4be6-8be6-f2f01f21752b'); // Cook House
        return;
      }
      
      if (identifierLower.includes('punjabi') && identifierLower.includes('tadka')) {
        navigate('/menu/6097276a-f9c2-4a1e-b95d-eda66b3f6cc3'); // Punjabi Tadka
        return;
      }
      
      if (identifierLower.includes('pizza') && identifierLower.includes('bakers')) {
        navigate('/menu/9fb950ad-fa96-495a-809f-d112d4933ede'); // Pizza Bakers
        return;
      }
      
      // Chatkara
      if (identifierLower.includes('chatkara')) {
        navigate('/menu/chatkara');
        return;
      }
      
      // Banna's Chowki
      if (identifierLower.includes('banna') && identifierLower.includes('chowki')) {
        navigate('/bannaschowki');
        return;
      }
      
      // Check if it's a UUID
      const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cafeIdentifier);
      
      if (isUUID) {
        // It's a UUID, navigate directly
        navigate(`/menu/${cafeIdentifier}`);
        return;
      }
      
      // It's a slug or name, try to find the cafe
      const { data, error } = await supabase
        .from('cafes')
        .select('id, slug, name')
        .or(`slug.eq.${cafeIdentifier},name.ilike.%${cafeIdentifier}%`)
        .eq('is_active', true)
        .limit(1)
        .maybeSingle(); // Use maybeSingle instead of single to avoid error if not found
      
      if (error) {
        console.error('Error fetching cafe:', error);
        // Try to navigate with the identifier anyway (might work if it's a valid slug)
        navigate(`/menu/${cafeIdentifier}`);
        return;
      }
      
      if (data) {
        // Navigate to the menu page using the cafe slug or ID
        const targetSlug = data.slug || data.id;
        navigate(`/menu/${targetSlug}`);
      } else {
        // Cafe not found, try navigating with identifier anyway
        console.warn(`Cafe not found for identifier: ${cafeIdentifier}, trying direct navigation`);
        navigate(`/menu/${cafeIdentifier}`);
      }
    } catch (error) {
      console.error('Error navigating to cafe:', error);
      // Don't redirect to /cafes on error, just log it
      // The user can use back button if navigation fails
    }
  };

  // Auto-slide functionality
  useEffect(() => {
    if (filteredBanners.length === 0) return; // Don't auto-slide if no banners
    
    const interval = setInterval(() => {
      if (scrollRef.current) {
        const nextIndex = (currentIndex + 1) % filteredBanners.length;
        setCurrentIndex(nextIndex);
        
        // Smooth scroll to next banner
        const bannerWidth = 320 + 16; // banner width + gap
        scrollRef.current.scrollTo({
          left: nextIndex * bannerWidth,
          behavior: 'smooth'
        });
      }
    }, 5000); // Auto-slide every 5 seconds

    return () => clearInterval(interval);
  }, [currentIndex, filteredBanners.length]);

  // Hide banner section entirely for non-GHS users (no banners to show yet)
  // When off-campus banners are added, they'll automatically appear
  if (filteredBanners.length === 0) {
    return null;
  }
  
  return (
    <div className="px-6 py-4">
      {/* Banners Scroll Container - No slide buttons */}
      <div 
        ref={scrollRef}
        className="flex space-x-4 overflow-x-auto scrollbar-hide"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {filteredBanners.map((banner) => (
          <div
            key={banner.id}
            className={`relative rounded-xl overflow-hidden ${banner.backgroundColor} w-[320px] h-32 flex-shrink-0 cursor-pointer hover:opacity-90 transition-opacity`}
            onClick={() => handleBannerClick(banner.cafeId)}
          >
            {/* Banner image rendered as <img> for better SVG support */}
            {banner.backgroundImage && (
              <img
                src={banner.backgroundImage}
                alt={banner.title || 'Banner'}
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}
            {/* Badge - Only show if badge exists */}
            {banner.badge && (
              <div className="absolute top-2 right-2 z-10">
                <Badge className="bg-white/20 text-white border-white/30 text-xs px-2 py-1">
                  {banner.badgeIcon && <span className="mr-1">{banner.badgeIcon}</span>}
                  {banner.badge}
                </Badge>
              </div>
            )}

            {/* Content - Only show if title exists (for banners with text overlays) */}
            {banner.title && (
              <div className="relative z-10 p-3 h-full flex flex-col justify-between">
                <div>
                  <h3 className={`text-base font-bold ${banner.textColor} mb-1`}>
                    {banner.title}
                  </h3>
                  {banner.subtitle && (
                    <p className={`text-xs ${banner.textColor} opacity-90 mb-2`}>
                      {banner.subtitle}
                    </p>
                  )}
                </div>
                
                {banner.buttonText && (
                  <Button
                    size="sm"
                    className="bg-white text-gray-900 hover:bg-gray-100 font-medium text-xs py-1 px-3 h-auto"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleBannerClick(banner.cafeId);
                    }}
                  >
                    {banner.buttonText}
                  </Button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default MobilePromotionalBanners;