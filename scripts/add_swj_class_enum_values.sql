-- =====================================================
-- ADD SWJ CLASS VALUES TO block_type ENUM
-- =====================================================
-- IMPORTANT: PostgreSQL requires each ALTER TYPE to be
-- committed separately. Run each statement one at a time.
-- =====================================================

-- Step 1: Add CLASS1
-- Run this first, wait for it to complete, then run Step 2
ALTER TYPE block_type ADD VALUE IF NOT EXISTS 'CLASS1';

-- Step 2: Add CLASS2  
-- Run this after Step 1 completes
ALTER TYPE block_type ADD VALUE IF NOT EXISTS 'CLASS2';

-- Step 3: Add CLASS3
-- Run this after Step 2 completes
ALTER TYPE block_type ADD VALUE IF NOT EXISTS 'CLASS3';

-- Step 4: Add CLASS4
-- Run this after Step 3 completes
ALTER TYPE block_type ADD VALUE IF NOT EXISTS 'CLASS4';

-- Step 5: Verify all values were added
-- Run this last to confirm all CLASS values are in the enum
SELECT 
  'Current block_type enum values:' as info,
  string_agg(enumlabel::text, ', ' ORDER BY enumlabel) as enum_values
FROM pg_enum
WHERE enumtypid = (
  SELECT oid FROM pg_type WHERE typname = 'block_type'
);

SELECT '✅ All SWJ Class enum values (CLASS1, CLASS2, CLASS3, CLASS4) added successfully!' as status;

