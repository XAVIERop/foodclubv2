-- =====================================================
-- CREATE RPC FUNCTION FOR CAFE STAFF PUSH SUBSCRIPTIONS
-- =====================================================
-- This function returns push subscription tokens for all
-- active staff members of a cafe
-- =====================================================

-- Drop existing function if it exists (in case return type changed)
DROP FUNCTION IF EXISTS public.get_cafe_staff_push_subscriptions(UUID);

-- Create the function with updated return type
CREATE FUNCTION public.get_cafe_staff_push_subscriptions(
  p_cafe_id UUID
)
RETURNS TABLE (
  token TEXT,
  platform TEXT,
  user_id UUID,
  preferences JSONB,
  is_active BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ps.token,
    ps.platform,
    ps.user_id,
    ps.preferences,
    ps.is_active
  FROM public.push_subscriptions ps
  INNER JOIN public.cafe_staff cs ON cs.user_id = ps.user_id
  WHERE cs.cafe_id = p_cafe_id
    AND cs.is_active = true
    AND ps.is_active = true
  ORDER BY ps.created_at DESC;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.get_cafe_staff_push_subscriptions(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_cafe_staff_push_subscriptions(UUID) TO anon;

-- Add comment
COMMENT ON FUNCTION public.get_cafe_staff_push_subscriptions IS 'Returns push subscription tokens for all active staff members of a cafe';


