import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, MapPin, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function StayHeroSection() {
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/stay/explore?q=${encodeURIComponent(searchQuery)}`);
    } else {
      navigate('/stay/explore');
    }
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-orange-50 to-white py-12 md:py-24">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-orange-500/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-orange-500/5 rounded-full blur-3xl" />
      </div>

      <div className="container relative">
        <div className="max-w-3xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-2 mb-6 rounded-full bg-orange-100 text-orange-700 text-sm font-medium"
          >
            <Building2 className="h-4 w-4" />
            <span>Verified stays near MUJ</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-4"
          >
            Find Your Perfect{' '}
            <span className="bg-gradient-to-r from-orange-500 to-rose-500 bg-clip-text text-transparent">
              Stay
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-lg md:text-xl text-muted-foreground mb-8 max-w-xl mx-auto"
          >
            Discover hostels, PGs, flats, and short stays near Manipal University Jaipur.
          </motion.p>

          <motion.form
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            onSubmit={handleSearch}
            className="relative max-w-2xl mx-auto"
          >
            <div className="flex flex-col sm:flex-row gap-3 p-2 sm:p-3 rounded-2xl bg-white shadow-xl border border-gray-200">
              <div className="flex-1 flex items-center gap-3 px-4">
                <MapPin className="h-5 w-5 text-muted-foreground shrink-0" />
                <Input
                  type="text"
                  placeholder="Search by area, landmark, or property name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="border-0 shadow-none focus-visible:ring-0 px-0 text-base placeholder:text-muted-foreground/70"
                />
              </div>
              <Button type="submit" size="lg" className="shrink-0 gap-2 bg-orange-500 hover:bg-orange-600">
                <Search className="h-4 w-4" />
                <span className="hidden sm:inline">Search</span>
              </Button>
            </div>
          </motion.form>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="flex flex-wrap items-center justify-center gap-2 mt-6 text-sm text-muted-foreground"
          >
            <span>Popular:</span>
            {['Near MUJ', 'Malviya Nagar', 'Vaishali Nagar', 'C-Scheme'].map((location) => (
              <button
                key={location}
                onClick={() => {
                  setSearchQuery(location);
                  navigate(`/stay/explore?q=${encodeURIComponent(location)}`);
                }}
                className="px-3 py-1 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                {location}
              </button>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
