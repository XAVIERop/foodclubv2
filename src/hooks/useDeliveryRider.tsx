import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

interface DeliveryRider {
  id: string;
  user_id: string;
  full_name: string;
  phone: string;
  email?: string;
  vehicle_type: string;
  vehicle_number?: string;
  license_number?: string;
  status: 'available' | 'busy' | 'offline';
  current_latitude?: number;
  current_longitude?: number;
  last_location_update?: string;
  is_active: boolean;
  total_deliveries: number;
  total_earnings: number;
  created_at: string;
  updated_at: string;
}

interface UseDeliveryRiderReturn {
  rider: DeliveryRider | null;
  loading: boolean;
  error: Error | null;
  refreshRider: () => Promise<void>;
  updateStatus: (status: 'available' | 'busy' | 'offline') => Promise<{ error: any }>;
  updateLocation: (latitude: number, longitude: number) => Promise<{ error: any }>;
}

export const useDeliveryRider = (): UseDeliveryRiderReturn => {
  const { user } = useAuth();
  const [rider, setRider] = useState<DeliveryRider | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchRider = async () => {
    if (!user) {
      setRider(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from('delivery_riders')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .single();

      if (fetchError) {
        if (fetchError.code === 'PGRST116') {
          // No rider found - user is not a delivery rider
          setRider(null);
          setError(null);
        } else {
          throw fetchError;
        }
      } else {
        setRider(data as DeliveryRider);
        setError(null);
      }
    } catch (err) {
      console.error('Error fetching delivery rider:', err);
      setError(err as Error);
      setRider(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRider();
  }, [user]);

  const refreshRider = async () => {
    await fetchRider();
  };

  const updateStatus = async (status: 'available' | 'busy' | 'offline') => {
    if (!rider) {
      return { error: new Error('Rider not found') };
    }

    try {
      const { error: updateError } = await supabase
        .from('delivery_riders')
        .update({ 
          status,
          updated_at: new Date().toISOString()
        })
        .eq('id', rider.id);

      if (updateError) throw updateError;

      // Refresh rider data
      await refreshRider();
      return { error: null };
    } catch (err) {
      console.error('Error updating rider status:', err);
      return { error: err as Error };
    }
  };

  const updateLocation = async (latitude: number, longitude: number) => {
    if (!rider) {
      return { error: new Error('Rider not found') };
    }

    try {
      const { error: updateError } = await supabase
        .from('delivery_riders')
        .update({ 
          current_latitude: latitude,
          current_longitude: longitude,
          last_location_update: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', rider.id);

      if (updateError) throw updateError;

      // Refresh rider data
      await refreshRider();
      return { error: null };
    } catch (err) {
      console.error('Error updating rider location:', err);
      return { error: err as Error };
    }
  };

  return {
    rider,
    loading,
    error,
    refreshRider,
    updateStatus,
    updateLocation,
  };
};


