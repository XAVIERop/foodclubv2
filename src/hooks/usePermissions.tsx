import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

interface Permission {
  id: string;
  name: string;
  description: string;
  resource: string;
  action: string;
}

interface RolePermission {
  user_type: string;
  permission_id: string;
  permission: Permission;
}

interface UsePermissionsReturn {
  permissions: Permission[];
  hasPermission: (permissionName: string) => boolean;
  canCreate: (resource: string) => boolean;
  canRead: (resource: string) => boolean;
  canUpdate: (resource: string) => boolean;
  canDelete: (resource: string) => boolean;
  canManage: (resource: string) => boolean;
  loading: boolean;
}

export const usePermissions = (): UsePermissionsReturn => {
  const { profile } = useAuth();
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPermissions = async () => {
      if (!profile?.user_type) {
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('role_permissions')
          .select(`
            permission:permissions(*)
          `)
          .eq('user_type', profile.user_type);

        if (error) throw error;

        const userPermissions = (data || [])
          .map((rp: any) => rp.permission)
          .filter((p: Permission | null) => p !== null) as Permission[];

        setPermissions(userPermissions);
      } catch (error) {
        console.error('Error fetching permissions:', error);
        setPermissions([]);
      } finally {
        setLoading(false);
      }
    };

    fetchPermissions();
  }, [profile?.user_type]);

  const hasPermission = (permissionName: string): boolean => {
    if (!profile?.user_type) return false;
    // Super admin has all permissions
    if (profile.user_type === 'super_admin') return true;
    return permissions.some(p => p.name === permissionName);
  };

  const canCreate = (resource: string): boolean => {
    return hasPermission(`${resource}:create`) || hasPermission(`${resource}:manage`);
  };

  const canRead = (resource: string): boolean => {
    return hasPermission(`${resource}:read`) || hasPermission(`${resource}:manage`);
  };

  const canUpdate = (resource: string): boolean => {
    return hasPermission(`${resource}:update`) || hasPermission(`${resource}:manage`);
  };

  const canDelete = (resource: string): boolean => {
    return hasPermission(`${resource}:delete`) || hasPermission(`${resource}:manage`);
  };

  const canManage = (resource: string): boolean => {
    return hasPermission(`${resource}:manage`);
  };

  return {
    permissions,
    hasPermission,
    canCreate,
    canRead,
    canUpdate,
    canDelete,
    canManage,
    loading
  };
};



