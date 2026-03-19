import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getProperties,
  getFeaturedProperties,
  getPropertyById,
  toggleSavedProperty,
  getSavedPropertyIds,
  getSavedProperties,
  submitEnquiry,
} from '@/services/stayService';
import type { PropertyType } from '@/types/stay';
import { useAuth } from '@/hooks/useAuth';

export function useProperties(filters?: {
  type?: PropertyType;
  query?: string;
  gender?: string;
  maxPrice?: number;
}) {
  return useQuery({
    queryKey: ['stay-properties', filters],
    queryFn: () => getProperties(filters),
    staleTime: 2 * 60 * 1000,
  });
}

export function useFeaturedProperties() {
  return useQuery({
    queryKey: ['stay-featured'],
    queryFn: getFeaturedProperties,
    staleTime: 5 * 60 * 1000,
  });
}

export function useProperty(id: string) {
  return useQuery({
    queryKey: ['stay-property', id],
    queryFn: () => getPropertyById(id),
    enabled: !!id,
  });
}

export function useSavedPropertyIds() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['stay-saved-ids', user?.id],
    queryFn: () => getSavedPropertyIds(user!.id),
    enabled: !!user,
    staleTime: 60 * 1000,
  });
}

export function useSavedProperties() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['stay-saved', user?.id],
    queryFn: () => getSavedProperties(user!.id),
    enabled: !!user,
  });
}

export function useToggleSave() {
  const { user } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (propertyId: string) => {
      if (!user) throw new Error('Not authenticated');
      return toggleSavedProperty(user.id, propertyId);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['stay-saved-ids'] });
      qc.invalidateQueries({ queryKey: ['stay-saved'] });
    },
  });
}

export function useSubmitEnquiry() {
  const { user } = useAuth();

  return useMutation({
    mutationFn: (params: { propertyId: string; message: string; phoneNumber: string }) => {
      if (!user) throw new Error('Not authenticated');
      return submitEnquiry({ ...params, userId: user.id });
    },
  });
}
