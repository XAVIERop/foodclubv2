import { useState } from 'react';
import { Copy, Check, Gift, Stamp } from 'lucide-react';
import { useLoyaltyCard, useAllLoyaltyCards } from '@/hooks/useLoyaltyCard';
import { useToast } from '@/hooks/use-toast';

const TOTAL_PUNCHES = 9;

/**
 * Single punch dot
 */
function PunchDot({ filled, index }: { filled: boolean; index: number }) {
  return (
    <div
      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
        filled
          ? 'bg-gradient-to-br from-orange-400 to-red-500 text-white shadow-md shadow-orange-200 scale-105'
          : 'bg-gray-100 text-gray-400 border-2 border-dashed border-gray-200'
      }`}
    >
      {filled ? <Check className="w-3.5 h-3.5" /> : index + 1}
    </div>
  );
}

/**
 * Compact loyalty card — shows on cafe menu page header
 */
export function LoyaltyCardBadge({ cafeId }: { cafeId: string | null }) {
  const { data, loading, error } = useLoyaltyCard(cafeId);

  if (loading || error || !cafeId) return null;
  
  // Don't show if no punches and no reward
  if (!data.exists && !data.has_reward) return null;

  const punchCount = data.punch_count;
  const remaining = TOTAL_PUNCHES - punchCount;

  if (data.has_reward) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-green-50 border border-green-200 text-green-700 animate-in fade-in slide-in-from-top-2">
        <Gift className="w-4 h-4 flex-shrink-0" />
        <span className="text-xs font-semibold">
          🎉 You earned ₹200 off! Code: <span className="font-bold">{data.reward_coupon_code}</span>
        </span>
      </div>
    );
  }

  if (punchCount === 0) return null;

  return (
    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-orange-50 border border-orange-200 text-orange-700">
      <Stamp className="w-4 h-4 flex-shrink-0" />
      <span className="text-xs font-medium">
        🎴 {punchCount}/9 stamps — {remaining} more for ₹200 off!
      </span>
    </div>
  );
}

/**
 * Checkout version — shows punch progress + reward if available
 */
export function LoyaltyCardCheckout({ cafeId }: { cafeId: string | null }) {
  const { data, loading } = useLoyaltyCard(cafeId);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  if (loading || !cafeId) return null;
  if (!data.exists && !data.has_reward) return null;

  const handleCopy = () => {
    if (data.reward_coupon_code) {
      navigator.clipboard.writeText(data.reward_coupon_code);
      setCopied(true);
      toast({ title: 'Copied!', description: `Code ${data.reward_coupon_code} copied` });
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="rounded-xl border border-orange-200 bg-gradient-to-r from-orange-50 to-amber-50 p-3">
      <div className="flex items-center gap-2 mb-2">
        <Stamp className="w-4 h-4 text-orange-600" />
        <span className="text-xs font-bold text-orange-800">Loyalty Card — {data.cafe_name}</span>
      </div>

      {/* Punch dots */}
      <div className="flex justify-between gap-1 mb-2">
        {Array.from({ length: TOTAL_PUNCHES }, (_, i) => (
          <PunchDot key={i} filled={i < data.punch_count} index={i} />
        ))}
        {/* 10th = reward */}
        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs transition-all ${
          data.has_reward
            ? 'bg-gradient-to-br from-green-400 to-emerald-500 text-white shadow-md shadow-green-200 scale-110'
            : 'bg-orange-100 text-orange-500 border-2 border-orange-300'
        }`}>
          <Gift className="w-3.5 h-3.5" />
        </div>
      </div>

      {data.has_reward ? (
        <div className="flex items-center justify-between mt-2 p-2 rounded-lg bg-green-50 border border-green-200">
          <div>
            <p className="text-xs font-bold text-green-700">🎉 ₹200 off unlocked!</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-xs font-mono font-bold text-green-800 bg-green-100 px-1.5 py-0.5 rounded">{data.reward_coupon_code}</span>
              <button onClick={handleCopy} className="p-0.5 hover:bg-green-200 rounded transition-colors">
                {copied ? <Check className="w-3 h-3 text-green-600" /> : <Copy className="w-3 h-3 text-green-500" />}
              </button>
            </div>
          </div>
          <p className="text-[10px] text-green-600">Apply at checkout</p>
        </div>
      ) : (
        <p className="text-[10px] text-orange-500 text-center mt-1">
          {data.punch_count === 0
            ? 'Order delivery (₹149+) to start earning stamps!'
            : `${TOTAL_PUNCHES - data.punch_count} more delivery order${TOTAL_PUNCHES - data.punch_count !== 1 ? 's' : ''} to earn ₹200 off`}
        </p>
      )}
    </div>
  );
}

/**
 * Full loyalty cards overview — for points/rewards page
 */
export function LoyaltyCardsOverview() {
  const { cards, loading } = useAllLoyaltyCards();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const { toast } = useToast();

  if (loading) {
    return (
      <div className="rounded-2xl border border-gray-100 bg-white p-4 animate-pulse">
        <div className="h-6 bg-gray-200 rounded w-36 mb-4" />
        <div className="h-20 bg-gray-100 rounded-xl" />
      </div>
    );
  }

  if (cards.length === 0) return null;

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast({ title: 'Copied!', description: `Code ${code} copied` });
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-sm">
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-orange-400 to-red-500 text-white">
            <Stamp className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900">Loyalty Cards</h3>
            <p className="text-[11px] text-gray-400">9 delivery orders (₹149+) = ₹200 off</p>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-3">
        {cards.map((card) => (
          <div key={card.cafe_id} className="p-3 rounded-xl border border-gray-100 bg-gray-50/50">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-gray-800">{card.cafe_name}</span>
              {card.has_reward ? (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-green-100 text-green-700">🎉 Reward Ready</span>
              ) : (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-100 text-orange-600">
                  {card.punch_count}/9
                </span>
              )}
            </div>

            {/* Mini punch dots */}
            <div className="flex gap-1 mb-1.5">
              {Array.from({ length: TOTAL_PUNCHES }, (_, i) => (
                <div
                  key={i}
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-bold ${
                    i < card.punch_count
                      ? 'bg-orange-400 text-white'
                      : 'bg-gray-200 text-gray-400'
                  }`}
                >
                  {i < card.punch_count ? '✓' : i + 1}
                </div>
              ))}
              <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] ${
                card.has_reward ? 'bg-green-500 text-white' : 'bg-orange-100 text-orange-400 border border-orange-200'
              }`}>
                🎁
              </div>
            </div>

            {card.has_reward && card.reward_coupon_code && (
              <div className="flex items-center gap-2 mt-2 p-1.5 rounded-lg bg-green-50 border border-green-200">
                <span className="text-xs font-mono font-bold text-green-800">{card.reward_coupon_code}</span>
                <button onClick={() => handleCopy(card.reward_coupon_code!)} className="p-0.5 hover:bg-green-200 rounded">
                  {copiedCode === card.reward_coupon_code 
                    ? <Check className="w-3 h-3 text-green-600" /> 
                    : <Copy className="w-3 h-3 text-green-500" />}
                </button>
                <span className="text-[10px] text-green-600 ml-auto">₹200 off</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default LoyaltyCardsOverview;

