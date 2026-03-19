import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import type { MoveRole } from '@/types/move';

export function useMoveRole() {
  const { user, profile } = useAuth();
  const [roles, setRoles] = useState<MoveRole[]>([]);
  const [activeRole, setActiveRole] = useState<MoveRole | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setRoles([]);
      setActiveRole(null);
      setLoading(false);
      return;
    }

    async function fetchRoles() {
      const { data } = await (supabase as any)
        .from('user_roles')
        .select('role, is_active')
        .eq('user_id', user!.id);

      const activeRoles: MoveRole[] = (data || [])
        .filter((r: any) => r.is_active)
        .map((r: any) => r.role as MoveRole);

      // All authenticated users are students by default
      if (!activeRoles.includes('student')) {
        activeRoles.unshift('student');
      }

      // Super admin gets admin role
      if (profile?.user_type === 'super_admin' && !activeRoles.includes('admin')) {
        activeRoles.push('admin');
      }

      setRoles(activeRoles);

      // Priority: admin > driver > rental_owner > student
      if (activeRoles.includes('admin')) setActiveRole('admin');
      else if (activeRoles.includes('driver')) setActiveRole('driver');
      else if (activeRoles.includes('rental_owner')) setActiveRole('rental_owner');
      else setActiveRole('student');

      setLoading(false);
    }

    fetchRoles();
  }, [user, profile]);

  return { roles, activeRole, setActiveRole, loading };
}
