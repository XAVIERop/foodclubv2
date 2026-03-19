# 🎨 Banner Management Guide

## Overview

All banners (hero banners, promotional cards, mobile banners) are now managed through the database. No code changes needed!

## Banner Types

1. **`hero`** - Main large banners on homepage (desktop & mobile)
2. **`promotional_card`** - Smaller banners on desktop (right side of hero section)
3. **`mobile`** - Mobile-specific banners (horizontal scroll on mobile)

## View Types

- **`desktop`** - Only shows on desktop
- **`mobile`** - Only shows on mobile
- **`both`** - Shows on both (default)

## Quick SQL Examples

### Add a New Hero Banner

```sql
INSERT INTO public.banners (
  banner_type,
  view_type,
  display_order,
  title,
  subtitle,
  description,
  button_text,
  button_action,
  image_url,
  background_color,
  text_color,
  cafe_slug,
  location_scope,
  is_active
) VALUES (
  'hero',
  'both',
  2, -- Position (0 = first, 1 = second, etc.)
  'Discover Amazing Cafe',
  'Delicious Food',
  'Fresh ingredients, authentic flavors, student-friendly prices.',
  'Order Now',
  'menu_chatkara', -- or 'menu_<cafe-id>' or 'scroll_to_cafes'
  'https://ik.imagekit.io/foodclub/Banners/Website/your-banner.png',
  'bg-gradient-to-r from-blue-600 to-purple-700',
  'text-white',
  'chatkara', -- Optional: cafe slug
  'all', -- 'ghs', 'off_campus', or 'all'
  true
);
```

### Add a Promotional Card

```sql
INSERT INTO public.banners (
  banner_type,
  view_type,
  display_order,
  title,
  description,
  button_text,
  button_action,
  image_url,
  background_color,
  cafe_slug,
  is_active
) VALUES (
  'promotional_card',
  'desktop',
  3,
  'Special Offer',
  'Check out our amazing deals',
  'Order Now →',
  'menu_pizza-bakers',
  'https://ik.imagekit.io/foodclub/Banners/Website/promo.png',
  'bg-gradient-to-br from-yellow-400 to-red-500',
  'pizza-bakers',
  true
);
```

### Add a Mobile Banner

```sql
INSERT INTO public.banners (
  banner_type,
  view_type,
  display_order,
  image_url,
  background_color,
  text_color,
  cafe_slug,
  location_scope,
  is_active
) VALUES (
  'mobile',
  'mobile',
  6,
  'https://ik.imagekit.io/foodclub/Banners/Mobile/mobile-banner.png',
  'bg-red-600',
  'text-white',
  'newyorkpizzeria',
  'all',
  true
);
```

### Update an Existing Banner

```sql
UPDATE public.banners
SET 
  title = 'New Title',
  image_url = 'https://ik.imagekit.io/foodclub/Banners/Website/new-image.png',
  display_order = 1
WHERE id = 'banner-uuid-here';
```

### Hide/Show a Banner

```sql
-- Hide a banner
UPDATE public.banners
SET is_active = false
WHERE id = 'banner-uuid-here';

-- Show a banner
UPDATE public.banners
SET is_active = true
WHERE id = 'banner-uuid-here';
```

### Reorder Banners

```sql
-- Move banner to first position
UPDATE public.banners
SET display_order = 0
WHERE id = 'banner-uuid-here';

-- Move banner to second position
UPDATE public.banners
SET display_order = 1
WHERE id = 'banner-uuid-here';
```

### Delete a Banner

```sql
DELETE FROM public.banners
WHERE id = 'banner-uuid-here';
```

### View All Active Banners

```sql
SELECT 
  id,
  banner_type,
  view_type,
  display_order,
  title,
  image_url,
  cafe_slug,
  location_scope,
  is_active
FROM public.banners
WHERE is_active = true
ORDER BY banner_type, display_order;
```

### View Banners by Type

```sql
-- Hero banners only
SELECT * FROM public.banners
WHERE banner_type = 'hero' AND is_active = true
ORDER BY display_order;

-- Promotional cards only
SELECT * FROM public.banners
WHERE banner_type = 'promotional_card' AND is_active = true
ORDER BY display_order;

-- Mobile banners only
SELECT * FROM public.banners
WHERE banner_type = 'mobile' AND is_active = true
ORDER BY display_order;
```

## Placeholder Banners

**Placeholders are created automatically!** When `image_url` is `NULL`, the banner will show a gradient background based on `background_color`.

To create a placeholder:
```sql
INSERT INTO public.banners (
  banner_type,
  view_type,
  display_order,
  title,
  subtitle,
  description,
  button_text,
  button_action,
  image_url, -- NULL = placeholder
  background_color,
  text_color,
  is_active
) VALUES (
  'hero',
  'both',
  5,
  'Discover Amazing Food',
  'Delicious Food',
  'Fresh ingredients, authentic flavors, student-friendly prices.',
  'Order Now',
  'scroll_to_cafes',
  NULL, -- No image = automatic placeholder
  'bg-gradient-to-r from-purple-600 to-indigo-700',
  'text-white',
  true
);
```

## Button Actions

The `button_action` field supports:
- `menu_<cafe-slug>` - Navigate to cafe menu (e.g., `menu_chatkara`)
- `menu_<cafe-id>` - Navigate to cafe menu by ID (e.g., `menu_48cabbce-6b24-4be6-8be6-f2f01f21752b`)
- `scroll_to_cafes` - Scroll to cafes section
- Custom URL (future support)

## Location Scope

- **`ghs`** - Only shows for GHS (on-campus) users
- **`off_campus`** - Only shows for off-campus users
- **`all`** - Shows for everyone (default)
- **`NULL`** - Shows for everyone

## Background Colors

Use Tailwind CSS gradient classes:
- `bg-gradient-to-r from-blue-600 to-purple-700`
- `bg-gradient-to-br from-orange-400 to-yellow-500`
- `bg-red-600` (solid color)
- etc.

## Text Colors

Use Tailwind CSS text classes:
- `text-white`
- `text-gray-900`
- `text-black`
- etc.



