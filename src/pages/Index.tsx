import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SearchBar from "@/components/SearchBar";
import HeroBannerSection from "@/components/HeroBannerSection";
import EventBanner from "@/components/EventBanner";
import CafeCategories from "@/components/CafeCategories";
import { FeaturedCafeGrid } from '../components/FeaturedCafeGrid';
import CafeIconGrid from '../components/CafeIconGrid';
import MobileLayoutWrapper from '../components/MobileLayoutWrapper';
import MobileLayout from '../components/MobileLayout';
import ActiveOrderStatusBar from '../components/ActiveOrderStatusBar';
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from '../integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useActiveOrder } from '@/hooks/useActiveOrder';
import { useCart } from '@/hooks/useCart';
import { Star, X, Info } from "lucide-react";
import { useNavigate } from 'react-router-dom';
import { shouldUserSeeCafe, getUserResidency } from '@/utils/residencyUtils';
import { fetchCafeOffersBatch } from '@/hooks/useCafeOffers';
import { getCafeStatus } from '@/utils/cafeStatus';

interface Cafe {
  id: string;
  name: string;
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
  slug?: string;
  location_scope?: 'ghs' | 'off_campus';
  loyalty_points_enabled?: boolean;
  menu_card_url?: string | null;
}

const CAFE_CACHE_KEY = 'fc_cached_cafes_v1';

const readCachedCafes = (): Cafe[] => {
  try {
    const raw = localStorage.getItem(CAFE_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed?.cafes)) return [];
    return parsed.cafes as Cafe[];
  } catch {
    return [];
  }
};

const writeCachedCafes = (cafes: Cafe[]) => {
  try {
    localStorage.setItem(
      CAFE_CACHE_KEY,
      JSON.stringify({
        savedAt: Date.now(),
        cafes,
      })
    );
  } catch {
    // Ignore cache write failures (storage/full/private mode).
  }
};

// Using shared cafeStatus utility for consistent status checking

// Rewards Section removed for simplified version

const Index = () => {
  const [cafes, setCafes] = useState<Cafe[]>([]);
  const [rawCafesData, setRawCafesData] = useState<Cafe[]>([]); // Store raw data for re-processing
  const [loading, setLoading] = useState(true);
  const [networkIssue, setNetworkIssue] = useState<string | null>(null);
  const { profile } = useAuth();
  const { scope: userScope } = getUserResidency(profile);
  
  // Initialize selectedBlock based on user type
  const getInitialBlock = (): string => {
    if (!profile) return ''; // Guest - no default location
    if (userScope === 'off_campus') return 'OFF_CAMPUS'; // Outside user
    return profile.block || ''; // GHS user - use their block or empty
  };
  
  const [selectedBlock, setSelectedBlock] = useState<string>(getInitialBlock());
  // Cafe scope filter: 'all' | 'ghs' | 'off_campus'
  // GHS users can see all, GHS only, or off-campus only
  // Off-campus users can only see off-campus (no toggle needed)
  const [selectedCafeScope, setSelectedCafeScope] = useState<'all' | 'ghs' | 'off_campus'>('all');
  const [lastFetchTime, setLastFetchTime] = useState<number>(0);
  const [showEmptyCartBanner, setShowEmptyCartBanner] = useState(false);
  const previousProfileIdRef = useRef<string | null>(null);
  const { getItemCount } = useCart();
  const cartItemCount = getItemCount();
  
  // Hide banner when items are added to cart
  useEffect(() => {
    if (cartItemCount > 0 && showEmptyCartBanner) {
      setShowEmptyCartBanner(false);
    }
  }, [cartItemCount, showEmptyCartBanner]);
  
  // Update block when profile changes
  useEffect(() => {
    const newBlock = getInitialBlock();
    if (newBlock !== selectedBlock) {
      setSelectedBlock(newBlock);
    }
  }, [profile, userScope]);

  // Active order status
  const { activeOrders } = useActiveOrder();

  // Memoized helper function to filter and sort cafes
  // This prevents re-computing the same filtering/sorting on every render
  // MUST be defined before the useEffect that uses it
  const processCafes = useCallback((cafesData: Cafe[]): Cafe[] => {
    if (!cafesData || cafesData.length === 0) return [];
    
    // Get user residency for filtering
    const userResidency = getUserResidency(profile);
    
    // Filter cafes by residency scope
    let scopedCafes = cafesData.filter((cafe: Cafe) => {
      return shouldUserSeeCafe(profile, cafe);
    });
    
    // Apply scope filter for GHS users
    if (userResidency.scope === 'ghs' && selectedCafeScope !== 'all') {
      scopedCafes = scopedCafes.filter((cafe: Cafe) => {
        const cafeScope = cafe.location_scope || 'ghs';
        return cafeScope === selectedCafeScope;
      });
    }
    
    if (scopedCafes.length === 0) return [];
    
    // Get top 30 cafes by priority (regardless of open/closed status)
    const top30Cafes = [...scopedCafes]
      .sort((a: Cafe, b: Cafe) => (a.priority || 99) - (b.priority || 99))
      .slice(0, 30);
    
    // Separate open and closed cafes, then sort each group by priority
    const openCafes = top30Cafes
      .filter(cafe => getCafeStatus(cafe).isOpen)
      .sort((a, b) => (a.priority || 99) - (b.priority || 99));

    const closedCafes = top30Cafes
      .filter(cafe => !getCafeStatus(cafe).isOpen)
      .sort((a, b) => (a.priority || 99) - (b.priority || 99));
    
    // Combine: open cafes first, then closed cafes
    return [...openCafes, ...closedCafes];
  }, [profile, selectedCafeScope]);

  // Re-process cafes when scope filter changes (for GHS users)
  useEffect(() => {
    if (userScope === 'ghs' && rawCafesData.length > 0) {
      // Re-process existing raw data with new filter
      const processedCafes = processCafes(rawCafesData);
      setCafes(processedCafes);
      
      // Re-fetch offers for the newly filtered cafes
      const cafeIds = processedCafes.map(c => c.id);
      fetchCafeOffersBatch(cafeIds).then(offersMap => {
        const cafesWithOffers = processedCafes.map(cafe => ({
          ...cafe,
          offers: offersMap.get(cafe.id) || []
        }));
        setCafes(cafesWithOffers);
      }).catch(() => {
        // Continue without offers
      });
    }
  }, [selectedCafeScope, userScope, rawCafesData, processCafes]);

  // Define fetchCafes BEFORE useEffects that use it (to avoid "before initialization" error)
  const fetchCafes = useCallback(async () => {
    const withTimeout = async <T,>(promise: Promise<T>, timeoutMs = 10000): Promise<T> => {
      let timeoutHandle: ReturnType<typeof setTimeout> | null = null;
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutHandle = setTimeout(() => reject(new Error('Network timeout while fetching cafes')), timeoutMs);
      });
      try {
        return await Promise.race([promise, timeoutPromise]);
      } finally {
        if (timeoutHandle) clearTimeout(timeoutHandle);
      }
    };
    const withRetry = async <T,>(factory: () => Promise<T>, attempts = 2): Promise<T> => {
      let lastError: unknown;
      for (let i = 0; i < attempts; i++) {
        try {
          return await factory();
        } catch (error) {
          lastError = error;
          if (i < attempts - 1) {
            await new Promise((resolve) => setTimeout(resolve, 500 * (i + 1)));
          }
        }
      }
      throw lastError;
    };

    try {
      // Cache for 5 minutes to prevent unnecessary re-fetching
      // BUT: Always re-fetch if profile changed (sign in/out) or if cafes array is empty
      const now = Date.now();
      const cacheTime = 5 * 60 * 1000; // 5 minutes
      const currentProfileId = profile?.id || null;
      
      // Skip cache if:
      // 1. Cafes array is empty (initial load or after profile change)
      // 2. Profile changed (detected by previousProfileIdRef check above)
      // 3. Cache expired
      if (cafes.length > 0 && (now - lastFetchTime) < cacheTime && currentProfileId === previousProfileIdRef.current) {
        // Only skip if we have cafes, cache is valid, AND profile hasn't changed
        setLoading(false);
        return;
      }

      const fetchCafesDirect = async () => {
        const directResult: any = await withRetry(
          () =>
            withTimeout(
              supabase
                .from('cafes')
                .select('id, name, type, description, location, phone, hours, image_url, rating, total_reviews, is_active, created_at, updated_at, average_rating, total_ratings, cuisine_categories, accepting_orders, accept_delivery_orders, accept_table_orders, priority, slug, location_scope, loyalty_points_enabled, menu_card_url')
                .eq('is_active', true)
                .order('priority', { ascending: true, nullsLast: true })
                .order('average_rating', { ascending: false, nullsLast: true })
                .order('name', { ascending: true }),
              15000
            ),
          2
        );
        const { data: directData, error: directError } = directResult;
        return { data: directData, error: directError };
      };

      const fetchCafesViaApi = async (): Promise<any[]> => {
        const response = await withRetry(
          () => withTimeout(fetch('/api/cafes', { headers: { Accept: 'application/json' } }), 12000),
          2
        );
        if (!response.ok) {
          throw new Error(`API proxy request failed: ${response.status}`);
        }
        const payload = await response.json();
        return Array.isArray(payload?.cafes) ? payload.cafes : [];
      };

      // Try same-origin API proxy first to avoid ISP DNS issues to direct Supabase domains.
      let cafesData: any[] = [];
      try {
        cafesData = await fetchCafesViaApi();
      } catch {
        // Continue to client-side Supabase fallback path below.
      }

      if (cafesData.length === 0) {
        // Try RPC function first, fallback to direct query if it fails
        const rpcResult: any = await withRetry(
          () => withTimeout(supabase.rpc('get_cafes_ordered'), 12000),
          2
        );
        let { data, error } = rpcResult;

        // Ensure data is an array
        cafesData = Array.isArray(data) ? data : [];

        if (!error && cafesData.length > 0) {
          // Use RPC data as-is.
        } else {
        // Fallback to direct query
        const directResult: any = await fetchCafesDirect();
        const { data: directData, error: directError } = directResult;

        if (directError) {
          throw directError;
        }
        
          cafesData = directData || [];
        }
      }

      // Defensive fallback: if RPC returns cafes without location_scope,
      // off-campus filtering can become empty on some clients.
      const hasScopeData = cafesData.some(
        (cafe: any) => cafe?.location_scope === 'ghs' || cafe?.location_scope === 'off_campus'
      );
      if (cafesData.length > 0 && !hasScopeData) {
        const { data: directData, error: directError } = await fetchCafesDirect();
        if (!directError && Array.isArray(directData) && directData.length > 0) {
          cafesData = directData;
        }
      }
      
      if (cafesData.length > 0) {
        writeCachedCafes(cafesData);

        // Store raw data for re-processing when scope filter changes
        setRawCafesData(cafesData);
        
        // Use memoized processing function
        const processedCafes = processCafes(cafesData);
        
        if (processedCafes.length === 0) {
          setCafes([]);
          setLastFetchTime(now);
          setLoading(false);
          return;
        }
        
        // Set cafes first (don't wait for offers to render)
        setCafes(processedCafes);
        setLastFetchTime(now);
        
        // Fetch offers asynchronously in the background (non-blocking)
        const cafeIds = processedCafes.map(c => c.id);
        fetchCafeOffersBatch(cafeIds).then(offersMap => {
          // Update cafes with offers when ready
          const cafesWithOffers = processedCafes.map(cafe => ({
            ...cafe,
            offers: offersMap.get(cafe.id) || []
          }));
          setCafes(cafesWithOffers);
        }).catch(() => {
          // Continue without offers - not critical for page load
        });
      } else {
        setCafes([]);
        setRawCafesData([]);
      }
      setNetworkIssue(null);
    } catch (error) {
      console.error('Homepage: Cafe fetching failed:', error);
      if (cafes.length === 0) {
        const cachedCafes = readCachedCafes();
        if (cachedCafes.length > 0) {
          const processed = processCafes(cachedCafes);
          setRawCafesData(cachedCafes);
          setCafes(processed);
          setNetworkIssue('Known ISP connectivity issue in India region. Showing last known cafe data.');
          return;
        }
        setCafes([]);
      }
      setNetworkIssue('Known ISP connectivity issue in India region. Please retry, switch network, or use an alternate DNS.');
    } finally {
      setLoading(false);
    }
  }, [processCafes, cafes.length, lastFetchTime, profile]);

  // Track profile changes to force re-fetch when signing in/out
  useEffect(() => {
    const currentProfileId = profile?.id || null;
    
    // If profile changed (signed in/out), clear cache and force re-fetch
    if (currentProfileId !== previousProfileIdRef.current) {
      setLastFetchTime(0); // Clear cache
      setCafes([]); // Clear existing cafes to prevent showing wrong cafes
      previousProfileIdRef.current = currentProfileId;
    }
    
    fetchCafes();
  }, [profile, fetchCafes]);

  // Real-time subscription for cafe updates (ratings, accepting_orders, etc.)
  useEffect(() => {
    const channel = supabase
      .channel('cafe-updates')
      .on('postgres_changes', 
        { 
          event: 'UPDATE', 
          schema: 'public', 
          table: 'cafes'
        }, 
        (payload) => {
          // Update the specific cafe in the state and re-sort
          setCafes(prevCafes => {
            // Update the cafe with new data
            const updatedCafes = prevCafes.map(cafe => 
              cafe.id === payload.new.id 
                ? { ...cafe, ...payload.new }
                : cafe
            );
            
            // Use the memoized processing function to re-sort cafes
            // This ensures that when accept_delivery_orders/accept_table_orders changes,
            // the cafe moves to the correct position (open/closed section)
            // Preserve offers if they exist
            return processCafes(updatedCafes);
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [processCafes]);

  return (
    <MobileLayoutWrapper
      mobileChildren={
        <MobileLayout 
          cafes={cafes}
          selectedBlock={selectedBlock}
          onBlockChange={setSelectedBlock}
          profile={profile}
        />
      }
    >
      <div className="min-h-screen bg-background pb-24 lg:pb-8 pt-16 lg:pt-16">
        {/* Header - Fixed at top */}
        <Header 
          selectedBlock={selectedBlock} 
          onBlockChange={setSelectedBlock}
          onEmptyCartClick={() => setShowEmptyCartBanner(true)}
        />
        
        {/* Empty Cart Banner */}
        {showEmptyCartBanner && cartItemCount === 0 && (
          <div className="bg-amber-50/80 border-b border-amber-100">
            <div className="container mx-auto px-4 py-3 flex items-center gap-3">
              {/* Close Button */}
              <button
                onClick={() => setShowEmptyCartBanner(false)}
                className="flex-shrink-0 w-6 h-6 rounded-full bg-black text-white flex items-center justify-center hover:bg-gray-800 transition-colors"
                aria-label="Close banner"
              >
                  <X className="w-4 h-4" />
                </button>
                
                {/* Info Icon */}
                <div className="flex-shrink-0 w-5 h-5 rounded-full bg-black text-white flex items-center justify-center">
                  <Info className="w-3 h-3" />
                </div>
                
                {/* Text Content */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-gray-900 leading-tight">
                    Your cart is empty
                  </p>
                  <p className="text-xs text-gray-700 mt-0.5 leading-tight">
                    Add items to your cart to checkout
                  </p>
                </div>
              </div>
            </div>
        )}
        
        {/* Event Banner */}
        <div className="mt-6">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <EventBanner />
          </div>
        </div>

        {/* Hero Banner Section */}
        <div className="mt-6 lg:mt-8">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <HeroBannerSection />
          </div>
        </div>
        
        {/* Cafe Categories - HIDDEN */}
        {/* {!loading && cafes.length > 0 && (
          <CafeCategories cafes={cafes} />
        )} */}
        
        <main className="m-0 p-0">
          {/* Unified Cafe Section - Merged Icon Grid + Cafe Cards */}
          <section id="cafes" className="pt-4 pb-16 bg-white">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
              {networkIssue && (
                <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">Network advisory for affected users</p>
                    <p className="text-amber-700">{networkIssue}</p>
                    <p className="text-amber-700">Workarounds: switch Wi-Fi/mobile network, use alternate DNS (1.1.1.1 or 8.8.8.8), and report this to your ISP.</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => fetchCafes()}>
                    Retry
                  </Button>
                </div>
              )}
              {loading && !networkIssue && (
                <div className="mb-4 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">Network advisory for affected users</p>
                    <p className="text-sky-700">
                      If cafes keep loading for too long, your network may be affected by a known ISP connectivity issue in India.
                    </p>
                    <p className="text-sky-700">
                      Please wait a few seconds, then tap Retry. You can also switch network or use alternate DNS (1.1.1.1 / 8.8.8.8).
                    </p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => fetchCafes()}>
                    Retry
                  </Button>
                </div>
              )}
              {/* Section Header with Scope Toggle (for GHS users only) */}
              <div className="mb-6 text-left">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <h2 className="text-lg font-semibold text-gray-900">
                    Explore all cafes nearby!
                  </h2>
                  
                  {/* Scope Toggle - Only show for GHS users */}
                  {userScope === 'ghs' && profile && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-600 font-medium">Show:</span>
                      <div className="inline-flex items-center rounded-lg border border-gray-200 bg-white p-1 shadow-sm">
                        <button
                          onClick={() => setSelectedCafeScope('all')}
                          className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all duration-200 ${
                            selectedCafeScope === 'all'
                              ? 'bg-orange-500 text-white shadow-sm'
                              : 'text-gray-700 hover:text-gray-900 hover:bg-gray-50'
                          }`}
                        >
                          All Cafes
                        </button>
                        <button
                          onClick={() => setSelectedCafeScope('ghs')}
                          className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all duration-200 ${
                            selectedCafeScope === 'ghs'
                              ? 'bg-orange-500 text-white shadow-sm'
                              : 'text-gray-700 hover:text-gray-900 hover:bg-gray-50'
                          }`}
                        >
                          GHS Only
                        </button>
                        <button
                          onClick={() => setSelectedCafeScope('off_campus')}
                          className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all duration-200 ${
                            selectedCafeScope === 'off_campus'
                              ? 'bg-orange-500 text-white shadow-sm'
                              : 'text-gray-700 hover:text-gray-900 hover:bg-gray-50'
                          }`}
                        >
                          Outside
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Cafe Icon Grid with Slide Buttons - HIDDEN */}
              {/* {!loading && cafes.length > 0 && (
                <div className="mb-12">
                  <CafeIconGrid cafes={cafes} />
                </div>
              )} */}

              {/* Limited Cafe Grid - Show all cafes */}
              <div className="cafe-grid">
                <FeaturedCafeGrid 
                  showAll={false} 
                  maxCafes={30} 
                  cafes={cafes} 
                  loading={loading} 
                />
              </div>
            </div>
          </section>
          
          {/* Rewards Section removed for simplified version */}
        </main>
      </div>
      
      {/* Active Order Status Bar - Only show if user has active orders */}
      <ActiveOrderStatusBar activeOrders={activeOrders} />
      
      {/* Footer - Desktop only (mobile has bottom nav) */}
      <div className="hidden lg:block">
        <Footer />
      </div>
    </MobileLayoutWrapper>
  );
};

export default Index;
