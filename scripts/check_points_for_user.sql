-- Check if points were awarded for a completed order
-- Replace USER_EMAIL with your email

-- Step 1: Find your user ID and recent orders
SELECT 
    'USER INFO' as section,
    p.id as user_id,
    p.email,
    p.full_name
FROM profiles p
WHERE p.email = 'USER_EMAIL_HERE'  -- Replace with your email
LIMIT 1;

-- Step 2: Check recent completed orders from CHATKARA
SELECT 
    'RECENT ORDERS' as section,
    o.id as order_id,
    o.order_number,
    o.cafe_id,
    c.name as cafe_name,
    o.status,
    o.total_amount,
    o.original_total_amount,
    o.points_earned,
    o.points_redeemed,
    o.created_at,
    o.updated_at
FROM orders o
JOIN cafes c ON c.id = o.cafe_id
WHERE o.user_id = (SELECT id FROM profiles WHERE email = 'USER_EMAIL_HERE')  -- Replace with your email
  AND LOWER(c.name) LIKE '%chatkara%'
ORDER BY o.created_at DESC
LIMIT 5;

-- Step 3: Check if points were awarded (cafe_loyalty_transactions)
SELECT 
    'POINTS TRANSACTIONS' as section,
    clt.id,
    clt.transaction_type,
    clt.points_change,
    clt.expiry_date,
    clt.created_at,
    c.name as cafe_name,
    o.order_number
FROM cafe_loyalty_transactions clt
JOIN cafes c ON c.id = clt.cafe_id
LEFT JOIN orders o ON o.id = clt.order_id
WHERE clt.user_id = (SELECT id FROM profiles WHERE email = 'USER_EMAIL_HERE')  -- Replace with your email
  AND LOWER(c.name) LIKE '%chatkara%'
ORDER BY clt.created_at DESC
LIMIT 10;

-- Step 4: Check current points balance
SELECT 
    'CURRENT POINTS BALANCE' as section,
    clp.user_id,
    c.name as cafe_name,
    clp.points as total_points,
    clp.total_spent,
    clp.loyalty_level,
    clp.updated_at
FROM cafe_loyalty_points clp
JOIN cafes c ON c.id = clp.cafe_id
WHERE clp.user_id = (SELECT id FROM profiles WHERE email = 'USER_EMAIL_HERE')  -- Replace with your email
  AND LOWER(c.name) LIKE '%chatkara%';

-- Step 5: Check if trigger exists
SELECT 
    'TRIGGER CHECK' as section,
    tgname as trigger_name,
    tgrelid::regclass as table_name,
    proname as function_name
FROM pg_trigger t
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE tgname LIKE '%loyalty%' OR tgname LIKE '%points%' OR tgname LIKE '%order_completion%'
ORDER BY tgname;

-- Replace USER_EMAIL with your email

-- Step 1: Find your user ID and recent orders
SELECT 
    'USER INFO' as section,
    p.id as user_id,
    p.email,
    p.full_name
FROM profiles p
WHERE p.email = 'USER_EMAIL_HERE'  -- Replace with your email
LIMIT 1;

-- Step 2: Check recent completed orders from CHATKARA
SELECT 
    'RECENT ORDERS' as section,
    o.id as order_id,
    o.order_number,
    o.cafe_id,
    c.name as cafe_name,
    o.status,
    o.total_amount,
    o.original_total_amount,
    o.points_earned,
    o.points_redeemed,
    o.created_at,
    o.updated_at
FROM orders o
JOIN cafes c ON c.id = o.cafe_id
WHERE o.user_id = (SELECT id FROM profiles WHERE email = 'USER_EMAIL_HERE')  -- Replace with your email
  AND LOWER(c.name) LIKE '%chatkara%'
ORDER BY o.created_at DESC
LIMIT 5;

-- Step 3: Check if points were awarded (cafe_loyalty_transactions)
SELECT 
    'POINTS TRANSACTIONS' as section,
    clt.id,
    clt.transaction_type,
    clt.points_change,
    clt.expiry_date,
    clt.created_at,
    c.name as cafe_name,
    o.order_number
FROM cafe_loyalty_transactions clt
JOIN cafes c ON c.id = clt.cafe_id
LEFT JOIN orders o ON o.id = clt.order_id
WHERE clt.user_id = (SELECT id FROM profiles WHERE email = 'USER_EMAIL_HERE')  -- Replace with your email
  AND LOWER(c.name) LIKE '%chatkara%'
ORDER BY clt.created_at DESC
LIMIT 10;

-- Step 4: Check current points balance
SELECT 
    'CURRENT POINTS BALANCE' as section,
    clp.user_id,
    c.name as cafe_name,
    clp.points as total_points,
    clp.total_spent,
    clp.loyalty_level,
    clp.updated_at
FROM cafe_loyalty_points clp
JOIN cafes c ON c.id = clp.cafe_id
WHERE clp.user_id = (SELECT id FROM profiles WHERE email = 'USER_EMAIL_HERE')  -- Replace with your email
  AND LOWER(c.name) LIKE '%chatkara%';

-- Step 5: Check if trigger exists
SELECT 
    'TRIGGER CHECK' as section,
    tgname as trigger_name,
    tgrelid::regclass as table_name,
    proname as function_name
FROM pg_trigger t
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE tgname LIKE '%loyalty%' OR tgname LIKE '%points%' OR tgname LIKE '%order_completion%'
ORDER BY tgname;











