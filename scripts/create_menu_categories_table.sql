-- Create menu_categories table to store category order per cafe
CREATE TABLE IF NOT EXISTS public.menu_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cafe_id UUID NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
  category_name TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(cafe_id, category_name)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_menu_categories_cafe_id ON public.menu_categories(cafe_id);
CREATE INDEX IF NOT EXISTS idx_menu_categories_display_order ON public.menu_categories(cafe_id, display_order);

-- Enable Row Level Security
ALTER TABLE public.menu_categories ENABLE ROW LEVEL SECURITY;

-- Create RLS policies - allow public read access
CREATE POLICY "Anyone can view menu categories" ON public.menu_categories
  FOR SELECT USING (true);

-- Allow authenticated users to insert/update/delete
CREATE POLICY "Authenticated users can manage menu categories" ON public.menu_categories
  FOR ALL USING (auth.role() = 'authenticated');

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_menu_categories_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for updated_at
CREATE TRIGGER update_menu_categories_updated_at
  BEFORE UPDATE ON public.menu_categories
  FOR EACH ROW
  EXECUTE FUNCTION update_menu_categories_updated_at();

-- Initialize category order for existing cafes based on current menu_items
-- This will create entries for all existing categories
INSERT INTO public.menu_categories (cafe_id, category_name, display_order)
SELECT DISTINCT
  cafe_id,
  category,
  ROW_NUMBER() OVER (PARTITION BY cafe_id ORDER BY category) - 1 as display_order
FROM public.menu_items
WHERE category IS NOT NULL
ON CONFLICT (cafe_id, category_name) DO NOTHING;

-- Add comment
COMMENT ON TABLE public.menu_categories IS 'Stores category display order for each cafe';



