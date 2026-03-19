import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, MapPin, ChevronDown, Plus, Minus } from 'lucide-react';
import { LocationSelector } from './LocationSelector';
import { useAuth } from '@/hooks/useAuth';
import { useCart } from '@/hooks/useCart';
import { supabase } from '@/integrations/supabase/client';
import { shouldUserSeeCafe } from '@/utils/residencyUtils';
import { toast } from 'sonner';

interface InlineSearchBarProps {
  selectedBlock: string;
  onBlockChange: (block: string) => void;
}

const InlineSearchBar: React.FC<InlineSearchBarProps> = ({ selectedBlock, onBlockChange }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCategory, setSearchCategory] = useState<'dishes' | 'cafes'>('dishes');
  const [cafes, setCafes] = useState<any[]>([]);
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { addToCart, removeFromCart, setCafe, cafe: currentCafe, clearCart, cart } = useCart();

  // Check if we're on a table order page (where sign-in is not required)
  const isTableOrderPage = location.pathname.includes('/table-order');

  // Fetch cafes and menu items for suggestions
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch cafes with location_scope for filtering - only active cafes
        const { data: cafesData, error: cafesError } = await supabase
          .from('cafes')
          .select('id, name, description, image_url, average_rating, location_scope, accepting_orders, priority, is_active')
          .eq('is_active', true)
          .order('priority', { ascending: true });

        if (!cafesError && cafesData) {
          // Filter cafes based on user's residency
          const visibleCafes = cafesData.filter(cafe => 
            shouldUserSeeCafe(user, cafe)
          );
          
          // For search, we want all cafes (not just top 10) so users can search for any cafe
          // Sort by priority: open cafes first, then closed cafes
          const openCafes = visibleCafes.filter(cafe => cafe.accepting_orders).sort((a, b) => (a.priority || 99) - (b.priority || 99));
          const closedCafes = visibleCafes.filter(cafe => !cafe.accepting_orders).sort((a, b) => (a.priority || 99) - (b.priority || 99));
          
          // Combine: open cafes first, then closed cafes
          const reorderedCafes = [...openCafes, ...closedCafes];
          setCafes(reorderedCafes);
          console.log('✅ InlineSearchBar - Loaded cafes for search:', reorderedCafes.length);
        }

        // Fetch menu items with cafe info - only from active cafes
        const { data: menuData, error: menuError } = await supabase
          .from('menu_items')
          .select('id, name, description, price, cafe_id, category, preparation_time, is_available, cafes(id, name, priority, location_scope, accepting_orders, is_active)')
          .eq('cafes.is_active', true);

        if (!menuError && menuData) {
          // Filter menu items to only include items from cafes user can see and that are active
          const visibleMenuItems = menuData.filter(item => 
            item.cafes && 
            item.cafes.is_active === true &&
            shouldUserSeeCafe(
              user,
              { location_scope: item.cafes.location_scope } as any
            )
          );
          setMenuItems(visibleMenuItems);
          console.log('✅ InlineSearchBar - Loaded menu items for search:', visibleMenuItems.length);
        } else {
          console.error('❌ InlineSearchBar - Menu error:', menuError);
        }
      } catch (error) {
        console.error('❌ InlineSearchBar - Error fetching search data:', error);
      }
    };

    fetchData();
  }, [user?.email]);

  // Memoized filtered results for suggestions
  const filteredResults = useMemo(() => {
    if (!searchQuery.trim()) {
      return {
        filteredCafes: [],
        filteredMenuItems: [],
        showCafeDropdown: false,
        showMenuDropdown: false
      };
    }

    if (searchCategory === 'cafes') {
      const filteredCafes = cafes.filter(cafe =>
        cafe.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
      console.log('🔍 InlineSearchBar - Cafes search:', {
        searchQuery,
        cafesCount: cafes.length,
        filteredCount: filteredCafes.length,
        showDropdown: filteredCafes.length > 0
      });
      return {
        filteredCafes,
        filteredMenuItems: [],
        showCafeDropdown: filteredCafes.length > 0,
        showMenuDropdown: false
      };
    } else {
      // Filter menu items: only show items from cafes that are accepting orders
      const filteredMenu = menuItems
        .filter(item =>
          item.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
          item.cafes?.accepting_orders === true // Only show items from active cafes
        )
        .sort((a, b) => {
          // Sort by cafe priority first, then by menu item name
          const priorityA = a.cafes?.priority || 999;
          const priorityB = b.cafes?.priority || 999;
          
          if (priorityA !== priorityB) {
            return priorityA - priorityB; // Lower priority number = higher priority
          }
          
          // If same priority, sort alphabetically by dish name
          return a.name.localeCompare(b.name);
        });
      
      console.log('🔍 InlineSearchBar - Dishes search:', {
        searchQuery,
        menuItemsCount: menuItems.length,
        filteredCount: filteredMenu.length,
        showDropdown: filteredMenu.length > 0
      });
      
      return {
        filteredCafes: [],
        filteredMenuItems: filteredMenu.slice(0, 10), // Limit to 10 results for better performance
        showCafeDropdown: false,
        showMenuDropdown: filteredMenu.length > 0
      };
    }
  }, [searchQuery, searchCategory, cafes, menuItems]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const trimmedQuery = searchQuery.trim();
    if (trimmedQuery) {
      if (searchCategory === 'cafes') {
        navigate(`/cafes?search=${encodeURIComponent(trimmedQuery)}`);
      } else {
        navigate(`/cafes?search=${encodeURIComponent(trimmedQuery)}&type=dishes`);
      }
      // Don't clear search query immediately - let the navigation happen first
      setTimeout(() => setSearchQuery(''), 100);
    }
  };

  const handleCafeClick = (cafeId: string) => {
    navigate(`/menu/${cafeId}`);
    setSearchQuery("");
  };

  const handleMenuItemClick = (cafeId: string) => {
    navigate(`/menu/${cafeId}`);
    setSearchQuery("");
  };

  const handleAddToCart = async (e: React.MouseEvent, item: any) => {
    e.preventDefault();
    e.stopPropagation(); // Prevent navigation when clicking add button

    // Check if cafe is accepting orders
    if (item.cafes?.accepting_orders !== true) {
      toast.error('Cafe Closed', {
        description: `${item.cafes?.name || 'This cafe'} is currently not accepting orders.`,
      });
      return;
    }

    // Check if item is available
    if (item.is_available === false) {
      toast.error('Item Unavailable', {
        description: `${item.name} is currently not available.`,
      });
      return;
    }


    try {
      // Fetch full cafe info if we don't have it
      let cafeInfo = item.cafes;
      if (!cafeInfo || !cafeInfo.id) {
        const { data: cafeData, error: cafeError } = await supabase
          .from('cafes')
          .select('*')
          .eq('id', item.cafe_id)
          .single();

        if (cafeError || !cafeData) {
          toast.error('Error', {
            description: 'Could not fetch cafe information.',
          });
          return;
        }
        cafeInfo = cafeData;
      }

      // Check if cart has items from a different cafe
      if (currentCafe && currentCafe.id !== item.cafe_id && Object.keys(currentCafe).length > 0) {
        // Show confirmation dialog or clear cart - for now, we'll clear and add new item
        clearCart();
        setCafe(cafeInfo);
        setTimeout(() => {
          addToCart({
            ...item,
            cafe_id: item.cafe_id,
            cafe_name: cafeInfo.name
          }, 1);
          toast.success('Added to cart', {
            description: `${item.name} has been added to your cart.`,
          });
        }, 100);
      } else {
        // Set cafe context if not set
        if (!currentCafe || currentCafe.id !== item.cafe_id) {
          setCafe(cafeInfo);
        }

        // Add item to cart
        addToCart({
          ...item,
          cafe_id: item.cafe_id,
          cafe_name: cafeInfo.name
        }, 1);
        toast.success('Added to cart', {
          description: `${item.name} has been added to your cart.`,
        });
      }
    } catch (error) {
      console.error('Error adding to cart:', error);
      toast.error('Error', {
        description: 'Failed to add item to cart. Please try again.',
      });
    }
  };

  const handleRemoveFromCart = (e: React.MouseEvent, item: any) => {
    e.preventDefault();
    e.stopPropagation();
    removeFromCart(item.id);
  };

  const handleDecrementQuantity = (e: React.MouseEvent, item: any) => {
    e.preventDefault();
    e.stopPropagation();
    handleRemoveFromCart(e, item);
  };

  const handleIncrementQuantity = (e: React.MouseEvent, item: any) => {
    e.preventDefault();
    e.stopPropagation();
    handleAddToCart(e, item);
  };

  return (
    <form onSubmit={handleSearch} className="flex-1 flex items-center gap-0 mx-6 min-w-0 bg-white rounded-lg border border-gray-200 shadow-sm relative">
      {/* Search Input */}
      <div ref={searchContainerRef} className="flex-1 relative min-w-[250px]">
        <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 z-10" />
        <Input
          type="text"
          placeholder="What are you looking for?"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-11 pr-4 py-2.5 h-10 bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0 text-sm"
        />
        
        {/* Search Results Dropdown */}
        {filteredResults.showCafeDropdown && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-[200] max-h-60 overflow-y-auto">
            {filteredResults.filteredCafes.map((cafe) => (
              <div
                key={cafe.id}
                onClick={() => handleCafeClick(cafe.id)}
                className="p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
              >
                <div className="font-medium text-gray-900">{cafe.name}</div>
                <div className="text-sm text-gray-500">{cafe.description}</div>
              </div>
            ))}
          </div>
        )}

        {filteredResults.showMenuDropdown && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-[200] max-h-60 overflow-y-auto">
            {filteredResults.filteredMenuItems.map((item) => {
              const isCafeOpen = item.cafes?.accepting_orders === true;
              const cartItem = cart[item.id];
              const quantity = cartItem?.quantity || 0;
              const isInCart = quantity > 0;
              // Show sign-in prompt only if user is not signed in AND it's not a table order page
              const shouldShowSignInPrompt = !user && !isTableOrderPage;

              return (
                <div
                  key={item.id}
                  className="p-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0 flex items-center justify-between gap-3"
                >
                  <div
                    onClick={() => handleMenuItemClick(item.cafe_id)}
                    className="flex-1 cursor-pointer"
                  >
                    <div className="font-medium text-gray-900">{item.name}</div>
                    <div className="text-sm text-gray-500">₹{item.price} • {item.cafes?.name}</div>
                  </div>
                  {isCafeOpen ? (
                    shouldShowSignInPrompt ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          navigate('/auth');
                        }}
                        className="h-8 px-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-full flex items-center gap-1.5 shrink-0 transition-colors text-xs font-medium"
                      >
                        Sign in to Add
                      </button>
                    ) : isInCart ? (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => handleDecrementQuantity(e, item)}
                          className="h-8 w-8 rounded-full bg-orange-100 hover:bg-orange-200 text-orange-600 flex items-center justify-center transition-colors"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="text-sm font-semibold text-gray-900 min-w-[1.5rem] text-center">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleIncrementQuantity(e, item)}
                          className="h-8 w-8 rounded-full bg-orange-500 hover:bg-orange-600 text-white flex items-center justify-center transition-colors"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleAddToCart(e, item);
                        }}
                        className="h-8 px-3 bg-orange-500 hover:bg-orange-600 text-white rounded-full flex items-center gap-1.5 shrink-0 transition-colors"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span className="text-xs font-medium">Add</span>
                      </button>
                    )
                  ) : (
                    <span className="text-xs text-gray-400 font-medium shrink-0">Closed</span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Divider */}
      {user && <div className="w-px h-7 bg-gray-200" />}

      {/* Category Toggle Buttons - Underline Style */}
      <div className="relative flex items-center gap-1 h-10 px-2 bg-white rounded-full border border-gray-200">
        <button
          type="button"
          onClick={() => setSearchCategory('dishes')}
          className={`px-3 h-8 text-sm font-medium whitespace-nowrap transition-colors duration-200 relative ${
            searchCategory === 'dishes' 
              ? 'text-orange-600' 
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Dishes
          <span 
            className={`absolute bottom-0 left-1/2 -translate-x-1/2 w-[33.6px] h-0.5 bg-orange-500 rounded-full transition-all duration-300 ease-in-out ${
              searchCategory === 'dishes' 
                ? 'opacity-100 scale-x-100' 
                : 'opacity-0 scale-x-0'
            }`}
          ></span>
        </button>
        <div className="w-px h-5 bg-gray-300"></div>
        <button
          type="button"
          onClick={() => setSearchCategory('cafes')}
          className={`px-3 h-8 text-sm font-medium whitespace-nowrap transition-colors duration-200 relative ${
            searchCategory === 'cafes' 
              ? 'text-orange-600' 
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Cafes
          <span 
            className={`absolute bottom-0 left-1/2 -translate-x-1/2 w-[33.6px] h-0.5 bg-orange-500 rounded-full transition-all duration-300 ease-in-out ${
              searchCategory === 'cafes' 
                ? 'opacity-100 scale-x-100' 
                : 'opacity-0 scale-x-0'
            }`}
          ></span>
        </button>
      </div>

      {/* Divider */}
      {user && <div className="w-px h-7 bg-gray-200" />}

      {/* Location Selector */}
      {user && (
        <div className="flex items-center min-w-[150px] h-10 px-4 bg-transparent">
          <LocationSelector 
            selectedBlock={selectedBlock} 
            onBlockChange={onBlockChange}
          />
        </div>
      )}

      {/* Search Button */}
      <Button
        type="submit"
        className="h-10 w-12 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-r-lg shrink-0 border-0 shadow-md hover:shadow-lg transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center"
      >
        <Search className="h-4 w-4" />
      </Button>
    </form>
  );
};

export default InlineSearchBar;

