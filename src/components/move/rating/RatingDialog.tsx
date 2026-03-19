import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Star } from 'lucide-react';
import { toast } from 'sonner';
import { moveDb as supabase } from '@/lib/moveSupabase';

interface RatingDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    rideId: string;
    rideType: 'solo' | 'shared';
    driverId: string;
    driverName?: string;
    onRated: () => void;
}

const RatingDialog: React.FC<RatingDialogProps> = ({
    open,
    onOpenChange,
    rideId,
    rideType,
    driverId,
    driverName,
    onRated
}) => {
    const [rating, setRating] = useState<number>(0);
    const [hoveredRating, setHoveredRating] = useState<number>(0);
    const [review, setReview] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async () => {
        if (rating === 0) {
            toast.error('Please select a rating');
            return;
        }

        setSubmitting(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                toast.error('You must be logged in to rate');
                setSubmitting(false);
                return;
            }

            console.log('📝 Submitting rating:', {
                driver_id: driverId,
                student_id: user.id,
                ride_id: rideId,
                ride_type: rideType,
                rating: rating
            });

            // CRITICAL: Verify this student was actually in this ride
            let isValidBooking = false;

            if (rideType === 'solo') {
                // For solo rides, check if student_id matches
                const { data: soloRide } = await supabase
                    .from('on_demand_cabs')
                    .select('student_id, driver_id, status')
                    .eq('id', rideId)
                    .maybeSingle();

                if (soloRide && soloRide.student_id === user.id && soloRide.driver_id === driverId && soloRide.status === 'completed') {
                    isValidBooking = true;
                    console.log('✅ Valid solo ride booking confirmed');
                } else {
                    console.error('❌ Invalid solo ride booking:', {
                        ride: soloRide,
                        expectedStudent: user.id,
                        expectedDriver: driverId
                    });
                }
            } else {
                // For shared rides, check if student has a booking
                const { data: booking } = await supabase
                    .from('cab_bookings')
                    .select('ride_id, cab_rides!inner(driver_id, status)')
                    .eq('ride_id', rideId)
                    .eq('student_id', user.id)
                    .maybeSingle();

                if (booking && (booking.cab_rides as any)?.driver_id === driverId && (booking.cab_rides as any)?.status === 'completed') {
                    isValidBooking = true;
                    console.log('✅ Valid shared ride booking confirmed');
                } else {
                    console.error('❌ Invalid shared ride booking:', {
                        booking,
                        expectedDriver: driverId
                    });
                }
            }

            if (!isValidBooking) {
                toast.error('Invalid booking. You can only rate rides you were part of.');
                setSubmitting(false);
                return;
            }

            // Check if already rated (prevent duplicate ratings)
            const { data: existingRating } = await supabase
                .from('driver_ratings')
                .select('id')
                .eq('ride_id', rideId)
                .eq('student_id', user.id)
                .maybeSingle();

            if (existingRating) {
                toast.error('You have already rated this ride');
                setSubmitting(false);
                onOpenChange(false); // Allow closing if already rated
                return;
            }

            // Insert rating
            const { error } = await supabase
                .from('driver_ratings')
                .insert({
                    driver_id: driverId,
                    student_id: user.id,
                    ride_id: rideId,
                    ride_type: rideType,
                    rating: rating,
                    review: review.trim() || null
                });

            if (error) {
                console.error('❌ Error submitting rating:', error);
                toast.error('Failed to submit rating. Please try again.');
                setSubmitting(false);
                return;
            }

            console.log('✅ Rating submitted successfully');

            // Trigger function to update driver's average rating
            const { error: updateError } = await supabase.rpc('update_driver_rating', {
                p_driver_id: driverId
            });

            if (updateError) {
                console.error('⚠️ Error updating driver rating (non-critical):', updateError);
                // Don't fail the whole operation if rating update fails
            } else {
                console.log('✅ Driver rating updated successfully');
            }

            toast.success('Thank you for your rating!');
            onRated();
            onOpenChange(false);

            // Reset form
            setRating(0);
            setReview('');
        } catch (error: any) {
            console.error('❌ Error submitting rating:', error);
            toast.error('Failed to submit rating. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    // Prevent closing dialog without rating (MANDATORY)
    const handleOpenChange = (newOpen: boolean) => {
        if (!newOpen && rating === 0) {
            // Don't allow closing without rating
            toast.error('Please rate your driver to continue');
            return;
        }
        onOpenChange(newOpen);
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="sm:max-w-[500px] max-h-[85vh] overflow-y-auto rounded-[24px] shadow-[0_16px_48px_rgba(0,0,0,0.12)]" onInteractOutside={(e) => {
                // Prevent closing by clicking outside
                if (rating === 0) {
                    e.preventDefault();
                    toast.error('Please rate your driver to continue');
                }
            }} onEscapeKeyDown={(e) => {
                // Prevent closing with Escape key
                if (rating === 0) {
                    e.preventDefault();
                    toast.error('Please rate your driver to continue');
                }
            }}>
                <DialogHeader className="text-center pb-4">
                    <DialogTitle className="text-3xl font-bold text-[#1F2937] mb-3">Rate Your Driver</DialogTitle>
                    <DialogDescription className="text-lg text-[#6B7280] font-semibold">
                        {driverName ? `How was your ride with ${driverName}?` : 'How was your ride?'}
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-10 py-8">
                    {/* Star Rating */}
                    <div className="flex flex-col items-center space-y-5">
                        <div className="flex items-center gap-4">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    key={star}
                                    type="button"
                                    onClick={() => setRating(star)}
                                    onMouseEnter={() => setHoveredRating(star)}
                                    onMouseLeave={() => setHoveredRating(0)}
                                    className="focus:outline-none transition-transform hover:scale-125 active:scale-110"
                                    disabled={submitting}
                                >
                                    <Star
                                        className={`w-14 h-14 transition-colors ${star <= (hoveredRating || rating)
                                            ? 'fill-yellow-400 text-yellow-400'
                                            : 'fill-gray-200 text-gray-200'
                                            }`}
                                    />
                                </button>
                            ))}
                        </div>
                        {rating > 0 && (
                            <p className="text-xl font-bold text-[#1F2937]">
                                {rating === 5 && 'Excellent! ⭐'}
                                {rating === 4 && 'Great! 👍'}
                                {rating === 3 && 'Good'}
                                {rating === 2 && 'Fair'}
                                {rating === 1 && 'Poor'}
                            </p>
                        )}
                    </div>

                    {/* Review Text (Optional) */}
                    <div className="space-y-3">
                        <label htmlFor="review" className="text-sm font-bold text-[#1F2937] uppercase tracking-wide">
                            Review (Optional)
                        </label>
                        <Textarea
                            id="review"
                            placeholder="Share your experience..."
                            value={review}
                            onChange={(e) => setReview(e.target.value)}
                            className="min-h-[120px] resize-none border-2 border-[#E5E7EB] rounded-[20px] focus:border-primary text-base p-4"
                            disabled={submitting}
                        />
                    </div>

                    {/* Submit Button - Rating is MANDATORY */}
                    <div className="flex gap-3 pt-4">
                        <Button
                            onClick={handleSubmit}
                            className="w-full bg-primary hover:bg-primary/90 text-white font-bold rounded-[24px] h-16 shadow-md hover:shadow-lg text-xl transition-all duration-200 active:scale-[0.98]"
                            disabled={rating === 0 || submitting}
                        >
                            {submitting ? 'Submitting...' : 'Submit Rating'}
                        </Button>
                    </div>
                    <p className="text-sm text-center text-[#6B7280] font-semibold mt-3">
                        Rating is required to continue using the app
                    </p>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default RatingDialog;

