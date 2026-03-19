import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { getTableOptions } from '@/utils/tableMapping';
import { Clock, Users, ArrowRight, RefreshCw, UtensilsCrossed } from 'lucide-react';
import { format } from 'date-fns';

interface TableManagementProps {
  cafeId: string;
  cafeName: string;
}

interface TableOrder {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  table_number: string;
  customer_name: string | null;
  created_at: string;
  items: { name: string; quantity: number }[];
}

const TableManagement: React.FC<TableManagementProps> = ({ cafeId, cafeName }) => {
  const [orders, setOrders] = useState<TableOrder[]>([]);
  const [selectedTable, setSelectedTable] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const tables = useMemo(() => getTableOptions(cafeName), [cafeName]);

  useEffect(() => {
    fetchOrders();
    const channel = supabase
      .channel('table-mgmt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `cafe_id=eq.${cafeId}` }, () => fetchOrders())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [cafeId]);

  const fetchOrders = async () => {
    const { data } = await supabase
      .from('orders')
      .select('id, order_number, status, total_amount, table_number, customer_name, created_at')
      .eq('cafe_id', cafeId)
      .in('status', ['received', 'preparing', 'out_for_delivery'])
      .in('order_type', ['dine_in', 'table_order'])
      .not('table_number', 'is', null)
      .order('created_at', { ascending: true });

    if (data) {
      const orderIds = data.map(o => o.id);
      let itemsMap: Record<string, { name: string; quantity: number }[]> = {};
      if (orderIds.length > 0) {
        const { data: itemsData } = await supabase
          .from('order_items')
          .select('order_id, menu_item_name, quantity')
          .in('order_id', orderIds);
        if (itemsData) {
          itemsData.forEach((item: any) => {
            if (!itemsMap[item.order_id]) itemsMap[item.order_id] = [];
            itemsMap[item.order_id].push({ name: item.menu_item_name, quantity: item.quantity });
          });
        }
      }
      setOrders(data.map(o => ({ ...o, table_number: o.table_number || '', items: itemsMap[o.id] || [] })));
    }
    setLoading(false);
  };

  const tableStatus = useMemo(() => {
    const status: Record<number, { occupied: boolean; orders: TableOrder[] }> = {};
    tables.forEach(t => { status[t] = { occupied: false, orders: [] }; });
    orders.forEach(o => {
      const tNum = parseInt(o.table_number);
      if (!isNaN(tNum) && status[tNum]) {
        status[tNum].occupied = true;
        status[tNum].orders.push(o);
      }
    });
    return status;
  }, [tables, orders]);

  const occupiedCount = Object.values(tableStatus).filter(t => t.occupied).length;
  const availableCount = tables.length - occupiedCount;

  const selectedTableOrders = selectedTable ? (tableStatus[selectedTable]?.orders || []) : [];

  const getTimeSince = (dateStr: string) => {
    const mins = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m`;
    return `${Math.floor(mins / 60)}h ${mins % 60}m`;
  };

  const markCompleted = async (orderId: string) => {
    const { data, error } = await supabase.functions.invoke('update-order-status-secure', {
      body: { orderId, newStatus: 'completed' },
    });
    if (error || !data?.success) {
      console.error('❌ TableManagement: failed to mark order complete', error || data?.error);
      return;
    }
    fetchOrders();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="w-5 h-5 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="flex items-center gap-4">
        <h3 className="text-base font-semibold flex items-center gap-2">
          <UtensilsCrossed className="w-4 h-4" />
          Table Map — {cafeName}
        </h3>
        <Badge className="bg-green-100 text-green-700">{availableCount} available</Badge>
        <Badge className="bg-orange-100 text-orange-700">{occupiedCount} occupied</Badge>
        <Button variant="ghost" size="sm" onClick={fetchOrders} className="ml-auto">
          <RefreshCw className="w-3.5 h-3.5" />
        </Button>
      </div>

      {/* Table Grid */}
      <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 gap-2">
        {tables.map(tableNum => {
          const status = tableStatus[tableNum];
          const isOccupied = status?.occupied;
          const orderCount = status?.orders?.length || 0;
          const oldest = isOccupied ? status.orders[0] : null;
          const mins = oldest ? Math.floor((Date.now() - new Date(oldest.created_at).getTime()) / 60000) : 0;
          const isLong = mins > 30;

          return (
            <button
              key={tableNum}
              onClick={() => setSelectedTable(tableNum)}
              className={`relative p-3 rounded-xl border-2 transition-all text-center ${
                isOccupied
                  ? isLong
                    ? 'bg-red-50 border-red-300 hover:border-red-400'
                    : 'bg-orange-50 border-orange-300 hover:border-orange-400'
                  : 'bg-green-50 border-green-200 hover:border-green-400'
              }`}
            >
              <span className={`text-lg font-bold ${isOccupied ? (isLong ? 'text-red-700' : 'text-orange-700') : 'text-green-700'}`}>
                {tableNum}
              </span>
              {isOccupied && (
                <div className="mt-1">
                  <span className="text-[10px] text-gray-500">{getTimeSince(oldest!.created_at)}</span>
                  {orderCount > 1 && (
                    <Badge className="text-[9px] px-1 py-0 ml-1 bg-gray-200 text-gray-600">{orderCount}</Badge>
                  )}
                </div>
              )}
              {!isOccupied && (
                <p className="text-[10px] text-green-600 mt-1">Free</p>
              )}
            </button>
          );
        })}
      </div>

      {/* Table Detail Dialog */}
      <Dialog open={selectedTable !== null} onOpenChange={(open) => { if (!open) setSelectedTable(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Table {selectedTable}</DialogTitle>
          </DialogHeader>
          {selectedTableOrders.length === 0 ? (
            <div className="text-center py-6 text-gray-400">
              <UtensilsCrossed className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Table is available</p>
            </div>
          ) : (
            <div className="space-y-3">
              {selectedTableOrders.map(order => (
                <Card key={order.id} className="border-gray-200">
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold text-sm">#{order.order_number}</span>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-xs capitalize">{order.status}</Badge>
                        <span className="text-xs text-gray-400">{getTimeSince(order.created_at)}</span>
                      </div>
                    </div>
                    {order.customer_name && (
                      <p className="text-xs text-gray-500 mb-1.5">{order.customer_name}</p>
                    )}
                    <div className="space-y-1 mb-2">
                      {order.items.map((item, i) => (
                        <div key={i} className="flex justify-between text-sm">
                          <span className="text-gray-700">{item.quantity}× {item.name}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t">
                      <span className="font-bold text-sm">₹{order.total_amount}</span>
                      {order.status !== 'completed' && (
                        <Button size="sm" variant="outline" onClick={() => markCompleted(order.id)}>
                          Complete & Free Table
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TableManagement;
