import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { canCancelByRole } from '@/constants/cancellation';
// Refunds are now handled by Super Admin only - removed automatic refund logic

interface CafeCancellationDialogProps {
  orderId: string;
  orderNumber: string;
  onCancel: () => void;
  trigger: React.ReactNode;
  onTriggerClick?: () => void;
  onClose?: () => void; // Called when dialog is closed/dismissed without canceling
}

const CafeCancellationDialog: React.FC<CafeCancellationDialogProps> = ({
  orderId,
  orderNumber,
  onCancel,
  trigger,
  onTriggerClick,
  onClose
}) => {
  const [isOpen, setIsOpen] = useState(false);
  
  // Auto-open dialog when component mounts if trigger is hidden (for programmatic opening)
  useEffect(() => {
    if (trigger && React.isValidElement(trigger) && (trigger.props as any)?.style?.display === 'none') {
      setIsOpen(true);
    }
  }, [trigger]);
  const [reason, setReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);
  const [orderPaymentInfo, setOrderPaymentInfo] = useState<{
    payment_status: string;
    payment_method: string;
    total_amount: number;
  } | null>(null);
  const { toast } = useToast();
  const { user, profile } = useAuth();

  // Fetch order payment info when dialog opens
  useEffect(() => {
    if (isOpen) {
      const fetchOrderPaymentInfo = async () => {
        const { data, error } = await supabase
          .from('orders')
          .select('payment_status, payment_method, total_amount')
          .eq('id', orderId)
          .single();

        if (!error && data) {
          setOrderPaymentInfo({
            payment_status: data.payment_status || 'paid',
            payment_method: data.payment_method || 'cod',
            total_amount: data.total_amount || 0
          });
        }
      };
      fetchOrderPaymentInfo();
    }
  }, [isOpen, orderId]);

  const handleCancel = async () => {
    if (!canCancelByRole(profile?.user_type)) {
      toast({
        title: "Unauthorized",
        description: "Only cafe staff/owner or super admin can cancel this order.",
        variant: "destructive"
      });
      return;
    }

    if (!reason.trim()) {
      toast({
        title: "Reason Required",
        description: "Please provide a reason for cancellation",
        variant: "destructive"
      });
      return;
    }

    setIsCancelling(true);
    try {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }

      // Note: Refunds must be processed by Super Admin only
      // Check if order was paid online - inform that refund needs super admin approval
      const needsRefund = orderPaymentInfo?.payment_status === 'paid' && 
                         (orderPaymentInfo.payment_method === 'razorpay' || orderPaymentInfo.payment_method === 'phonepe');

      if (needsRefund) {
        toast({
          title: "Refund Required",
          description: "This order was paid online. The refund must be processed by a Super Admin. Order will be cancelled, but refund will be pending.",
          variant: "default"
        });
      }

      // Cancel the order
      const { data, error } = await supabase.rpc('cancel_order_with_reason', {
        p_order_id: orderId,
        p_cancelled_by: user.id,
        p_cancellation_reason: `Cafe cancellation: ${reason}`
      });

      if (error) throw error;

      // Handle new JSONB response format
      if (data && typeof data === 'object' && 'success' in data) {
        if (!data.success) {
          throw new Error(data.error || 'Failed to cancel order');
        }
      }

      toast({
        title: "Order Cancelled",
        description: `Order #${orderNumber} has been cancelled successfully${needsRefund ? '. Refund has been processed.' : ''}`,
      });

      // Reset form
      setReason('');
      setIsOpen(false);
      
      // Call parent callback after a small delay to ensure state is updated
      setTimeout(() => {
        onCancel();
      }, 100);
    } catch (error) {
      console.error('Error cancelling order:', error);
      toast({
        title: "Cancellation Failed",
        description: "Failed to cancel order. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsCancelling(false);
    }
  };

  const handleOpenChange = (open: boolean) => {
    if (!isCancelling) {
      setIsOpen(open);
      if (!open) {
        // Reset form when closing
        setReason('');
        // Notify parent that dialog was closed/dismissed
        if (onClose) {
          onClose();
        }
      }
    }
  };

  const handleTriggerClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsOpen(true);
    onTriggerClick?.();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <div onClick={handleTriggerClick}>
        {trigger}
      </div>
      <DialogContent 
        className="sm:max-w-md z-[10003] pointer-events-auto"
        onClick={(e) => e.stopPropagation()}
        onPointerDownOutside={(e) => {
          // Prevent closing when clicking outside if cancelling
          if (isCancelling) {
            e.preventDefault();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-600">
            <AlertTriangle className="w-5 h-5" />
            Cancel Order #{orderNumber}
          </DialogTitle>
          <DialogDescription>
            This action will permanently cancel the order. Please provide the required authentication and reason.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Reason Field */}
          <div className="space-y-2">
            <Label htmlFor="cancellation-reason">Cancellation Reason *</Label>
            <Textarea
              id="cancellation-reason"
              placeholder="Please provide a reason for cancelling this order..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              onClick={(e) => e.stopPropagation()}
              onFocus={(e) => e.stopPropagation()}
              disabled={isCancelling}
              rows={3}
              className="resize-none"
            />
          </div>

          {/* Payment Refund Warning */}
          {orderPaymentInfo?.payment_status === 'paid' && 
           (orderPaymentInfo.payment_method === 'razorpay' || orderPaymentInfo.payment_method === 'phonepe') && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                <div className="text-sm text-yellow-800">
                  <p className="font-medium">⚠️ Refund Required:</p>
                  <p>This order was paid online (₹{orderPaymentInfo.total_amount.toFixed(2)} via {orderPaymentInfo.payment_method.toUpperCase()}). After cancellation, a Super Admin must process the refund manually.</p>
                </div>
              </div>
            </div>
          )}

          {/* Warning */}
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-red-800">
                <p className="font-medium">Warning:</p>
                <p>This action cannot be undone. The order will be permanently cancelled and the customer will be notified.</p>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isCancelling}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleCancel}
            disabled={isCancelling || !reason.trim()}
          >
            {isCancelling ? 'Cancelling...' : 'Cancel Order'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CafeCancellationDialog;
