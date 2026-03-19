import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface LoyaltyCardData {
  exists: boolean;
  punch_count: number;
  total_punches: number;
  total_rewards_earned: number;
  has_reward: boolean;
  reward_coupon_code: string | null;
  reward_coupon_expires: string | null;
  last_punch_at: string | null;
  cafe_name: string;
}

export interface AllLoyaltyCard {
  cafe_id: string;
  cafe_name: string;
  cafe_image: string | null;
  punch_count: number;
  total_punches: number;
  total_rewards_earned: number;
  has_reward: boolean;
  reward_coupon_code: string | null;
  last_punch_at: string | null;
}

const DEFAULT_CARD: LoyaltyCardData = {
  exists: false,
  punch_count: 0,
  total_punches: 0,
  total_rewards_earned: 0,
  has_reward: false,
  reward_coupon_code: null,
  reward_coupon_expires: null,
  last_punch_at: null,
  cafe_name: '',
};

/**
 * Hook to get loyalty card for a specific cafe
 */
export function useLoyaltyCard(cafeId: string | null) {
  const { user } = useAuth();
  const [data, setData] = useState<LoyaltyCardData>(DEFAULT_CARD);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCard = useCallback(async () => {
    if (!user?.id || !cafeId) {
      setData(DEFAULT_CARD);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const { data: result, error: rpcError } = await supabase.rpc('get_loyalty_card', {
        p_user_id: user.id,
        p_cafe_id: cafeId,
      });

      if (rpcError) {
        console.error('Error fetching loyalty card:', rpcError);
        setError(rpcError.message);
        setData(DEFAULT_CARD);
        return;
      }

      if (result) {
        setData(result as unknown as LoyaltyCardData);
      }
    } catch (err) {
      console.error('Error in useLoyaltyCard:', err);
      setError('Failed to load loyalty card');
      setData(DEFAULT_CARD);
    } finally {
      setLoading(false);
    }
  }, [user?.id, cafeId]);

  useEffect(() => {
    fetchCard();
  }, [fetchCard]);

  return { data, loading, error, refresh: fetchCard };
}

/**
 * Hook to get all loyalty cards for the current user
 */
export function useAllLoyaltyCards() {
  const { user } = useAuth();
  const [cards, setCards] = useState<AllLoyaltyCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCards = useCallback(async () => {
    if (!user?.id) {
      setCards([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const { data: result, error: rpcError } = await supabase.rpc('get_all_loyalty_cards', {
        p_user_id: user.id,
      });

      if (rpcError) {
        console.error('Error fetching loyalty cards:', rpcError);
        setError(rpcError.message);
        setCards([]);
        return;
      }

      if (result && Array.isArray(result)) {
        setCards(result as unknown as AllLoyaltyCard[]);
      }
    } catch (err) {
      console.error('Error in useAllLoyaltyCards:', err);
      setError('Failed to load loyalty cards');
      setCards([]);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchCards();
  }, [fetchCards]);

  return { cards, loading, error, refresh: fetchCards };
}

