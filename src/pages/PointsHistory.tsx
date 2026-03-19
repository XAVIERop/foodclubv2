import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';
import { Progress } from '@/components/ui/progress';
import {
  ChevronLeft,
  Gift,
  TrendingUp,
  Clock,
  Coffee,
  Copy,
  Info,
  CheckCircle2,
  AlertCircle,
  Store,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useInsiderRewards, type ActiveCoupon } from '@/hooks/useInsiderRewards';
import { useAllLoyaltyCards, type AllLoyaltyCard } from '@/hooks/useLoyaltyCard';
import { useToast } from '@/hooks/use-toast';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { cn } from '@/lib/utils';

interface CafePointsBalance {
  cafe_id: string;
  cafe_name: string;
  total_points: number;
  total_spent: number;
  earliest_expiry: string | null;
  days_until_expiry: number | null;
}

interface PointsTransaction {
  id: string;
  cafe_id: string;
  cafe_name: string;
  order_id: string | null;
  order_number: string | null;
  points_change: number;
  transaction_type: string;
  description: string;
  expiry_date: string | null;
  created_at: string;
}

const TOTAL_PUNCHES = 9;

// --- Subcomponents (reference-styled) ---

function SummaryCard({
  totalPoints,
  totalSpent,
  activeCafesCount,
  cafeBalances,
}: {
  totalPoints: number;
  totalSpent: number;
  activeCafesCount: number;
  cafeBalances: CafePointsBalance[];
}) {
  const hasExpiringSoon = cafeBalances.some(
    (c) => c.days_until_expiry !== null && c.days_until_expiry <= 3 && c.days_until_expiry > 0
  );

  return (
    <Card className="bg-white border-none shadow-sm overflow-hidden relative">
      <div className="absolute top-0 right-0 -mr-16 -mt-16 w-48 h-48 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
      <CardContent className="p-6 relative z-10">
        <div className="flex justify-between items-start mb-6">
          <div>
            <p className="text-sm font-medium text-muted-foreground mb-1">Total Balance</p>
            <div className="flex items-baseline gap-2">
              <h2 className="text-4xl font-bold tracking-tight text-foreground">{totalPoints.toLocaleString()}</h2>
              <span className="text-lg text-muted-foreground font-medium">pts</span>
            </div>
            <p className="text-sm font-medium text-primary mt-1 flex items-center gap-1.5">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary" />
              Value: ₹{totalPoints.toLocaleString()}
            </p>
          </div>
          <div className="bg-primary/5 p-3 rounded-2xl text-primary">
            <Gift className="w-6 h-6" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-100">
          <div>
            <p className="text-xs text-muted-foreground mb-1">Active Cafes</p>
            <p className="font-semibold text-foreground">{activeCafesCount}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Total Spent</p>
            <p className="font-semibold text-foreground">₹{totalSpent.toLocaleString()}</p>
          </div>
        </div>

        {hasExpiringSoon && (
          <div className="mt-4 flex items-center gap-2 text-xs font-medium text-amber-600 bg-amber-50 p-2.5 rounded-lg border border-amber-100">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Some points are expiring in ≤ 3 days</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function RewardNowCard({
  reward,
  type,
  onOrder,
  onBrowseCafes,
}: {
  reward: ActiveCoupon | (AllLoyaltyCard & { has_reward: true });
  type: 'coupon' | 'loyalty';
  onOrder: (cafeId: string) => void;
  onBrowseCafes: () => void;
}) {
  const { toast } = useToast();

  const handleCopy = () => {
    const code = type === 'coupon' ? (reward as ActiveCoupon).coupon_code : (reward as AllLoyaltyCard).reward_coupon_code;
    if (code) {
      navigator.clipboard.writeText(code);
      toast({ title: 'Code Copied!', description: 'Apply at checkout.', duration: 2000 });
    }
  };

  const coupon = type === 'coupon' ? (reward as ActiveCoupon) : null;
  const loyalty = type === 'loyalty' ? (reward as AllLoyaltyCard) : null;

  const title = coupon ? `₹${coupon.discount_value} off` : '₹200 off';
  const code = coupon ? coupon.coupon_code : loyalty?.reward_coupon_code || '';
  const condition = coupon ? `Min order ₹${coupon.min_order_amount}` : `From ${loyalty?.cafe_name}`;
  const cafeId = loyalty?.cafe_id || '';

  const daysLeft =
    coupon?.valid_until
      ? Math.max(1, Math.floor((new Date(coupon.valid_until).getTime() - Date.now()) / (1000 * 3600 * 24)))
      : null;

  const handleOrderClick = () => {
    if (cafeId) onOrder(cafeId);
    else onBrowseCafes();
  };

  return (
    <Card className="border border-primary/20 shadow-sm relative overflow-hidden bg-primary/5 group transition-all hover:bg-primary/10">
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />
      <CardContent className="p-4 flex flex-col gap-4">
        <div className="flex justify-between items-start">
          <div>
            <Badge variant="outline" className="bg-white border-primary/20 text-primary mb-2 text-[10px] font-semibold uppercase tracking-wider">
              Ready to use
            </Badge>
            <h3 className="font-bold text-foreground text-base leading-tight">{title}</h3>
            <p className="text-xs text-muted-foreground mt-1">{condition}</p>
          </div>
          {daysLeft !== null && (
            <div className="flex flex-col items-end">
              <span className="text-[10px] text-muted-foreground uppercase font-medium">Expires in</span>
              <span className="text-sm font-semibold text-foreground">{daysLeft} days</span>
            </div>
          )}
        </div>

        <div className="flex gap-2 items-center mt-2">
          <div className="flex-1 bg-white border border-gray-200 border-dashed rounded-lg px-3 py-2 flex items-center justify-between">
            <span className="font-mono text-sm font-semibold tracking-wider text-foreground">{code}</span>
            <button onClick={handleCopy} className="text-muted-foreground hover:text-primary transition-colors" aria-label="Copy code">
              <Copy className="w-4 h-4" />
            </button>
          </div>
          <Button className="shrink-0 rounded-lg shadow-sm" onClick={handleOrderClick}>
            Order Now
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function MilestoneProgressCard({ data }: { data: ReturnType<typeof useInsiderRewards>['data'] }) {
  const m = data.milestones;
  const milestones = [m.newbie, m.foodie, m.og].filter(Boolean);
  const currentIndex = milestones.map((x) => x.achieved).lastIndexOf(true);
  const currentLevel = currentIndex >= 0 ? milestones[currentIndex] : milestones[0];
  const nextLevel = currentIndex >= 0 ? milestones[currentIndex + 1] : milestones[0];

  if (!currentLevel) return null;

  const progress =
    nextLevel && currentLevel.required < nextLevel.required
      ? Math.min(100, Math.max(0, ((currentLevel.current - currentLevel.required) / (nextLevel.required - currentLevel.required)) * 100))
      : currentIndex < 0 && currentLevel.required > 0
        ? Math.min(100, (currentLevel.current / currentLevel.required) * 100)
        : 100;

  return (
    <Card className="border-none shadow-sm bg-white">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-primary" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-foreground">Insider Status</h3>
              <p className="text-xs text-muted-foreground">
                Level: <span className="font-semibold text-primary">{currentLevel.label}</span>
              </p>
            </div>
          </div>
        </div>

        {nextLevel ? (
          <>
            <Progress value={Math.min(100, Math.max(0, progress))} className="h-2.5 mb-2 bg-gray-100" />
            <div className="flex justify-between items-center text-xs">
              <span className="text-muted-foreground font-medium"> {currentLevel.current}/{nextLevel.required} orders</span>
              <span className="text-foreground font-medium">{nextLevel.label}: {nextLevel.reward}</span>
            </div>
            <p className="text-xs text-muted-foreground mt-3 bg-gray-50 p-2.5 rounded-lg border border-gray-100">
              {nextLevel.required - currentLevel.current} more off-campus delivery{' '}
              {(nextLevel.required - currentLevel.current) === 1 ? 'order' : 'orders'} in {nextLevel.window_days}d to unlock:{' '}
              <span className="font-semibold">{nextLevel.reward}</span>
            </p>
          </>
        ) : (
          <div className="bg-green-50 text-green-700 p-3 rounded-lg border border-green-100 flex items-center gap-2 text-sm font-medium">
            <CheckCircle2 className="w-4 h-4" />
            You've reached the highest tier!
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function CafeBalanceCard({
  balance,
  onOrder,
}: {
  balance: CafePointsBalance;
  onOrder: (cafeId: string) => void;
}) {
  const isExpiringSoon = balance.days_until_expiry !== null && balance.days_until_expiry <= 3 && balance.days_until_expiry > 0;

  return (
    <Card
      className={cn(
        'border shadow-sm transition-all hover:shadow-md',
        isExpiringSoon ? 'border-amber-200 bg-amber-50/30' : 'border-gray-100 bg-white'
      )}
    >
      <CardContent className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
            <Coffee className="w-5 h-5 text-gray-500" />
          </div>
          <div>
            <h4 className="font-semibold text-foreground leading-tight">{balance.cafe_name}</h4>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm font-bold text-primary">{balance.total_points} pts</span>
              {isExpiringSoon && (
                <span className="text-[10px] font-semibold text-amber-600 bg-amber-100 px-1.5 py-0.5 rounded flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Exp. in {balance.days_until_expiry}d
                </span>
              )}
            </div>
          </div>
        </div>
        <Button
          variant={isExpiringSoon ? 'default' : 'secondary'}
          size="sm"
          className="rounded-lg font-semibold shadow-none"
          onClick={() => onOrder(balance.cafe_id)}
        >
          Order
        </Button>
      </CardContent>
    </Card>
  );
}

function TransactionItem({ tx }: { tx: PointsTransaction }) {
  const isEarned = tx.transaction_type === 'earned';
  const isRedeemed = tx.transaction_type === 'redeemed';
  const isExpired = tx.transaction_type === 'expired';
  const dateStr = new Date(tx.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return (
    <div className="flex items-start justify-between py-3 border-b border-gray-100 last:border-0">
      <div className="flex items-start gap-3">
        <div
          className={cn(
            'w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5',
            isEarned ? 'bg-green-100 text-green-600' : isRedeemed ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-500'
          )}
        >
          {isEarned ? <TrendingUp className="w-4 h-4" /> : isRedeemed ? <Gift className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
        </div>
        <div>
          <p className="font-semibold text-sm text-foreground">{tx.cafe_name}</p>
          <p className="text-xs text-muted-foreground line-clamp-1">{tx.description}</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-[10px] text-gray-400 font-medium">{dateStr}</span>
            {tx.order_number && (
              <>
                <span className="w-1 h-1 rounded-full bg-gray-300" />
                <span className="text-[10px] text-gray-400 font-medium">{tx.order_number}</span>
              </>
            )}
          </div>
        </div>
      </div>
      <div className={cn('font-semibold text-sm whitespace-nowrap', isEarned ? 'text-green-600' : 'text-foreground')}>
        {tx.points_change > 0 ? '+' : ''}
        {tx.points_change} pts
      </div>
    </div>
  );
}

// --- Main Page ---

function PointsHistoryContent() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { data: insiderData, loading: insiderLoading } = useInsiderRewards();
  const { cards: loyaltyCards, loading: cardsLoading } = useAllLoyaltyCards();

  const [loading, setLoading] = useState(true);
  const [cafeBalances, setCafeBalances] = useState<CafePointsBalance[]>([]);
  const [transactions, setTransactions] = useState<PointsTransaction[]>([]);
  const [selectedCafe, setSelectedCafe] = useState<string>('all');
  const [activeTab, setActiveTab] = useState('all');

  const handleOrder = (cafeId: string) => navigate(`/menu/${cafeId}`);

  const fetchCafeBalances = async () => {
    if (!user?.id) return;
    try {
      const { data: pointsData, error: pointsError } = await supabase
        .from('cafe_loyalty_points')
        .select(`cafe_id, points, total_spent, cafes!inner(id, name)`)
        .eq('user_id', user.id)
        .gt('points', 0)
        .order('points', { ascending: false });

      if (pointsError) throw pointsError;

      const balancesWithExpiry = await Promise.all(
        (pointsData || []).map(async (item: any) => {
          const { data: expiryData } = await supabase.rpc('get_available_points', {
            p_user_id: user.id,
            p_cafe_id: item.cafe_id,
          });
          return {
            cafe_id: item.cafe_id,
            cafe_name: item.cafes.name,
            total_points: item.points,
            total_spent: item.total_spent,
            earliest_expiry: expiryData?.[0]?.earliest_expiry || null,
            days_until_expiry: expiryData?.[0]?.days_until_expiry ?? null,
          };
        })
      );
      setCafeBalances(balancesWithExpiry);
    } catch (error) {
      console.error('Error fetching cafe balances:', error);
    }
  };

  const fetchTransactions = async () => {
    if (!user?.id) return;
    try {
      setLoading(true);
      let query = supabase
        .from('cafe_loyalty_transactions')
        .select(
          `id, cafe_id, order_id, points_change, transaction_type, description, expiry_date, created_at,
           cafes!inner(id, name), orders(order_number)`
        )
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(100);

      if (selectedCafe !== 'all') query = query.eq('cafe_id', selectedCafe);
      if (activeTab !== 'all') query = query.eq('transaction_type', activeTab);

      const { data, error } = await query;
      if (error) throw error;

      const formatted = (data || []).map((tx: any) => {
        let orderNumber = null;
        if (tx.orders) {
          orderNumber = Array.isArray(tx.orders) && tx.orders[0] ? tx.orders[0].order_number : tx.orders?.order_number;
        }
        return {
          id: tx.id,
          cafe_id: tx.cafe_id,
          cafe_name: tx.cafes?.name || 'Unknown Cafe',
          order_id: tx.order_id,
          order_number: orderNumber,
          points_change: tx.points_change,
          transaction_type: tx.transaction_type,
          description: tx.description,
          expiry_date: tx.expiry_date,
          created_at: tx.created_at,
        };
      });
      setTransactions(formatted);
    } catch (error) {
      console.error('Error fetching transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCafeBalances();
  }, [user?.id]);

  useEffect(() => {
    fetchTransactions();
  }, [user?.id, selectedCafe, activeTab]);

  const totalPoints = cafeBalances.reduce((sum, c) => sum + c.total_points, 0);
  const totalSpent = cafeBalances.reduce((sum, c) => sum + (c.total_spent || 0), 0);

  const availableRewards = [
    ...(insiderData.active_coupons || []).map((c) => ({ ...c, _type: 'coupon' as const })),
    ...(loyaltyCards || [])
      .filter((c) => c.has_reward && c.reward_coupon_code)
      .map((c) => ({ ...c, _type: 'loyalty' as const })),
  ];

  const filteredTransactions = transactions;

  return (
    <div className="min-h-screen bg-[#f8fafc] font-sans pb-24 md:pb-12">
      {/* Desktop Header */}
      <div className="hidden lg:block">
        <Header />
      </div>

      {/* Sticky Mobile Header */}
      <header className="lg:hidden sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100 shadow-sm">
        <div className="flex items-center h-14 px-4 max-w-5xl mx-auto">
          <button
            className="w-8 h-8 flex items-center justify-center -ml-2 text-foreground"
            onClick={() => navigate(-1)}
            aria-label="Back"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div className="ml-2">
            <h1 className="text-base font-bold text-foreground leading-tight">Loyalty & Rewards</h1>
            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Track points & rewards</p>
          </div>
        </div>
      </header>

      {/* Desktop back button */}
      <div className="hidden lg:block container mx-auto px-4 pt-4">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="mb-2">
          <ChevronLeft className="w-4 h-4 mr-1" />
          Back
        </Button>
      </div>

      <main className="p-4 max-w-5xl mx-auto md:grid md:grid-cols-12 md:gap-8 md:p-8 md:items-start">
        {/* Left Column (Desktop) / Top Section (Mobile) */}
        <div className="md:col-span-5 space-y-6">
          <section>
            <SummaryCard
              totalPoints={totalPoints}
              totalSpent={totalSpent}
              activeCafesCount={cafeBalances.length}
              cafeBalances={cafeBalances}
            />
          </section>

          {!insiderLoading && (
            <section>
              <MilestoneProgressCard data={insiderData} />
            </section>
          )}

          {/* Punch Cards */}
          {!cardsLoading && loyaltyCards.length > 0 && (
            <section>
              <h2 className="text-sm font-bold text-foreground mb-3 uppercase tracking-wide">Punch Cards</h2>
              <div className="space-y-3">
                {loyaltyCards.map((card) => (
                  <Card key={card.cafe_id} className="border-none shadow-sm bg-white">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-semibold text-sm">{card.cafe_name}</span>
                        <span className="text-xs font-bold text-primary">{card.punch_count}/{TOTAL_PUNCHES}</span>
                      </div>
                      <div className="flex gap-1 mt-3">
                        {Array.from({ length: TOTAL_PUNCHES }).map((_, i) => (
                          <div
                            key={i}
                            className={cn('flex-1 h-2 rounded-full', i < card.punch_count ? 'bg-primary' : 'bg-gray-100')}
                          />
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right Column (Desktop) / Bottom Section (Mobile) */}
        <div className="md:col-span-7 space-y-8 mt-8 md:mt-0">
          {/* Available Rewards */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-foreground">Available Rewards</h2>
              <Badge variant="secondary" className="bg-primary/10 text-primary font-bold">
                {availableRewards.length}
              </Badge>
            </div>

            {availableRewards.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-1">
                {availableRewards.map((reward, idx) => (
                  <RewardNowCard
                    key={idx}
                    reward={reward}
                    type={reward._type}
                    onOrder={handleOrder}
                    onBrowseCafes={() => navigate('/cafes')}
                  />
                ))}
              </div>
            ) : (
              <Card className="border-dashed border-gray-200 bg-transparent shadow-none">
                <CardContent className="p-8 text-center flex flex-col items-center justify-center">
                  <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-3">
                    <Coffee className="w-6 h-6 text-gray-400" />
                  </div>
                  <p className="text-sm font-semibold text-foreground">No rewards ready yet</p>
                  <p className="text-xs text-muted-foreground mt-1 max-w-[200px]">
                    Keep ordering from your favorite cafes to unlock rewards.
                  </p>
                </CardContent>
              </Card>
            )}
          </section>

          {/* Balances by Cafe */}
          <section>
            <h2 className="text-lg font-bold text-foreground mb-4">Balances by Cafe</h2>
            {cafeBalances.length > 0 ? (
              <div className="space-y-3">
                {cafeBalances.map((balance) => (
                  <CafeBalanceCard key={balance.cafe_id} balance={balance} onOrder={handleOrder} />
                ))}
              </div>
            ) : (
              <Card className="border-dashed border-gray-200 bg-transparent shadow-none">
                <CardContent className="p-6 text-center">
                  <Store className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No points yet</p>
                  <p className="text-xs text-muted-foreground mt-1">Order from cafes to start earning rewards.</p>
                </CardContent>
              </Card>
            )}
          </section>

          {/* Recent Activity */}
          <section>
            <h2 className="text-lg font-bold text-foreground mb-4">Recent Activity</h2>
            <Card className="border-none shadow-sm bg-white overflow-hidden">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <div className="px-4 pt-4 pb-0 border-b border-gray-100 overflow-x-auto">
                  <TabsList className="bg-transparent h-auto p-0 flex justify-start gap-4">
                    {['all', 'earned', 'redeemed', 'expired'].map((tab) => (
                      <TabsTrigger
                        key={tab}
                        value={tab}
                        className="capitalize rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-1 pb-3 pt-1 text-sm text-muted-foreground data-[state=active]:text-foreground font-semibold"
                      >
                        {tab}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </div>
                <CardContent className="p-4 pt-2">
                  <div className="flex flex-col">
                    {loading ? (
                      <div className="py-8 text-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
                        <p className="text-sm text-muted-foreground mt-2">Loading...</p>
                      </div>
                    ) : filteredTransactions.length > 0 ? (
                      filteredTransactions.map((tx) => <TransactionItem key={tx.id} tx={tx} />)
                    ) : (
                      <div className="py-8 text-center text-sm text-muted-foreground">
                        {selectedCafe !== 'all' || activeTab !== 'all' ? 'No transactions match.' : 'No transactions yet.'}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <Select value={selectedCafe} onValueChange={setSelectedCafe}>
                      <SelectTrigger className="w-[180px] h-8 text-xs">
                        <SelectValue placeholder="All Cafes" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Cafes</SelectItem>
                        {cafeBalances.map((c) => (
                          <SelectItem key={c.cafe_id} value={c.cafe_id}>
                            {c.cafe_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Tabs>
            </Card>
          </section>

          {/* How it works */}
          <section>
            <Accordion type="single" collapsible className="w-full bg-white rounded-xl border border-gray-100 shadow-sm px-4">
              <AccordionItem value="how-it-works" className="border-0">
                <AccordionTrigger className="text-sm font-bold hover:no-underline py-4 text-foreground">
                  <span className="flex items-center gap-2">
                    <Info className="w-4 h-4 text-primary" />
                    How points & rewards work
                  </span>
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground pb-4 leading-relaxed space-y-3">
                  <ul className="list-disc pl-5 space-y-2">
                    <li>
                      <strong className="text-foreground">Earn:</strong> Delivery & Takeaway: 5 pts per ₹100. Dine-in: 2.5 pts per ₹100.
                    </li>
                    <li>
                      <strong className="text-foreground">Value:</strong> 1 point = ₹1 when redeeming on future orders.
                    </li>
                    <li>
                      <strong className="text-foreground">Expiry:</strong> Points expire 7 days after earning. Use them before they expire!
                    </li>
                    <li>
                      <strong className="text-foreground">Cafe Specific:</strong> Points earned at a cafe can only be used at that same cafe.
                    </li>
                    <li>
                      <strong className="text-foreground">Payment:</strong> When using points, pay remaining amount online (Razorpay/PhonePe). COD not available.
                    </li>
                  </ul>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </section>
        </div>
      </main>

      <div className="hidden lg:block">
        <Footer />
      </div>
    </div>
  );
}

const PointsHistory = () => {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading } = useAuth();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#f8fafc]">
        <Header />
        <div className="flex items-center justify-center py-24">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
        </div>
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <div className="min-h-screen bg-[#f8fafc] pt-16 pb-24 lg:pb-8">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center py-16">
            <h1 className="text-2xl font-bold mb-4">Please Sign In</h1>
            <p className="text-muted-foreground mb-6">You need to sign in to view your points history.</p>
            <Button onClick={() => navigate('/auth')}>Sign In</Button>
          </div>
        </div>
      </div>
    );
  }

  return <PointsHistoryContent />;
};

export default PointsHistory;
