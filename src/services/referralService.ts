import { supabase } from '@/integrations/supabase/client';

export interface ReferralValidation {
  isValid: boolean;
  referrerName?: string;
  referrerId?: string;
  discountPercent?: number;
  maxDiscount?: number;
  error?: string;
  // Keep backward compat
  teamMemberName?: string;
}

export interface ReferralStats {
  my_code: string | null;
  total_referrals: number;
  recent_referrals: {
    redeemer_name: string;
    coupon_code: string;
    created_at: string;
  }[];
}

class ReferralService {
  /**
   * Validate a referral code (new friend-to-friend system)
   * - Checks if code exists
   * - Checks user isn't using their own code
   * - Checks user hasn't already used this code
   */
  async validateReferralCode(code: string, userId?: string): Promise<ReferralValidation> {
    try {
      if (!code || code.trim().length === 0) {
        return { isValid: false, error: 'Referral code is required' };
      }

      // If no userId provided, get current user
      let currentUserId = userId;
      if (!currentUserId) {
        const { data: { user } } = await supabase.auth.getUser();
        currentUserId = user?.id;
      }

      if (!currentUserId) {
        return { isValid: false, error: 'Please sign in to use referral codes' };
      }

      // Call the new validation function
      const { data, error } = await supabase.rpc('validate_new_referral_code', {
        p_code: code.toUpperCase().trim(),
        p_user_id: currentUserId,
      });

      if (error) {
        console.error('Error validating referral code:', error);
        // Fallback to old system if new function doesn't exist yet
        return this.validateReferralCodeLegacy(code);
      }

      if (!data || !data.valid) {
        return {
          isValid: false,
          error: data?.error || 'Invalid referral code',
        };
      }

      return {
        isValid: true,
        referrerName: data.referrer_name,
        referrerId: data.referrer_id,
        discountPercent: data.discount_percent || 10,
        maxDiscount: data.max_discount || 50,
        // Backward compat
        teamMemberName: data.referrer_name,
      };
    } catch (error) {
      console.error('Error validating referral code:', error);
      return { isValid: false, error: 'Failed to validate referral code' };
    }
  }

  /**
   * Legacy validation — fallback if new DB function isn't deployed yet
   */
  private async validateReferralCodeLegacy(code: string): Promise<ReferralValidation> {
    try {
      // Try old referral_codes table
      const { data, error } = await supabase
        .from('referral_codes')
        .select('*')
        .eq('code', code.toUpperCase())
        .eq('is_active', true)
        .single();

      if (error || !data) {
        // Also try profiles.my_referral_code
        const { data: profile } = await supabase
          .from('profiles')
          .select('id, full_name, my_referral_code')
          .eq('my_referral_code', code.toUpperCase().trim())
          .single();

        if (profile) {
          return {
            isValid: true,
            referrerName: profile.full_name?.split(' ')[0] || 'Friend',
            teamMemberName: profile.full_name?.split(' ')[0] || 'Friend',
            discountPercent: 10,
            maxDiscount: 50,
          };
        }
        return { isValid: false, error: 'Invalid referral code' };
      }

      return {
        isValid: true,
        teamMemberName: data.team_member_name,
        referrerName: data.team_member_name,
        discountPercent: 10,
        maxDiscount: 50,
      };
    } catch {
      return { isValid: false, error: 'Failed to validate referral code' };
    }
  }

  /**
   * Calculate referral discount (10% off, max ₹50)
   */
  calculateDiscount(orderSubtotal: number): { discountAmount: number; percentage: number } {
    const percentage = 10;
    const maxDiscount = 50;
    let discountAmount = (orderSubtotal * percentage) / 100;
    discountAmount = Math.min(discountAmount, maxDiscount);
    discountAmount = Math.round(discountAmount * 100) / 100;
    return { discountAmount, percentage };
  }

  /**
   * Apply referral reward after order is placed
   * - Records the usage
   * - Creates a reward coupon for the referrer
   */
  async applyReferralReward(
    referralCode: string,
    redeemerId: string,
    orderId: string,
    discountApplied: number
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const { data, error } = await supabase.rpc('apply_referral_reward', {
        p_referral_code: referralCode.toUpperCase().trim(),
        p_redeemer_id: redeemerId,
        p_order_id: orderId,
        p_redeemer_discount: discountApplied,
      });

      if (error) {
        console.error('Error applying referral reward:', error);
        // Fallback: try legacy tracking
        return this.trackReferralUsageLegacy({
          user_id: redeemerId,
          referral_code_used: referralCode,
          usage_type: 'checkout',
          order_id: orderId,
          discount_applied: discountApplied,
          team_member_credit: 0,
        });
      }

      if (!data?.success) {
        return { success: false, error: data?.error || 'Failed to apply referral' };
      }

      console.log('✅ Referral reward applied:', data);
      return { success: true };
    } catch (error) {
      console.error('Error applying referral reward:', error);
      return { success: false, error: 'Failed to apply referral reward' };
    }
  }

  /**
   * Legacy tracking — fallback
   */
  private async trackReferralUsageLegacy(usage: {
    user_id: string;
    referral_code_used: string;
    usage_type: string;
    order_id?: string;
    discount_applied: number;
    team_member_credit: number;
  }): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('referral_usage_tracking')
        .insert([usage]);

      if (error) {
        console.error('Legacy referral tracking error:', error);
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch {
      return { success: false, error: 'Failed to track referral' };
    }
  }

  /**
   * Get current user's referral code
   */
  async getMyReferralCode(): Promise<string | null> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data } = await supabase
        .from('profiles')
        .select('my_referral_code')
        .eq('id', user.id)
        .single();

      return data?.my_referral_code || null;
    } catch {
      return null;
    }
  }

  /**
   * Get referral stats for current user
   */
  async getMyReferralStats(): Promise<ReferralStats | null> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data, error } = await supabase.rpc('get_my_referral_stats', {
        p_user_id: user.id,
      });

      if (error) {
        console.error('Error fetching referral stats:', error);
        // Fallback: just get the code
        const code = await this.getMyReferralCode();
        return {
          my_code: code,
          total_referrals: 0,
          recent_referrals: [],
        };
      }

      return data as unknown as ReferralStats;
    } catch {
      return null;
    }
  }

  /**
   * Legacy: Apply referral discount (old ₹5 system — kept for backward compat)
   */
  applyReferralDiscount(subtotal: number, _referralCode: string): {
    discountAmount: number;
    finalAmount: number;
  } {
    // New system: 10% off, max ₹50
    const { discountAmount } = this.calculateDiscount(subtotal);
    const finalAmount = Math.max(0, subtotal - discountAmount);
    return { discountAmount, finalAmount };
  }

  /**
   * Legacy: Track referral usage (old system — kept for backward compat)
   */
  async trackReferralUsage(usage: {
    user_id: string;
    referral_code_used: string;
    usage_type: string;
    order_id?: string;
    discount_applied: number;
    team_member_credit: number;
  }): Promise<boolean> {
    const result = await this.trackReferralUsageLegacy(usage);
    return result.success;
  }
}

export const referralService = new ReferralService();
