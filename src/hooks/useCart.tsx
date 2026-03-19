import { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { applyPizzaBogoLogic } from '@/utils/pizzaBogoLogic';
import { CafeOffer } from '@/hooks/useCafeOffers';

interface CartItem {
  item: any; // MenuItem type
  quantity: number;
  notes: string;
}

const isFreeBogoCartItem = (item: any): boolean => {
  if (!item || typeof item.name !== 'string') return false;
  const itemPrice = item.price ?? item.portions?.[0]?.price ?? 0;
  return item.name.startsWith('FREE ') && itemPrice === 0;
};

// localStorage keys
const CART_STORAGE_KEY = 'muj_food_club_cart';
const CAFE_STORAGE_KEY = 'muj_food_club_cafe';

// Helper functions for localStorage
const getCafeSpecificCartKey = (cafeId: string) => `muj_food_club_cart_${cafeId}`;

const saveCartToStorage = (cart: { [key: string]: CartItem }, cafeId?: string) => {
  try {
    if (cafeId) {
      // Save cafe-specific cart
      localStorage.setItem(getCafeSpecificCartKey(cafeId), JSON.stringify(cart));
    } else {
      // Fallback to global cart (for backward compatibility)
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    }
  } catch (error) {
    console.error('Error saving cart to localStorage:', error);
  }
};

const loadCartFromStorage = (cafeId?: string): { [key: string]: CartItem } => {
  try {
    if (cafeId) {
      // Load cafe-specific cart
      const saved = localStorage.getItem(getCafeSpecificCartKey(cafeId));
      return saved ? JSON.parse(saved) : {};
    } else {
      // Fallback to global cart (for backward compatibility)
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    }
  } catch (error) {
    console.error('Error loading cart from localStorage:', error);
    return {};
  }
};

const saveCafeToStorage = (cafe: any | null) => {
  try {
    if (cafe) {
      localStorage.setItem(CAFE_STORAGE_KEY, JSON.stringify(cafe));
    } else {
      localStorage.removeItem(CAFE_STORAGE_KEY);
    }
  } catch (error) {
    console.error('Error saving cafe to localStorage:', error);
  }
};

const loadCafeFromStorage = (): any | null => {
  try {
    const saved = localStorage.getItem(CAFE_STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch (error) {
    console.error('Error loading cafe from localStorage:', error);
    return null;
  }
};

interface CartContextType {
  cart: { [key: string]: CartItem };
  setCart: (cart: { [key: string]: CartItem }) => void;
  cafe: any | null;
  setCafe: (cafe: any | null) => void;
  menuItems: any[];
  setMenuItems: (items: any[]) => void;
  offers: CafeOffer[];
  setOffers: (offers: CafeOffer[]) => void;
  addToCart: (item: any, quantity?: number, notes?: string) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;
  getItemCount: () => number;
  getTotalAmount: () => number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [cart, setCart] = useState<{ [key: string]: CartItem }>({});
  const [cafe, setCafe] = useState<any | null>(null);
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [offers, setOffers] = useState<CafeOffer[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);
  const previousUserIdRef = useRef<string | null>(null);

  // Clear cart when user changes (logs in/out or switches accounts)
  useEffect(() => {
    const currentUserId = user?.id || null;
    const previousUserId = previousUserIdRef.current;
    
    // Clear cart in these cases:
    // 1. User logged out (previousUserId !== null, currentUserId === null)
    // 2. User logged in (previousUserId === null, currentUserId !== null) - clear any guest cart
    // 3. User switched accounts (previousUserId !== null, currentUserId !== null, but different)
    const shouldClearCart = 
      (previousUserId !== null && currentUserId === null) || // Logged out
      (previousUserId === null && currentUserId !== null) || // Logged in (clear guest cart)
      (previousUserId !== null && currentUserId !== null && previousUserId !== currentUserId); // Switched accounts
    
    if (shouldClearCart) {
      console.log('🔄 User changed - clearing cart. Previous:', previousUserId, 'Current:', currentUserId);
      setCart({});
      setCafe(null);
      // Clear cart from localStorage
      try {
        // Clear all cart-related localStorage keys
        const keysToRemove: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && (key.startsWith('muj_food_club_cart') || key === 'muj_food_club_cafe')) {
            keysToRemove.push(key);
          }
        }
        keysToRemove.forEach(key => localStorage.removeItem(key));
        console.log('✅ Cart cleared from localStorage');
      } catch (error) {
        console.error('Error clearing cart from localStorage:', error);
      }
    }
    
    // Update previous user ID
    previousUserIdRef.current = currentUserId;
  }, [user?.id]);

  // Load cart and cafe from localStorage on mount (only if user is logged in)
  useEffect(() => {
    // Only load cart if user is logged in
    // If user is not logged in, keep cart empty
    if (user) {
      const savedCart = loadCartFromStorage();
      const savedCafe = loadCafeFromStorage();
      
      setCart(savedCart);
      setCafe(savedCafe);
    } else {
      // User not logged in - ensure cart is empty
      setCart({});
      setCafe(null);
    }
    setIsInitialized(true);
  }, [user]);

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    if (isInitialized) {
      saveCartToStorage(cart);
    }
  }, [cart, isInitialized]);

  // Save cafe to localStorage whenever it changes
  useEffect(() => {
    if (isInitialized) {
      saveCafeToStorage(cafe);
    }
  }, [cafe, isInitialized]);

  const addToCart = (item: any, quantity: number = 1, notes: string = '') => {
    if (isFreeBogoCartItem(item)) {
      console.log('⚠️ Skipping manual add for FREE BOGO item:', item.name);
      return;
    }
    const cartItems = Object.values(cart);
    let shouldResetCart = false;
    console.log('✅ Adding item to cart:', {
      itemName: item.name,
      cafeName: cafe?.name,
      quantity,
      notes
    });
    
    setCart(prev => {
      const baseCart = shouldResetCart ? {} : prev;
      // Use composite key when notes exist so different customizations are separate entries
      const cartKey = notes ? `${item.id}__${notes}` : item.id;
      const newCart = {
        ...baseCart,
        [cartKey]: {
          item,
          quantity: (baseCart[cartKey]?.quantity || 0) + quantity,
          notes: notes || baseCart[cartKey]?.notes || ''
        }
      };
      
      // Apply BOGO logic if there's an active Large pizza BOGO offer
      return applyPizzaBogoLogic(newCart, menuItems, offers);
    });
  };

  const removeFromCart = (itemId: string) => {
    setCart(prev => {
      const newCart = { ...prev };
      // Try exact match first
      if (newCart[itemId]) {
        if (newCart[itemId].quantity > 1) {
          newCart[itemId].quantity -= 1;
        } else {
          delete newCart[itemId];
        }
      } else {
        // If not found, look for composite keys (e.g. "itemId__Side: Dry")
        const compositeKey = Object.keys(newCart).find(key => key.startsWith(`${itemId}__`));
        if (compositeKey) {
          if (newCart[compositeKey].quantity > 1) {
            newCart[compositeKey].quantity -= 1;
          } else {
            delete newCart[compositeKey];
          }
        }
      }
      
      // Apply BOGO logic if there's an active Large pizza BOGO offer
      return applyPizzaBogoLogic(newCart, menuItems, offers);
    });
  };

  const clearCart = () => {
    setCart({});
    // localStorage will be cleared automatically by the useEffect
  };

  const getItemCount = () => {
    return Object.values(cart).reduce((total, item) => total + item.quantity, 0);
  };

  const getTotalAmount = () => {
    return Object.values(cart).reduce((total, item) => total + (item.item.price * item.quantity), 0);
  };


  return (
    <CartContext.Provider value={{
      cart,
      setCart,
      cafe,
      setCafe,
      menuItems,
      setMenuItems,
      offers,
      setOffers,
      addToCart,
      removeFromCart,
      clearCart,
      getItemCount,
      getTotalAmount
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
