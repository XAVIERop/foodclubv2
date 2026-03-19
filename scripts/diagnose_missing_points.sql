-- Diagnose why points aren't showing after order completion
-- Run this to check what happened with your CHATKARA order

-- Step 1: Check if trigger exists
SELECT 
    'TRIGGER STATUS' as check_type,
    tgname as trigger_name,
    tgenabled as is_enabled,
    pg_get_triggerdef(oid) as trigger_definition
FROM pg_trigger
WHERE tgrelid = 'orders'::regclass
  AND tgname LIKE '%loyalty%' OR tgname LIKE '%points%' OR tgname LIKE '%completion%';

-- Step 2: Check recent CHATKARA orders and their status
SELECT 
    'RECENT CHATKARA ORDERS' as check_type,
    o.id,
    o.order_number,
    o.status,
    o.total_amount,
    o.original_total_amount,
    o.points_earned,
    o.created_at,
    o.updated_at,
    p.email as user_email
FROM orders o
JOIN cafes c ON c.id = o.cafe_id
JOIN profiles p ON p.id = o.user_id
WHERE LOWER(c.name) LIKE '%chatkara%'
ORDER BY o.created_at DESC
LIMIT 10;

-- Step 3: Check if points transactions exist for recent orders
SELECT 
    'POINTS TRANSACTIONS' as check_type,
    clt.id,
    clt.transaction_type,
    clt.points_change,
    clt.expiry_date,
    clt.created_at,
    o.order_number,
    o.status as order_status,
    c.name as cafe_name
FROM cafe_loyalty_transactions clt
JOIN cafes c ON c.id = clt.cafe_id
LEFT JOIN orders o ON o.id = clt.order_id
WHERE LOWER(c.name) LIKE '%chatkara%'
ORDER BY clt.created_at DESC
LIMIT 10;

-- Step 4: Check points balances for CHATKARA
SELECT 
    'POINTS BALANCES' as check_type,
    clp.user_id,
    p.email,
    c.name as cafe_name,
    clp.points,
    clp.total_spent,
    clp.updated_at
FROM cafe_loyalty_points clp
JOIN cafes c ON c.id = clp.cafe_id
JOIN profiles p ON p.id = clp.user_id
WHERE LOWER(c.name) LIKE '%chatkara%'
ORDER BY clp.updated_at DESC
LIMIT 10;

-- Step 5: Check if award_points function exists
SELECT 
    'FUNCTION CHECK' as check_type,
    proname as function_name,
    pg_get_function_arguments(oid) as arguments
FROM pg_proc
WHERE proname IN ('award_points', 'handle_cafe_loyalty_order_completion', 'calculate_points_earned')
ORDER BY proname;

-- Run this to check what happened with your CHATKARA order

-- Step 1: Check if trigger exists
SELECT 
    'TRIGGER STATUS' as check_type,
    tgname as trigger_name,
    tgenabled as is_enabled,
    pg_get_triggerdef(oid) as trigger_definition
FROM pg_trigger
WHERE tgrelid = 'orders'::regclass
  AND tgname LIKE '%loyalty%' OR tgname LIKE '%points%' OR tgname LIKE '%completion%';

-- Step 2: Check recent CHATKARA orders and their status
SELECT 
    'RECENT CHATKARA ORDERS' as check_type,
    o.id,
    o.order_number,
    o.status,
    o.total_amount,
    o.original_total_amount,
    o.points_earned,
    o.created_at,
    o.updated_at,
    p.email as user_email
FROM orders o
JOIN cafes c ON c.id = o.cafe_id
JOIN profiles p ON p.id = o.user_id
WHERE LOWER(c.name) LIKE '%chatkara%'
ORDER BY o.created_at DESC
LIMIT 10;

-- Step 3: Check if points transactions exist for recent orders
SELECT 
    'POINTS TRANSACTIONS' as check_type,
    clt.id,
    clt.transaction_type,
    clt.points_change,
    clt.expiry_date,
    clt.created_at,
    o.order_number,
    o.status as order_status,
    c.name as cafe_name
FROM cafe_loyalty_transactions clt
JOIN cafes c ON c.id = clt.cafe_id
LEFT JOIN orders o ON o.id = clt.order_id
WHERE LOWER(c.name) LIKE '%chatkara%'
ORDER BY clt.created_at DESC
LIMIT 10;

-- Step 4: Check points balances for CHATKARA
SELECT 
    'POINTS BALANCES' as check_type,
    clp.user_id,
    p.email,
    c.name as cafe_name,
    clp.points,
    clp.total_spent,
    clp.updated_at
FROM cafe_loyalty_points clp
JOIN cafes c ON c.id = clp.cafe_id
JOIN profiles p ON p.id = clp.user_id
WHERE LOWER(c.name) LIKE '%chatkara%'
ORDER BY clp.updated_at DESC
LIMIT 10;

-- Step 5: Check if award_points function exists
SELECT 
    'FUNCTION CHECK' as check_type,
    proname as function_name,
    pg_get_function_arguments(oid) as arguments
FROM pg_proc
WHERE proname IN ('award_points', 'handle_cafe_loyalty_order_completion', 'calculate_points_earned')
ORDER BY proname;











