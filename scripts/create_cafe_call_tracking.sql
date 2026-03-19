-- Cafe Call Button Click Tracking
-- Tracks how many times users click the Call button on cafe cards (homepage)

-- 1. Create table to store call click events
CREATE TABLE IF NOT EXISTS public.cafe_call_clicks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cafe_id UUID NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
  cafe_name TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  clicked_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Create index for fast lookups by cafe
CREATE INDEX IF NOT EXISTS idx_cafe_call_clicks_cafe_id ON public.cafe_call_clicks(cafe_id);
CREATE INDEX IF NOT EXISTS idx_cafe_call_clicks_clicked_at ON public.cafe_call_clicks(clicked_at);

-- 3. Enable RLS
ALTER TABLE public.cafe_call_clicks ENABLE ROW LEVEL SECURITY;

-- 4. Allow anyone to insert (clicks can come from guests)
CREATE POLICY "Allow insert cafe call clicks" ON public.cafe_call_clicks
  FOR INSERT
  WITH CHECK (true);

-- 5. Super admins can read all; cafe owners can read their own cafe's clicks
CREATE POLICY "Super admin can read cafe call clicks" ON public.cafe_call_clicks
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
      AND p.user_type = 'super_admin'
    )
  );

CREATE POLICY "Cafe owners can read own cafe call clicks" ON public.cafe_call_clicks
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.cafe_staff cs
      WHERE cs.user_id = auth.uid()
      AND cs.cafe_id = cafe_call_clicks.cafe_id
    )
  );

-- 6. RPC function to record a call click (called from frontend)
CREATE OR REPLACE FUNCTION public.record_cafe_call_click(
  p_cafe_id UUID,
  p_cafe_name TEXT
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.cafe_call_clicks (cafe_id, cafe_name, user_id)
  VALUES (p_cafe_id, p_cafe_name, auth.uid());
END;
$$;

COMMENT ON FUNCTION public.record_cafe_call_click IS 'Records when a user clicks the Call button on a cafe card';

-- 7. View to see call click counts per cafe
CREATE OR REPLACE VIEW public.cafe_call_click_counts AS
SELECT
  c.id AS cafe_id,
  c.name AS cafe_name,
  COUNT(ccc.id) AS total_clicks,
  COUNT(ccc.id) FILTER (WHERE ccc.clicked_at >= now() - interval '24 hours') AS clicks_last_24h,
  COUNT(ccc.id) FILTER (WHERE ccc.clicked_at >= now() - interval '7 days') AS clicks_last_7d,
  MAX(ccc.clicked_at) AS last_clicked_at
FROM public.cafes c
LEFT JOIN public.cafe_call_clicks ccc ON c.id = ccc.cafe_id
GROUP BY c.id, c.name
ORDER BY total_clicks DESC;

-- Grant execute to authenticated and anon (for guest clicks)
GRANT EXECUTE ON FUNCTION public.record_cafe_call_click(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_cafe_call_click(UUID, TEXT) TO anon;

-- Grant select on view for super admins (view inherits RLS from base table)
GRANT SELECT ON public.cafe_call_click_counts TO authenticated;

-- Example queries to check call click counts:
-- Total clicks per cafe:
--   SELECT * FROM cafe_call_click_counts;
-- Raw click events (last 100):
--   SELECT * FROM cafe_call_clicks ORDER BY clicked_at DESC LIMIT 100;
