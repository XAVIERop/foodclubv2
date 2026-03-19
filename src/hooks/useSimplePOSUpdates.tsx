import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface Order {
  id: string;
  order_number: string;
  status: string;
  payment_status?: 'pending' | 'paid' | 'failed' | 'refunded';
  payment_method?: string;
  order_type?: string;
  total_amount: number;
  created_at: string;
  cafe_id: string;
  user_id: string;
}

interface UseSimplePOSUpdatesProps {
  cafeId: string | null;
  onNewOrder?: (order: Order) => void;
  onOrderUpdate?: (order: Order) => void;
}

export const useSimplePOSUpdates = ({
  cafeId,
  onNewOrder,
  onOrderUpdate
}: UseSimplePOSUpdatesProps) => {
  const { toast } = useToast();
  const [isConnected, setIsConnected] = useState(false);
  const [lastOrderTime, setLastOrderTime] = useState<string | null>(null);
  const [lastUpdateTime, setLastUpdateTime] = useState<string | null>(null);

  const shouldTriggerNewOrderAlert = useCallback((order: Order) => {
    const paymentStatus = order.payment_status || 'paid';
    const paymentMethod = (order.payment_method || '').toLowerCase();
    const isOnlinePrepaid = paymentMethod === 'razorpay' || paymentMethod === 'phonepe';
    const isDineIn = order.order_type === 'dine_in' || order.order_type === 'table_order';

    // Dine-in/table orders are actionable immediately even if payment is pending.
    if (isDineIn) {
      return true;
    }

    // Do not trigger cafe alerts when online payment is still pending.
    if (isOnlinePrepaid && paymentStatus !== 'paid') {
      return false;
    }

    // For COD/cash and other flows, keep existing immediate alert behavior.
    return true;
  }, []);

  // Simple polling-based updates instead of complex subscriptions
  useEffect(() => {
    if (!cafeId) {
      setIsConnected(false);
      return;
    }

    console.log('🔌 Simple POS: Setting up polling for cafe:', cafeId);
    setIsConnected(true);

    // Poll every 3 seconds for both new orders and order updates
    const pollInterval = setInterval(async () => {
      try {
        // Check for new orders (created_at changes)
        const { data: newOrders, error: newOrdersError } = await supabase
          .from('orders')
          .select('*')
          .eq('cafe_id', cafeId)
          .order('created_at', { ascending: false })
          .limit(1);

        if (newOrdersError) {
          console.error('❌ Simple POS: New orders polling error:', newOrdersError);
        } else if (newOrders && newOrders.length > 0) {
          const latestOrder = newOrders[0];
          const orderTime = latestOrder.created_at;
          
          if (lastOrderTime && orderTime > lastOrderTime) {
            // Always update baseline first to avoid duplicate triggers.
            setLastOrderTime(orderTime);

            // Additional check: Only trigger for orders in 'received' status
            if (latestOrder.status === 'received' && shouldTriggerNewOrderAlert(latestOrder)) {
              onNewOrder?.(latestOrder);

              toast({
                title: "New Order!",
                description: `Order #${latestOrder.order_number} received`,
              });
            } else if (latestOrder.status === 'received') {
              console.log(
                '🔕 Simple POS: Suppressing new-order alert until payment confirmation:',
                latestOrder.order_number,
                {
                  payment_method: latestOrder.payment_method,
                  payment_status: latestOrder.payment_status,
                  order_type: latestOrder.order_type,
                }
              );
            }
          } else if (!lastOrderTime) {
            // First time, just set the baseline
            setLastOrderTime(orderTime);
          }
        }

        // Check for order updates (status_updated_at OR updated_at changes)
        // This catches both status changes and payment_status changes
        const { data: updatedOrders, error: updatedOrdersError } = await supabase
          .from('orders')
          .select('*')
          .eq('cafe_id', cafeId)
          .or('status_updated_at.not.is.null,updated_at.not.is.null')
          .order('updated_at', { ascending: false })
          .limit(10);

        if (updatedOrdersError) {
          console.error('❌ Simple POS: Order updates polling error:', updatedOrdersError);
        } else if (updatedOrders && updatedOrders.length > 0) {
          const latestUpdate = updatedOrders[0];
          // Use updated_at to catch payment_status changes (not just status changes)
          const updateTime = latestUpdate.updated_at || latestUpdate.status_updated_at;
          
          if (lastUpdateTime && updateTime > lastUpdateTime) {
            setLastUpdateTime(updateTime);
            onOrderUpdate?.(latestUpdate);
            
            console.log('🔄 Simple POS: Order updated:', latestUpdate.order_number, {
              status: latestUpdate.status,
              payment_status: latestUpdate.payment_status,
              updateTime
            });
          } else if (!lastUpdateTime) {
            // First time, just set the baseline
            setLastUpdateTime(updateTime);
          }
        }
      } catch (error) {
        console.error('❌ Simple POS: Polling exception:', error);
      }
    }, 3000); // Poll every 3 seconds for faster updates

    return () => {
      console.log('🧹 Simple POS: Cleaning up polling');
      clearInterval(pollInterval);
      setIsConnected(false);
    };
  }, [cafeId, lastOrderTime, lastUpdateTime, onNewOrder, onOrderUpdate, shouldTriggerNewOrderAlert, toast]);

  // Manual refresh function
  const refreshOrders = useCallback(async () => {
    if (!cafeId) return [];

    try {
      console.log('🔄 Simple POS: Manual refresh...');
      
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('cafe_id', cafeId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) {
        console.error('❌ Simple POS: Refresh error:', error);
        throw error;
      }

      console.log('✅ Simple POS: Refresh successful:', data?.length || 0);
      return data || [];
    } catch (error) {
      console.error('❌ Simple POS: Refresh exception:', error);
      throw error;
    }
  }, [cafeId]);

  // Test connection function
  const testConnection = useCallback(async () => {
    if (!cafeId) return false;

    try {
      console.log('🧪 Simple POS: Testing connection...');
      
      const { data, error } = await supabase
        .from('orders')
        .select('count')
        .eq('cafe_id', cafeId)
        .limit(1);

      if (error) {
        console.error('❌ Simple POS: Connection test failed:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('❌ Simple POS: Connection test error:', error);
      return false;
    }
  }, [cafeId]);

  return {
    isConnected,
    lastOrderTime,
    refreshOrders,
    testConnection
  };
};

export default useSimplePOSUpdates;
