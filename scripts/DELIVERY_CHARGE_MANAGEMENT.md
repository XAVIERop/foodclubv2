# Delivery Charge Management via SQL

## Overview

Delivery charges can now be managed directly through SQL queries. The system supports:
- **Per-cafe delivery charges** (stored in `cafes.delivery_charge`)
- **Location-scope defaults** (GHS: ₹10, Off-campus: ₹25) when `delivery_charge` is NULL

## How It Works

1. **Priority System**:
   - If `cafe.delivery_charge` is set (not NULL), use that value
   - If `cafe.delivery_charge` is NULL, fallback to location_scope defaults:
     - GHS cafes: ₹10
     - Off-campus cafes: ₹25

2. **Database Column**: `cafes.delivery_charge` (NUMERIC(10,2), nullable)

## SQL Scripts

### 1. Initial Setup
**File**: `scripts/add_delivery_charge_to_cafes.sql`
- Adds `delivery_charge` column to cafes table
- Updates `get_cafes_ordered()` function to include `delivery_charge`
- Sets default values based on location_scope

**Run this first**:
```sql
-- Run in Supabase SQL Editor
-- File: scripts/add_delivery_charge_to_cafes.sql
```

### 2. Update All Cafes by Location Scope
**File**: `scripts/update_delivery_charge_by_location_scope.sql`
- Updates all GHS cafes to ₹10
- Updates all off-campus cafes to ₹25

**Usage**:
```sql
-- Update all GHS cafes to ₹10
UPDATE public.cafes
SET delivery_charge = 10
WHERE (location_scope = 'ghs' OR location_scope IS NULL)
  AND is_active = true;

-- Update all off-campus cafes to ₹25
UPDATE public.cafes
SET delivery_charge = 25
WHERE location_scope = 'off_campus'
  AND is_active = true;
```

### 3. Update Specific Cafe
**File**: `scripts/update_delivery_charge_by_cafe.sql`

**Examples**:
```sql
-- Update a specific cafe by name
UPDATE public.cafes
SET delivery_charge = 15
WHERE LOWER(name) LIKE '%cafe_name%';

-- Update by cafe ID
UPDATE public.cafes
SET delivery_charge = 20
WHERE id = 'cafe-uuid-here';
```

### 4. Reset to Defaults (NULL)
**To reset a cafe to use location_scope defaults**:
```sql
-- Reset specific cafe to use defaults
UPDATE public.cafes
SET delivery_charge = NULL
WHERE LOWER(name) LIKE '%cafe_name%';

-- Reset all cafes to use defaults
UPDATE public.cafes
SET delivery_charge = NULL
WHERE is_active = true;
```

## Verification Queries

### Check all cafes with their delivery charges:
```sql
SELECT 
  name,
  location_scope,
  delivery_charge,
  CASE 
    WHEN delivery_charge IS NULL THEN '⚠️ NULL (will use default)'
    ELSE '✅ Set'
  END as status
FROM public.cafes
WHERE is_active = true
ORDER BY location_scope, name;
```

### Check delivery charges by location scope:
```sql
SELECT 
  location_scope,
  COUNT(*) as cafe_count,
  MIN(delivery_charge) as min_charge,
  MAX(delivery_charge) as max_charge,
  AVG(delivery_charge) as avg_charge
FROM public.cafes
WHERE is_active = true
GROUP BY location_scope
ORDER BY location_scope;
```

## Common Use Cases

### Change all GHS cafes to ₹12:
```sql
UPDATE public.cafes
SET delivery_charge = 12
WHERE (location_scope = 'ghs' OR location_scope IS NULL)
  AND is_active = true;
```

### Change all off-campus cafes to ₹30:
```sql
UPDATE public.cafes
SET delivery_charge = 30
WHERE location_scope = 'off_campus'
  AND is_active = true;
```

### Set custom charge for specific cafe:
```sql
UPDATE public.cafes
SET delivery_charge = 15
WHERE LOWER(name) = 'bannas chowki';
```

### Reset specific cafe to defaults:
```sql
UPDATE public.cafes
SET delivery_charge = NULL
WHERE LOWER(name) = 'bannas chowki';
```

## Notes

- Changes take effect immediately after running the SQL query
- The frontend will automatically use the new values
- If `delivery_charge` is NULL, the system uses location_scope defaults
- All active cafes are included in the queries by default





