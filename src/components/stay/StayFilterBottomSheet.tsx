import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PROPERTY_TYPE_LABELS, PropertyType } from '@/types/stay';
import { cn } from '@/lib/utils';

interface StayFilterBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  // Current applied values
  selectedType: PropertyType | 'all';
  selectedGender: string;
  maxPrice: number;
  // Apply function
  onApplyFilters: (type: PropertyType | 'all', gender: string, maxPrice: number) => void;
}

const propertyTypes: { value: PropertyType | 'all'; label: string }[] = [
  { value: 'all', label: 'All Stays' },
  { value: 'hostel', label: 'Hostel' },
  { value: 'pg', label: 'PG' },
  { value: 'flat', label: 'Flat' },
  { value: 'airbnb', label: 'Short Stay' },
  { value: 'hotel', label: 'Hotel' },
];

const genderFilters = [
  { value: '', label: 'Any' },
  { value: 'boys', label: 'Boys Only' },
  { value: 'girls', label: 'Girls Only' },
  { value: 'co-ed', label: 'Co-ed' },
];

const priceRanges = [
  { value: 0, label: 'Any Budget' },
  { value: 5000, label: '₹5,000' },
  { value: 10000, label: '₹10,000' },
  { value: 15000, label: '₹15,000' },
  { value: 25000, label: '₹25,000' },
];

export function StayFilterBottomSheet({
  isOpen,
  onClose,
  selectedType: initialType,
  selectedGender: initialGender,
  maxPrice: initialMaxPrice,
  onApplyFilters,
}: StayFilterBottomSheetProps) {
  // Local state for the modal until "Apply" is pressed
  const [type, setType] = useState<PropertyType | 'all'>(initialType);
  const [gender, setGender] = useState(initialGender);
  const [price, setPrice] = useState(initialMaxPrice);

  // Sync internal state when opened
  useEffect(() => {
    if (isOpen) {
      setType(initialType);
      setGender(initialGender);
      setPrice(initialMaxPrice);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [isOpen, initialType, initialGender, initialMaxPrice]);

  const handleApply = () => {
    onApplyFilters(type, gender, price);
    onClose();
  };

  const clearAll = () => {
    setType('all');
    setGender('');
    setPrice(0);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm"
          />

          {/* Bottom Sheet */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', bounce: 0, duration: 0.4 }}
            className="fixed bottom-0 left-0 right-0 z-[101] bg-white rounded-t-2xl shadow-xl flex flex-col max-h-[85vh]"
          >
            {/* Handle & Header */}
            <div className="flex flex-col items-center pt-3 pb-2 border-b border-gray-100 shrink-0">
              <div className="w-10 h-1.5 bg-gray-300 rounded-full mb-4" />
              <div className="flex items-center justify-between w-full px-4">
                <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8 rounded-full border border-gray-200">
                  <X className="h-4 w-4" />
                </Button>
                <h2 className="text-base font-bold text-gray-900">Filters</h2>
                <button onClick={clearAll} className="text-sm font-medium text-gray-900 underline">
                  Clear
                </button>
              </div>
            </div>

            {/* Scrollable Content */}
            <div className="overflow-y-auto px-6 py-4 pb-24 space-y-8 flex-1">
              
              {/* Property Type */}
              <div>
                <h3 className="text-xl font-bold mb-4">Property type</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {propertyTypes.map((pt) => (
                    <button
                      key={pt.value}
                      onClick={() => setType(pt.value)}
                      className={cn(
                        "flex flex-col items-start justify-center p-3 rounded-xl border text-left transition-all",
                        type === pt.value 
                          ? "border-gray-900 bg-gray-50 ring-1 ring-gray-900" 
                          : "border-gray-200 hover:border-gray-900"
                      )}
                    >
                      <span className="font-semibold text-gray-900 text-sm mt-1">{pt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-px bg-gray-200 w-full" />

              {/* Monthly Budget */}
              <div>
                <h3 className="text-xl font-bold mb-1">Monthly Budget</h3>
                <p className="text-gray-500 text-sm mb-4">Prices before bills and taxes</p>
                <div className="flex flex-wrap gap-2">
                  {priceRanges.map((p) => (
                    <button
                      key={p.value}
                      onClick={() => setPrice(p.value)}
                      className={cn(
                        "px-4 py-2 rounded-full border text-sm font-medium transition-colors",
                        price === p.value
                          ? "bg-gray-900 text-white border-gray-900"
                          : "bg-white text-gray-700 border-gray-200 hover:border-gray-900"
                      )}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-px bg-gray-200 w-full" />

              {/* Gender Preference */}
              <div>
                <h3 className="text-xl font-bold mb-4">Gender</h3>
                <div className="flex bg-gray-100 p-1 rounded-xl">
                  {genderFilters.map((g) => (
                    <button
                      key={g.value}
                      onClick={() => setGender(g.value)}
                      className={cn(
                        "flex-1 py-2 text-sm font-medium rounded-lg transition-all",
                        gender === g.value
                          ? "bg-white text-gray-900 shadow-sm"
                          : "text-gray-500 hover:text-gray-900"
                      )}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

            </div>

            {/* Footer */}
            <div className="absolute bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-200 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] pb-safe">
              <Button 
                onClick={handleApply}
                className="w-full h-12 bg-gray-900 hover:bg-gray-800 text-white text-base font-bold rounded-lg"
              >
                Show matching stays
              </Button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
