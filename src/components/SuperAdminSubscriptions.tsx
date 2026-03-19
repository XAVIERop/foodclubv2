import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { 
  Search, 
  Plus, 
  Edit, 
  RefreshCw, 
  DollarSign, 
  Calendar,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock
} from 'lucide-react';
import { format } from 'date-fns';

interface SubscriptionHistory {
  id: string;
  cafe_id: string;
  amount: number;
  payment_date: string;
  payment_method: string | null;
  transaction_id: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  cafe?: {
    name: string;
  };
}

interface Cafe {
  id: string;
  name: string;
  subscription_status: string;
  subscription_plan: string;
  monthly_subscription_fee: number;
  subscription_start_date: string | null;
  subscription_end_date: string | null;
  last_payment_date: string | null;
  next_payment_date: string | null;
}

interface SuperAdminSubscriptionsProps {
  cafes: Cafe[];
}

const SuperAdminSubscriptions: React.FC<SuperAdminSubscriptionsProps> = ({ cafes }) => {
  const { toast } = useToast();
  const [subscriptionHistory, setSubscriptionHistory] = useState<SubscriptionHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCafeFilter, setSelectedCafeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isEditSubscriptionModalOpen, setIsEditSubscriptionModalOpen] = useState(false);
  const [selectedCafe, setSelectedCafe] = useState<Cafe | null>(null);
  const [paymentFormData, setPaymentFormData] = useState({
    cafe_id: '',
    amount: '',
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'bank_transfer',
    transaction_id: '',
    status: 'completed',
    notes: ''
  });
  const [subscriptionFormData, setSubscriptionFormData] = useState({
    subscription_status: 'active',
    subscription_plan: 'basic',
    monthly_subscription_fee: '',
    subscription_start_date: '',
    subscription_end_date: '',
    next_payment_date: ''
  });

  // Fetch subscription history
  const fetchSubscriptionHistory = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('subscription_history')
        .select(`
          *,
          cafe:cafes(name)
        `)
        .order('payment_date', { ascending: false });

      if (error) throw error;
      setSubscriptionHistory(data || []);
    } catch (error: any) {
      console.error('Error fetching subscription history:', error);
      toast({
        title: "Error",
        description: "Failed to load subscription history",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscriptionHistory();
  }, []);

  // Calculate statistics
  const stats = {
    totalRevenue: subscriptionHistory
      .filter(h => h.status === 'completed')
      .reduce((sum, h) => sum + Number(h.amount), 0),
    monthlyRevenue: subscriptionHistory
      .filter(h => {
        const paymentDate = new Date(h.payment_date);
        const now = new Date();
        return h.status === 'completed' &&
               paymentDate.getMonth() === now.getMonth() &&
               paymentDate.getFullYear() === now.getFullYear();
      })
      .reduce((sum, h) => sum + Number(h.amount), 0),
    pendingPayments: subscriptionHistory.filter(h => h.status === 'pending').length,
    activeSubscriptions: cafes.filter(c => c.subscription_status === 'active').length
  };

  // Filter subscription history
  const filteredHistory = subscriptionHistory.filter(item => {
    const matchesSearch = item.cafe?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         item.transaction_id?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCafe = selectedCafeFilter === 'all' || item.cafe_id === selectedCafeFilter;
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    return matchesSearch && matchesCafe && matchesStatus;
  });

  const handleRecordPayment = async () => {
    try {
      if (!paymentFormData.cafe_id || !paymentFormData.amount || !paymentFormData.payment_date) {
        toast({
          title: "Validation Error",
          description: "Please fill in all required fields",
          variant: "destructive"
        });
        return;
      }

      const paymentDate = new Date(paymentFormData.payment_date);
      paymentDate.setHours(12, 0, 0, 0);

      // Insert payment record
      const { error: historyError } = await supabase
        .from('subscription_history')
        .insert({
          cafe_id: paymentFormData.cafe_id,
          amount: parseFloat(paymentFormData.amount),
          payment_date: paymentDate.toISOString(),
          payment_method: paymentFormData.payment_method || null,
          transaction_id: paymentFormData.transaction_id || null,
          status: paymentFormData.status,
          notes: paymentFormData.notes || null
        });

      if (historyError) throw historyError;

      // Update cafe's last_payment_date and next_payment_date
      const { error: cafeError } = await supabase
        .from('cafes')
        .update({
          last_payment_date: paymentDate.toISOString(),
          next_payment_date: new Date(paymentDate.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()
        })
        .eq('id', paymentFormData.cafe_id);

      if (cafeError) throw cafeError;

      toast({
        title: "Success",
        description: "Payment recorded successfully",
      });
      setIsPaymentModalOpen(false);
      setPaymentFormData({
        cafe_id: '',
        amount: '',
        payment_date: new Date().toISOString().split('T')[0],
        payment_method: 'bank_transfer',
        transaction_id: '',
        status: 'completed',
        notes: ''
      });
      fetchSubscriptionHistory();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to record payment",
        variant: "destructive"
      });
    }
  };

  const handleUpdateSubscription = async () => {
    if (!selectedCafe) return;

    try {
      const updateData: any = {
        subscription_status: subscriptionFormData.subscription_status,
        subscription_plan: subscriptionFormData.subscription_plan,
        monthly_subscription_fee: subscriptionFormData.monthly_subscription_fee ? 
          parseFloat(subscriptionFormData.monthly_subscription_fee) : selectedCafe.monthly_subscription_fee
      };

      if (subscriptionFormData.subscription_start_date) {
        updateData.subscription_start_date = new Date(subscriptionFormData.subscription_start_date).toISOString();
      }
      if (subscriptionFormData.subscription_end_date) {
        updateData.subscription_end_date = new Date(subscriptionFormData.subscription_end_date).toISOString();
      }
      if (subscriptionFormData.next_payment_date) {
        updateData.next_payment_date = new Date(subscriptionFormData.next_payment_date).toISOString();
      }

      const { error } = await supabase
        .from('cafes')
        .update(updateData)
        .eq('id', selectedCafe.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Subscription updated successfully",
      });
      setIsEditSubscriptionModalOpen(false);
      setSelectedCafe(null);
      // Refresh cafes list (parent component should handle this)
      window.location.reload();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update subscription",
        variant: "destructive"
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      'completed': 'default',
      'pending': 'secondary',
      'failed': 'destructive',
      'refunded': 'outline'
    };
    return <Badge variant={variants[status] || 'outline'}>{status}</Badge>;
  };

  const getSubscriptionStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      'active': 'default',
      'inactive': 'secondary',
      'suspended': 'destructive',
      'trial': 'outline',
      'expired': 'destructive'
    };
    return <Badge variant={variants[status] || 'outline'}>{status}</Badge>;
  };

  return (
    <>
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                <p className="text-2xl font-bold">₹{stats.totalRevenue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</p>
              </div>
              <DollarSign className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Monthly Revenue</p>
                <p className="text-2xl font-bold">₹{stats.monthlyRevenue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Active Subscriptions</p>
                <p className="text-2xl font-bold">{stats.activeSubscriptions}</p>
              </div>
              <CheckCircle2 className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Pending Payments</p>
                <p className="text-2xl font-bold text-red-600">{stats.pendingPayments}</p>
              </div>
              <AlertCircle className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Subscriptions Management */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Cafe Subscriptions</CardTitle>
              <CardDescription>Manage subscription status and plans for all cafes</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {cafes.map((cafe) => (
              <Card key={cafe.id}>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <h3 className="font-semibold">{cafe.name}</h3>
                        {getSubscriptionStatusBadge(cafe.subscription_status)}
                        <Badge variant="outline">{cafe.subscription_plan}</Badge>
                        <span className="text-sm text-gray-600">₹{cafe.monthly_subscription_fee}/month</span>
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                        {cafe.next_payment_date && (
                          <span>Next Payment: {format(new Date(cafe.next_payment_date), 'MMM dd, yyyy')}</span>
                        )}
                        {cafe.last_payment_date && (
                          <span>Last Payment: {format(new Date(cafe.last_payment_date), 'MMM dd, yyyy')}</span>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedCafe(cafe);
                        setSubscriptionFormData({
                          subscription_status: cafe.subscription_status,
                          subscription_plan: cafe.subscription_plan,
                          monthly_subscription_fee: cafe.monthly_subscription_fee.toString(),
                          subscription_start_date: cafe.subscription_start_date ? 
                            new Date(cafe.subscription_start_date).toISOString().split('T')[0] : '',
                          subscription_end_date: cafe.subscription_end_date ? 
                            new Date(cafe.subscription_end_date).toISOString().split('T')[0] : '',
                          next_payment_date: cafe.next_payment_date ? 
                            new Date(cafe.next_payment_date).toISOString().split('T')[0] : ''
                        });
                        setIsEditSubscriptionModalOpen(true);
                      }}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Payment History */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Payment History</CardTitle>
              <CardDescription>View and record subscription payments</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button onClick={fetchSubscriptionHistory} variant="outline" size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
              <Button onClick={() => {
                setPaymentFormData({
                  cafe_id: '',
                  amount: '',
                  payment_date: new Date().toISOString().split('T')[0],
                  payment_method: 'bank_transfer',
                  transaction_id: '',
                  status: 'completed',
                  notes: ''
                });
                setIsPaymentModalOpen(true);
              }} size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Record Payment
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <Label>Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search by cafe or transaction ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label>Filter by Cafe</Label>
              <Select value={selectedCafeFilter} onValueChange={setSelectedCafeFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Cafes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Cafes</SelectItem>
                  {cafes.map(cafe => (
                    <SelectItem key={cafe.id} value={cafe.id}>{cafe.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Filter by Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                  <SelectItem value="refunded">Refunded</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Payment History List */}
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            </div>
          ) : filteredHistory.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No payment records found
            </div>
          ) : (
            <div className="space-y-2">
              {filteredHistory.map((payment) => (
                <Card key={payment.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold">{payment.cafe?.name || 'Unknown Cafe'}</h3>
                          {getStatusBadge(payment.status)}
                        </div>
                        <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                          <span className="font-semibold text-lg text-gray-900">₹{Number(payment.amount).toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                          <span>{format(new Date(payment.payment_date), 'MMM dd, yyyy')}</span>
                          {payment.payment_method && <span>Method: {payment.payment_method}</span>}
                          {payment.transaction_id && <span>TX: {payment.transaction_id}</span>}
                        </div>
                        {payment.notes && (
                          <p className="text-sm text-gray-600 mt-1">{payment.notes}</p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Record Payment Modal */}
      <Dialog open={isPaymentModalOpen} onOpenChange={setIsPaymentModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
            <DialogDescription>Record a subscription payment for a cafe</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="payment-cafe">Cafe *</Label>
              <Select value={paymentFormData.cafe_id} onValueChange={(value) => setPaymentFormData({ ...paymentFormData, cafe_id: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a cafe" />
                </SelectTrigger>
                <SelectContent>
                  {cafes.map(cafe => (
                    <SelectItem key={cafe.id} value={cafe.id}>{cafe.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="payment-amount">Amount (₹) *</Label>
                <Input
                  id="payment-amount"
                  type="number"
                  value={paymentFormData.amount}
                  onChange={(e) => setPaymentFormData({ ...paymentFormData, amount: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              <div>
                <Label htmlFor="payment-date">Payment Date *</Label>
                <Input
                  id="payment-date"
                  type="date"
                  value={paymentFormData.payment_date}
                  onChange={(e) => setPaymentFormData({ ...paymentFormData, payment_date: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="payment-method">Payment Method</Label>
                <Select value={paymentFormData.payment_method} onValueChange={(value) => setPaymentFormData({ ...paymentFormData, payment_method: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                    <SelectItem value="upi">UPI</SelectItem>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="cheque">Cheque</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="payment-status">Status</Label>
                <Select value={paymentFormData.status} onValueChange={(value) => setPaymentFormData({ ...paymentFormData, status: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                    <SelectItem value="refunded">Refunded</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="payment-transaction-id">Transaction ID</Label>
              <Input
                id="payment-transaction-id"
                value={paymentFormData.transaction_id}
                onChange={(e) => setPaymentFormData({ ...paymentFormData, transaction_id: e.target.value })}
                placeholder="Optional transaction reference"
              />
            </div>
            <div>
              <Label htmlFor="payment-notes">Notes</Label>
              <textarea
                id="payment-notes"
                value={paymentFormData.notes}
                onChange={(e) => setPaymentFormData({ ...paymentFormData, notes: e.target.value })}
                className="w-full min-h-[80px] px-3 py-2 border rounded-md"
                placeholder="Additional notes..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPaymentModalOpen(false)}>Cancel</Button>
            <Button onClick={handleRecordPayment}>Record Payment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Subscription Modal */}
      <Dialog open={isEditSubscriptionModalOpen} onOpenChange={setIsEditSubscriptionModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Subscription</DialogTitle>
            <DialogDescription>Update subscription details for {selectedCafe?.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="sub-status">Subscription Status *</Label>
                <Select value={subscriptionFormData.subscription_status} onValueChange={(value) => setSubscriptionFormData({ ...subscriptionFormData, subscription_status: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                    <SelectItem value="trial">Trial</SelectItem>
                    <SelectItem value="expired">Expired</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="sub-plan">Subscription Plan *</Label>
                <Select value={subscriptionFormData.subscription_plan} onValueChange={(value) => setSubscriptionFormData({ ...subscriptionFormData, subscription_plan: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="basic">Basic</SelectItem>
                    <SelectItem value="pro">Pro</SelectItem>
                    <SelectItem value="enterprise">Enterprise</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="sub-fee">Monthly Subscription Fee (₹) *</Label>
              <Input
                id="sub-fee"
                type="number"
                value={subscriptionFormData.monthly_subscription_fee}
                onChange={(e) => setSubscriptionFormData({ ...subscriptionFormData, monthly_subscription_fee: e.target.value })}
                placeholder="0.00"
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="sub-start-date">Start Date</Label>
                <Input
                  id="sub-start-date"
                  type="date"
                  value={subscriptionFormData.subscription_start_date}
                  onChange={(e) => setSubscriptionFormData({ ...subscriptionFormData, subscription_start_date: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="sub-end-date">End Date</Label>
                <Input
                  id="sub-end-date"
                  type="date"
                  value={subscriptionFormData.subscription_end_date}
                  onChange={(e) => setSubscriptionFormData({ ...subscriptionFormData, subscription_end_date: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="sub-next-payment">Next Payment Date</Label>
                <Input
                  id="sub-next-payment"
                  type="date"
                  value={subscriptionFormData.next_payment_date}
                  onChange={(e) => setSubscriptionFormData({ ...subscriptionFormData, next_payment_date: e.target.value })}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditSubscriptionModalOpen(false)}>Cancel</Button>
            <Button onClick={handleUpdateSubscription}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default SuperAdminSubscriptions;



