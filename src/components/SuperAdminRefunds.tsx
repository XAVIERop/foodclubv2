import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { razorpayService } from '@/services/razorpayService';
import { phonePeService } from '@/services/phonePeService';
import { 
  RefreshCw, 
  Search, 
  DollarSign, 
  AlertCircle,
  CheckCircle,
  XCircle,
  Clock,
  CreditCard,
  Smartphone
} from 'lucide-react';

interface RefundOrder {
  id: string;
  order_number: string;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  status: string;
  created_at: string;
  cancelled_at?: string;
  cancellation_reason?: string;
  refund_approval_status?: string | null;
  cancelled_by?: string;
  user_id?: string;
  cafe?: {
    name: string;
  };
  user?: {
    full_name: string;
    email: string;
  };
  payment_transaction?: {
    gateway_transaction_id: string;
    gateway_order_id: string;
    gateway: string;
    amount: number;
    status: string;
  };
}

const SuperAdminRefunds: React.FC = () => {
  const { toast } = useToast();
  const [orders, setOrders] = useState<RefundOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingRefund, setProcessingRefund] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchRefundOrders();
  }, []);

  const fetchRefundOrders = async () => {
    try {
      setLoading(true);
      
      // Fetch cancelled orders that were paid online
      const { data: cancelledOrders, error: ordersError } = await supabase
        .from('orders')
        .select(`
          id,
          order_number,
          total_amount,
          payment_method,
          payment_status,
          status,
          created_at,
          cancelled_at,
          cancellation_reason,
          refund_approval_status,
          cancelled_by,
          user_id,
          cafe:cafes(name),
          user:profiles!orders_user_id_fkey(full_name, email)
        `)
        .eq('status', 'cancelled')
        .in('payment_method', ['razorpay', 'phonepe'])
        .eq('payment_status', 'paid')
        .order('created_at', { ascending: false });

      if (ordersError) throw ordersError;

      // Fetch payment transactions for these orders
      const orderIds = cancelledOrders?.map(o => o.id) || [];
      const { data: transactions, error: transactionsError } = await supabase
        .from('payment_transactions')
        .select('order_id, gateway_transaction_id, gateway_order_id, gateway, amount, status')
        .in('order_id', orderIds)
        .eq('status', 'success')
        .order('created_at', { ascending: false });

      if (transactionsError) throw transactionsError;

      // Merge orders with their payment transactions
      const ordersWithTransactions = (cancelledOrders || []).map(order => {
        const transaction = transactions?.find(t => t.order_id === order.id);
        return {
          ...order,
          payment_transaction: transaction || undefined
        };
      });

      setOrders(ordersWithTransactions as RefundOrder[]);
    } catch (error: any) {
      console.error('Error fetching refund orders:', error);
      toast({
        title: "Error",
        description: "Failed to load refund orders",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRefund = async (order: RefundOrder) => {
    if (!order.payment_transaction) {
      toast({
        title: "Error",
        description: "Payment transaction not found for this order",
        variant: "destructive"
      });
      return;
    }

    setProcessingRefund(order.id);
    try {
      const { gateway, gateway_transaction_id, gateway_order_id, amount } = order.payment_transaction;

      let refundResult;
      
      if (gateway === 'razorpay') {
        refundResult = await razorpayService.initiateRefund({
          paymentId: gateway_transaction_id,
          amount: amount,
          refundReason: `Super Admin refund for cancelled order: ${order.order_number}`
        });
      } else if (gateway === 'phonepe') {
        refundResult = await phonePeService.initiateRefund({
          transactionId: gateway_transaction_id,
          merchantTransactionId: gateway_order_id,
          amount: amount * 100, // Convert to paise
          refundReason: `Super Admin refund for cancelled order: ${order.order_number}`
        });
      } else {
        throw new Error(`Unsupported payment gateway: ${gateway}`);
      }

      if (refundResult.success) {
        // Update order payment status to refunded
        const { error: updateError } = await supabase
          .from('orders')
          .update({ payment_status: 'refunded' })
          .eq('id', order.id);

        if (updateError) throw updateError;

        toast({
          title: "Refund Processed",
          description: `Refund of ₹${amount.toFixed(2)} has been initiated for order ${order.order_number}`,
        });

        // Refresh the list
        await fetchRefundOrders();
      } else {
        throw new Error(refundResult.error?.message || 'Refund failed');
      }
    } catch (error: any) {
      console.error('Error processing refund:', error);
      toast({
        title: "Refund Failed",
        description: error.message || "Failed to process refund. Please try again.",
        variant: "destructive"
      });
    } finally {
      setProcessingRefund(null);
    }
  };

  const filteredOrders = orders.filter(order =>
    order.order_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    order.cafe?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    order.user?.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    order.user?.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const pendingApproval = filteredOrders.filter(o => o.refund_approval_status === 'pending');
  const pendingRefunds = filteredOrders.filter(o => 
    o.payment_status === 'paid' && 
    (o.refund_approval_status === null || o.refund_approval_status === 'approved')
  );
  const processedRefunds = filteredOrders.filter(o => o.payment_status === 'refunded');
  const totalPendingAmount = pendingRefunds.reduce((sum, o) => sum + o.total_amount, 0);
  const totalApprovalPendingAmount = pendingApproval.reduce((sum, o) => sum + o.total_amount, 0);

  if (loading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-center py-8">
            <RefreshCw className="h-6 w-6 animate-spin text-gray-400" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Pending Refunds</p>
                <p className="text-2xl font-bold text-yellow-600">{pendingRefunds.length}</p>
              </div>
              <Clock className="h-8 w-8 text-yellow-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Pending Amount</p>
                <p className="text-2xl font-bold text-red-600">₹{totalPendingAmount.toFixed(2)}</p>
              </div>
              <DollarSign className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Processed Refunds</p>
                <p className="text-2xl font-bold text-green-600">{processedRefunds.length}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Refund Management</CardTitle>
              <CardDescription>Process refunds for cancelled paid orders</CardDescription>
            </div>
            <Button onClick={fetchRefundOrders} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by order number, cafe, or customer..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Orders List */}
          <div className="space-y-4">
            {filteredOrders.length === 0 ? (
              <div className="text-center py-8">
                <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No refund orders found</p>
              </div>
            ) : (
              filteredOrders.map((order) => {
                const isCustomerCancellation = order.cancelled_by === order.user_id;
                const needsApproval = order.refund_approval_status === 'pending';
                const isApproved = order.refund_approval_status === 'approved';
                const isRejected = order.refund_approval_status === 'rejected';
                
                return (
                <Card key={order.id} className={
                  needsApproval ? 'border-orange-200 bg-orange-50' :
                  order.payment_status === 'paid' ? 'border-yellow-200 bg-yellow-50' : 
                  'border-green-200 bg-green-50'
                }>
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-semibold text-lg">Order #{order.order_number}</h3>
                          {needsApproval && (
                            <Badge className="bg-orange-500 text-white">
                              ⚠️ Awaiting Approval
                            </Badge>
                          )}
                          {isApproved && (
                            <Badge className="bg-blue-500 text-white">
                              ✓ Approved
                            </Badge>
                          )}
                          {isRejected && (
                            <Badge className="bg-red-500 text-white">
                              ✗ Rejected
                            </Badge>
                          )}
                          {!needsApproval && !isApproved && !isRejected && (
                            <Badge className={order.payment_status === 'paid' ? 'bg-yellow-500' : 'bg-green-500'}>
                              {order.payment_status === 'paid' ? 'Pending Refund' : 'Refunded'}
                            </Badge>
                          )}
                          <Badge variant="outline" className="flex items-center gap-1">
                            {order.payment_method === 'razorpay' ? (
                              <CreditCard className="h-3 w-3" />
                            ) : (
                              <Smartphone className="h-3 w-3" />
                            )}
                            {order.payment_method.toUpperCase()}
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 mt-3 text-sm">
                          <div>
                            <p className="text-gray-600">Amount:</p>
                            <p className="font-semibold text-lg">₹{order.total_amount.toFixed(2)}</p>
                          </div>
                          <div>
                            <p className="text-gray-600">Cafe:</p>
                            <p className="font-medium">{order.cafe?.name || 'Unknown'}</p>
                          </div>
                          <div>
                            <p className="text-gray-600">Customer:</p>
                            <p className="font-medium">{order.user?.full_name || 'Unknown'}</p>
                            <p className="text-xs text-gray-500">{order.user?.email}</p>
                          </div>
                          <div>
                            <p className="text-gray-600">Cancelled:</p>
                            <p className="font-medium">
                              {order.cancelled_at 
                                ? new Date(order.cancelled_at).toLocaleString()
                                : new Date(order.created_at).toLocaleString()}
                            </p>
                          </div>
                        </div>

                        {isCustomerCancellation && (
                          <div className="mt-3 p-2 bg-blue-100 rounded text-sm">
                            <p className="text-blue-800 font-medium">ℹ️ Customer Cancellation</p>
                            <p className="text-blue-700 text-xs">This order was cancelled by the customer and requires approval for refund.</p>
                          </div>
                        )}
                        
                        {order.cancellation_reason && (
                          <div className="mt-3 p-2 bg-gray-100 rounded text-sm">
                            <p className="text-gray-600 font-medium">Cancellation Reason:</p>
                            <p className="text-gray-800">{order.cancellation_reason}</p>
                          </div>
                        )}

                        {order.payment_transaction && (
                          <div className="mt-3 p-2 bg-blue-50 rounded text-xs">
                            <p className="text-gray-600 font-medium">Payment Details:</p>
                            <p>Gateway: {order.payment_transaction.gateway.toUpperCase()}</p>
                            <p>Transaction ID: {order.payment_transaction.gateway_transaction_id}</p>
                          </div>
                        )}
                      </div>

                      <div className="ml-4 flex flex-col gap-2">
                        {needsApproval && (
                          <>
                            <Button
                              onClick={() => handleApproveRefund(order, true)}
                              className="bg-green-500 hover:bg-green-600"
                            >
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Approve Refund
                            </Button>
                            <Button
                              onClick={() => handleApproveRefund(order, false)}
                              variant="destructive"
                              size="sm"
                            >
                              <XCircle className="h-4 w-4 mr-2" />
                              Reject
                            </Button>
                          </>
                        )}
                        
                        {isApproved && order.payment_status === 'paid' && order.payment_transaction && (
                          <Button
                            onClick={() => handleRefund(order)}
                            disabled={processingRefund === order.id}
                          >
                            {processingRefund === order.id ? (
                              <>
                                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                                Processing...
                              </>
                            ) : (
                              <>
                                <DollarSign className="h-4 w-4 mr-2" />
                                Process Refund
                              </>
                            )}
                          </Button>
                        )}
                        
                        {!needsApproval && !isApproved && !isRejected && order.payment_status === 'paid' && order.payment_transaction && (
                          <Button
                            onClick={() => handleRefund(order)}
                            disabled={processingRefund === order.id}
                          >
                            {processingRefund === order.id ? (
                              <>
                                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                                Processing...
                              </>
                            ) : (
                              <>
                                <DollarSign className="h-4 w-4 mr-2" />
                                Process Refund
                              </>
                            )}
                          </Button>
                        )}
                      </div>

                      {order.payment_status === 'refunded' && (
                        <div className="ml-4 flex items-center text-green-600">
                          <CheckCircle className="h-5 w-5 mr-2" />
                          <span className="font-medium">Refunded</span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
              })
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SuperAdminRefunds;

