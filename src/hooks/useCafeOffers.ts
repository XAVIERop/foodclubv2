import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface CafeOffer {
  id: string;
  cafe_id: string;
  name: string;
  description: string | null;
  offer_type: 'flat_item' | 'flat_category' | 'bogo' | 'min_order' | 'combination';
  discount_type: 'percentage' | 'fixed_amount';
  discount_value: number;
  applicable_to_type: 'item' | 'category' | 'all' | 'min_order' | null;
  applicable_to_ids: string[] | null;
  applicable_to_categories: string[] | null;
  bogo_buy_quantity: number | null;
  bogo_get_quantity: number | null;
  bogo_cheapest_free: boolean;
  min_order_amount: number | null;
  menu_type: 'regular' | 'table' | 'both' | null; // Which menu this offer applies to
  start_date: string | null;
  end_date: string | null;
  start_time: string | null;
  end_time: string | null;
  max_uses_per_customer: number | null;
  max_total_uses: number | null;
  current_uses: number;
  is_active: boolean;
  priority: number;
  created_at: string;
  updated_at: string;
}

/**
 * Hook to fetch active offers for a single cafe
 * @param cafeId - The cafe ID to fetch offers for
 * @param isTableOrder - Whether this is for a table order (filters by menu_type)
 */
export const useCafeOffers = (cafeId: string | null, isTableOrder: boolean = false) => {
  const [offers, setOffers] = useState<CafeOffer[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!cafeId) {
      setOffers([]);
      return;
    }

    const fetchOffers = async () => {
      try {
        setLoading(true);
        const now = new Date().toISOString();
        const today = now.split('T')[0];
        
        // Build query with menu_type filtering
        let query = supabase
          .from('cafe_offers')
          .select('*')
          .eq('cafe_id', cafeId)
          .eq('is_active', true)
          .or(`end_date.is.null,end_date.gte.${today}`)
          .or(`start_date.is.null,start_date.lte.${now}`);

        // Filter by menu_type: 'both' applies to both, or match the specific menu type
        if (isTableOrder) {
          query = query.or(`menu_type.eq.both,menu_type.eq.table`);
        } else {
          query = query.or(`menu_type.eq.both,menu_type.eq.regular`);
        }
        
        const { data, error } = await query
          .order('priority', { ascending: false })
          .order('created_at', { ascending: false });

        if (error) throw error;
        setOffers(data || []);
      } catch (error) {
        console.error('Error fetching cafe offers:', error);
        setOffers([]);
      } finally {
        setLoading(false);
      }
    };

    fetchOffers();
  }, [cafeId, isTableOrder]);

  return { offers, loading };
};

/**
 * Utility function to fetch active offers for multiple cafes at once
 * Returns a map of cafe_id -> offers[]
 */
export const fetchCafeOffersBatch = async (
  cafeIds: string[]
): Promise<Map<string, CafeOffer[]>> => {
  if (cafeIds.length === 0) {
    return new Map();
  }

  try {
    const now = new Date().toISOString();
    const today = now.split('T')[0];

    // Build the query - need to handle date filtering manually since Supabase OR doesn't work well with multiple conditions
    const { data, error } = await supabase
      .from('cafe_offers')
      .select('*')
      .in('cafe_id', cafeIds)
      .eq('is_active', true)
      .order('priority', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) throw error;

    // Filter offers by date range and group by cafe_id
    const offersMap = new Map<string, CafeOffer[]>();
    (data || []).forEach((offer: CafeOffer) => {
      // Check if offer is currently valid
      if (offer.start_date && offer.start_date > today) return;
      if (offer.end_date && offer.end_date < today) return;
      
      // Check usage limits
      if (offer.max_total_uses && offer.current_uses >= offer.max_total_uses) return;
      
      const existing = offersMap.get(offer.cafe_id) || [];
      offersMap.set(offer.cafe_id, [...existing, offer]);
    });

    // Ensure all cafe IDs have an entry (even if empty)
    cafeIds.forEach((id) => {
      if (!offersMap.has(id)) {
        offersMap.set(id, []);
      }
    });

    return offersMap;
  } catch (error) {
    console.error('Error fetching cafe offers batch:', error);
    return new Map();
  }
};

/**
 * Get the most prominent offer for display on cafe cards
 * Returns the offer with highest priority, or null if no offers
 */
export const getProminentOffer = (offers: CafeOffer[]): CafeOffer | null => {
  if (offers.length === 0) return null;

  // Filter offers that are currently valid (check dates and times)
  const now = new Date();
  const currentTime = now.toTimeString().split(' ')[0]; // HH:MM:SS
  const today = now.toISOString().split('T')[0]; // YYYY-MM-DD

  const validOffers = offers.filter((offer) => {
    // Check date range (compare date parts only)
    if (offer.start_date) {
      const startDate = offer.start_date.split('T')[0]; // Extract date part
      if (startDate > today) return false;
    }
    if (offer.end_date) {
      const endDate = offer.end_date.split('T')[0]; // Extract date part
      if (endDate < today) return false;
    }

    // Check time range (if specified)
    if (offer.start_time && offer.end_time) {
      if (currentTime < offer.start_time || currentTime > offer.end_time) {
        return false;
      }
    }

    // Check usage limits
    if (offer.max_total_uses && offer.current_uses >= offer.max_total_uses) {
      return false;
    }

    return true;
  });

  if (validOffers.length === 0) return null;

  // Return the offer with highest priority
  return validOffers.sort((a, b) => (b.priority || 0) - (a.priority || 0))[0];
};

/**
 * Format offer for display on cafe cards
 * Returns a user-friendly string like "20% Off" or "Buy 1 Get 1"
 */
export const formatOfferDisplay = (offer: CafeOffer | null): string | null => {
  if (!offer) return null;

  switch (offer.offer_type) {
    case 'bogo':
      return offer.bogo_buy_quantity === 1 && offer.bogo_get_quantity === 1
        ? 'Buy 1 Get 1'
        : `Buy ${offer.bogo_buy_quantity} Get ${offer.bogo_get_quantity}`;
    case 'flat_item':
    case 'flat_category':
    case 'min_order':
    case 'combination':
      if (offer.discount_type === 'percentage') {
        return `${offer.discount_value}% Off`;
      } else {
        return `₹${offer.discount_value} Off`;
      }
    default:
      return offer.name;
  }
};

