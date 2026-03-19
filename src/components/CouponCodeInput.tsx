import React, { useState } from 'react';
import { Check, X, Loader2, Tag } from 'lucide-react';
import { couponService, CouponValidation } from '@/services/couponService';

interface CouponCodeInputProps {
  value: string;
  onChange: (code: string) => void;
  onValidation: (validation: CouponValidation) => void;
  cafeLocationScope: string | null;
  orderAmount: number;
  cafeId?: string;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

export const CouponCodeInput: React.FC<CouponCodeInputProps> = ({
  value,
  onChange,
  onValidation,
  cafeLocationScope,
  orderAmount,
  cafeId,
  disabled = false,
  placeholder = "Enter coupon code",
  className = ""
}) => {
  const [isValidating, setIsValidating] = useState(false);
  const [validation, setValidation] = useState<CouponValidation | null>(null);

  const handleApply = async () => {
    if (!value || value.trim().length === 0) return;

    setIsValidating(true);
    try {
      const result = await couponService.validateCouponCode(
        value,
        cafeLocationScope,
        orderAmount,
        cafeId
      );
      setValidation(result);
      onValidation(result);
    } catch (error) {
      console.error('Error validating coupon code:', error);
      const errorResult = { isValid: false, error: 'Failed to validate coupon code' };
      setValidation(errorResult);
      onValidation(errorResult);
    } finally {
      setIsValidating(false);
    }
  };

  const handleRemove = () => {
    onChange('');
    setValidation(null);
    onValidation({ isValid: false, error: '' });
  };

  const getInputStyles = () => {
    if (validation?.isValid) {
      return "border-green-500 bg-green-50";
    }
    if (validation && !validation.isValid && validation.error) {
      return "border-red-500 bg-red-50";
    }
    return "border-gray-300 bg-white";
  };

  const getDiscountText = () => {
    if (!validation?.isValid || !validation.coupon) return null;
    
    const coupon = validation.coupon;
    if (coupon.discount_type === 'percentage') {
      return `${coupon.discount_value}% off`;
    } else {
      return `₹${coupon.discount_value} off`;
    }
  };

  const isApplied = validation?.isValid;

  return (
    <div className={`relative ${className}`}>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={value}
            onChange={(e) => {
              onChange(e.target.value.toUpperCase());
              // Reset validation when user types
              if (validation) {
                setValidation(null);
                onValidation({ isValid: false, error: '' });
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleApply();
              }
            }}
            disabled={disabled || isApplied}
            placeholder={placeholder}
            className={`
              w-full px-3 py-2 pr-10 border rounded-lg
              focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent
              transition-colors duration-200
              ${getInputStyles()}
              ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
            `}
          />
          <div className="absolute inset-y-0 right-0 flex items-center pr-3">
            {isValidating ? (
              <Loader2 className="h-4 w-4 animate-spin text-orange-500" />
            ) : isApplied ? (
              <Check className="h-4 w-4 text-green-600" />
            ) : (
              <Tag className="h-4 w-4 text-gray-400" />
            )}
          </div>
        </div>

        {isApplied ? (
          <button
            type="button"
            onClick={handleRemove}
            className="px-4 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg font-medium text-sm hover:bg-red-100 transition-colors"
          >
            Remove
          </button>
        ) : (
          <button
            type="button"
            onClick={handleApply}
            disabled={disabled || isValidating || !value?.trim()}
            className="px-4 py-2 bg-orange-500 text-white rounded-lg font-medium text-sm hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isValidating ? 'Checking...' : 'Apply'}
          </button>
        )}
      </div>

      {/* Validation Messages */}
      {validation && (
        <div className="mt-2 text-sm">
          {validation.isValid && validation.coupon && (
            <div className="text-green-600 flex items-center gap-1">
              <Check className="h-3 w-3" />
              <span className="font-medium">{getDiscountText()}</span>
              {validation.coupon.name && (
                <span className="text-gray-600">- {validation.coupon.name}</span>
              )}
            </div>
          )}
          {!validation.isValid && validation.error && (
            <div className="text-red-600 flex items-center gap-1">
              <X className="h-3 w-3" />
              {validation.error}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CouponCodeInput;
