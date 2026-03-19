import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Clock, ChefHat, CheckCircle, Bell, RefreshCw, Volume2, VolumeX } from 'lucide-react';
import { format } from 'date-fns';

interface KOTOrder {
  id: string;
  order_number: string;
  status: string;
  order_type: string;
  table_number: string | null;
  delivery_block: string | null;
  customer_name: string | null;
  created_at: string;
  items: { id: string; name: string; quantity: number; special_instructions: string | null }[];
}

const KitchenDisplay = () => {
  const { profile } = useAuth();
  const [orders, setOrders] = useState<KOTOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [cafeId, setCafeId] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [lastOrderCount, setLastOrderCount] = useState(0);

  useEffect(() => {
    if (profile?.cafe_id) {
      setCafeId(profile.cafe_id);
    }
  }, [profile]);

  useEffect(() => {
    if (!cafeId) return;
    fetchOrders();

    const channel = supabase
      .channel('kitchen-orders')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `cafe_id=eq.${cafeId}` }, () => {
        fetchOrders();
      })
      .subscribe();

    const interval = setInterval(fetchOrders, 30000);
    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
    };
  }, [cafeId]);

  useEffect(() => {
    if (orders.length > lastOrderCount && lastOrderCount > 0 && soundEnabled) {
      try {
        const audio = new Audio('/notification.mp3');
        audio.play().catch(() => {});
      } catch {}
    }
    setLastOrderCount(orders.length);
  }, [orders.length]);

  const fetchOrders = async () => {
    if (!cafeId) return;
    const { data } = await supabase
      .from('orders')
      .select('id, order_number, status, order_type, table_number, delivery_block, customer_name, created_at')
      .eq('cafe_id', cafeId)
      .in('status', ['received', 'preparing'])
      .order('created_at', { ascending: true });

    if (data) {
      const orderIds = data.map(o => o.id);
      let itemsMap: Record<string, KOTOrder['items']> = {};

      if (orderIds.length > 0) {
        const { data: itemsData } = await supabase
          .from('order_items')
          .select('order_id, id, menu_item_name, quantity, special_instructions')
          .in('order_id', orderIds);

        if (itemsData) {
          itemsData.forEach((item: any) => {
            if (!itemsMap[item.order_id]) itemsMap[item.order_id] = [];
            itemsMap[item.order_id].push({
              id: item.id,
              name: item.menu_item_name,
              quantity: item.quantity,
              special_instructions: item.special_instructions
            });
          });
        }
      }

      setOrders(data.map(o => ({
        ...o,
        order_type: o.order_type || 'delivery',
        items: itemsMap[o.id] || []
      })));
    }
    setLoading(false);
  };

  const updateStatus = async (orderId: string, newStatus: string) => {
    const { data, error } = await supabase.functions.invoke('update-order-status-secure', {
      body: { orderId, newStatus },
    });
    if (error || !data?.success) {
      console.error('❌ KitchenDisplay: failed to update order status', error || data?.error);
      return;
    }
    fetchOrders();
  };

  const getTimeSince = (dateStr: string) => {
    const mins = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    return `${Math.floor(mins / 60)}h ${mins % 60}m`;
  };

  const getOrderTypeLabel = (order: KOTOrder) => {
    if (order.order_type === 'dine_in' || order.order_type === 'table_order') {
      return order.table_number ? `Table ${order.table_number}` : 'Dine-in';
    }
    if (order.order_type === 'takeaway') return 'Takeaway';
    return order.delivery_block ? `Delivery (${order.delivery_block})` : 'Delivery';
  };

  const getOrderTypeColor = (type: string) => {
    if (type === 'dine_in' || type === 'table_order') return 'bg-purple-500';
    if (type === 'takeaway') return 'bg-blue-500';
    return 'bg-green-500';
  };

  const newOrders = orders.filter(o => o.status === 'received');
  const preparingOrders = orders.filter(o => o.status === 'preparing');

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <RefreshCw className="w-8 h-8 text-white animate-spin" />
      </div>
    );
  }

  if (!cafeId) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center text-white">
        <p>No cafe assigned. Please log in with a cafe account.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <ChefHat className="w-6 h-6 text-orange-400" />
          <h1 className="text-xl font-bold text-white">Kitchen Display</h1>
          <Badge className="bg-orange-500 text-white">{orders.length} active</Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="text-gray-400 hover:text-white"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </Button>
          <Button variant="ghost" size="sm" onClick={fetchOrders} className="text-gray-400 hover:text-white">
            <RefreshCw className="w-4 h-4" />
          </Button>
          <span className="text-sm text-gray-500">{format(new Date(), 'HH:mm')}</span>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center mt-32 text-gray-500">
          <ChefHat className="w-16 h-16 mb-4 opacity-30" />
          <p className="text-lg">No pending orders</p>
          <p className="text-sm mt-1">New orders will appear here automatically</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {/* New orders first, then preparing */}
          {[...newOrders, ...preparingOrders].map(order => {
            const isNew = order.status === 'received';
            const mins = Math.floor((Date.now() - new Date(order.created_at).getTime()) / 60000);
            const isUrgent = mins > 15;

            return (
              <Card
                key={order.id}
                className={`border-2 transition-all ${
                  isNew
                    ? isUrgent ? 'border-red-500 bg-red-950/30 animate-pulse' : 'border-orange-500 bg-gray-800'
                    : 'border-blue-500 bg-gray-800'
                }`}
              >
                <CardContent className="p-3">
                  {/* Header */}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-bold text-white">#{order.order_number}</span>
                      <Badge className={`${getOrderTypeColor(order.order_type)} text-white text-[10px]`}>
                        {getOrderTypeLabel(order)}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className={`w-3 h-3 ${isUrgent ? 'text-red-400' : 'text-gray-400'}`} />
                      <span className={`text-xs font-medium ${isUrgent ? 'text-red-400' : 'text-gray-400'}`}>
                        {getTimeSince(order.created_at)}
                      </span>
                    </div>
                  </div>

                  {order.customer_name && (
                    <p className="text-xs text-gray-400 mb-2">{order.customer_name}</p>
                  )}

                  {/* Items */}
                  <div className="space-y-1.5 mb-3">
                    {order.items.map(item => (
                      <div key={item.id} className="flex items-start gap-2">
                        <span className="text-sm font-bold text-orange-400 w-6 text-right flex-shrink-0">
                          {item.quantity}×
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-white font-medium">{item.name}</p>
                          {item.special_instructions && (
                            <p className="text-xs text-yellow-400 italic mt-0.5">
                              {item.special_instructions}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Action */}
                  {isNew ? (
                    <Button
                      size="sm"
                      className="w-full bg-orange-500 hover:bg-orange-600 text-white"
                      onClick={() => updateStatus(order.id, 'preparing')}
                    >
                      <ChefHat className="w-3.5 h-3.5 mr-1.5" />
                      Start Preparing
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      className="w-full bg-green-600 hover:bg-green-700 text-white"
                      onClick={() => updateStatus(order.id, 'on_the_way')}
                    >
                      <CheckCircle className="w-3.5 h-3.5 mr-1.5" />
                      Ready
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default KitchenDisplay;
