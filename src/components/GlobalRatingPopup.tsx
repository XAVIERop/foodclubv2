import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { RatingPopup } from './RatingPopup';
import { useQueryClient } from '@tanstack/react-query';

/**
 * Global component that monitors for completed orders and shows rating popup
 * This works from anywhere in the app, not just order confirmation pages
 */
export const GlobalRatingPopup = () => {
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();
  const [showRatingPopup, setShowRatingPopup] = useState(false);
  const [currentOrder, setCurrentOrder] = useState<{
    orderId: string;
    orderNumber: string;
    cafeId: string;
    cafeName: string;
  } | null>(null);
  const [cafeRating, setCafeRating] = useState<{ average: number; total: number } | null>(null);
  const ratedOrdersRef = useRef<Set<string>>(new Set());
  const dismissedOrdersRef = useRef<Set<string>>(new Set());
  const previousOrderStatusesRef = useRef<Map<string, string>>(new Map());
  
  // Check if user is a cafe owner or staff (they shouldn't see rating popups)
  const isCafeOwnerOrStaff = profile?.user_type === 'cafe_owner' || profile?.user_type === 'cafe_staff';

  // Load dismissed orders from localStorage on mount
  useEffect(() => {
    if (user) {
      try {
        const stored = localStorage.getItem(`dismissed_ratings_${user.id}`);
        if (stored) {
          const dismissed = JSON.parse(stored);
          dismissedOrdersRef.current = new Set(dismissed);
          console.log('📝 Loaded dismissed orders from localStorage:', dismissed);
        }
      } catch (error) {
        console.error('Error loading dismissed orders:', error);
      }
    }
  }, [user]);

  // Check for already-completed unrated orders on mount
  useEffect(() => {
    // Don't show rating popup for cafe owners/staff
    if (!user || isCafeOwnerOrStaff) return;

    const checkCompletedOrders = async () => {
      try {
        // Get recently completed orders (last 24 hours) that haven't been rated
        // Exclude manual orders (order_number starts with 'MO-')
        const { data, error } = await supabase
          .from('orders')
          .select('id, order_number, cafe_id, has_rating, cafes(id, name, average_rating, total_ratings)')
          .eq('user_id', user.id)
          .eq('status', 'completed')
          .eq('has_rating', false)
          .gte('completed_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
          .order('completed_at', { ascending: false })
          .limit(1);

        if (error) {
          console.error('Error checking completed orders:', error);
          return;
        }

        if (data && data.length > 0 && !showRatingPopup) {
          const order = data[0];
          
          // Exclude manual orders (order_number starts with 'MO-')
          if (order.order_number?.startsWith('MO-')) {
            console.log('🔔 GlobalRatingPopup: Skipping manual order:', order.id);
            return;
          }
          
          if ((order as any).cafes) {
            const cafe = (order as any).cafes;
            
            // Only show if not already rated and not dismissed
            if (!ratedOrdersRef.current.has(order.id) && !dismissedOrdersRef.current.has(order.id)) {
              console.log('🎉 GlobalRatingPopup: Found unrated completed order on mount:', order.id);

              setCurrentOrder({
                orderId: order.id,
                orderNumber: order.order_number,
                cafeId: cafe.id,
                cafeName: cafe.name || 'Cafe'
              });

              setCafeRating({
                average: cafe.average_rating || 0,
                total: cafe.total_ratings || 0
              });

              setTimeout(() => {
                setShowRatingPopup(true);
              }, 1000);
            }
          }
        }
      } catch (error) {
        console.error('Error in checkCompletedOrders:', error);
      }
    };

    checkCompletedOrders();
  }, [user, showRatingPopup, isCafeOwnerOrStaff]);

  // Monitor order status changes via real-time subscription
  useEffect(() => {
    // Don't show rating popup for cafe owners/staff
    if (!user || isCafeOwnerOrStaff) {
      // Clear state when user logs out or is cafe owner/staff
      setShowRatingPopup(false);
      setCurrentOrder(null);
      setCafeRating(null);
      ratedOrdersRef.current.clear();
      dismissedOrdersRef.current.clear();
      previousOrderStatusesRef.current.clear();
      return;
    }

    console.log('🔔 GlobalRatingPopup: Setting up real-time subscription for user:', user.id);

    // Set up real-time subscription for order updates
    const channel = supabase
      .channel(`global-rating-popup-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `user_id=eq.${user.id}`
        },
        async (payload) => {
          const updatedOrder = payload.new as any;
          const oldOrder = payload.old as any;
          const orderId = updatedOrder.id;

          console.log('🔔 GlobalRatingPopup: Order update received:', {
            orderId,
            oldStatus: oldOrder?.status,
            newStatus: updatedOrder.status,
            hasRating: updatedOrder.has_rating
          });

          // Check if order just became completed
          if (
            updatedOrder.status === 'completed' &&
            oldOrder?.status !== 'completed' &&
            !ratedOrdersRef.current.has(orderId) &&
            !dismissedOrdersRef.current.has(orderId) &&
            !showRatingPopup
          ) {
            console.log('🎉 GlobalRatingPopup: Order completed, checking if needs rating');

            // Check if order has been rated and is not a manual order
            try {
              const { data, error } = await supabase
                .from('orders')
                .select('has_rating, cafe_id, order_number, cafes(id, name, average_rating, total_ratings)')
                .eq('id', orderId)
                .single();

              if (error) {
                console.error('Error checking order rating:', error);
                return;
              }

              // Exclude manual orders (order_number starts with 'MO-')
              if (data?.order_number?.startsWith('MO-')) {
                console.log('🔔 GlobalRatingPopup: Skipping manual order:', orderId);
                return;
              }

              if (data && !data.has_rating && (data as any).cafes && !dismissedOrdersRef.current.has(orderId)) {
                const cafe = (data as any).cafes;
                
                console.log('🎉 GlobalRatingPopup: Showing rating popup for order:', orderId);

                // Set current order for popup
                setCurrentOrder({
                  orderId: orderId,
                  orderNumber: data.order_number,
                  cafeId: cafe.id,
                  cafeName: cafe.name || 'Cafe'
                });

                // Fetch fresh cafe rating data to ensure we have the latest average
                const { data: freshCafeData } = await supabase
                  .from('cafes')
                  .select('average_rating, total_ratings')
                  .eq('id', cafe.id)
                  .single();
                
                // Set cafe rating with fresh data
                setCafeRating({
                  average: freshCafeData?.average_rating || cafe.average_rating || 0,
                  total: freshCafeData?.total_ratings || cafe.total_ratings || 0
                });

                // Show popup after a short delay
                setTimeout(() => {
                  setShowRatingPopup(true);
                }, 1500);
              } else {
                console.log('🔔 GlobalRatingPopup: Order already rated or no cafe data');
              }
            } catch (error) {
              console.error('Error in checkOrderRating:', error);
            }
          }

          // Update previous status
          previousOrderStatusesRef.current.set(orderId, updatedOrder.status);
        }
      )
      .subscribe();

    return () => {
      console.log('🔔 GlobalRatingPopup: Cleaning up subscription');
      supabase.removeChannel(channel);
    };
  }, [user, showRatingPopup, isCafeOwnerOrStaff]);

  // Handle rating submission
  const handleRatingSubmitted = async () => {
    if (currentOrder) {
      // Mark this order as rated to prevent showing popup again
      ratedOrdersRef.current.add(currentOrder.orderId);
      
      // Wait for database to update (trigger should fire)
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Refresh cafe rating data to show updated average
      try {
        // Try multiple times to ensure we get the updated value
        let freshCafeData = null;
        for (let i = 0; i < 3; i++) {
          const { data, error } = await supabase
            .from('cafes')
            .select('average_rating, total_ratings')
            .eq('id', currentOrder.cafeId)
            .single();
          
          if (!error && data) {
            freshCafeData = data;
            break;
          }
          await new Promise(resolve => setTimeout(resolve, 300));
        }
        
        if (freshCafeData) {
          setCafeRating({
            average: freshCafeData.average_rating || 0,
            total: freshCafeData.total_ratings || 0
          });
          console.log('✅ Updated cafe rating after submission:', freshCafeData);
          console.log('   This is the average of ALL users, not just the latest rating');
        } else {
          console.error('❌ Failed to fetch updated cafe rating');
        }
      } catch (error) {
        console.error('Error refreshing cafe rating:', error);
      }
      
      // Invalidate queries to refresh cafe data across the app
      queryClient.invalidateQueries(['cafes']);
      queryClient.invalidateQueries(['cafe', currentOrder.cafeId]);
      
      // Close popup
      setShowRatingPopup(false);
      
      // Clear current order after a delay
      setTimeout(() => {
        setCurrentOrder(null);
        setCafeRating(null);
      }, 500);
      
      // Also remove from dismissed orders if it was there (shouldn't be, but just in case)
      dismissedOrdersRef.current.delete(currentOrder.orderId);
      if (user) {
        try {
          const dismissedArray = Array.from(dismissedOrdersRef.current);
          localStorage.setItem(`dismissed_ratings_${user.id}`, JSON.stringify(dismissedArray));
        } catch (error) {
          console.error('Error updating dismissed orders:', error);
        }
      }
    }
  };

  // Handle popup close
  const handleClose = () => {
    if (currentOrder) {
      // Mark this order as dismissed to prevent showing popup again
      dismissedOrdersRef.current.add(currentOrder.orderId);
      
      // Save to localStorage to persist across page refreshes
      if (user) {
        try {
          const dismissedArray = Array.from(dismissedOrdersRef.current);
          localStorage.setItem(`dismissed_ratings_${user.id}`, JSON.stringify(dismissedArray));
          console.log('📝 Saved dismissed order to localStorage:', currentOrder.orderId);
        } catch (error) {
          console.error('Error saving dismissed orders:', error);
        }
      }
    }
    
    setShowRatingPopup(false);
    // Clear current order after a delay
    setTimeout(() => {
      setCurrentOrder(null);
      setCafeRating(null);
    }, 300);
  };

  if (!currentOrder || !showRatingPopup) return null;

  return (
    <RatingPopup
      orderId={currentOrder.orderId}
      orderNumber={currentOrder.orderNumber}
      cafeId={currentOrder.cafeId}
      cafeName={currentOrder.cafeName}
      averageRating={cafeRating?.average || 0}
      totalRatings={cafeRating?.total || 0}
      open={showRatingPopup}
      onClose={handleClose}
      onRatingSubmitted={handleRatingSubmitted}
    />
  );
};

