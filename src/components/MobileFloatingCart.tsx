import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { useCart } from '@/hooks/useCart';

const MobileFloatingCart: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
  // Safely get cart context with error handling
  let cartContext;
  try {
    cartContext = useCart();
  } catch (error) {
    // If CartProvider is not available, return null
    console.warn('MobileFloatingCart: CartProvider not available', error);
    return null;
  }
  
  const { getItemCount, getTotalAmount, cart, cafe, clearCart } = cartContext;
  
  const itemCount = getItemCount();
  const totalAmount = getTotalAmount();

  // Don't render if no items in cart
  if (itemCount === 0) return null;
  
  // Don't render on checkout page (has its own payment bar)
  if (location.pathname.includes('/checkout')) return null;
  
  // Don't render on table order pages (they have their own cart button)
  if (location.pathname.includes('/table-order')) return null;
  
  // Don't render on auth page (user shouldn't see cart while signing in/up)
  if (location.pathname.includes('/auth')) return null;
  
  // Don't render for Dev Sweets (no online ordering)
  const isDevSweets = cafe?.name && (cafe.name.toLowerCase().includes('dev') && cafe.name.toLowerCase().includes('sweet'));
  if (isDevSweets) return null;

  const handleViewCart = () => {
    // Navigate to checkout - cart data will come from global context
    // Allow navigation even if cafe is null (cart context will handle it)
    if (itemCount > 0) {
      // Check if we're on SWJ page - check pathname or URL params
      const isSWJPage = location.pathname.includes('/swj') || 
                       new URLSearchParams(location.search).get('swj') === 'true';
      
      // Build checkout URL with SWJ parameter if needed
      let checkoutUrl = '/checkout';
      if (isSWJPage && cafe?.id) {
        checkoutUrl = `/checkout?cafe=${cafe.id}&swj=true`;
      } else if (isSWJPage) {
        checkoutUrl = '/checkout?swj=true';
      } else if (cafe?.id) {
        checkoutUrl = `/checkout?cafe=${cafe.id}`;
      }
      
      navigate(checkoutUrl);
    }
  };

  const handleClearCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to remove all items from your cart?')) {
      clearCart();
    }
  };

  return (
    <div className="fixed bottom-20 left-4 right-4 bg-green-600 text-white p-3 rounded-lg shadow-lg z-[10000] block lg:hidden">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <span className="font-medium text-sm">
            {itemCount} {itemCount === 1 ? 'Item' : 'Items'} added
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={handleClearCart}
            onTouchStart={(e) => {
              e.stopPropagation();
            }}
            onMouseDown={(e) => e.stopPropagation()}
            className="min-w-[44px] min-h-[44px] p-2 hover:bg-white/20 active:bg-white/30 rounded-full transition-colors flex items-center justify-center relative z-[10001]"
            style={{ touchAction: 'manipulation', pointerEvents: 'auto' }}
            aria-label="Clear cart"
            type="button"
          >
            <X className="w-5 h-5 pointer-events-none" />
          </button>
          <button 
            onClick={handleViewCart}
            className="bg-white text-green-600 px-4 py-2 rounded-md font-medium text-sm hover:bg-gray-100 active:bg-gray-200 transition-colors flex items-center space-x-1 min-h-[44px]"
            style={{ touchAction: 'manipulation' }}
            type="button"
          >
            <span>View Cart</span>
            <span>&gt;</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default MobileFloatingCart;
