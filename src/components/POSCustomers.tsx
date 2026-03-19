import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import {
  Search, Users, Phone, ShoppingBag, IndianRupee, Star, Clock, TrendingUp
} from 'lucide-react';
import { format } from 'date-fns';

interface POSCustomersProps {
  cafeId: string;
}

interface CustomerData {
  phone: string;
  name: string;
  user_id: string | null;
  total_orders: number;
  total_spent: number;
  last_order_at: string;
  avg_order: number;
  recent_items: string[];
}

interface CustomerOrder {
  id: string;
  order_number: string;
  total_amount: number;
  status: string;
  order_type: string;
  payment_method: string;
  created_at: string;
}

const formatCurrency = (amount: number) => `₹${amount.toFixed(0)}`;

const POSCustomers: React.FC<POSCustomersProps> = ({ cafeId }) => {
  const { toast } = useToast();
  const [customers, setCustomers] = useState<CustomerData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerData | null>(null);
  const [customerOrders, setCustomerOrders] = useState<CustomerOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  useEffect(() => {
    fetchCustomers();
  }, [cafeId]);

  const fetchCustomers = async () => {
    setLoading(true);

    const { data: ordersData } = await supabase
      .from('orders')
      .select('phone_number, customer_name, user_id, total_amount, created_at')
      .eq('cafe_id', cafeId)
      .neq('status', 'cancelled')
      .not('phone_number', 'is', null)
      .order('created_at', { ascending: false });

    if (ordersData) {
      const customerMap: Record<string, CustomerData> = {};

      ordersData.forEach((order: any) => {
        const phone = order.phone_number?.trim();
        if (!phone) return;

        if (!customerMap[phone]) {
          customerMap[phone] = {
            phone,
            name: order.customer_name || '',
            user_id: order.user_id,
            total_orders: 0,
            total_spent: 0,
            last_order_at: order.created_at,
            avg_order: 0,
            recent_items: []
          };
        }
        customerMap[phone].total_orders++;
        customerMap[phone].total_spent += order.total_amount || 0;
        if (order.customer_name && !customerMap[phone].name) {
          customerMap[phone].name = order.customer_name;
        }
      });

      const customerList = Object.values(customerMap).map(c => ({
        ...c,
        avg_order: c.total_orders > 0 ? c.total_spent / c.total_orders : 0
      }));

      customerList.sort((a, b) => b.total_spent - a.total_spent);
      setCustomers(customerList);
    }
    setLoading(false);
  };

  const fetchCustomerOrders = async (phone: string) => {
    setLoadingOrders(true);
    const { data } = await supabase
      .from('orders')
      .select('id, order_number, total_amount, status, order_type, payment_method, created_at')
      .eq('cafe_id', cafeId)
      .eq('phone_number', phone)
      .order('created_at', { ascending: false })
      .limit(20);

    setCustomerOrders(data || []);
    setLoadingOrders(false);
  };

  const filteredCustomers = useMemo(() => {
    if (!searchQuery) return customers;
    const q = searchQuery.toLowerCase();
    return customers.filter(c =>
      c.phone.includes(q) || (c.name && c.name.toLowerCase().includes(q))
    );
  }, [customers, searchQuery]);

  const totalCustomers = customers.length;
  const repeatCustomers = customers.filter(c => c.total_orders > 1).length;
  const topSpender = customers[0];

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="w-5 h-5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-3 text-center">
            <Users className="w-5 h-5 mx-auto text-blue-500 mb-1" />
            <p className="text-xl font-bold">{totalCustomers}</p>
            <p className="text-xs text-gray-500">Total Customers</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <TrendingUp className="w-5 h-5 mx-auto text-green-500 mb-1" />
            <p className="text-xl font-bold">{repeatCustomers}</p>
            <p className="text-xs text-gray-500">Repeat Customers</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <Star className="w-5 h-5 mx-auto text-yellow-500 mb-1" />
            <p className="text-xl font-bold">{topSpender ? formatCurrency(topSpender.total_spent) : '₹0'}</p>
            <p className="text-xs text-gray-500">Top Spender</p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          placeholder="Search by name or phone..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Customer List */}
      <div className="space-y-2">
        {filteredCustomers.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center text-gray-400">
              <Users className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p>No customers found</p>
            </CardContent>
          </Card>
        ) : (
          filteredCustomers.slice(0, 50).map(customer => (
            <Card
              key={customer.phone}
              className="cursor-pointer hover:border-orange-300 transition-colors"
              onClick={() => {
                setSelectedCustomer(customer);
                fetchCustomerOrders(customer.phone);
              }}
            >
              <CardContent className="p-3 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-gray-500">
                    {customer.name ? customer.name[0].toUpperCase() : '#'}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {customer.name || 'Unknown'}
                  </p>
                  <p className="text-xs text-gray-500 flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    {customer.phone}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-semibold text-gray-900">{formatCurrency(customer.total_spent)}</p>
                  <p className="text-xs text-gray-500">{customer.total_orders} orders</p>
                </div>
                {customer.total_orders >= 5 && (
                  <Badge className="bg-yellow-100 text-yellow-700 text-xs flex-shrink-0">Loyal</Badge>
                )}
              </CardContent>
            </Card>
          ))
        )}
        {filteredCustomers.length > 50 && (
          <p className="text-center text-sm text-gray-400">Showing 50 of {filteredCustomers.length} customers</p>
        )}
      </div>

      {/* Customer Detail Dialog */}
      <Dialog open={selectedCustomer !== null} onOpenChange={(open) => { if (!open) setSelectedCustomer(null); }}>
        <DialogContent className="sm:max-w-md max-h-[80vh] overflow-y-auto">
          {selectedCustomer && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center">
                    <span className="text-lg font-bold text-orange-600">
                      {selectedCustomer.name ? selectedCustomer.name[0].toUpperCase() : '#'}
                    </span>
                  </div>
                  <div>
                    <p>{selectedCustomer.name || 'Unknown'}</p>
                    <p className="text-sm font-normal text-gray-500">{selectedCustomer.phone}</p>
                  </div>
                </DialogTitle>
              </DialogHeader>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-2 my-3">
                <div className="text-center p-2 bg-gray-50 rounded-lg">
                  <p className="text-lg font-bold">{selectedCustomer.total_orders}</p>
                  <p className="text-xs text-gray-500">Orders</p>
                </div>
                <div className="text-center p-2 bg-gray-50 rounded-lg">
                  <p className="text-lg font-bold">{formatCurrency(selectedCustomer.total_spent)}</p>
                  <p className="text-xs text-gray-500">Spent</p>
                </div>
                <div className="text-center p-2 bg-gray-50 rounded-lg">
                  <p className="text-lg font-bold">{formatCurrency(selectedCustomer.avg_order)}</p>
                  <p className="text-xs text-gray-500">Avg Order</p>
                </div>
              </div>

              {/* Order History */}
              <h4 className="text-sm font-semibold mb-2">Recent Orders</h4>
              {loadingOrders ? (
                <div className="text-center py-4 text-gray-400 text-sm">Loading...</div>
              ) : customerOrders.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-4">No orders found</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {customerOrders.map(order => (
                    <div key={order.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                      <div>
                        <span className="text-sm font-medium">#{order.order_number}</span>
                        <p className="text-xs text-gray-400">
                          {format(new Date(order.created_at), 'dd MMM, hh:mm a')}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-semibold">{formatCurrency(order.total_amount)}</span>
                        <p className="text-xs text-gray-400 capitalize">{order.payment_method || 'cod'}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default POSCustomers;
