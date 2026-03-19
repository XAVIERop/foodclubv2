import { useState } from 'react';
import { Pizza, Flame, Crown, ChevronDown, ChevronUp, Copy, Check, Gift } from 'lucide-react';
import { useInsiderRewards, MilestoneInfo, ActiveCoupon } from '@/hooks/useInsiderRewards';
import { useToast } from '@/hooks/use-toast';

interface MilestoneConfig {
  key: 'newbie' | 'foodie' | 'og';
  icon: React.ReactNode;
  gradient: string;
  progressBg: string;
  progressBar: string;
  glowColor: string;
  borderColor: string;
  badgeBg: string;
}

const MILESTONE_CONFIGS: MilestoneConfig[] = [
  {
    key: 'newbie',
    icon: <Pizza className="w-5 h-5" />,
    gradient: 'from-orange-500 to-red-500',
    progressBg: 'bg-orange-100',
    progressBar: 'bg-gradient-to-r from-orange-400 to-red-500',
    glowColor: 'shadow-orange-200',
    borderColor: 'border-orange-200',
    badgeBg: 'bg-orange-50',
  },
  {
    key: 'foodie',
    icon: <Flame className="w-5 h-5" />,
    gradient: 'from-red-500 to-rose-600',
    progressBg: 'bg-red-100',
    progressBar: 'bg-gradient-to-r from-red-400 to-rose-500',
    glowColor: 'shadow-red-200',
    borderColor: 'border-red-200',
    badgeBg: 'bg-red-50',
  },
  {
    key: 'og',
    icon: <Crown className="w-5 h-5" />,
    gradient: 'from-yellow-500 to-amber-600',
    progressBg: 'bg-yellow-100',
    progressBar: 'bg-gradient-to-r from-yellow-400 to-amber-500',
    glowColor: 'shadow-yellow-200',
    borderColor: 'border-yellow-200',
    badgeBg: 'bg-yellow-50',
  },
];

function CouponBadge({ coupon }: { coupon: ActiveCoupon }) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const handleCopy = () => {
    navigator.clipboard.writeText(coupon.coupon_code);
    setCopied(true);
    toast({ title: 'Copied!', description: `Code ${coupon.coupon_code} copied to clipboard` });
    setTimeout(() => setCopied(false), 2000);
  };

  const validUntil = new Date(coupon.valid_until);
  const now = new Date();
  const hoursLeft = Math.max(0, Math.ceil((validUntil.getTime() - now.getTime()) / (1000 * 60 * 60)));
  const daysLeft = Math.ceil(hoursLeft / 24);

  const config = MILESTONE_CONFIGS.find(m => m.key === coupon.milestone_type) || MILESTONE_CONFIGS[0];

  return (
    <div className={`flex items-center justify-between p-3 rounded-xl border ${config.borderColor} ${config.badgeBg} animate-in fade-in slide-in-from-bottom-2`}>
      <div className="flex items-center gap-2 min-w-0">
        <div className={`flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br ${config.gradient} text-white flex-shrink-0`}>
          {config.icon}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-bold tracking-wider text-gray-800">{coupon.coupon_code}</span>
            <button
              onClick={handleCopy}
              className="p-0.5 hover:bg-gray-200/60 rounded transition-colors"
              aria-label="Copy code"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5 text-gray-400" />}
            </button>
          </div>
          <p className="text-xs text-gray-500">
            ₹{coupon.discount_value} off · Min ₹{coupon.min_order_amount} · {daysLeft > 1 ? `${daysLeft}d left` : hoursLeft > 0 ? `${hoursLeft}h left` : 'Expiring soon!'}
          </p>
        </div>
      </div>
    </div>
  );
}

function MilestoneRow({ milestone, config }: { milestone: MilestoneInfo; config: MilestoneConfig }) {
  const progress = milestone.required > 0 ? (milestone.current / milestone.required) * 100 : 0;
  const remaining = milestone.required - milestone.current;

  return (
    <div className={`p-3 rounded-xl border ${milestone.achieved ? config.borderColor + ' ' + config.badgeBg : 'border-gray-100 bg-gray-50/50'} transition-all`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className={`flex items-center justify-center w-7 h-7 rounded-full ${milestone.achieved ? `bg-gradient-to-br ${config.gradient} text-white` : 'bg-gray-200 text-gray-400'}`}>
            {config.icon}
          </div>
          <div>
            <span className={`text-sm font-semibold ${milestone.achieved ? 'text-gray-900' : 'text-gray-600'}`}>
              {milestone.label}
            </span>
            <span className="text-xs text-gray-400 ml-1.5">
              {milestone.window_days}d window
            </span>
          </div>
        </div>
        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${milestone.achieved ? `bg-gradient-to-r ${config.gradient} text-white` : 'bg-gray-100 text-gray-500'}`}>
          {milestone.achieved ? '✓ Unlocked' : milestone.reward}
        </span>
      </div>

      {/* Progress bar */}
      <div className={`w-full h-2 rounded-full ${config.progressBg} overflow-hidden`}>
        <div
          className={`h-full rounded-full ${config.progressBar} transition-all duration-700 ease-out`}
          style={{ width: `${Math.min(progress, 100)}%` }}
        />
      </div>
      <div className="flex justify-between mt-1">
        <span className="text-[10px] text-gray-400">
          {milestone.current}/{milestone.required} orders
        </span>
        {!milestone.achieved && remaining > 0 && (
          <span className="text-[10px] font-medium text-gray-500">
            {remaining} more to go!
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Compact version for checkout page — shows the next milestone progress only
 */
export function InsiderRewardsCheckoutBadge({ isOffCampus }: { isOffCampus: boolean }) {
  const { data, loading, nextMilestone, hasActiveCoupons } = useInsiderRewards();

  // Only show for off-campus cafes
  if (!isOffCampus || loading) return null;

  // If user has active coupons, show them
  if (hasActiveCoupons) {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
          <Gift className="w-3.5 h-3.5" />
          <span>Insider Rewards</span>
        </div>
        {data.active_coupons.map((coupon) => (
          <CouponBadge key={coupon.id} coupon={coupon} />
        ))}
      </div>
    );
  }

  // Show next milestone progress
  if (!nextMilestone) return null;
  
  const config = MILESTONE_CONFIGS.find(m => m.key === nextMilestone.key) || MILESTONE_CONFIGS[0];
  const progress = nextMilestone.required > 0 ? (nextMilestone.current / nextMilestone.required) * 100 : 0;
  const remaining = nextMilestone.required - nextMilestone.current;

  return (
    <div className={`p-3 rounded-xl border ${config.borderColor} ${config.badgeBg} transition-all`}>
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-1.5">
          <div className={`flex items-center justify-center w-6 h-6 rounded-full bg-gradient-to-br ${config.gradient} text-white`}>
            {config.icon}
          </div>
          <span className="text-xs font-semibold text-gray-700">
            {remaining > 0
              ? `${remaining} more order${remaining !== 1 ? 's' : ''} to unlock ${nextMilestone.label}`
              : `${nextMilestone.label} Unlocked!`}
          </span>
        </div>
        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-gradient-to-r ${config.gradient} text-white`}>
          {nextMilestone.reward}
        </span>
      </div>
      <div className={`w-full h-1.5 rounded-full ${config.progressBg} overflow-hidden`}>
        <div
          className={`h-full rounded-full ${config.progressBar} transition-all duration-700 ease-out`}
          style={{ width: `${Math.min(progress, 100)}%` }}
        />
      </div>
      <p className="text-[10px] text-gray-400 mt-1">
        {nextMilestone.current}/{nextMilestone.required} off-campus delivery orders in {nextMilestone.window_days} days
      </p>
    </div>
  );
}

/**
 * Full version — shows all 3 milestones + active coupons
 * Used in PointsHistory / Profile page
 */
export function InsiderRewardsFullCard() {
  const { data, loading } = useInsiderRewards();
  const [expanded, setExpanded] = useState(true);

  if (loading) {
    return (
      <div className="p-4 rounded-2xl border border-gray-100 bg-white animate-pulse">
        <div className="h-6 bg-gray-200 rounded w-40 mb-4" />
        <div className="space-y-3">
          <div className="h-16 bg-gray-100 rounded-xl" />
          <div className="h-16 bg-gray-100 rounded-xl" />
          <div className="h-16 bg-gray-100 rounded-xl" />
        </div>
      </div>
    );
  }

  const milestones = data.milestones;

  return (
    <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-sm">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-4 hover:bg-gray-50/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-orange-400 via-red-500 to-purple-600 text-white">
            <Flame className="w-4.5 h-4.5" />
          </div>
          <div className="text-left">
            <h3 className="text-sm font-bold text-gray-900">Insider Rewards</h3>
            <p className="text-[11px] text-gray-400">Order more, save more — off-campus delivery only</p>
          </div>
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-3">
          {/* Active Coupons */}
          {data.active_coupons.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-green-700 flex items-center gap-1">
                <Gift className="w-3.5 h-3.5" />
                Your Rewards — use before they expire!
              </p>
              {data.active_coupons.map((coupon) => (
                <CouponBadge key={coupon.id} coupon={coupon} />
              ))}
            </div>
          )}

          {/* All 3 milestones */}
          {MILESTONE_CONFIGS.map((config) => (
            <MilestoneRow
              key={config.key}
              milestone={milestones[config.key]}
              config={config}
            />
          ))}

          {/* Footer hint */}
          <p className="text-[10px] text-gray-400 text-center pt-1">
            Only completed off-campus delivery orders count. Coupons are single-use & auto-expire.
          </p>
        </div>
      )}
    </div>
  );
}

export default InsiderRewardsFullCard;

