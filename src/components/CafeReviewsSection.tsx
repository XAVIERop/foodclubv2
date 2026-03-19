import React, { useState, useEffect } from 'react';
import { Star, StarOff, MessageSquare, ChevronDown, User, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
interface Review {
  id: string;
  user_id: string;
  rating: number;
  review: string | null;
  photo_url: string | null;
  created_at: string;
  user_name: string;
}

interface CafeReviewsSectionProps {
  cafeId: string;
  cafeName: string;
  averageRating: number | null;
  totalRatings: number | null;
}

const REVIEWS_PER_PAGE = 5;

export const CafeReviewsSection: React.FC<CafeReviewsSectionProps> = ({
  cafeId,
  cafeName,
  averageRating,
  totalRatings,
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [distribution, setDistribution] = useState<number[]>([0, 0, 0, 0, 0]);
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [userRating, setUserRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [existingRating, setExistingRating] = useState<number | null>(null);
  const [existingPhotoUrl, setExistingPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    fetchReviews();
  }, [cafeId]);

  useEffect(() => {
    if (user && dialogOpen) fetchUserRating();
  }, [user, dialogOpen]);

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const { data, error } = await (supabase
        .from('cafe_ratings')
        .select('id, rating, review, photo_url, created_at, user_id')
        .eq('cafe_id', cafeId)
        .order('created_at', { ascending: false }) as any);

      if (error) throw error;

      // Batch fetch user names
      const userIds = (data || []).map((r: any) => r.user_id).filter(Boolean);
      let nameMap: Record<string, string> = {};
      if (userIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', userIds);
        if (profiles) {
          profiles.forEach((p: any) => { nameMap[p.id] = p.full_name || 'User'; });
        }
      }

      const formatted: Review[] = (data || []).map((r: any) => ({
        id: r.id,
        user_id: r.user_id,
        rating: r.rating,
        review: r.review,
        photo_url: r.photo_url || null,
        created_at: r.created_at,
        user_name: nameMap[r.user_id] || 'Anonymous',
      }));

      setReviews(formatted);

      // Calculate distribution
      const dist = [0, 0, 0, 0, 0];
      formatted.forEach((r) => {
        if (r.rating >= 1 && r.rating <= 5) dist[r.rating - 1]++;
      });
      setDistribution(dist);
    } catch (err) {
      console.error('Error fetching reviews:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserRating = async () => {
    if (!user) return;
    try {
      const { data } = await (supabase
        .from('cafe_ratings')
        .select('rating, review, photo_url')
        .eq('cafe_id', cafeId)
        .eq('user_id', user.id)
        .maybeSingle() as any);

      if (data) {
        setExistingRating(data.rating);
        setUserRating(data.rating);
        setReviewText(data.review || '');
        setExistingPhotoUrl(data.photo_url || null);
      } else {
        setExistingRating(null);
        setUserRating(0);
        setReviewText('');
        setExistingPhotoUrl(null);
      }
    } catch {
      setExistingRating(null);
    }
  };

  const handleSubmit = async () => {
    if (!user || userRating === 0) return;
    setSubmitting(true);
    try {
      const { error } = await (supabase
        .from('cafe_ratings')
        .upsert({
          cafe_id: cafeId,
          user_id: user.id,
          rating: userRating,
          review: reviewText.trim() || null,
          photo_url: existingPhotoUrl,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'cafe_id,user_id' }) as any);

      if (error) throw error;

      toast({ title: existingRating ? 'Review updated!' : 'Review submitted!', description: `Thank you for your ${userRating}-star review.` });
      setDialogOpen(false);
      fetchReviews();
    } catch (err: any) {
      toast({ title: 'Error', description: err.message || 'Failed to submit review', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!user) return;
    try {
      const { error } = await supabase
        .from('cafe_ratings')
        .delete()
        .eq('cafe_id', cafeId)
        .eq('user_id', user.id);
      if (error) throw error;
      toast({ title: 'Review deleted' });
      setExistingRating(null);
      setUserRating(0);
      setReviewText('');
      setExistingPhotoUrl(null);
      fetchReviews();
    } catch (err: any) {
      toast({ title: 'Error', description: err.message || 'Failed to delete review', variant: 'destructive' });
    }
  };

  const renderStars = (rating: number, size: string = 'w-4 h-4') => (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star key={s} className={`${size} ${s <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-200'}`} />
      ))}
    </div>
  );

  const renderInteractiveStars = () => (
    <div className="flex items-center gap-1 justify-center">
      {[1, 2, 3, 4, 5].map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => setUserRating(s)}
          onMouseEnter={() => setHoverRating(s)}
          onMouseLeave={() => setHoverRating(0)}
          className="p-1 transition-transform hover:scale-110"
        >
          <Star className={`w-8 h-8 ${s <= (hoverRating || userRating) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} />
        </button>
      ))}
    </div>
  );

  const total = distribution.reduce((a, b) => a + b, 0);
  const displayedReviews = showAll ? reviews : reviews.slice(0, REVIEWS_PER_PAGE);
  const reviewsWithText = reviews.filter((r) => r.review);
  const avg = averageRating ?? 0;

  if (loading) {
    return (
      <div className="px-4 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-40" />
          <div className="h-24 bg-gray-200 rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 border-t border-gray-100">
      <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
        <MessageSquare className="w-5 h-5" />
        Ratings & Reviews
      </h2>

      {total === 0 ? (
        <div className="text-center py-8">
          <Star className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-500 text-sm mb-3">No reviews yet. Be the first to review!</p>
          {user && (
            <Button size="sm" onClick={() => setDialogOpen(true)} className="rounded-full">
              Write a review
            </Button>
          )}
        </div>
      ) : (
        <>
          {/* Summary row */}
          <div className="flex items-start gap-6 mb-6">
            {/* Big number */}
            <div className="text-center flex-shrink-0">
              <p className="text-4xl font-bold text-gray-900">{avg.toFixed(1)}</p>
              {renderStars(Math.round(avg))}
              <p className="text-xs text-gray-500 mt-1">{total} rating{total !== 1 ? 's' : ''}</p>
            </div>

            {/* Distribution bars */}
            <div className="flex-1 space-y-1.5">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = distribution[star - 1];
                const pct = total > 0 ? (count / total) * 100 : 0;
                return (
                  <div key={star} className="flex items-center gap-2">
                    <span className="text-xs text-gray-500 w-3 text-right">{star}</span>
                    <Star className="w-3 h-3 text-yellow-400 fill-yellow-400 flex-shrink-0" />
                    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full bg-yellow-400 rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-xs text-gray-400 w-6 text-right">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Write review button */}
          {user && (
            <Button
              onClick={() => setDialogOpen(true)}
              className="rounded-full mb-5 gap-2 bg-orange-500 hover:bg-orange-600 text-white"
            >
              <Star className="w-4 h-4" />
              {existingRating ? 'Update your review' : 'Write a review'}
            </Button>
          )}

          {/* Review list */}
          {reviewsWithText.length > 0 ? (
            <div className="space-y-4">
              {(showAll ? reviewsWithText : reviewsWithText.slice(0, REVIEWS_PER_PAGE)).map((r) => (
                <div key={r.id} className="border-b border-gray-50 pb-4 last:border-0">
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                      {r.user_name[0]?.toUpperCase() || 'U'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{r.user_name}</p>
                      <div className="flex items-center gap-2">
                        {renderStars(r.rating, 'w-3 h-3')}
                        <span className="text-xs text-gray-400">{format(new Date(r.created_at), 'MMM d, yyyy')}</span>
                      </div>
                    </div>
                    {user && r.user_id === user.id && (
                      <button
                        onClick={handleDelete}
                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                        title="Delete your review"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 ml-9">{r.review}</p>
                  {r.photo_url && (
                    <div className="ml-9 mt-2">
                      <img
                        src={r.photo_url.startsWith('/') ? `https://ik.imagekit.io/mujfoodclub${r.photo_url}` : r.photo_url}
                        alt="Review photo"
                        className="w-24 h-24 object-cover rounded-lg border border-gray-100"
                        loading="lazy"
                      />
                    </div>
                  )}
                </div>
              ))}

              {reviewsWithText.length > REVIEWS_PER_PAGE && !showAll && (
                <button
                  onClick={() => setShowAll(true)}
                  className="flex items-center gap-1 text-sm text-blue-600 font-medium hover:underline mx-auto"
                >
                  Show all {reviewsWithText.length} reviews
                  <ChevronDown className="w-4 h-4" />
                </button>
              )}
            </div>
          ) : (
            <p className="text-sm text-gray-400 text-center py-4">All ratings are star-only. Be the first to write a text review!</p>
          )}
        </>
      )}

      {/* Write/Update Review Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{existingRating ? 'Update your review' : 'Rate'} {cafeName}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            {renderInteractiveStars()}
            {userRating > 0 && (
              <p className="text-center text-sm text-gray-500">{userRating} star{userRating !== 1 ? 's' : ''}</p>
            )}
            <Textarea
              placeholder="Share your experience (optional)..."
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              className="min-h-[80px]"
            />

            <Button
              onClick={handleSubmit}
              disabled={userRating === 0 || submitting}
              className="w-full"
            >
              {submitting ? 'Submitting...' : existingRating ? 'Update Review' : 'Submit Review'}
            </Button>
            {existingRating && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => { handleDelete(); setDialogOpen(false); }}
                className="w-full text-red-500 hover:text-red-600 hover:bg-red-50 gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete my review
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CafeReviewsSection;
