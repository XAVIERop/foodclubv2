import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Building2, Home, Key, Sparkles, Hotel } from 'lucide-react';
import type { PropertyType } from '@/types/stay';
import { cn } from '@/lib/utils';

interface Category {
  type: PropertyType;
  label: string;
  description: string;
  icon: typeof Building2;
  color: string;
  bgColor: string;
}

const categories: Category[] = [
  { type: 'hostel', label: 'Hostels', description: 'Budget-friendly shared living', icon: Building2, color: 'text-purple-600', bgColor: 'bg-purple-100' },
  { type: 'pg', label: 'PG', description: 'Paying guest with meals', icon: Home, color: 'text-blue-600', bgColor: 'bg-blue-100' },
  { type: 'flat', label: 'Flats', description: 'Independent apartments', icon: Key, color: 'text-emerald-600', bgColor: 'bg-emerald-100' },
  { type: 'airbnb', label: 'Short Stays', description: 'Daily & weekly rentals', icon: Sparkles, color: 'text-rose-600', bgColor: 'bg-rose-100' },
  { type: 'hotel', label: 'Hotels', description: 'Premium accommodation', icon: Hotel, color: 'text-amber-600', bgColor: 'bg-amber-100' },
];

export function StayCategorySection() {
  return (
    <section className="py-12 md:py-16">
      <div className="container">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-8"
        >
          <h2 className="text-2xl md:text-3xl font-bold mb-2">Browse by Category</h2>
          <p className="text-muted-foreground">Find the perfect accommodation type for your needs</p>
        </motion.div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {categories.map((category, index) => (
            <motion.div
              key={category.type}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <Link
                to={`/stay/explore?type=${category.type}`}
                className="group flex flex-col items-center gap-3 p-6 rounded-2xl bg-card border border-border shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300"
              >
                <div className={cn('p-4 rounded-xl', category.bgColor)}>
                  <category.icon className={cn('h-6 w-6', category.color)} />
                </div>
                <div className="text-center">
                  <h3 className="font-semibold mb-1">{category.label}</h3>
                  <p className="text-xs text-muted-foreground">{category.description}</p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
