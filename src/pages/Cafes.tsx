import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Search, Filter, X, Heart, Store } from 'lucide-react';
import { supabase } from '../integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { shouldUserSeeCafe, getUserResidency } from '@/utils/residencyUtils';
import { fetchCafeOffersBatch } from '@/hooks/useCafeOffers';
import { getCafeStatus } from '@/utils/cafeStatus';

import { useFavorites } from '../hooks/useFavorites';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { HorizontalCafeCard } from '../components/HorizontalCafeCard';
import { EnhancedCafeCard } from '../components/EnhancedCafeCard';
import CafeIconGrid from '../components/CafeIconGrid';
import CafeCategories from '../components/CafeCategories';
import MobileLayoutWrapper from '../components/MobileLayoutWrapper';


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
  menu_pdf_url?: string | null;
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
    // Ignore cache write failures.
  }
};

// Using shared cafeStatus utility for consistent status checking

const Cafes = () => {
  const location = useLocation();
  const [cafes, setCafes] = useState<Cafe[]>([]);
  const [filteredCafes, setFilteredCafes] = useState<Cafe[]>([]);
  const [loading, setLoading] = useState(true);
  const [networkIssue, setNetworkIssue] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const { profile } = useAuth();
  const { scope: userScope } = getUserResidency(profile);
  
  // Initialize selectedBlock based on user type
  const getInitialBlock = (): string => {
    if (!profile) return ''; // Guest - no default location
    if (userScope === 'off_campus') return 'OFF_CAMPUS'; // Outside user
    return profile.block || ''; // GHS user - use their block or empty
  };
  
  const [selectedBlock, setSelectedBlock] = useState<string>(getInitialBlock());

  const { toggleFavorite, isFavorite, getFavoriteCafes } = useFavorites();
  
  // Update block when profile changes
  useEffect(() => {
    const newBlock = getInitialBlock();
    if (newBlock !== selectedBlock) {
      setSelectedBlock(newBlock);
    }
  }, [profile, userScope]);

  // Available cuisine categories (matching the database cuisine_categories)
  const cuisineCategories = [
    'All',
    'Pizza',
    'North Indian',
    'Chinese',
    'Desserts',
    'Chaap',
    'Multi-Cuisine',
    'Waffles',
    'Ice Cream',
    'Beverages',
    'Chaat'
  ];

  useEffect(() => {
    // Check URL parameters for favorites, search, and category
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('favorites') === 'true') {
      setShowFavoritesOnly(true);
    }
    if (urlParams.get('search')) {
      setSearchQuery(urlParams.get('search') || '');
    }
    if (urlParams.get('category')) {
      setSelectedCategory(urlParams.get('category') || 'All');
    }
  }, []);

  useEffect(() => {
    fetchCafes();
}, [profile]);

  // Listen to URL parameter changes (when user clicks different categories)
  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const categoryParam = urlParams.get('category');
    
    if (categoryParam && categoryParam !== selectedCategory) {
      setSelectedCategory(categoryParam);
    }
    
    const favoritesParam = urlParams.get('favorites');
    if (favoritesParam === 'true' && !showFavoritesOnly) {
      setShowFavoritesOnly(true);
    } else if (favoritesParam !== 'true' && showFavoritesOnly) {
      setShowFavoritesOnly(false);
    }
    
    const searchParam = urlParams.get('search');
    if (searchParam !== searchQuery) {
      setSearchQuery(searchParam || '');
    }
  }, [location.search]); // This will trigger when URL changes

  // Real-time subscription for cafe updates (ratings, etc.)
  useEffect(() => {
    const channel = supabase
      .channel('cafes-page-updates')
      .on('postgres_changes', 
        { 
          event: 'UPDATE', 
          schema: 'public', 
          table: 'cafes'
        }, 
        (payload) => {
          // Update the specific cafe in the state
          setCafes(prevCafes => 
            prevCafes.map(cafe => 
              cafe.id === payload.new.id 
                ? { ...cafe, ...payload.new }
                : cafe
            )
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    filterCafes();
  }, [cafes, searchQuery, selectedCategory, showFavoritesOnly]);

  const fetchCafes = async () => {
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
      setLoading(true);
      console.log('🔄 Cafes page: Starting fetchCafes...');
      
      const startTime = Date.now();
      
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

      // Use the priority-based ordering function
      console.log('📡 Cafes page: Calling get_cafes_ordered RPC...');
      let cafesData: any[] = [];
      try {
        cafesData = await fetchCafesViaApi();
      } catch {
        // continue to direct Supabase fallback
      }

      let error: any = null;
      if (cafesData.length === 0) {
        const rpcResult: any = await withRetry(
          () => withTimeout(supabase.rpc('get_cafes_ordered'), 12000),
          2
        );
        const rpcData = rpcResult?.data;
        error = rpcResult?.error;
        cafesData = Array.isArray(rpcData) ? rpcData : [];
      }
      
      const rpcTime = Date.now() - startTime;
      console.log(`⏱️ Cafes page: get_cafes_ordered took ${rpcTime}ms`);

      if (error) {
        console.error('Cafes page: Error fetching cafes:', error);
        throw error;
      }

      // Defensive fallback for environments where RPC doesn't include location_scope
      // and off-campus filtering becomes empty.
      const hasScopeData = cafesData.some(
        (cafe: any) => cafe?.location_scope === 'ghs' || cafe?.location_scope === 'off_campus'
      );
      if (cafesData.length > 0 && !hasScopeData) {
        const { data: directData, error: directError } = await fetchCafesDirect();
        if (!directError && Array.isArray(directData) && directData.length > 0) {
          cafesData = directData;
        }
      }
      const scopedCafes = cafesData.filter((cafe: any) =>
        shouldUserSeeCafe(profile, cafe)
      );

      if (scopedCafes.length === 0) {
        console.log('Cafes page: No cafes available for current residency scope.');
        setCafes([]);
        return;
      }
      
      console.log('Cafes page: Raw cafes data:', cafesData);
      console.log('Cafes page: Total cafes found:', cafesData.length);
      if (cafesData.length > 0) {
        writeCachedCafes(cafesData);
      }
      
      // Log each cafe name to see what's available
      scopedCafes.forEach((cafe: any, index) => {
        console.log(`Cafes page: Cafe ${index + 1}:`, {
          name: cafe.name,
          priority: cafe.priority,
          accepting_orders: cafe.accepting_orders,
          average_rating: cafe.average_rating,
          total_ratings: cafe.total_ratings,
          cuisine_categories: cafe.cuisine_categories
        });
      });

      // Filter cafes that are accepting orders (if the column exists)
      let filteredCafes = scopedCafes;
      
      // Check if accepting_orders column exists and filter accordingly
      if (scopedCafes.length > 0 && 'accepting_orders' in scopedCafes[0]) {
        console.log('Cafes page: accepting_orders column exists, showing all cafes...');
        filteredCafes = scopedCafes; // Show all cafes, don't filter out closed ones
        console.log('Cafes page: Showing all cafes:', filteredCafes.length, 'cafes');
      } else {
        console.log('Cafes page: accepting_orders column does not exist, skipping filter');
        filteredCafes = scopedCafes;
      }

      // Cafes are already ordered by priority, rating, and name from the database function
      console.log('Cafes page: Cafes already ordered by priority:', filteredCafes);
      console.log('Cafes page: Final cafe names:', filteredCafes.map(c => c.name));
      
      // First, get the top 20 cafes by priority (regardless of open/closed status)
      const topPriorityCafes = filteredCafes
        .sort((a, b) => (a.priority || 99) - (b.priority || 99))
        .slice(0, 30);
      
      // Then reorder within those 20: open cafes first, then closed cafes
      const openCafes = topPriorityCafes
        .filter(cafe => cafe.accepting_orders)
        .sort((a, b) => (a.priority || 99) - (b.priority || 99));
      const closedCafes = topPriorityCafes
        .filter(cafe => !cafe.accepting_orders)
        .sort((a, b) => (a.priority || 99) - (b.priority || 99));
      
      // Combine: open cafes first, then closed cafes (all within the top 20)
      const reorderedCafes = [...openCafes, ...closedCafes];
      console.log('Cafes page: Top 20 by priority, reordered: open first, closed last:', reorderedCafes.map(c => `${c.name} (${c.accepting_orders ? 'OPEN' : 'CLOSED'})`));
      
      // Fetch offers for all cafes
      console.log('🎁 Cafes page: Fetching offers for cafes...');
      const offersStartTime = Date.now();
      const cafeIds = reorderedCafes.map(c => c.id);
      const offersMap = await fetchCafeOffersBatch(cafeIds);
      const offersTime = Date.now() - offersStartTime;
      console.log(`⏱️ Cafes page: fetchCafeOffersBatch took ${offersTime}ms`);
      
      // Attach offers to each cafe
      const cafesWithOffers = reorderedCafes.map(cafe => ({
        ...cafe,
        offers: offersMap.get(cafe.id) || []
      }));
      
      setCafes(cafesWithOffers || []);
      setNetworkIssue(null);
      
    } catch (error) {
      console.error('Cafes page: Error fetching cafes:', error);
      // Set empty array on error to prevent infinite loading
      if (cafes.length === 0) {
        const cachedCafes = readCachedCafes();
        if (cachedCafes.length > 0) {
          setCafes(cachedCafes);
          setNetworkIssue('Known ISP connectivity issue in India region. Showing last known cafe data.');
          return;
        }
        setCafes([]);
      }
      setNetworkIssue('Known ISP connectivity issue in India region. Please retry, switch network, or use an alternate DNS.');
    } finally {
      setLoading(false);
    }
  };

  const filterCafes = async () => {
    let filtered = [...cafes];

    // Filter by favorites if enabled
    if (showFavoritesOnly) {
      const favoriteCafes = await getFavoriteCafes();
      const favoriteIds = favoriteCafes.map(cafe => cafe.id);
      filtered = filtered.filter(cafe => favoriteIds.includes(cafe.id));
    }

    // Filter by category
    if (selectedCategory !== 'All') {
      if (selectedCategory === 'Desserts') {
        // For Desserts category, show both Food Court and Pizza Bakers
        console.log('Desserts filter - All cafes before filter:', filtered.map(c => c.name));
        filtered = filtered.filter(cafe => {
          const isMatch = cafe.name === 'FOOD COURT' || cafe.name === 'Pizza Bakers';
          console.log(`Checking cafe: ${cafe.name}, isMatch: ${isMatch}`);
          return isMatch;
        });
        console.log('Desserts filter - Filtered cafes:', filtered.map(c => c.name));
      } else if (selectedCategory === 'Waffles') {
        // For Waffles category, show Food Court cafe
        console.log('Waffles filter - All cafes before filter:', filtered.map(c => c.name));
        filtered = filtered.filter(cafe => {
          const isMatch = cafe.name === 'FOOD COURT';
          console.log(`Checking cafe: ${cafe.name}, isMatch: ${isMatch}`);
          return isMatch;
        });
        console.log('Waffles filter - Filtered cafes:', filtered.map(c => c.name));
      } else if (selectedCategory === 'Ice Cream') {
        // For Ice Cream category, show Mini Meals cafe
        console.log('Ice Cream filter - All cafes before filter:', filtered.map(c => c.name));
        filtered = filtered.filter(cafe => {
          const isMatch = cafe.name === 'Mini Meals';
          console.log(`Checking cafe: ${cafe.name}, isMatch: ${isMatch}`);
          return isMatch;
        });
        console.log('Ice Cream filter - Filtered cafes:', filtered.map(c => c.name));
      } else if (selectedCategory === 'Chaat') {
        // For Chaat category, show Mini Meals cafe
        console.log('Chaat filter - All cafes before filter:', filtered.map(c => c.name));
        filtered = filtered.filter(cafe => {
          const isMatch = cafe.name === 'Mini Meals';
          console.log(`Checking cafe: ${cafe.name}, isMatch: ${isMatch}`);
          return isMatch;
        });
        console.log('Chaat filter - Filtered cafes:', filtered.map(c => c.name));
      } else {
        // Filter by cuisine category - handle null/empty arrays and case-insensitive matching
        console.log(`Filtering by category: "${selectedCategory}"`);
        console.log(`Total cafes before category filter: ${filtered.length}`);
        
        filtered = filtered.filter(cafe => {
          if (!cafe.cuisine_categories || cafe.cuisine_categories.length === 0) {
            console.log(`Cafe "${cafe.name}" has no cuisine_categories`);
            return false; // No categories means it doesn't match
          }
          // Case-insensitive matching and trim whitespace
          const normalizedSelected = selectedCategory.trim();
          const matches = cafe.cuisine_categories.some((cat: string) => {
            const normalizedCat = cat?.trim();
            const exactMatch = normalizedCat === normalizedSelected;
            const caseInsensitiveMatch = normalizedCat?.toLowerCase() === normalizedSelected.toLowerCase();
            return exactMatch || caseInsensitiveMatch;
          });
          
          if (matches) {
            console.log(`Cafe "${cafe.name}" matches category "${selectedCategory}" with categories:`, cafe.cuisine_categories);
          }
          
          return matches;
        });
        
        console.log(`Total cafes after category filter: ${filtered.length}`);
        console.log(`Filtered cafes:`, filtered.map(c => c.name));
      }
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(cafe =>
        cafe.name.toLowerCase().includes(query) ||
        cafe.type.toLowerCase().includes(query) ||
        cafe.description.toLowerCase().includes(query) ||
        cafe.location.toLowerCase().includes(query) ||
        cafe.cuisine_categories?.some(cat => cat.toLowerCase().includes(query))
      );
    }

    setFilteredCafes(filtered);
  };



  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setShowFavoritesOnly(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-muted/30 pt-4">
        <Header />
        <div className="container mx-auto px-4">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading cafes...</p>
          </div>
          <div className="mt-6 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold">Network advisory for affected users</p>
              <p className="text-sky-700">
                If cafes keep loading for too long, your network may be affected by a known ISP connectivity issue in India.
              </p>
              <p className="text-sky-700">
                Please wait a few seconds, then tap Retry. You can also switch network or use alternate DNS (1.1.1.1 / 8.8.8.8).
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={fetchCafes}>
              Retry
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="block">
      <MobileLayoutWrapper
        selectedBlock={selectedBlock}
        onBlockChange={setSelectedBlock}
        mobileChildren={
        <div className="min-h-screen bg-white pt-20 pb-24 lg:pb-8">
          <div className="container mx-auto px-4 pt-4">
        {/* Search Bar with Favorites Button */}
        {networkIssue && (
          <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold">Network advisory for affected users</p>
              <p className="text-amber-700">{networkIssue}</p>
              <p className="text-amber-700">Workarounds: switch Wi-Fi/mobile network, use alternate DNS (1.1.1.1 or 8.8.8.8), and report this to your ISP.</p>
            </div>
            <Button size="sm" variant="outline" onClick={fetchCafes}>
              Retry
            </Button>
          </div>
        )}
        <div className="mb-6">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search cafes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 border-gray-200 focus:border-primary focus:ring-primary"
              />
            </div>
            {/* Favorites Button - Icon Only */}
            <Button
              variant={showFavoritesOnly ? "default" : "outline"}
              onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
              className="h-10 w-10 p-0"
            >
              <Heart className={`w-4 h-4 ${showFavoritesOnly ? 'fill-current' : ''}`} />
            </Button>
          </div>
        </div>
        
        {/* Categories */}
        <div className="mb-6">
          <CafeCategories cafes={cafes} />
        </div>

        {/* Active Filters Display */}
        {(searchQuery || selectedCategory !== 'All' || showFavoritesOnly) && (
          <div className="mb-4 flex flex-wrap gap-2">
            {searchQuery && (
              <Badge variant="secondary" className="flex items-center gap-1">
                Search: "{searchQuery}"
                <button onClick={() => setSearchQuery('')} className="ml-1">
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}
            {selectedCategory !== 'All' && (
              <Badge variant="secondary" className="flex items-center gap-1">
                Category: {selectedCategory}
                <button onClick={() => setSelectedCategory('All')} className="ml-1">
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}
            {showFavoritesOnly && (
              <Badge variant="secondary" className="flex items-center gap-1">
                Favorites Only
                <button onClick={() => setShowFavoritesOnly(false)} className="ml-1">
                  <X className="w-3 h-3" />
                </button>
              </Badge>
            )}
          </div>
        )}

        {/* Cafe Icon Grid - Hidden on Mobile */}
        <div className="mb-6 hidden">
          <CafeIconGrid cafes={cafes} />
        </div>

        {/* Clear Filters - Removed */}

        {/* Results Count */}
        <div className="mb-6">
          <p className="text-sm text-muted-foreground">
            Showing {filteredCafes.length} of {cafes.length} cafes
          </p>
        </div>

        {/* Cafes Grid */}
        {filteredCafes.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🍽️</div>
            <h3 className="text-xl font-semibold text-foreground mb-2">
              {networkIssue ? 'Network issue affecting this connection' : 'No cafes found'}
            </h3>
            <p className="text-muted-foreground mb-4">
              {networkIssue
                ? 'Some users are currently affected by an ISP connectivity issue. Please tap Retry, switch network, or use alternate DNS (1.1.1.1 / 8.8.8.8).'
                : "Try adjusting your search or filters to find what you're looking for."}
            </p>
            <Button onClick={networkIssue ? fetchCafes : clearFilters} variant="outline">
              {networkIssue ? 'Retry Now' : 'Clear All Filters'}
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCafes.map((cafe) => (
              <React.Fragment key={cafe.id}>
                {/* Mobile: Horizontal Card */}
                <div className="block lg:hidden">
                  <HorizontalCafeCard cafe={cafe} />
                </div>
                {/* Desktop: Vertical Card */}
                <div className="hidden lg:block">
                  <EnhancedCafeCard cafe={cafe} />
                </div>
              </React.Fragment>
            ))}
          </div>
        )}

          </div>
        </div>
      }
    >
      <div className="min-h-screen bg-white pt-16 pb-24 lg:pb-8">
        <Header />
        <div className="container mx-auto px-4">
          {/* Search Bar */}
          {networkIssue && (
            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold">Network advisory for affected users</p>
                <p className="text-amber-700">{networkIssue}</p>
                <p className="text-amber-700">Workarounds: switch Wi-Fi/mobile network, use alternate DNS (1.1.1.1 or 8.8.8.8), and report this to your ISP.</p>
              </div>
              <Button size="sm" variant="outline" onClick={fetchCafes}>
                Retry
              </Button>
            </div>
          )}
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search cafes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 border-gray-200 focus:border-primary focus:ring-primary"
              />
            </div>
          </div>
          
          {/* Categories */}
          <div className="mb-6">
            <CafeCategories cafes={cafes} />
          </div>

          {/* Active Filters Display */}
          {(searchQuery || selectedCategory !== 'All' || showFavoritesOnly) && (
            <div className="mb-4 flex flex-wrap gap-2">
              {searchQuery && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  Search: "{searchQuery}"
                  <button onClick={() => setSearchQuery('')} className="ml-1">
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              )}
              {selectedCategory !== 'All' && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  Category: {selectedCategory}
                  <button onClick={() => setSelectedCategory('All')} className="ml-1">
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              )}
              {showFavoritesOnly && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  Favorites Only
                  <button onClick={() => setShowFavoritesOnly(false)} className="ml-1">
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              )}
            </div>
          )}

          {/* Cafe Icon Grid */}
          <div className="mb-6">
            <CafeIconGrid cafes={cafes} />
          </div>

          {/* Favorites & Clear Filters */}
          <div className="flex flex-row gap-4 mb-4">
            {/* Favorites Toggle */}
            <Button
              variant={showFavoritesOnly ? "default" : "outline"}
              onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
              className="flex-1 h-12 font-medium"
            >
              <Heart className={`w-4 h-4 mr-2 ${showFavoritesOnly ? 'fill-current' : ''}`} />
              {showFavoritesOnly ? 'All Cafes' : 'Favorites Only'}
            </Button>

            {/* Clear Filters */}
            <Button
              variant="outline"
              onClick={clearFilters}
              className="flex-1 h-12 font-medium border-gray-200 hover:border-primary hover:text-primary"
            >
              <X className="w-4 h-4 mr-2" />
              Clear Filters
            </Button>
          </div>

          {/* Results Count */}
          <div className="mb-6">
            <p className="text-sm text-muted-foreground">
              Showing {filteredCafes.length} of {cafes.length} cafes
            </p>
          </div>

          {/* Cafes Grid */}
          {filteredCafes.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🍽️</div>
              <h3 className="text-xl font-semibold text-foreground mb-2">No cafes found</h3>
              <p className="text-muted-foreground mb-4">
                Try adjusting your search or filters to find what you're looking for.
              </p>
              <Button onClick={clearFilters} variant="outline">
                Clear All Filters
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCafes.map((cafe) => (
                <React.Fragment key={cafe.id}>
                  {/* Mobile: Horizontal Card */}
                  <div className="block lg:hidden">
                    <HorizontalCafeCard cafe={cafe} />
                  </div>
                  {/* Desktop: Vertical Card */}
                  <div className="hidden lg:block">
                    <EnhancedCafeCard cafe={cafe} />
                  </div>
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
      </div>
    </MobileLayoutWrapper>
    
    {/* Footer - Desktop only (mobile has bottom nav) */}
    <div className="hidden lg:block">
      <Footer />
    </div>
    </div>
  );
};

export default Cafes;
