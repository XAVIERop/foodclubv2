import { useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, SlidersHorizontal, X, ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StayPropertyCard } from '@/components/stay/StayPropertyCard';
import { useProperties } from '@/hooks/useStayProperties';
import type { PropertyType } from '@/types/stay';
import { PROPERTY_TYPE_LABELS } from '@/types/stay';

const propertyTypes: { value: PropertyType | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'hostel', label: 'Hostels' },
  { value: 'pg', label: 'PG' },
  { value: 'flat', label: 'Flats' },
  { value: 'airbnb', label: 'Short Stays' },
  { value: 'hotel', label: 'Hotels' },
];

const genderFilters = [
  { value: '', label: 'Any' },
  { value: 'boys', label: 'Boys' },
  { value: 'girls', label: 'Girls' },
  { value: 'co-ed', label: 'Co-ed' },
];

const priceRanges = [
  { value: 0, label: 'Any Budget' },
  { value: 5000, label: 'Under ₹5K' },
  { value: 10000, label: 'Under ₹10K' },
  { value: 15000, label: 'Under ₹15K' },
  { value: 25000, label: 'Under ₹25K' },
];

export default function StayExplore() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialType = (searchParams.get('type') as PropertyType | 'all') || 'all';

  const [query, setQuery] = useState(initialQuery);
  const [selectedType, setSelectedType] = useState<PropertyType | 'all'>(initialType);
  const [selectedGender, setSelectedGender] = useState('');
  const [maxPrice, setMaxPrice] = useState(0);
  const [showFilters, setShowFilters] = useState(false);

  const filters = useMemo(
    () => ({
      type: selectedType !== 'all' ? selectedType : undefined,
      query: query.trim() || undefined,
      gender: selectedGender || undefined,
      maxPrice: maxPrice > 0 ? maxPrice : undefined,
    }),
    [selectedType, query, selectedGender, maxPrice]
  );

  const { data: properties, isLoading } = useProperties(filters);

  const handleTypeChange = (type: PropertyType | 'all') => {
    setSelectedType(type);
    const params = new URLSearchParams(searchParams);
    if (type === 'all') params.delete('type');
    else params.set('type', type);
    setSearchParams(params);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams);
    if (query) params.set('q', query);
    else params.delete('q');
    setSearchParams(params);
  };

  return (
    <div className="min-h-screen bg-background font-bnb tracking-[Trim]">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" asChild className="h-8 w-8">
              <Link to="/stay">
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
            <Link to="/stay" className="flex items-center gap-2">
              <img 
                src="https://ik.imagekit.io/foodclub/Circl/stay%20logo.png" 
                alt="Circl Stay" 
                className="h-16 object-contain"
              />
            </Link>
          </div>
        </div>
      </header>

      {/* Search & Filters */}
      <div className="bg-gray-50/80 border-b border-gray-200 sticky top-14 z-40">
        <div className="container py-4">
          <form onSubmit={handleSearch} className="flex gap-3 mb-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search by location, area, or property name..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-10 h-11"
              />
              {query && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7"
                  onClick={() => {
                    setQuery('');
                    const params = new URLSearchParams(searchParams);
                    params.delete('q');
                    setSearchParams(params);
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
            <Button
              type="button"
              variant={showFilters ? 'default' : 'outline'}
              onClick={() => setShowFilters(!showFilters)}
              className={showFilters ? 'bg-[#FF385C] hover:bg-[#E61E4D] border-[#FF385C] text-white' : ''}
            >
              <SlidersHorizontal className="h-4 w-4 mr-2" />
              Filters
              {(selectedGender || maxPrice > 0) && (
                <span className="ml-1 h-2 w-2 rounded-full bg-white" />
              )}
            </Button>
          </form>

          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
            {propertyTypes.map((type) => (
              <Button
                key={type.value}
                variant={selectedType === type.value ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleTypeChange(type.value)}
                className={
                  selectedType === type.value
                    ? 'shrink-0 bg-[#FF385C] hover:bg-[#E61E4D] border-[#FF385C] text-white'
                    : 'shrink-0'
                }
              >
                {type.label}
              </Button>
            ))}
          </div>

          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-3 pt-3 border-t border-gray-200 space-y-3"
            >
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1.5">Gender</p>
                <div className="flex gap-2">
                  {genderFilters.map((g) => (
                    <Button
                      key={g.value}
                      variant={selectedGender === g.value ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setSelectedGender(g.value)}
                      className={selectedGender === g.value ? 'bg-[#FF385C] text-white hover:bg-[#E61E4D]' : ''}
                    >
                      {g.label}
                    </Button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1.5">Budget</p>
                <div className="flex gap-2 flex-wrap">
                  {priceRanges.map((p) => (
                    <Button
                      key={p.value}
                      variant={maxPrice === p.value ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setMaxPrice(p.value)}
                      className={maxPrice === p.value ? 'bg-[#FF385C] text-white hover:bg-[#E61E4D]' : ''}
                    >
                      {p.label}
                    </Button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Results */}
      <div className="container py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">
              {query
                ? `Results for "${query}"`
                : selectedType !== 'all'
                ? PROPERTY_TYPE_LABELS[selectedType]
                : 'All Properties'}
            </h1>
            {properties && (
              <p className="text-muted-foreground">
                {properties.length} {properties.length === 1 ? 'property' : 'properties'} found
              </p>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-gray-900" />
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {properties && properties.length > 0 ? (
              <motion.div
                key="results"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6"
              >
                {properties.map((property, index) => (
                  <StayPropertyCard key={property.id} property={property} index={index} />
                ))}
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-center py-16"
              >
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
                  <Search className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold mb-2">No properties found</h3>
                <p className="text-muted-foreground mb-4">
                  Try adjusting your search or filters to find what you're looking for.
                </p>
                <Button
                  variant="outline"
                  onClick={() => {
                    setQuery('');
                    setSelectedType('all');
                    setSearchParams(new URLSearchParams());
                  }}
                >
                  Clear all filters
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
