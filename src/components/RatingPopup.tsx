import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Star, StarOff, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface RatingPopupProps {
  orderId: string;
  orderNumber: string;
  cafeId: string;
  cafeName: string;
  averageRating?: number;
  totalRatings?: number;
  open: boolean;
  onClose: () => void;
  onRatingSubmitted?: () => void;
}

export const RatingPopup: React.FC<RatingPopupProps> = ({
  orderId,
  orderNumber,
  cafeId,
  cafeName,
  averageRating = 0,
  totalRatings = 0,
  open,
  onClose,
  onRatingSubmitted
}) => {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [review, setReview] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [displayAverageRating, setDisplayAverageRating] = useState(averageRating);
  const [displayTotalRatings, setDisplayTotalRatings] = useState(totalRatings);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const { toast } = useToast();

  // Reset state when dialog opens/closes
  useEffect(() => {
    if (open && !hasSubmitted) {
      setRating(0);
      setHoverRating(0);
      setReview('');
      // Update display values when popup opens - but DON'T reset if we already have a better value
      // Only update if the prop is actually different and we haven't submitted yet
      if (averageRating > 0) {
        setDisplayAverageRating(averageRating);
        setDisplayTotalRatings(totalRatings);
      }
    }
    // Don't reset display values when popup closes - keep the updated average
  }, [open, hasSubmitted]);
  
  // Separate effect to update from props, but only if we haven't manually updated it
  useEffect(() => {
    if (open && averageRating > 0 && !hasSubmitted) {
      // Only update if we don't have a value yet, or if the prop is significantly different
      // This prevents overwriting our manually fetched average
      if (displayAverageRating === 0 || Math.abs(displayAverageRating - averageRating) > 0.1) {
        setDisplayAverageRating(averageRating);
        setDisplayTotalRatings(totalRatings);
      }
    }
  }, [averageRating, totalRatings, open, hasSubmitted]);

  const handleRatingClick = (selectedRating: number) => {
    setRating(selectedRating);
  };

  const handleRatingHover = (hoverRating: number) => {
    setHoverRating(hoverRating);
  };

  const handleRatingLeave = () => {
    setHoverRating(0);
  };

  const renderStars = (rating: number, isInteractive: boolean = false) => {
    return Array.from({ length: 5 }, (_, index) => {
      const starValue = index + 1;
      const isFilled = starValue <= (hoverRating || rating);
      
      return (
        <button
          key={index}
          type="button"
          onClick={isInteractive ? () => handleRatingClick(starValue) : undefined}
          onMouseEnter={isInteractive ? () => handleRatingHover(starValue) : undefined}
          onMouseLeave={isInteractive ? handleRatingLeave : undefined}
          className={isInteractive ? "cursor-pointer transition-transform hover:scale-110" : ""}
          disabled={!isInteractive}
        >
          {isFilled ? (
            <Star className="w-8 h-8 fill-yellow-400 text-yellow-400" />
          ) : (
            <StarOff className="w-8 h-8 text-gray-300" />
          )}
        </button>
      );
    });
  };

  const handleSubmitRating = async () => {
    if (rating === 0) {
      toast({
        title: "Rating Required",
        description: "Please select a rating before submitting.",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      
      if (userError || !user) {
        throw new Error('User not authenticated');
      }

      console.log('📝 Starting rating submission...');
      console.log('   Your rating:', rating, 'stars');
      console.log('   Cafe ID:', cafeId);
      console.log('   User ID:', user.id);

      const userId = user.id;

      // Step 1: Check if user already rated this cafe
      const { data: existingRating } = await supabase
        .from('cafe_ratings')
        .select('id, rating')
        .eq('cafe_id', cafeId)
        .eq('user_id', userId)
        .single();

      let cafeRatingData;
      let cafeRatingError;

      if (existingRating) {
        // Update existing rating
        console.log('   Updating existing rating...');
        const { data, error } = await supabase
          .from('cafe_ratings')
          .update({
            rating,
            review: review.trim() || null,
            updated_at: new Date().toISOString()
          })
          .eq('id', existingRating.id)
          .select()
          .single();
        
        cafeRatingData = data;
        cafeRatingError = error;
      } else {
        // Insert new rating
        console.log('   Inserting new rating...');
        const { data, error } = await supabase
          .from('cafe_ratings')
          .insert({
            cafe_id: cafeId,
            user_id: userId,
            rating,
            review: review.trim() || null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
          .select()
          .single();
        
        cafeRatingData = data;
        cafeRatingError = error;
      }

      if (cafeRatingError) {
        console.error('❌ Error saving rating:', cafeRatingError);
        throw new Error(`Failed to save rating: ${cafeRatingError.message}`);
      }

      console.log('✅ Rating saved to database');

      // Step 2: MANUALLY trigger the RPC function to recalculate average
      // This ensures the average is calculated from ALL users' ratings
      console.log('🔄 Manually triggering average calculation...');
      
      const { error: rpcError } = await supabase.rpc('update_cafe_rating_stats', {
        cafe_id_param: cafeId
      });

      if (rpcError) {
        console.error('❌ RPC Error:', rpcError);
        // Don't throw - trigger might still work
      } else {
        console.log('✅ RPC call successful');
      }

      // Step 3: Wait for database to update
      console.log('⏳ Waiting for database to update...');
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Step 4: Fetch ALL ratings to calculate average manually
      console.log('📊 Fetching all ratings to verify average...');
      const { data: allRatingsData, error: allRatingsError } = await supabase
        .from('cafe_ratings')
        .select('rating')
        .eq('cafe_id', cafeId);

      if (allRatingsError) {
        console.error('❌ Error fetching all ratings:', allRatingsError);
      } else if (allRatingsData) {
        const allRatings = allRatingsData.map(r => r.rating);
        const sum = allRatings.reduce((a, b) => a + b, 0);
        const count = allRatings.length;
        const calculatedAverage = count > 0 ? (sum / count).toFixed(2) : '0.00';
        
        console.log('   All ratings:', allRatings);
        console.log('   Sum:', sum, 'Count:', count);
        console.log('   Calculated average:', calculatedAverage);
      }

      // Step 5: Fetch the updated average from cafes table
      console.log('📥 Fetching updated average from cafes table...');
      let finalAverage = 0;
      let finalTotal = 0;
      
      for (let attempt = 0; attempt < 5; attempt++) {
        const { data, error } = await supabase
          .from('cafes')
          .select('average_rating, total_ratings')
          .eq('id', cafeId)
          .single();
        
        if (!error && data) {
          finalAverage = data.average_rating || 0;
          finalTotal = data.total_ratings || 0;
          
          console.log(`   Attempt ${attempt + 1}: average=${finalAverage}, total=${finalTotal}`);
          
          // Verify it matches our calculation
          if (allRatingsData) {
            const allRatings = allRatingsData.map(r => r.rating);
            const sum = allRatings.reduce((a, b) => a + b, 0);
            const count = allRatings.length;
            const calculatedAvg = count > 0 ? parseFloat((sum / count).toFixed(2)) : 0;
            
            if (Math.abs(finalAverage - calculatedAvg) < 0.01) {
              console.log('   ✅ Average matches calculated value!');
              break;
            } else {
              console.warn(`   ⚠️ Mismatch! Stored: ${finalAverage}, Calculated: ${calculatedAvg}`);
              if (attempt < 4) {
                // Try calling RPC again
                await supabase.rpc('update_cafe_rating_stats', { cafe_id_param: cafeId });
                await new Promise(resolve => setTimeout(resolve, 500));
              }
            }
          } else {
            break; // Got data, exit loop
          }
        } else {
          console.warn(`   Attempt ${attempt + 1} failed:`, error);
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }

      // Step 6: Update display state with the CORRECT average
      console.log('✅ Final values:', {
        average: finalAverage,
        total: finalTotal,
        note: 'This is the average of ALL users, not your individual rating'
      });
      
      setDisplayAverageRating(finalAverage);
      setDisplayTotalRatings(finalTotal);

      // Step 7: Update order to mark as rated
      await supabase
        .from('orders')
        .update({ 
          has_rating: true,
          rating_submitted_at: new Date().toISOString()
        })
        .eq('id', orderId);

      toast({
        title: "Rating Submitted!",
        description: `Thank you! The average rating is now ${finalAverage.toFixed(1)} stars (from ${finalTotal} ${finalTotal === 1 ? 'rating' : 'ratings'}).`,
      });

      setHasSubmitted(true);
      onRatingSubmitted?.();
      
      // Close dialog after a delay
      setTimeout(() => {
        onClose();
        setHasSubmitted(false);
      }, 3000);

    } catch (error: any) {
      console.error('❌ Rating submission error:', error);
      
      toast({
        title: "Rating Failed",
        description: error?.message || "Failed to submit rating. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSkip = () => {
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && !isSubmitting && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Star className="w-5 h-5 text-yellow-500" />
            Rate Your Experience
          </DialogTitle>
        </DialogHeader>

        {hasSubmitted ? (
          <div className="py-6 text-center">
            <div className="mb-4">
              <Star className="w-16 h-16 fill-yellow-400 text-yellow-400 mx-auto" />
            </div>
            <h3 className="text-lg font-semibold text-green-600 mb-2">
              Thank You!
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              Your rating has been submitted successfully.
            </p>
            
            {/* Show the UPDATED average rating on success screen */}
            {displayAverageRating > 0 && (
              <div className="mt-4 pt-4 border-t">
                <p className="text-xs text-muted-foreground mb-2">Cafe Average Rating</p>
                <div className="flex items-center justify-center gap-2">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }, (_, index) => {
                      const starValue = index + 1;
                      const isFilled = starValue <= Math.round(displayAverageRating);
                      return isFilled ? (
                        <Star key={index} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                      ) : (
                        <StarOff key={index} className="w-4 h-4 text-gray-300" />
                      );
                    })}
                  </div>
                  <span className="text-sm font-medium text-gray-700">
                    {displayAverageRating.toFixed(1)}
                  </span>
                  {displayTotalRatings > 0 && (
                    <span className="text-xs text-gray-500">
                      ({displayTotalRatings} {displayTotalRatings === 1 ? 'rating' : 'ratings'})
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Average of ALL users' ratings
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6 py-4">
            {/* Cafe Info */}
            <div className="text-center">
              <h3 className="font-semibold text-lg mb-1">{cafeName}</h3>
              <p className="text-sm text-muted-foreground mb-3">
                Order #{orderNumber}
              </p>
              
              {/* Average Rating Display - Shows average of ALL users, not individual rating */}
              {displayAverageRating > 0 && (
                <div className="flex items-center justify-center gap-2 mb-4">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }, (_, index) => {
                      const starValue = index + 1;
                      const isFilled = starValue <= Math.round(displayAverageRating);
                      return isFilled ? (
                        <Star key={index} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                      ) : (
                        <StarOff key={index} className="w-4 h-4 text-gray-300" />
                      );
                    })}
                  </div>
                  <span className="text-sm font-medium text-gray-700">
                    {displayAverageRating.toFixed(1)}
                  </span>
                  {displayTotalRatings > 0 && (
                    <span className="text-xs text-gray-500">
                      ({displayTotalRatings} {displayTotalRatings === 1 ? 'rating' : 'ratings'})
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Rating Input */}
            <div>
              <p className="text-sm text-muted-foreground mb-4 text-center">
                How was your experience?
              </p>
              
              {/* Interactive Stars */}
              <div className="flex justify-center space-x-2 mb-3">
                {renderStars(rating, true)}
              </div>
              
              {rating > 0 && (
                <p className="text-center text-sm text-muted-foreground mb-4">
                  You rated {rating} star{rating !== 1 ? 's' : ''}
                </p>
              )}
            </div>

            {/* Review Textarea */}
            <div>
              <label htmlFor="review" className="block text-sm font-medium mb-2">
                Review (Optional)
              </label>
              <Textarea
                id="review"
                placeholder="Share your experience..."
                value={review}
                onChange={(e) => setReview(e.target.value)}
                className="min-h-[80px]"
                disabled={isSubmitting}
              />
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={handleSkip}
                disabled={isSubmitting}
                className="flex-1"
              >
                Skip
              </Button>
              <Button
                onClick={handleSubmitRating}
                disabled={isSubmitting || rating === 0}
                className="flex-1"
              >
                {isSubmitting ? 'Submitting...' : 'Submit Rating'}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
