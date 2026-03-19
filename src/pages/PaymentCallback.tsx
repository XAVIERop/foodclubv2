/**
 * Payment Callback Page
 * Handles redirect from PhonePe and Razorpay after payment completion
 * Verifies payment status and updates order accordingly
 */

import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { CheckCircle, XCircle, Loader2, AlertCircle } from 'lucide-react';
import { phonePeService } from '@/services/phonePeService';
import { supabase } from '@/integrations/supabase/client';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

const PaymentCallback = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'failed' | 'pending'>('loading');
  const [message, setMessage] = useState('');
  const [orderId, setOrderId] = useState<string | null>(null);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);

  useEffect(() => {
    const verifyPayment = async () => {
      try {
        const orderIdParam = searchParams.get('orderId');
        const statusParam = searchParams.get('status');
        const merchantTransactionId = searchParams.get('merchantTransactionId');
        const code = searchParams.get('code');
        const errorParam = searchParams.get('error');
        const paymentMethodParam = searchParams.get('paymentMethod');

        if (!orderIdParam || orderIdParam === 'pending') {
          setStatus('failed');
          setMessage('Invalid payment callback. Please contact support at +91 96258 51220.');
          return;
        }

        const { data: initialOrder, error: initialOrderError } = await supabase
          .from('orders')
          .select('id, order_number, payment_status, payment_method')
          .eq('id', orderIdParam)
          .single();

        if (initialOrderError || !initialOrder) {
          console.error('❌ [Payment Callback] Order not found:', initialOrderError);
          setStatus('failed');
          setMessage('Order not found. Please contact support at +91 96258 51220.');
          return;
        }

        setOrderId(initialOrder.id);
        setOrderNumber(initialOrder.order_number);

        const isRazorpay =
          paymentMethodParam === 'razorpay' ||
          initialOrder.payment_method === 'razorpay' ||
          statusParam !== null;
        const isPhonePe =
          paymentMethodParam === 'phonepe' ||
          initialOrder.payment_method === 'phonepe' ||
          merchantTransactionId !== null ||
          code !== null;
        const gateway = isPhonePe ? 'phonepe' : isRazorpay ? 'razorpay' : null;

        // Important: client never writes payment_status directly from callback params.
        // We only trigger server-side verification and read canonical DB state.
        if (gateway === 'phonepe' && merchantTransactionId) {
          await phonePeService.checkPaymentStatus(merchantTransactionId);
        }

        const { data: latestOrder, error: latestOrderError } = await supabase
          .from('orders')
          .select('id, payment_status')
          .eq('id', initialOrder.id)
          .single();

        if (latestOrderError || !latestOrder) {
          console.error('❌ [Payment Callback] Failed to fetch latest order state:', latestOrderError);
          setStatus('pending');
          setMessage('Payment status is being verified. Please check your order status in a moment.');
          return;
        }

        const txQuery = supabase
          .from('payment_transactions')
          .select('status, gateway')
          .eq('order_id', initialOrder.id)
          .order('created_at', { ascending: false })
          .limit(1);
        const { data: txRows } = gateway ? await txQuery.eq('gateway', gateway) : await txQuery;
        const latestTx = txRows?.[0];

        if (latestOrder.payment_status === 'paid' || latestTx?.status === 'success') {
          setStatus('success');
          setMessage('Payment successful! Your order has been confirmed.');
          return;
        }

        if (
          latestTx?.status === 'failed' ||
          statusParam === 'failed' ||
          statusParam === 'cancelled' ||
          code === 'PAYMENT_ERROR' ||
          code === 'PAYMENT_CANCELLED'
        ) {
          setStatus('failed');
          setMessage(errorParam || 'Payment failed. You can retry payment from your order page.');
          return;
        }

        if (latestTx?.status === 'pending' || latestTx?.status === 'processing') {
          setStatus('pending');
          setMessage('Payment is being processed. Please wait a moment and check your order status.');
          return;
        }

        setStatus('pending');
        setMessage('Payment status is being verified. Please check your order status in a moment.');

      } catch (error) {
        console.error('❌ [Payment Callback] Error:', error);
        setStatus('failed');
        setMessage(error instanceof Error ? error.message : 'An error occurred while processing payment.');
      }
    };

    verifyPayment();
  }, [searchParams, navigate]);

  const handleViewOrder = () => {
    if (orderId) {
      navigate(`/order-confirmation/${orderId}`);
    } else {
      navigate('/orders');
    }
  };

  const handleRetryPayment = () => {
    if (orderId) {
      navigate(`/order-confirmation/${orderId}?retry=true`);
    } else {
      navigate('/orders');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />
      
      <main className="flex-1 container mx-auto px-4 py-8 max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Payment Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {status === 'loading' && (
              <div className="flex flex-col items-center justify-center py-8 space-y-4">
                <Loader2 className="w-12 h-12 animate-spin text-primary" />
                <p className="text-lg text-gray-600">Verifying payment status...</p>
              </div>
            )}

            {status === 'success' && (
              <div className="space-y-4">
                <Alert className="border-green-500 bg-green-50">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  <AlertTitle className="text-green-800">Payment Successful!</AlertTitle>
                  <AlertDescription className="text-green-700">
                    {message}
                    {orderNumber && (
                      <p className="mt-2 font-semibold">Order Number: {orderNumber}</p>
                    )}
                  </AlertDescription>
                </Alert>
                <div className="flex gap-4">
                  <Button onClick={handleViewOrder} className="flex-1">
                    View Order
                  </Button>
                  <Button onClick={() => navigate('/')} variant="outline" className="flex-1">
                    Continue Shopping
                  </Button>
                </div>
              </div>
            )}

            {status === 'failed' && (
              <div className="space-y-4">
                <Alert variant="destructive">
                  <XCircle className="h-5 w-5" />
                  <AlertTitle>Payment Failed</AlertTitle>
                  <AlertDescription>
                    {message}
                    {orderNumber && (
                      <p className="mt-2 font-medium">Order Number: {orderNumber}</p>
                    )}
                    <p className="mt-2 text-sm">
                      Don't worry — your order has been saved. You can retry the payment below or from your Orders page.
                    </p>
                  </AlertDescription>
                </Alert>
                <div className="flex gap-4">
                  <Button onClick={handleRetryPayment} className="flex-1 bg-orange-500 hover:bg-orange-600">
                    Retry Payment
                  </Button>
                  <Button onClick={() => navigate('/orders')} variant="outline" className="flex-1">
                    My Orders
                  </Button>
                </div>
              </div>
            )}

            {status === 'pending' && (
              <div className="space-y-4">
                <Alert>
                  <AlertCircle className="h-5 w-5" />
                  <AlertTitle>Payment Processing</AlertTitle>
                  <AlertDescription>
                    {message}
                    {orderNumber && (
                      <p className="mt-2 font-semibold">Order Number: {orderNumber}</p>
                    )}
                    <p className="mt-2 text-sm text-gray-600">
                      Your payment is being processed. This may take a few moments. 
                      You will receive a confirmation email once the payment is verified.
                    </p>
                  </AlertDescription>
                </Alert>
                <div className="flex gap-4">
                  <Button onClick={handleViewOrder} className="flex-1">
                    Check Order Status
                  </Button>
                  <Button onClick={() => navigate('/')} variant="outline" className="flex-1">
                    Go Home
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      <Footer />
    </div>
  );
};

export default PaymentCallback;









