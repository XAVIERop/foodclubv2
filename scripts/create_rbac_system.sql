-- Create Role-Based Access Control (RBAC) System
-- This provides granular permissions for different user types

-- 1. Create permissions table
CREATE TABLE IF NOT EXISTS public.permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    resource TEXT NOT NULL, -- e.g., 'cafes', 'menu_items', 'users', 'subscriptions'
    action TEXT NOT NULL, -- e.g., 'create', 'read', 'update', 'delete', 'manage'
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.permissions IS 'Defines all available permissions in the system';
COMMENT ON COLUMN public.permissions.resource IS 'The resource this permission applies to (cafes, menu_items, users, etc.)';
COMMENT ON COLUMN public.permissions.action IS 'The action allowed (create, read, update, delete, manage)';

-- 2. Create role_permissions table (maps roles to permissions)
CREATE TABLE IF NOT EXISTS public.role_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_type TEXT NOT NULL CHECK (user_type IN ('student', 'cafe_owner', 'cafe_staff', 'super_admin')),
    permission_id UUID NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(user_type, permission_id)
);

COMMENT ON TABLE public.role_permissions IS 'Maps user types (roles) to their permissions';

-- 3. Create audit_log table for tracking admin actions
CREATE TABLE IF NOT EXISTS public.audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
    user_email TEXT,
    action TEXT NOT NULL, -- e.g., 'create_cafe', 'update_menu_item', 'delete_user'
    resource_type TEXT NOT NULL, -- e.g., 'cafe', 'menu_item', 'user'
    resource_id UUID,
    details JSONB, -- Additional details about the action
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.audit_log IS 'Logs all administrative actions for security and compliance';

-- 4. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_role_permissions_user_type ON public.role_permissions(user_type);
CREATE INDEX IF NOT EXISTS idx_role_permissions_permission_id ON public.role_permissions(permission_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_user_id ON public.audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON public.audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_resource ON public.audit_log(resource_type, resource_id);
CREATE INDEX IF NOT EXISTS idx_permissions_resource_action ON public.permissions(resource, action);

-- 5. Insert default permissions
INSERT INTO public.permissions (name, description, resource, action) VALUES
-- Cafe permissions
('cafes:create', 'Create new cafes', 'cafes', 'create'),
('cafes:read', 'View cafes', 'cafes', 'read'),
('cafes:update', 'Update cafe information', 'cafes', 'update'),
('cafes:delete', 'Delete cafes', 'cafes', 'delete'),
('cafes:manage', 'Full management of cafes', 'cafes', 'manage'),

-- Menu item permissions
('menu_items:create', 'Create menu items', 'menu_items', 'create'),
('menu_items:read', 'View menu items', 'menu_items', 'read'),
('menu_items:update', 'Update menu items', 'menu_items', 'update'),
('menu_items:delete', 'Delete menu items', 'menu_items', 'delete'),
('menu_items:manage', 'Full management of menu items', 'menu_items', 'manage'),

-- User permissions
('users:create', 'Create new users', 'users', 'create'),
('users:read', 'View users', 'users', 'read'),
('users:update', 'Update user information', 'users', 'update'),
('users:delete', 'Delete users', 'users', 'delete'),
('users:manage', 'Full management of users', 'users', 'manage'),

-- Subscription permissions
('subscriptions:create', 'Create subscription records', 'subscriptions', 'create'),
('subscriptions:read', 'View subscriptions', 'subscriptions', 'read'),
('subscriptions:update', 'Update subscriptions', 'subscriptions', 'update'),
('subscriptions:delete', 'Delete subscription records', 'subscriptions', 'delete'),
('subscriptions:manage', 'Full management of subscriptions', 'subscriptions', 'manage'),

-- Order permissions
('orders:read', 'View orders', 'orders', 'read'),
('orders:update', 'Update order status', 'orders', 'update'),
('orders:manage', 'Full management of orders', 'orders', 'manage'),

-- Analytics permissions
('analytics:read', 'View analytics and reports', 'analytics', 'read'),
('analytics:export', 'Export analytics data', 'analytics', 'export'),

-- System permissions
('system:settings', 'Manage system settings', 'system', 'manage'),
('system:audit', 'View audit logs', 'system', 'read')
ON CONFLICT (name) DO NOTHING;

-- 6. Assign permissions to roles
-- Super Admin: All permissions
INSERT INTO public.role_permissions (user_type, permission_id)
SELECT 'super_admin', id FROM public.permissions
ON CONFLICT (user_type, permission_id) DO NOTHING;

-- Cafe Owner: Manage their own cafe and menu items
INSERT INTO public.role_permissions (user_type, permission_id)
SELECT 'cafe_owner', id FROM public.permissions
WHERE resource IN ('cafes', 'menu_items', 'orders')
AND action IN ('read', 'update', 'manage')
ON CONFLICT (user_type, permission_id) DO NOTHING;

-- Add specific permissions for cafe owners
INSERT INTO public.role_permissions (user_type, permission_id)
SELECT 'cafe_owner', id FROM public.permissions
WHERE name IN ('cafes:read', 'menu_items:create', 'menu_items:read', 'menu_items:update', 'menu_items:delete', 'orders:read', 'orders:update')
ON CONFLICT (user_type, permission_id) DO NOTHING;

-- Cafe Staff: Limited permissions (read and update orders, read menu items)
INSERT INTO public.role_permissions (user_type, permission_id)
SELECT 'cafe_staff', id FROM public.permissions
WHERE name IN ('menu_items:read', 'orders:read', 'orders:update')
ON CONFLICT (user_type, permission_id) DO NOTHING;

-- Students: Read-only permissions
INSERT INTO public.role_permissions (user_type, permission_id)
SELECT 'student', id FROM public.permissions
WHERE name IN ('cafes:read', 'menu_items:read')
ON CONFLICT (user_type, permission_id) DO NOTHING;

-- 7. Enable RLS on new tables
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- 8. Create RLS policies
-- Permissions: Everyone can read (to check permissions)
CREATE POLICY "Anyone can read permissions" ON public.permissions
    FOR SELECT USING (true);

-- Role permissions: Everyone can read (to check role permissions)
CREATE POLICY "Anyone can read role permissions" ON public.role_permissions
    FOR SELECT USING (true);

-- Audit log: Only super_admin can read
CREATE POLICY "Super admin can read audit log" ON public.audit_log
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
            AND profiles.user_type = 'super_admin'
        )
    );

-- Super admin can insert audit logs
CREATE POLICY "Super admin can insert audit log" ON public.audit_log
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
            AND profiles.user_type = 'super_admin'
        )
    );

-- 9. Create helper function to check permissions
CREATE OR REPLACE FUNCTION public.has_permission(
    p_user_type TEXT,
    p_permission_name TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1
        FROM public.role_permissions rp
        JOIN public.permissions p ON rp.permission_id = p.id
        WHERE rp.user_type = p_user_type
        AND p.name = p_permission_name
    );
END;
$$;

COMMENT ON FUNCTION public.has_permission IS 'Checks if a user type has a specific permission';

-- 10. Create function to log audit events
CREATE OR REPLACE FUNCTION public.log_audit_event(
    p_user_id UUID,
    p_action TEXT,
    p_resource_type TEXT,
    p_resource_id UUID DEFAULT NULL,
    p_details JSONB DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_email TEXT;
    v_audit_id UUID;
BEGIN
    -- Get user email
    SELECT email INTO v_user_email
    FROM public.profiles
    WHERE id = p_user_id;
    
    -- Insert audit log
    INSERT INTO public.audit_log (
        user_id,
        user_email,
        action,
        resource_type,
        resource_id,
        details
    )
    VALUES (
        p_user_id,
        v_user_email,
        p_action,
        p_resource_type,
        p_resource_id,
        p_details
    )
    RETURNING id INTO v_audit_id;
    
    RETURN v_audit_id;
END;
$$;

COMMENT ON FUNCTION public.log_audit_event IS 'Logs an audit event for administrative actions';

-- Success message
SELECT '✅ RBAC System Created Successfully!' as status;



