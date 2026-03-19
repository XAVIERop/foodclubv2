import { useState, useMemo } from 'react';
import { Search, Loader2, UserCircle, Menu } from 'lucide-react';
import { useSearchParams, Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { StayPropertyCard } from '@/components/stay/StayPropertyCard';
import { StayFilterBottomSheet } from '@/components/stay/StayFilterBottomSheet';
import { StayFeaturedSection } from '@/components/stay/StayFeaturedSection';
import { Button } from '@/components/ui/button';
import { useProperties } from '@/hooks/useStayProperties';
import type { PropertyType } from '@/types/stay';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';

const propertyTypes: { value: PropertyType | 'all'; label: string; icon: string }[] = [
  { value: 'all', label: 'All Stays', icon: '🏠' },
  { value: 'hostel', label: 'Hostels', icon: '🛏️' },
  { value: 'pg', label: 'PGs', icon: '🏢' },
  { value: 'flat', label: 'Flats', icon: '🔑' },
  { value: 'airbnb', label: 'Short Stays', icon: '🌟' },
  { value: 'hotel', label: 'Hotels', icon: '🏨' },
];

export default function StayHome() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialType = (searchParams.get('type') as PropertyType | 'all') || 'all';

  const [selectedType, setSelectedType] = useState<PropertyType | 'all'>(initialType);
  const [selectedGender, setSelectedGender] = useState('');
  const [maxPrice, setMaxPrice] = useState(0);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const filters = useMemo(
    () => ({
      type: selectedType !== 'all' ? selectedType : undefined,
      query: initialQuery.trim() || undefined,
      gender: selectedGender || undefined,
      maxPrice: maxPrice > 0 ? maxPrice : undefined,
    }),
    [selectedType, initialQuery, selectedGender, maxPrice]
  );

  const { data: properties, isLoading } = useProperties(filters);

  const handleApplyFilters = (type: PropertyType | 'all', gender: string, maxPrice: number) => {
    setSelectedType(type);
    setSelectedGender(gender);
    setMaxPrice(maxPrice);
    
    const params = new URLSearchParams(searchParams);
    if (type === 'all') params.delete('type');
    else params.set('type', type);
    setSearchParams(params);
  };

  return (
    <div className="min-h-screen bg-white pb-24 md:pb-0 font-bnb tracking-[Trim]">
      
      {/* 1. Airbnb Style Unified Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-gray-200">
        
        {/* Top Header Row */}
        <div className="container px-4 md:px-8 md:h-20 py-4 md:py-0 flex items-center justify-center md:justify-between">
          
          {/* Left: Logo (Desktop Only) */}
          <div className="hidden md:flex items-center gap-2 lg:w-1/3">
            <Link to="/stay" className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-[#FF385C] flex items-center justify-center">
                <span className="text-white font-bold text-sm">S</span>
              </div>
              <span className="hidden lg:block font-bold text-xl tracking-tight text-[#FF385C]">
                Circl Stay
              </span>
            </Link>
          </div>

          {/* Center: Search Pill (Desktop) */}
          <div className="hidden md:flex items-center justify-center lg:w-1/3 z-50">
            <button 
              onClick={() => setIsFilterOpen(true)}
              className="flex items-center bg-white border border-gray-300 shadow-sm hover:shadow-md rounded-full pl-6 pr-2 py-2 transition-all gap-4 outline-none"
            >
              <span className="text-sm font-medium text-gray-900 border-r border-gray-300 pr-4">
                {selectedType !== 'all' ? propertyTypes.find(t => t.value === selectedType)?.label : 'Anywhere'}
              </span>
              <span className="text-sm font-medium text-gray-900 border-r border-gray-300 pr-4">
                {selectedGender ? 'Filtered' : 'Any gender'}
              </span>
              <div className="flex items-center gap-3">
                <span className="text-sm text-gray-500">
                  {maxPrice > 0 ? `Under ₹${maxPrice}` : 'Add budget'}
                </span>
                <div className="bg-[#FF385C] p-2 rounded-full text-white">
                  <Search className="h-4 w-4 stroke-[3px]" />
                </div>
              </div>
            </button>
          </div>

          {/* Right: User Menu (Desktop Only) */}
          <div className="hidden md:flex items-center justify-end gap-2 lg:w-1/3">
            
            {/* Desktop Navigation Links */}
            <div className="flex items-center gap-1 mr-2">
              {user ? (
                <>
                  <Link to="/stay/saved" className="text-sm font-medium px-4 py-2.5 rounded-full hover:bg-gray-100 transition-colors text-gray-900">
                    Saved
                  </Link>
                  <Link to="/stay/owner" className="text-sm font-medium px-4 py-2.5 rounded-full hover:bg-gray-100 transition-colors text-gray-900">
                    My Properties
                  </Link>
                </>
              ) : (
                <Link to="/auth" className="text-sm font-medium px-4 py-2.5 rounded-full hover:bg-gray-100 transition-colors text-gray-900">
                  Sign In
                </Link>
              )}
            </div>

            {/* Desktop Profile Dropdown (Simplified) */}
            <div className="flex items-center gap-2 border border-gray-300 rounded-full p-1 pl-3 hover:shadow-md transition-shadow cursor-pointer bg-white">
              <Menu className="h-4 w-4 text-gray-600" />
              <UserCircle className="h-8 w-8 text-gray-500" />
            </div>
          </div>

          {/* Mobile Search/Menu trigger */}
          <div className="flex md:hidden w-full justify-center">
             <button 
                onClick={() => setIsFilterOpen(true)}
                className="w-full max-w-[350px] flex items-center gap-4 bg-white border border-gray-200 shadow-[0_3px_1px_rgba(0,0,0,0.04),0_8px_20px_rgba(0,0,0,0.06)] rounded-full pl-4 pr-3 py-3 outline-none"
              >
                <Search className="h-6 w-6 text-gray-900 stroke-[2.5px] shrink-0" />
                <div className="flex flex-col items-start flex-1 min-w-0">
                  <span className="text-[13px] font-bold text-gray-900 truncate">
                    {selectedType !== 'all' ? propertyTypes.find(t => t.value === selectedType)?.label : 'Where to?'}
                  </span>
                  <span className="text-[12px] text-gray-500 truncate flex gap-1 font-medium">
                    Anywhere • {selectedGender ? 'Filtered' : 'Any gender'} • {maxPrice > 0 ? `Under ₹${maxPrice}` : 'Any budget'}
                  </span>
                </div>
              </button>
          </div>
        </div>

        {/* Scrollable Categories Bar */}
        <div className="container px-4 md:px-8">
          <div className="flex items-center py-4 gap-8 md:gap-10 overflow-x-auto scrollbar-hide">
            {propertyTypes.map((type) => (
              <button
                key={type.value}
                onClick={() => handleApplyFilters(type.value, selectedGender, maxPrice)}
                className={cn(
                  "flex flex-col items-center justify-center gap-2 min-w-[56px] transition-all relative outline-none",
                  selectedType === type.value
                    ? "text-gray-900 opacity-100"
                    : "text-gray-500 hover:text-gray-900 opacity-70 hover:opacity-100"
                )}
              >
                <span className="text-2xl leading-none">{type.icon}</span>
                <span className="text-xs font-semibold whitespace-nowrap">{type.label}</span>
                
                {selectedType === type.value && (
                  <motion.div 
                    layoutId="activeCategory"
                    className="absolute -bottom-4 left-0 right-0 h-[2px] bg-gray-900" 
                  />
                )}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Main Feed Content */}
      <main className="px-4 py-8 md:px-8 mx-auto max-w-[2560px]">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-gray-900" />
          </div>
        ) : properties && properties.length > 0 ? (
          <AnimatePresence mode="wait">
            <motion.div
              key="results"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-6 gap-y-10"
            >
              {properties.map((property, index) => (
                <StayPropertyCard key={property.id} property={property} index={index} />
              ))}
            </motion.div>
          </AnimatePresence>
        ) : (
          <motion.div
            key="empty"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center text-center py-24 px-4"
          >
            <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
              <Search className="h-6 w-6 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No exact matches</h3>
            <p className="text-gray-500 mb-6 max-w-sm text-base">
              Try changing or removing some of your filters or adjusting your search area.
            </p>
            <button
              onClick={() => handleApplyFilters('all', '', 0)}
              className="px-6 py-3 bg-gray-900 hover:bg-black text-white rounded-lg font-bold text-base transition-colors"
            >
              Clear all filters
            </button>
          </motion.div>
        )}
      </main>

      {/* Restored Features: Featured Section & Owner CTA */}
      <div className="bg-gray-50 border-t border-gray-200 mt-4 pb-12 pt-12">
        <StayFeaturedSection />
        
        {/* CTA for property owners */}
        <section className="py-8 md:py-16 px-4 md:px-8 mx-auto max-w-[2560px]">
          <div className="relative overflow-hidden rounded-[20px] bg-gradient-to-r from-[#FF385C] to-[#E61E4D] p-10 md:p-16 text-white text-center shadow-lg">
            <div className="absolute inset-0 bg-black/10" />
            <div className="relative">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Own a Property?</h2>
              <p className="text-white/90 mb-8 max-w-xl mx-auto text-base md:text-lg">
                List your hostel, PG, or flat on StayCircl and reach thousands of students looking for accommodation near MUJ.
              </p>
              <Button size="lg" className="font-bold px-10 h-14 bg-white text-gray-900 hover:bg-gray-100" asChild>
                <Link to="/stay/owner/add">List Your Property</Link>
              </Button>
            </div>
          </div>
        </section>
      </div>

      {/* Filter Bottom Sheet Modal */}
      <StayFilterBottomSheet 
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        selectedType={selectedType}
        selectedGender={selectedGender}
        maxPrice={maxPrice}
        onApplyFilters={handleApplyFilters}
      />
    </div>
  );
}
