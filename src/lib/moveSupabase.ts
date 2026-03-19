import { supabase } from '@/integrations/supabase/client';

/**
 * Untyped Supabase client for Move module tables
 * (tables not in the auto-generated types)
 */
export const moveDb = supabase as any;
