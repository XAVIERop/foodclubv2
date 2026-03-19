import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Plus, Minus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useCart } from '@/hooks/useCart';
import { shouldUserSeeCafe } from '@/utils/residencyUtils';
import { useIsMobile } from '@/hooks/use-mobile';
import { toast } from 'sonner';
import { getCafeStatus } from '@/utils/cafeStatus';

const SearchBar = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchMode, setSearchMode] = useState<'dishes' | 'cafes'>('dishes');
  const [cafes, setCafes] = useState<any[]>([]);
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [showCafeDropdown, setShowCafeDropdown] = useState(false);
  const [showMenuDropdown, setShowMenuDropdown] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { addToCart, removeFromCart, setCafe, cafe: currentCafe, clearCart, cart } = useCart();
  const isMobile = useIsMobile();
  
  // Check if we're on a table order page (where sign-in is not required)
  const isTableOrderPage = location.pathname.includes('/table-order');

  // Fetch cafes and menu items
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch cafes with location_scope for filtering - only active cafes
        const { data: cafesData, error: cafesError } = await supabase
          .from('cafes')
          .select('id, name, description, image_url, average_rating, location_scope, accepting_orders, accept_delivery_orders, accept_table_orders, priority, is_active')
          .eq('is_active', true)
          .order('priority', { ascending: true });

        if (!cafesError && cafesData) {
          // Filter cafes based on user's residency
          const visibleCafes = cafesData.filter(cafe => 
            shouldUserSeeCafe(user, cafe)
          );
          
          // First, get the top 10 cafes by priority (regardless of open/closed status)
          const top10Cafes = visibleCafes.sort((a, b) => (a.priority || 99) - (b.priority || 99)).slice(0, 10);
          
          // Then reorder within those 10: open cafes first, then closed cafes
          const openCafes = top10Cafes.filter(cafe => getCafeStatus(cafe).isOpen).sort((a, b) => (a.priority || 99) - (b.priority || 99));
          const closedCafes = top10Cafes.filter(cafe => !getCafeStatus(cafe).isOpen).sort((a, b) => (a.priority || 99) - (b.priority || 99));
          
          // Combine: open cafes first, then closed cafes (all within the top 10)
          const reorderedCafes = [...openCafes, ...closedCafes];
          setCafes(reorderedCafes);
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
          console.log('Menu items loaded:', visibleMenuItems.length);
          setMenuItems(visibleMenuItems);
        } else {
          console.error('Menu error:', menuError);
        }
      } catch (error) {
        console.error('Error fetching search data:', error);
      }
    };

    fetchData();
  }, [user?.email]);

  // Memoized filtered results for better performance
  const filteredResults = useMemo(() => {
    if (!searchQuery.trim()) {
      return {
        filteredCafes: [],
        filteredMenuItems: [],
        showCafeDropdown: false,
        showMenuDropdown: false
      };
    }

    if (searchMode === 'cafes') {
      const filteredCafes = cafes.filter(cafe =>
        cafe.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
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
      
      console.log('Search query:', searchQuery);
      console.log('Filtered menu items:', filteredMenu.length);
      console.log('Menu items total:', menuItems.length);
      console.log('Show menu dropdown:', filteredMenu.length > 0);
      
      return {
        filteredCafes: [],
        filteredMenuItems: filteredMenu.slice(0, 10), // Limit to 10 results for better performance
        showCafeDropdown: false,
        showMenuDropdown: filteredMenu.length > 0
      };
    }
  }, [searchQuery, searchMode, cafes, menuItems]);

  const handleCafeClick = (cafeId: string) => {
    navigate(`/menu/${cafeId}`);
    setSearchQuery("");
    setShowCafeDropdown(false);
  };

  const handleMenuItemClick = (cafeId: string) => {
    navigate(`/menu/${cafeId}`);
    setSearchQuery("");
    setShowMenuDropdown(false);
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

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      // Navigate to search results or cafes page with search query
      navigate(`/cafes?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleVoiceSearch = () => {
    // Check if browser supports speech recognition
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';
      recognition.maxAlternatives = 1;
      
      recognition.onstart = () => {
        console.log('Voice recognition started');
        // Visual feedback - you could add a loading state here
      };
      
      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        console.log('Voice recognition result:', transcript);
        setSearchQuery(transcript);
        // Trigger search after voice input
        setTimeout(() => {
          if (transcript.trim()) {
            if (searchMode === 'cafes') {
              const filteredCafes = cafes.filter(cafe =>
                cafe.name.toLowerCase().includes(transcript.toLowerCase())
              );
              if (filteredCafes.length > 0) {
                setShowCafeDropdown(true);
              }
            } else {
              const filteredMenu = menuItems
                .filter(item =>
                  item.name.toLowerCase().includes(transcript.toLowerCase())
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
              if (filteredMenu.length > 0) {
                setShowMenuDropdown(true);
              }
            }
          }
        }, 100);
      };
      
      recognition.onerror = (event: any) => {
        console.error('Voice recognition error:', event.error);
        // Handle different error types
        if (event.error === 'not-allowed') {
          alert('Microphone access denied. Please allow microphone access and try again.');
        } else if (event.error === 'no-speech') {
          alert('No speech detected. Please try again.');
        } else {
          alert('Voice recognition failed. Please try again.');
        }
      };
      
      recognition.onend = () => {
        console.log('Voice recognition ended');
      };
      
      try {
        recognition.start();
      } catch (error) {
        console.error('Failed to start voice recognition:', error);
        alert('Voice recognition is not available. Please type your search instead.');
      }
    } else {
      console.log('Speech recognition not supported');
      alert('Voice search is not supported in this browser. Please use Chrome, Edge, or Safari.');
    }
  };

  return (
    <div className={`${isMobile ? 'bg-transparent -mt-8' : 'bg-white'} px-4 ${isMobile ? 'pt-0 pb-1' : 'py-3'}`}>
      <form onSubmit={handleSearch} className="flex items-center space-x-2 relative">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 z-10" />
          <Input
            type="text"
            placeholder={`Search ${searchMode}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 pr-4 py-2 h-10 bg-white border-gray-200 focus:bg-white focus:border-orange-300 focus:ring-orange-200"
          />
          
          {/* Search Results Dropdown */}
          {filteredResults.showCafeDropdown && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-[100] max-h-60 overflow-y-auto">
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
            <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-[100] max-h-60 overflow-y-auto">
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
                          Sign in to Order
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
                          <span className="text-xs font-medium">Order</span>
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
        <div className="relative flex items-center bg-gray-100 rounded-full p-1 h-10">
          <button
            type="button"
            onClick={() => setSearchMode('dishes')}
            className={`relative z-10 px-4 h-8 text-sm font-medium whitespace-nowrap rounded-full transition-all duration-200 ${
              searchMode === 'dishes' 
                ? 'bg-white text-orange-600 shadow-sm' 
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Dishes
          </button>
          <button
            type="button"
            onClick={() => setSearchMode('cafes')}
            className={`relative z-10 px-4 h-8 text-sm font-medium whitespace-nowrap rounded-full transition-all duration-200 ${
              searchMode === 'cafes' 
                ? 'bg-white text-orange-600 shadow-sm' 
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Cafes
          </button>
        </div>
      </form>
    </div>
  );
};

export default SearchBar;
