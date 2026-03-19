-- Check how many users placed calls through the app
-- Run this in Supabase SQL Editor (Dashboard → SQL Editor)

-- 1. Menu page calls (cafe_call_logs - when user clicks Call on a cafe's menu page)
SELECT COUNT(*) AS total_menu_page_calls FROM public.cafe_call_logs;

-- Per cafe (menu page):
SELECT
  c.name AS cafe_name,
  COUNT(*) AS call_count
FROM public.cafe_call_logs ccl
JOIN public.cafes c ON c.id = ccl.cafe_id
GROUP BY c.id, c.name
ORDER BY call_count DESC;

-- 2. Homepage calls (cafe_call_clicks - when user clicks Call on homepage cafe card)
-- Run only if you've executed create_cafe_call_tracking.sql:
-- SELECT * FROM public.cafe_call_click_counts;
-- SELECT COUNT(*) AS total_homepage_calls FROM public.cafe_call_clicks;
