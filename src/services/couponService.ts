import { supabase } from '@/integrations/supabase/client';

export interface CouponValidation {
  isValid: boolean;
  error?: string;
  coupon?: {
    id: string;
    code: string;
    name: string;
    description: string | null;
    discount_type: 'percentage' | 'fixed';
    discount_value: number;
    min_order_amount: number;
    max_discount: number | null;
    location_scope: string | null;
  };
}

class CouponService {
  /**
   * Validate a coupon code
   * @param code - The coupon code to validate
   * @param cafeLocationScope - The location scope of the cafe ('ghs' or 'off_campus')
   * @param orderAmount - The order subtotal (for min_order_amount check)
   * @param cafeId - Optional cafe ID (for cafe-specific coupon validation)
   * @returns CouponValidation object
   */
  async validateCouponCode(
    code: string,
    cafeLocationScope: string | null,
    orderAmount: number = 0,
    cafeId?: string
  ): Promise<CouponValidation> {
    if (!code || code.trim().length === 0) {
      return {
        isValid: false,
        error: 'Please enter a coupon code'
      };
    }

    try {
      // Fetch coupon from database
      const { data: coupon, error } = await supabase
        .from('coupons')
        .select('*')
        .eq('code', code.toUpperCase().trim())
        .eq('is_active', true)
        .single();

      if (error || !coupon) {
        return {
          isValid: false,
          error: 'Invalid coupon code'
        };
      }

      // Check if coupon is expired
      const now = new Date();
      if (coupon.valid_until && new Date(coupon.valid_until) < now) {
        return {
          isValid: false,
          error: 'This coupon has expired'
        };
      }

      // Check if coupon is not yet valid
      if (coupon.valid_from && new Date(coupon.valid_from) > now) {
        return {
          isValid: false,
          error: 'This coupon is not yet valid'
        };
      }

      // Check usage limit
      if (coupon.usage_limit && coupon.used_count >= coupon.usage_limit) {
        return {
          isValid: false,
          error: 'This coupon has reached its usage limit'
        };
      }

      // Check location scope restriction
      if (coupon.location_scope) {
        if (coupon.location_scope === 'off_campus' && cafeLocationScope !== 'off_campus') {
          return {
            isValid: false,
            error: 'This coupon is only valid for off-campus cafes'
          };
        }
        if (coupon.location_scope === 'ghs' && cafeLocationScope !== 'ghs') {
          return {
            isValid: false,
            error: 'This coupon is only valid for GHS cafes'
          };
        }
      }

      // Check minimum order amount
      if (coupon.min_order_amount && orderAmount < coupon.min_order_amount) {
        return {
          isValid: false,
          error: `Minimum order amount of ₹${coupon.min_order_amount} required`
        };
      }

      // Check cafe-specific coupon restriction
      if (coupon.cafe_id && cafeId && coupon.cafe_id !== cafeId) {
        return {
          isValid: false,
          error: 'This coupon is only valid for a specific cafe'
        };
      }

      // All validations passed
      return {
        isValid: true,
        coupon: {
          id: coupon.id,
          code: coupon.code,
          name: coupon.name,
          description: coupon.description,
          discount_type: coupon.discount_type,
          discount_value: coupon.discount_value,
          min_order_amount: coupon.min_order_amount,
          max_discount: coupon.max_discount,
          location_scope: coupon.location_scope
        }
      };
    } catch (error) {
      console.error('Error validating coupon code:', error);
      return {
        isValid: false,
        error: 'Failed to validate coupon code'
      };
    }
  }

  /**
   * Calculate discount amount from coupon
   * @param coupon - The validated coupon
   * @param orderAmount - The order subtotal
   * @returns The discount amount
   */
  calculateDiscount(coupon: CouponValidation['coupon'], orderAmount: number): number {
    if (!coupon) return 0;

    let discount = 0;

    if (coupon.discount_type === 'percentage') {
      discount = (orderAmount * coupon.discount_value) / 100;
      // Apply max discount cap if specified
      if (coupon.max_discount && discount > coupon.max_discount) {
        discount = coupon.max_discount;
      }
    } else {
      // Fixed amount discount
      discount = coupon.discount_value;
    }

    // Ensure discount doesn't exceed order amount
    return Math.min(discount, orderAmount);
  }

  /**
   * Apply coupon to an order (increment used_count)
   * @param couponId - The coupon ID
   * @param orderId - The order ID
   * @param discountAmount - The discount amount applied
   */
  async applyCouponToOrder(
    couponId: string,
    orderId: string,
    discountAmount: number
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Increment used_count
      const { error: updateError } = await supabase.rpc('increment_coupon_usage', {
        p_coupon_id: couponId
      });

      if (updateError) {
        // Fallback: manual update if RPC doesn't exist
        const { error: manualUpdateError } = await supabase
          .from('coupons')
          .update({ used_count: supabase.raw('used_count + 1') })
          .eq('id', couponId);

        if (manualUpdateError) {
          console.error('Error updating coupon usage:', manualUpdateError);
          return { success: false, error: 'Failed to update coupon usage' };
        }
      }

      // Link coupon to order
      const { error: linkError } = await supabase
        .from('order_coupons')
        .insert({
          order_id: orderId,
          coupon_id: couponId,
          discount_amount: discountAmount
        });

      if (linkError) {
        console.error('Error linking coupon to order:', linkError);
        return { success: false, error: 'Failed to link coupon to order' };
      }

      return { success: true };
    } catch (error) {
      console.error('Error applying coupon to order:', error);
      return { success: false, error: 'Failed to apply coupon' };
    }
  }
}

export const couponService = new CouponService();

