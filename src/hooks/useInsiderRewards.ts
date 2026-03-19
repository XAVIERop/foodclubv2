import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface MilestoneInfo {
  label: string;
  required: number;
  current: number;
  window_days: number;
  reward: string;
  discount: number;
  min_order: number;
  achieved: boolean;
}

export interface ActiveCoupon {
  id: string;
  milestone_type: string;
  coupon_code: string;
  discount_value: number;
  min_order_amount: number;
  valid_until: string;
  is_used: boolean;
}

export interface InsiderRewardsData {
  milestones: {
    newbie: MilestoneInfo;
    foodie: MilestoneInfo;
    og: MilestoneInfo;
  };
  active_coupons: ActiveCoupon[];
  total_off_campus_7d: number;
  total_off_campus_15d: number;
  total_off_campus_30d: number;
}

const DEFAULT_DATA: InsiderRewardsData = {
  milestones: {
    newbie: { label: '🍕 Newbie', required: 5, current: 0, window_days: 7, reward: '₹50 off', discount: 50, min_order: 200, achieved: false },
    foodie: { label: '🔥 Foodie', required: 10, current: 0, window_days: 15, reward: '₹120 off', discount: 120, min_order: 350, achieved: false },
    og: { label: '👑 OG', required: 15, current: 0, window_days: 30, reward: '₹200 off', discount: 200, min_order: 500, achieved: false },
  },
  active_coupons: [],
  total_off_campus_7d: 0,
  total_off_campus_15d: 0,
  total_off_campus_30d: 0,
};

export function useInsiderRewards() {
  const { user } = useAuth();
  const [data, setData] = useState<InsiderRewardsData>(DEFAULT_DATA);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProgress = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data: result, error: rpcError } = await supabase.rpc('get_milestone_progress', {
        p_user_id: user.id,
      });

      if (rpcError) {
        console.error('Error fetching milestone progress:', rpcError);
        setError(rpcError.message);
        return;
      }

      if (result) {
        // Normalize: DB might still return old keys (on_fire/unstoppable/legend) before SQL migration
        const raw = result as any;
        const milestones = raw?.milestones || {};
        const normalized: InsiderRewardsData = {
          milestones: {
            newbie: milestones.newbie || milestones.on_fire || DEFAULT_DATA.milestones.newbie,
            foodie: milestones.foodie || milestones.unstoppable || DEFAULT_DATA.milestones.foodie,
            og: milestones.og || milestones.legend || DEFAULT_DATA.milestones.og,
          },
          active_coupons: raw?.active_coupons || [],
          total_off_campus_7d: raw?.total_off_campus_7d || 0,
          total_off_campus_15d: raw?.total_off_campus_15d || 0,
          total_off_campus_30d: raw?.total_off_campus_30d || 0,
        };
        setData(normalized);
      }
    } catch (err) {
      console.error('Error in useInsiderRewards:', err);
      setError('Failed to load rewards');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchProgress();
  }, [fetchProgress]);

  const m = data.milestones;

  // Next milestone the user is working toward (first non-achieved)
  const nextMilestone = m.newbie && !m.newbie.achieved
    ? { key: 'newbie' as const, ...m.newbie }
    : m.foodie && !m.foodie.achieved
    ? { key: 'foodie' as const, ...m.foodie }
    : m.og && !m.og.achieved
    ? { key: 'og' as const, ...m.og }
    : null;

  return {
    data,
    loading,
    error,
    refresh: fetchProgress,
    nextMilestone,
    hasActiveCoupons: (data.active_coupons?.length || 0) > 0,
  };
}

