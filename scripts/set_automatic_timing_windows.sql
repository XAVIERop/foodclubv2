-- Set automatic timing windows for all cafes
-- GHS cafes: 11:00 AM - 2:00 AM (crosses midnight)
-- Off-campus cafes: 11:00 AM - 11:00 PM (doesn't cross midnight)

-- =====================================================
-- GHS CAFES: 11:00 AM - 2:00 AM (crosses midnight)
-- =====================================================

UPDATE cafes
SET 
  -- Delivery timing
  delivery_start_time = '11:00:00',
  delivery_end_time = '02:00:00',
  delivery_crosses_midnight = true,
  
  -- Dine-in timing
  dine_in_start_time = '11:00:00',
  dine_in_end_time = '22:00:00',
  
  -- Takeaway timing
  takeaway_start_time = '11:00:00',
  takeaway_end_time = '22:00:00',
  
  -- Ensure order types are enabled
  delivery_enabled = true,
  dine_in_enabled = true,
  takeaway_enabled = true,
  
  -- Updated timestamp
  updated_at = NOW()
WHERE location_scope = 'ghs';

-- =====================================================
-- OFF-CAMPUS CAFES: 11:00 AM - 11:00 PM (no midnight crossing)
-- =====================================================

UPDATE cafes
SET 
  -- Delivery timing
  delivery_start_time = '11:00:00',
  delivery_end_time = '22:00:00',
  delivery_crosses_midnight = false,
  
  -- Dine-in timing
  dine_in_start_time = '11:00:00',
  dine_in_end_time = '22:00:00',
  
  -- Takeaway timing
  takeaway_start_time = '11:00:00',
  takeaway_end_time = '22:00:00',
  
  -- Ensure order types are enabled
  delivery_enabled = true,
  dine_in_enabled = true,
  takeaway_enabled = true,
  
  -- Updated timestamp
  updated_at = NOW()
WHERE location_scope = 'off_campus';

-- =====================================================
-- VERIFY THE CHANGES
-- =====================================================

SELECT 
  name,
  location_scope,
  delivery_start_time,
  delivery_end_time,
  delivery_crosses_midnight,
  CASE 
    WHEN location_scope = 'ghs' THEN '11:00 AM - 2:00 AM (crosses midnight)'
    WHEN location_scope = 'off_campus' THEN '11:00 AM - 10:00 PM'
    ELSE 'Not set'
  END as expected_timing,
  dine_in_start_time,
  dine_in_end_time,
  takeaway_start_time,
  takeaway_end_time,
  delivery_enabled,
  dine_in_enabled,
  takeaway_enabled
FROM cafes
ORDER BY location_scope, name;

-- =====================================================
-- SUMMARY
-- =====================================================

SELECT 
  location_scope,
  COUNT(*) as cafe_count,
  COUNT(CASE WHEN delivery_start_time = '11:00:00' AND 
              ((location_scope = 'ghs' AND delivery_end_time = '02:00:00' AND delivery_crosses_midnight = true) OR
               (location_scope = 'off_campus' AND delivery_end_time = '22:00:00' AND delivery_crosses_midnight = false))
        THEN 1 END) as correctly_configured
FROM cafes
GROUP BY location_scope;

-- GHS cafes: 11:00 AM - 2:00 AM (crosses midnight)
-- Off-campus cafes: 11:00 AM - 11:00 PM (doesn't cross midnight)

-- =====================================================
-- GHS CAFES: 11:00 AM - 2:00 AM (crosses midnight)
-- =====================================================

UPDATE cafes
SET 
  -- Delivery timing
  delivery_start_time = '11:00:00',
  delivery_end_time = '02:00:00',
  delivery_crosses_midnight = true,
  
  -- Dine-in timing
  dine_in_start_time = '11:00:00',
  dine_in_end_time = '22:00:00',
  
  -- Takeaway timing
  takeaway_start_time = '11:00:00',
  takeaway_end_time = '22:00:00',
  
  -- Ensure order types are enabled
  delivery_enabled = true,
  dine_in_enabled = true,
  takeaway_enabled = true,
  
  -- Updated timestamp
  updated_at = NOW()
WHERE location_scope = 'ghs';

-- =====================================================
-- OFF-CAMPUS CAFES: 11:00 AM - 11:00 PM (no midnight crossing)
-- =====================================================

UPDATE cafes
SET 
  -- Delivery timing
  delivery_start_time = '11:00:00',
  delivery_end_time = '22:00:00',
  delivery_crosses_midnight = false,
  
  -- Dine-in timing
  dine_in_start_time = '11:00:00',
  dine_in_end_time = '22:00:00',
  
  -- Takeaway timing
  takeaway_start_time = '11:00:00',
  takeaway_end_time = '22:00:00',
  
  -- Ensure order types are enabled
  delivery_enabled = true,
  dine_in_enabled = true,
  takeaway_enabled = true,
  
  -- Updated timestamp
  updated_at = NOW()
WHERE location_scope = 'off_campus';

-- =====================================================
-- VERIFY THE CHANGES
-- =====================================================

SELECT 
  name,
  location_scope,
  delivery_start_time,
  delivery_end_time,
  delivery_crosses_midnight,
  CASE 
    WHEN location_scope = 'ghs' THEN '11:00 AM - 2:00 AM (crosses midnight)'
    WHEN location_scope = 'off_campus' THEN '11:00 AM - 10:00 PM'
    ELSE 'Not set'
  END as expected_timing,
  dine_in_start_time,
  dine_in_end_time,
  takeaway_start_time,
  takeaway_end_time,
  delivery_enabled,
  dine_in_enabled,
  takeaway_enabled
FROM cafes
ORDER BY location_scope, name;

-- =====================================================
-- SUMMARY
-- =====================================================

SELECT 
  location_scope,
  COUNT(*) as cafe_count,
  COUNT(CASE WHEN delivery_start_time = '11:00:00' AND 
              ((location_scope = 'ghs' AND delivery_end_time = '02:00:00' AND delivery_crosses_midnight = true) OR
               (location_scope = 'off_campus' AND delivery_end_time = '22:00:00' AND delivery_crosses_midnight = false))
        THEN 1 END) as correctly_configured
FROM cafes
GROUP BY location_scope;











