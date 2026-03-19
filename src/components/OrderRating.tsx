import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Star, StarOff, ChevronRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface OrderItem {
  id: string;
  menu_item_id: string;
  name: string;
  quantity: number;
}

interface ItemRating {
  menu_item_id: string;
  rating: number;
}

interface OrderRatingProps {
  orderId: string;
  orderNumber: string;
  cafeName: string;
  onRatingSubmitted?: () => void;
}

export const OrderRating: React.FC<OrderRatingProps> = ({
  orderId,
  orderNumber,
  cafeName,
  onRatingSubmitted
}) => {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [review, setReview] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [step, setStep] = useState<'order' | 'items'>('order');
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [itemRatings, setItemRatings] = useState<Record<string, number>>({});
  const [itemHovers, setItemHovers] = useState<Record<string, number>>({});
  const { toast } = useToast();

  useEffect(() => {
    fetchOrderItems();
  }, [orderId]);

  const fetchOrderItems = async () => {
    try {
      const { data, error } = await supabase
        .from('order_items')
        .select('id, menu_item_id, quantity, menu_item:menu_items(name)')
        .eq('order_id', orderId);

      if (error) throw error;

      const uniqueItems = new Map<string, OrderItem>();
      (data || []).forEach((item: any) => {
        if (!uniqueItems.has(item.menu_item_id)) {
          uniqueItems.set(item.menu_item_id, {
            id: item.id,
            menu_item_id: item.menu_item_id,
            name: item.menu_item?.name || 'Item',
            quantity: item.quantity,
          });
        }
      });
      setOrderItems(Array.from(uniqueItems.values()));
    } catch {
      // Non-critical — items step will be skipped if empty
    }
  };

  const renderStars = (
    currentRating: number,
    currentHover: number,
    onClick: (val: number) => void,
    onHover: (val: number) => void,
    onLeave: () => void,
    size: string = 'w-8 h-8'
  ) => (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => {
        const active = s <= (currentHover || currentRating);
        return (
          <button
            key={s}
            type="button"
            onClick={() => onClick(s)}
            onMouseEnter={() => onHover(s)}
            onMouseLeave={onLeave}
            className="p-0.5 transition-transform hover:scale-110"
          >
            {active ? (
              <Star className={`${size} fill-yellow-400 text-yellow-400`} />
            ) : (
              <StarOff className={`${size} text-gray-300`} />
            )}
          </button>
        );
      })}
    </div>
  );

  const handleSubmitOrderRating = async () => {
    if (rating === 0) {
      toast({ title: "Rating Required", description: "Please select a rating before submitting.", variant: "destructive" });
      return;
    }

    setIsSubmitting(true);
    try {
      const { error: ratingError } = await (supabase
        .from('order_ratings')
        .insert({
          order_id: orderId,
          rating,
          review: review.trim() || null,
          created_at: new Date().toISOString()
        }) as any);

      if (ratingError) throw ratingError;

      const { data: orderData } = await supabase
        .from('orders')
        .select('cafe_id')
        .eq('id', orderId)
        .single();

      if (orderData?.cafe_id) {
        const userId = (await supabase.auth.getUser()).data.user?.id;
        await (supabase
          .from('cafe_ratings')
          .upsert({
            cafe_id: orderData.cafe_id,
            user_id: userId,
            rating,
            review: review.trim() || null,
            created_at: new Date().toISOString()
          }, { onConflict: 'cafe_id,user_id' }) as any);
      }

      await (supabase
        .from('orders')
        .update({ has_rating: true, rating_submitted_at: new Date().toISOString() })
        .eq('id', orderId) as any);

      if (orderItems.length > 0) {
        setStep('items');
      } else {
        finishSubmission();
      }
    } catch (error: any) {
      toast({ title: "Rating Failed", description: error?.message || "Failed to submit rating.", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitItemRatings = async () => {
    setIsSubmitting(true);
    try {
      const userId = (await supabase.auth.getUser()).data.user?.id;
      if (!userId) throw new Error('Not authenticated');

      const entries = Object.entries(itemRatings).filter(([_, r]) => r > 0);
      if (entries.length > 0) {
        const rows = entries.map(([menuItemId, r]) => ({
          menu_item_id: menuItemId,
          user_id: userId,
          order_id: orderId,
          rating: r,
        }));

        for (const row of rows) {
          await (supabase
            .from('menu_item_ratings')
            .upsert(row, { onConflict: 'menu_item_id,user_id' }) as any);
        }
      }

      finishSubmission();
    } catch (error: any) {
      toast({ title: "Error", description: error?.message || "Failed to save item ratings.", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const finishSubmission = () => {
    toast({ title: "Rating Submitted!", description: `Thank you for rating your order ${rating} star${rating !== 1 ? 's' : ''}!` });
    setHasSubmitted(true);
    onRatingSubmitted?.();
  };

  if (hasSubmitted) {
    return (
      <Card className="border-0 shadow-none">
        <CardHeader>
          <CardTitle className="flex items-center text-green-600">
            <Star className="w-5 h-5 mr-2" />
            Rating Submitted Successfully!
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Thank you for rating your order from {cafeName}. Your feedback helps us improve our service!
          </p>
        </CardContent>
      </Card>
    );
  }

  if (step === 'items') {
    return (
      <Card className="border-0 shadow-none">
        <CardHeader>
          <CardTitle className="text-base">Rate the items you ordered</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {orderItems.map((item) => (
            <div key={item.menu_item_id} className="flex items-center justify-between gap-3 py-2 border-b border-gray-50 last:border-0">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">{item.name}</p>
                <p className="text-xs text-gray-400">×{item.quantity}</p>
              </div>
              {renderStars(
                itemRatings[item.menu_item_id] || 0,
                itemHovers[item.menu_item_id] || 0,
                (val) => setItemRatings((prev) => ({ ...prev, [item.menu_item_id]: val })),
                (val) => setItemHovers((prev) => ({ ...prev, [item.menu_item_id]: val })),
                () => setItemHovers((prev) => ({ ...prev, [item.menu_item_id]: 0 })),
                'w-5 h-5'
              )}
            </div>
          ))}

          <div className="flex gap-2 pt-2">
            <Button
              variant="outline"
              onClick={finishSubmission}
              className="flex-1"
            >
              Skip
            </Button>
            <Button
              onClick={handleSubmitItemRatings}
              disabled={isSubmitting || Object.values(itemRatings).every((r) => r === 0)}
              className="flex-1"
            >
              {isSubmitting ? 'Saving...' : 'Submit'}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-0 shadow-none">
      <CardHeader>
        <CardTitle className="flex items-center">
          <Star className="w-5 h-5 mr-2 text-yellow-500" />
          Rate Your Order
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="text-sm text-muted-foreground mb-2">
            How was your order from {cafeName}? (Order #{orderNumber})
          </p>
          
          <div className="flex justify-center space-x-1">
            {renderStars(
              rating,
              hoverRating,
              (val) => setRating(val),
              (val) => setHoverRating(val),
              () => setHoverRating(0)
            )}
          </div>
          
          {rating > 0 && (
            <p className="text-center text-sm text-muted-foreground mt-2">
              You rated this order {rating} star{rating !== 1 ? 's' : ''}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="review" className="block text-sm font-medium mb-2">
            Review (Optional)
          </label>
          <Textarea
            id="review"
            placeholder="Share your experience with this order..."
            value={review}
            onChange={(e) => setReview(e.target.value)}
            rows={3}
          />
        </div>

        <Button
          onClick={handleSubmitOrderRating}
          disabled={isSubmitting || rating === 0}
          className="w-full"
        >
          {isSubmitting ? 'Submitting...' : orderItems.length > 0 ? 'Next: Rate Items' : 'Submit Rating'}
        </Button>
      </CardContent>
    </Card>
  );
};

export default OrderRating;
