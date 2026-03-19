import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useCart } from '@/hooks/useCart';
import { useLocation as useLocationContext } from '@/contexts/LocationContext';
import {
  MapPin,
  ChevronDown,
  Search,
  Bell,
  UtensilsCrossed,
  ShoppingBag,
  BedDouble,
  Bike,
  ScanLine,
  Star,
  Heart,
  Pizza,
  Coffee,
  Home,
  Car,
  Grid2X2,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { shouldUserSeeCafe, getUserResidency } from '@/utils/residencyUtils';
import { fetchCafeOffersBatch, getProminentOffer, formatOfferDisplay } from '@/hooks/useCafeOffers';
import { getCafeImage } from '@/utils/cafeImageHelper';
import { getCafeStatus } from '@/utils/cafeStatus';
import { useFavorites } from '@/hooks/useFavorites';
import { getImageUrl } from '@/utils/imageSource';

interface Cafe {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  location: string;
  hours: string;
  average_rating: number | null;
  total_ratings: number | null;
  cuisine_categories: string[] | null;
  priority: number | null;
  slug?: string | null;
  accepting_orders?: boolean;
  location_scope?: 'ghs' | 'off_campus';
  offers?: any[];
}

interface DealBanner {
  id: string;
  title: string;
  description: string | null;
  button_text: string;
  button_action: string | null;
  image_url: string | null;
  background_color: string;
  cafe_slug?: string | null;
}

const CATEGORY_CHIPS = [
  { id: 'food', label: 'Food', icon: UtensilsCrossed, href: '/food', color: 'orange' },
  { id: 'grocery', label: 'Grocery', icon: ShoppingBag, href: '/grabit', color: 'indigo' },
  { id: 'stay', label: 'Stay', icon: BedDouble, href: '/stay', color: 'rose' },
  { id: 'move', label: 'Move', icon: Bike, href: '/move', color: 'teal' },
  { id: 'id', label: 'ID Card', icon: ScanLine, href: '/qr-code', color: 'gray' },
];

const BOTTOM_NAV_ITEMS = [
  { id: 'food', label: 'Food', icon: Pizza, href: '/food' },
  { id: 'cafes', label: 'Cafes', icon: Coffee, href: '/cafes' },
  { id: 'stay', label: 'Stay', icon: Home, href: '/stay' },
  { id: 'move', label: 'Move', icon: Car, href: '/move' },
  { id: 'more', label: 'More', icon: Grid2X2, href: '/circl' },
];

export default function CirclHome() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { getItemCount } = useCart();
  const { selectedBlock } = useLocationContext();
  const { toggleFavorite, isFavorite } = useFavorites();
  const { scope: userScope } = getUserResidency(profile);

  const [cafes, setCafes] = useState<Cafe[]>([]);
  const [deals, setDeals] = useState<DealBanner[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('food');

  const cartItemCount = getItemCount();

  const locationLabel = userScope === 'off_campus' ? 'Off Campus' : selectedBlock ? `Block ${selectedBlock}` : 'MUJ Campus';
  const locationSubtext = 'Jaipur, RJ';

  // Time-based greeting (design spec)
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'MORNING' : hour < 17 ? 'AFTERNOON' : 'EVENING';
  const firstName = profile?.full_name?.split(' ')[0] || 'there';

  const coins = profile?.loyalty_points ?? 0;

  const fetchCafes = useCallback(async () => {
    try {
      const { data, error } = await supabase.rpc('get_cafes_ordered');
      let cafesData = data || [];

      if (error) {
        const { data: fallback } = await supabase
          .from('cafes')
          .select('id, name, description, image_url, location, hours, average_rating, total_ratings, cuisine_categories, priority, slug, accepting_orders, location_scope')
          .eq('is_active', true)
          .order('priority', { ascending: true })
          .limit(30);
        cafesData = fallback || [];
      }

      const filtered = (cafesData as Cafe[]).filter((c) => shouldUserSeeCafe(profile, c));
      const topCafes = filtered
        .sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99))
        .slice(0, 10);

      const cafeIds = topCafes.map((c) => c.id);
      const offersMap = await fetchCafeOffersBatch(cafeIds);

      const cafesWithOffers = topCafes.map((cafe) => ({
        ...cafe,
        offers: offersMap.get(cafe.id) || [],
      }));

      setCafes(cafesWithOffers);
    } catch (err) {
      console.error('CirclHome: fetch cafes failed', err);
      setCafes([]);
    } finally {
      setLoading(false);
    }
  }, [profile]);

  const fetchDeals = useCallback(async () => {
    try {
      let locationScope = 'ghs';
      if (profile) {
        const { scope } = getUserResidency(profile);
        if (scope === 'off_campus') locationScope = 'off_campus';
      }

      const { data, error } = await supabase
        .from('banners')
        .select('id, title, description, button_text, button_action, image_url, background_color, cafe_slug')
        .in('banner_type', ['promotional_card', 'mobile'])
        .eq('is_active', true)
        .order('display_order', { ascending: true })
        .limit(5);

      if (error) {
        setDeals([]);
        return;
      }

      const filtered = (data || []).filter(
        (b: any) => !b.location_scope || b.location_scope === 'all' || b.location_scope === locationScope
      );
      setDeals(filtered as DealBanner[]);
    } catch {
      setDeals([]);
    }
  }, [profile]);

  useEffect(() => {
    fetchCafes();
    fetchDeals();
  }, [fetchCafes, fetchDeals]);

  const handleSearch = () => {
    if (searchQuery.trim()) {
      navigate(`/cafes?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate('/food');
    }
  };

  const handleDealClick = (deal: DealBanner) => {
    if (deal.button_action?.startsWith('menu_')) {
      const slug = deal.button_action.replace('menu_', '');
      navigate(`/menu/${slug}`);
    } else if (deal.button_action === 'scroll_to_cafes' || deal.button_action === 'navigate_to_grabit') {
      navigate('/grabit');
    } else {
      navigate('/cafes');
    }
  };

  const handleCafeClick = (cafe: Cafe) => {
    const identifier = cafe.slug || cafe.id;
    navigate(`/menu/${identifier}`);
  };

  const handleFavoriteToggle = (e: React.MouseEvent, cafeId: string) => {
    e.stopPropagation();
    toggleFavorite(cafeId);
  };

  return (
    <div className="min-h-screen flex flex-col max-w-md mx-auto bg-[#050505] pb-28 relative overflow-hidden">
      {/* Fluid mesh background */}
      <div className="fixed inset-0 pointer-events-none max-w-md mx-auto">
        <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full bg-orange-500/20 blur-[100px]" />
        <div className="absolute top-1/3 -left-32 w-72 h-72 rounded-full bg-[#FF385C]/15 blur-[90px]" />
        <div className="absolute bottom-1/4 right-0 w-64 h-64 rounded-full bg-emerald-500/15 blur-[80px]" />
        <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg viewBox=%220 0 256 256%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noise%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.9%22 numOctaves=%224%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noise)%22 opacity=%220.03%22/%3E%3C/svg%3E')] opacity-60" />
      </div>

      {/* Header — glass, profile pill + coins pill */}
      <header className="sticky top-0 z-50 px-4 pt-4 pb-3">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/profile')}
              className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/15"
            >
              <div className="w-8 h-8 rounded-full overflow-hidden bg-white/20 flex items-center justify-center">
                {profile?.avatar_url || user?.user_metadata?.avatar_url ? (
                  <img
                    src={profile?.avatar_url || user?.user_metadata?.avatar_url}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-white/80 text-sm font-bold">
                    {(profile?.full_name || 'U')[0]}
                  </span>
                )}
              </div>
              <div className="flex flex-col items-start">
                <span className="text-[9px] font-bold text-white/50 uppercase tracking-[0.3em]">
                  {greeting}
                </span>
                <span className="text-[13px] font-bold text-white">
                  {firstName}&apos;s
                </span>
              </div>
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/points')}
              className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/15"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span className="text-sm font-bold text-white">{coins} COINS</span>
            </button>
            <button
              onClick={() => navigate('/profile')}
              className="p-2 rounded-xl bg-white/10 backdrop-blur-xl border border-white/15 text-white/80"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
            </button>
            <button
            onClick={() => navigate('/profile')}
              className="w-9 h-9 rounded-full overflow-hidden border-2 border-white/20"
          >
              {profile?.avatar_url || user?.user_metadata?.avatar_url ? (
                <img
                  src={profile?.avatar_url || user?.user_metadata?.avatar_url}
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-white/20 flex items-center justify-center">
                  <span className="text-white text-sm font-bold">
                    {(profile?.full_name || 'U')[0]}
                  </span>
                </div>
              )}
            </button>
          </div>
          </div>

        {/* Search — glass */}
        <div
          className="relative rounded-2xl bg-white/10 backdrop-blur-xl border border-white/15 overflow-hidden"
          onClick={() => document.querySelector<HTMLInputElement>('.circl-search-input')?.focus()}
        >
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/50 w-5 h-5" />
          <input
            type="text"
            placeholder="Search cafes, dishes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            className="circl-search-input w-full bg-transparent py-3 pl-11 pr-4 text-sm font-medium text-white placeholder:text-white/40 focus:outline-none"
          />
        </div>
      </header>

      <main className="flex-1 relative z-10">
        {/* Category Chips — glass */}
        <section className="px-4 py-4 overflow-x-auto flex gap-2 scrollbar-hide">
          {CATEGORY_CHIPS.map((chip) => {
            const Icon = chip.icon;
            const isActive = activeCategory === chip.id;
            return (
              <button
                key={chip.id}
                onClick={() => {
                  setActiveCategory(chip.id);
                  navigate(chip.href);
                }}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl flex-shrink-0 transition-all ${
                  isActive
                    ? 'bg-white/20 text-white border border-white/30'
                    : 'bg-white/5 text-white/70 border border-white/10 hover:bg-white/10 hover:border-white/15'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[11px] font-bold uppercase tracking-wider">{chip.label}</span>
              </button>
            );
          })}
        </section>

        {/* Deals Strip — glass cards */}
        {deals.length > 0 && (
          <section className="mb-6">
            <div className="px-4 flex items-center justify-between mb-3">
              <h3 className="text-[13px] font-bold text-white/80 uppercase tracking-wider">Deals for you</h3>
              <button
                onClick={() => navigate('/cafes')}
                className="text-white/60 text-[11px] font-bold uppercase tracking-wider hover:text-white"
              >
                View All
              </button>
            </div>
            <div className="flex gap-3 px-4 overflow-x-auto pb-2 scrollbar-hide">
              {deals.map((deal) => (
                <motion.button
                  key={deal.id}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleDealClick(deal)}
                  className="flex-shrink-0 w-72 h-36 rounded-[24px] overflow-hidden relative p-5 flex flex-col justify-center bg-white/5 backdrop-blur-xl border border-white/10 text-left"
                >
                  {deal.image_url && (
                    <img
                      src={deal.image_url.startsWith('http') ? deal.image_url : getImageUrl(deal.image_url)}
                      alt=""
                      className="absolute inset-0 w-full h-full object-cover opacity-20"
                    />
                  )}
                  <span className="bg-white/10 text-white/90 text-[9px] font-black uppercase tracking-widest w-fit px-2 py-1 rounded-lg mb-2 border border-white/10">
                    Limited Time
                  </span>
                  <h4 className="text-white text-lg font-black leading-tight">{deal.title}</h4>
                  {deal.description && (
                    <p className="text-white/70 text-xs font-bold line-clamp-1">{deal.description}</p>
                  )}
                  <div className="mt-2 bg-white/20 text-white px-3 py-1.5 rounded-xl text-[10px] font-black w-fit border border-white/20">
                    {deal.button_text}
                  </div>
                </motion.button>
              ))}
            </div>
          </section>
        )}

        {/* Popular Near You — glass cafe cards */}
        <section className="px-4 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[13px] font-bold text-white/80 uppercase tracking-wider">Popular Near You</h3>
            <button
              onClick={() => navigate('/cafes')}
              className="text-white/60 text-[11px] font-bold uppercase tracking-wider hover:text-white"
            >
              See all
            </button>
            </div>
            
          {loading ? (
            <div className="space-y-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse">
                  <div className="w-full aspect-[2/1] rounded-2xl bg-white/5" />
                  <div className="mt-3 h-4 bg-white/5 rounded w-2/3" />
                  <div className="mt-2 h-3 bg-white/5 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : cafes.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-white/50 text-sm font-medium">No cafes available right now.</p>
              <button
                onClick={() => navigate('/food')}
                className="mt-4 text-white/80 text-sm font-bold hover:text-white"
              >
                Browse Food Club
              </button>
              </div>
          ) : (
            <div className="grid grid-cols-1 gap-6">
              {cafes.map((cafe) => {
                const cafeStatus = getCafeStatus(cafe);
                const prominentOffer = cafe.offers?.length ? getProminentOffer(cafe.offers) : null;
                const offerText = prominentOffer ? formatOfferDisplay(prominentOffer) : null;

                return (
                  <motion.article
                    key={cafe.id}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => handleCafeClick(cafe)}
                    className="block group cursor-pointer rounded-[28px] overflow-hidden bg-white/5 backdrop-blur-xl border border-white/10"
                  >
                    <div className="relative">
                      <div className="w-full aspect-[2/1] overflow-hidden">
                        <img
                          src={getCafeImage(cafe)}
                          alt={cafe.name}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                      </div>
                      {offerText && (
                        <div className="absolute bottom-3 left-3">
                          <span className="bg-white/20 backdrop-blur px-2.5 py-1 rounded-xl font-black text-xs text-white border border-white/20">
                            {offerText}
                          </span>
              </div>
                      )}
                      <button
                        onClick={(e) => handleFavoriteToggle(e, cafe.id)}
                        className="absolute top-3 right-3 p-2 rounded-full bg-black/40 backdrop-blur border border-white/10"
                      >
                        <Heart
                          className={`w-5 h-5 ${
                            isFavorite(cafe.id) ? 'fill-rose-400 text-rose-400' : 'text-white'
                          }`}
                        />
                      </button>
                      {cafeStatus.isOpen && (
                        <div className="absolute bottom-3 right-3 flex items-center gap-1.5 bg-emerald-500/90 text-white px-2.5 py-1 rounded-full text-[10px] font-black border border-white/20">
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                          OPEN
                        </div>
                      )}
                    </div>
                    <div className="p-4 flex justify-between items-start">
                      <div>
                        <h4 className="text-base font-bold text-white group-hover:text-white/90 transition-colors">
                          {cafe.name}
                        </h4>
                        <p className="text-white/50 text-[11px] font-bold mt-0.5 line-clamp-1">
                          {cafe.cuisine_categories?.join(' • ') || cafe.description || 'Cafe'}
                        </p>
                      </div>
                      <div className="flex flex-col items-end">
                        {cafe.average_rating != null && cafe.average_rating > 0 && (
                          <div className="flex items-center gap-1 bg-white/10 text-white px-2 py-0.5 rounded-lg font-black text-[11px] border border-white/10">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            <span>{cafe.average_rating.toFixed(1)}</span>
                          </div>
                        )}
                        <span className="text-[10px] font-bold text-white/40 mt-1">
                          {cafe.location}
                        </span>
              </div>
              </div>
                  </motion.article>
                );
              })}
          </div>
          )}
        </section>
      </main>

      {/* Bottom Nav — glass/dark */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-[#050505]/95 backdrop-blur-xl border-t border-white/10 flex items-center justify-around py-3 pb-safe max-w-md mx-auto">
        {BOTTOM_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = false;
          return (
            <button
              key={item.id}
              onClick={() => navigate(item.href)}
              className={`flex flex-col items-center gap-1 transition-colors ${
                isActive ? 'text-white' : 'text-white/50 hover:text-white/80'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                  isActive ? 'bg-white/10' : ''
                }`}
              >
                <Icon className="w-6 h-6" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-tighter">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Floating Cart */}
      {cartItemCount > 0 && (
        <button
          onClick={() => navigate('/checkout')}
          className="fixed bottom-24 right-6 z-40 w-14 h-14 bg-white/10 backdrop-blur-xl border border-white/20 text-white rounded-full flex items-center justify-center shadow-2xl active:scale-90 transition-transform"
        >
          <ShoppingBag className="w-6 h-6" />
          <span className="absolute -top-1 -right-1 bg-amber-400 text-[#050505] w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black">
            {cartItemCount > 9 ? '9+' : cartItemCount}
          </span>
        </button>
      )}

      {/* Footer branding */}
      <div className="relative z-10 pb-20 pt-4 text-center">
        <p className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em]">
          The Circl Ecosystem
        </p>
      </div>
    </div>
  );
}
