-- Add Super Admin Support
-- This migration adds super_admin user type and subscription tracking

-- 1. Update user_type constraint to include 'super_admin'
ALTER TABLE public.profiles 
DROP CONSTRAINT IF EXISTS profiles_user_type_check;

ALTER TABLE public.profiles 
ADD CONSTRAINT profiles_user_type_check 
CHECK (user_type IN ('student', 'cafe_owner', 'cafe_staff', 'super_admin'));

-- 2. Add subscription tracking to cafes table
ALTER TABLE public.cafes
ADD COLUMN IF NOT EXISTS subscription_status TEXT DEFAULT 'active' CHECK (subscription_status IN ('active', 'inactive', 'suspended', 'trial', 'expired'));

ALTER TABLE public.cafes
ADD COLUMN IF NOT EXISTS subscription_plan TEXT DEFAULT 'basic' CHECK (subscription_plan IN ('basic', 'pro', 'enterprise'));

ALTER TABLE public.cafes
ADD COLUMN IF NOT EXISTS subscription_start_date TIMESTAMPTZ;

ALTER TABLE public.cafes
ADD COLUMN IF NOT EXISTS subscription_end_date TIMESTAMPTZ;

ALTER TABLE public.cafes
ADD COLUMN IF NOT EXISTS monthly_subscription_fee DECIMAL(10,2) DEFAULT 0;

ALTER TABLE public.cafes
ADD COLUMN IF NOT EXISTS last_payment_date TIMESTAMPTZ;

ALTER TABLE public.cafes
ADD COLUMN IF NOT EXISTS next_payment_date TIMESTAMPTZ;

-- 3. Create subscription_history table for tracking payments
CREATE TABLE IF NOT EXISTS public.subscription_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cafe_id UUID NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
  amount DECIMAL(10,2) NOT NULL,
  payment_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  payment_method TEXT,
  transaction_id TEXT,
  status TEXT DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_cafes_subscription_status ON public.cafes(subscription_status);
CREATE INDEX IF NOT EXISTS idx_cafes_subscription_plan ON public.cafes(subscription_plan);
CREATE INDEX IF NOT EXISTS idx_subscription_history_cafe_id ON public.subscription_history(cafe_id);
CREATE INDEX IF NOT EXISTS idx_subscription_history_payment_date ON public.subscription_history(payment_date);

-- 5. Add comments
COMMENT ON COLUMN public.cafes.subscription_status IS 'Current subscription status: active, inactive, suspended, trial, expired';
COMMENT ON COLUMN public.cafes.subscription_plan IS 'Subscription plan tier: basic, pro, enterprise';
COMMENT ON COLUMN public.cafes.monthly_subscription_fee IS 'Monthly subscription fee in INR';
COMMENT ON COLUMN public.profiles.user_type IS 'Type of user: student, cafe_owner, cafe_staff, or super_admin';

-- 6. Set default subscription dates for existing cafes
UPDATE public.cafes 
SET 
  subscription_start_date = COALESCE(subscription_start_date, created_at),
  subscription_end_date = COALESCE(subscription_end_date, created_at + INTERVAL '1 month'),
  next_payment_date = COALESCE(next_payment_date, created_at + INTERVAL '1 month')
WHERE subscription_start_date IS NULL;



