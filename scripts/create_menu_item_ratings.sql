-- =============================================
-- Fix cafe_ratings + Create menu_item_ratings
-- =============================================

-- 1. Add unique constraint on cafe_ratings(cafe_id, user_id) for upsert support
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'cafe_ratings_cafe_id_user_id_key'
  ) THEN
    ALTER TABLE public.cafe_ratings
      ADD CONSTRAINT cafe_ratings_cafe_id_user_id_key UNIQUE (cafe_id, user_id);
  END IF;
END $$;

-- 2. Add photo_url column to cafe_ratings (if not exist)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'cafe_ratings' AND column_name = 'photo_url'
  ) THEN
    ALTER TABLE public.cafe_ratings ADD COLUMN photo_url TEXT DEFAULT NULL;
  END IF;
END $$;

-- 3. Add rating columns to menu_items (if not exist)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'menu_items' AND column_name = 'average_rating'
  ) THEN
    ALTER TABLE public.menu_items ADD COLUMN average_rating DECIMAL(3,2) DEFAULT NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'menu_items' AND column_name = 'total_ratings'
  ) THEN
    ALTER TABLE public.menu_items ADD COLUMN total_ratings INTEGER DEFAULT 0;
  END IF;
END $$;

-- 4. Create menu_item_ratings table
CREATE TABLE IF NOT EXISTS public.menu_item_ratings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  menu_item_id UUID NOT NULL REFERENCES public.menu_items(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review TEXT,
  photo_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(menu_item_id, user_id)
);

-- 5. Indexes
CREATE INDEX IF NOT EXISTS idx_menu_item_ratings_menu_item_id ON public.menu_item_ratings(menu_item_id);
CREATE INDEX IF NOT EXISTS idx_menu_item_ratings_user_id ON public.menu_item_ratings(user_id);
CREATE INDEX IF NOT EXISTS idx_menu_item_ratings_order_id ON public.menu_item_ratings(order_id);

-- 6. Trigger function to update menu_items aggregate ratings
CREATE OR REPLACE FUNCTION public.update_menu_item_rating_stats()
RETURNS TRIGGER AS $$
DECLARE
  target_item_id UUID;
BEGIN
  IF TG_OP = 'DELETE' THEN
    target_item_id := OLD.menu_item_id;
  ELSE
    target_item_id := NEW.menu_item_id;
  END IF;

  UPDATE public.menu_items
  SET
    average_rating = sub.avg_rating,
    total_ratings = sub.cnt
  FROM (
    SELECT
      ROUND(AVG(rating)::numeric, 2) AS avg_rating,
      COUNT(*) AS cnt
    FROM public.menu_item_ratings
    WHERE menu_item_id = target_item_id
  ) sub
  WHERE id = target_item_id;

  IF NOT FOUND THEN
    UPDATE public.menu_items
    SET average_rating = NULL, total_ratings = 0
    WHERE id = target_item_id;
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. Attach trigger
DROP TRIGGER IF EXISTS trigger_update_menu_item_rating_stats ON public.menu_item_ratings;
CREATE TRIGGER trigger_update_menu_item_rating_stats
  AFTER INSERT OR UPDATE OR DELETE ON public.menu_item_ratings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_menu_item_rating_stats();

-- 8. RLS for menu_item_ratings
ALTER TABLE public.menu_item_ratings ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Anyone can view menu item ratings' AND tablename = 'menu_item_ratings') THEN
    CREATE POLICY "Anyone can view menu item ratings" ON public.menu_item_ratings
      FOR SELECT USING (true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can insert own menu item rating' AND tablename = 'menu_item_ratings') THEN
    CREATE POLICY "Users can insert own menu item rating" ON public.menu_item_ratings
      FOR INSERT WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can update own menu item rating' AND tablename = 'menu_item_ratings') THEN
    CREATE POLICY "Users can update own menu item rating" ON public.menu_item_ratings
      FOR UPDATE USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can delete own menu item rating' AND tablename = 'menu_item_ratings') THEN
    CREATE POLICY "Users can delete own menu item rating" ON public.menu_item_ratings
      FOR DELETE USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Super admin full access to menu item ratings' AND tablename = 'menu_item_ratings') THEN
    CREATE POLICY "Super admin full access to menu item ratings" ON public.menu_item_ratings
      FOR ALL USING (
        EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND user_type = 'super_admin')
      );
  END IF;
END $$;
