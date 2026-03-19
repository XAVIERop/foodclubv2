-- Create analytics function for Super Admin Dashboard
-- This calculates analytics server-side for accurate results without limits

CREATE OR REPLACE FUNCTION public.get_super_admin_analytics(
    p_start_date TIMESTAMPTZ,
    p_end_date TIMESTAMPTZ DEFAULT NOW()
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_result JSON;
BEGIN
    SELECT json_build_object(
        'total_orders', (
            SELECT COUNT(*)::INTEGER
            FROM public.orders
            WHERE created_at >= p_start_date
            AND created_at <= p_end_date
        ),
        'completed_orders', (
            SELECT COUNT(*)::INTEGER
            FROM public.orders
            WHERE created_at >= p_start_date
            AND created_at <= p_end_date
            AND status = 'completed'
        ),
        'total_revenue', (
            SELECT COALESCE(SUM(total_amount), 0)::DECIMAL(10,2)
            FROM public.orders
            WHERE created_at >= p_start_date
            AND created_at <= p_end_date
            AND status = 'completed'
        ),
        'total_users', (
            SELECT COUNT(*)::INTEGER
            FROM public.profiles
            WHERE created_at >= p_start_date
            AND created_at <= p_end_date
        ),
        'orders_by_status', (
            SELECT json_agg(
                json_build_object(
                    'status', status,
                    'count', count
                )
            )
            FROM (
                SELECT status, COUNT(*)::INTEGER as count
                FROM public.orders
                WHERE created_at >= p_start_date
                AND created_at <= p_end_date
                GROUP BY status
            ) status_counts
        ),
        'top_cafes', (
            SELECT json_agg(
                json_build_object(
                    'id', cafe_id,
                    'name', cafe_name,
                    'revenue', revenue,
                    'orders', orders
                )
            )
            FROM (
                SELECT 
                    o.cafe_id,
                    c.name as cafe_name,
                    COALESCE(SUM(o.total_amount), 0)::DECIMAL(10,2) as revenue,
                    COUNT(*)::INTEGER as orders
                FROM public.orders o
                JOIN public.cafes c ON o.cafe_id = c.id
                WHERE o.created_at >= p_start_date
                AND o.created_at <= p_end_date
                AND o.status = 'completed'
                GROUP BY o.cafe_id, c.name
                ORDER BY revenue DESC
                LIMIT 10
            ) cafe_stats
        )
    ) INTO v_result;
    
    RETURN v_result;
END;
$$;

COMMENT ON FUNCTION public.get_super_admin_analytics IS 'Calculates analytics for Super Admin Dashboard without row limits';

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.get_super_admin_analytics(TIMESTAMPTZ, TIMESTAMPTZ) TO authenticated;

-- Success message
SELECT '✅ Analytics Function Created Successfully!' as status;



