import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  BadgeCheck, Star, Eye, EyeOff, Search, Loader2,
  ExternalLink, Building2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getAllPropertiesAdmin, adminVerifyProperty, adminFeatureProperty, adminDeactivateProperty,
} from '@/services/stayService';
import { PROPERTY_TYPE_LABELS } from '@/types/stay';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

export default function StayAdminPanel() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');

  const { data: properties, isLoading } = useQuery({
    queryKey: ['stay-admin-properties'],
    queryFn: getAllPropertiesAdmin,
  });

  const verify = useMutation({
    mutationFn: ({ id, val }: { id: string; val: boolean }) => adminVerifyProperty(id, val),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['stay-admin-properties'] });
      toast({ title: 'Property updated' });
    },
  });

  const feature = useMutation({
    mutationFn: ({ id, val }: { id: string; val: boolean }) => adminFeatureProperty(id, val),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['stay-admin-properties'] });
      toast({ title: 'Property updated' });
    },
  });

  const toggleActive = useMutation({
    mutationFn: ({ id, val }: { id: string; val: boolean }) => adminDeactivateProperty(id, val),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['stay-admin-properties'] });
      toast({ title: 'Property updated' });
    },
  });

  const filtered = properties?.filter((p) =>
    !search || p.title.toLowerCase().includes(search.toLowerCase()) || p.location.toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-gray-900" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Building2 className="h-5 w-5" />
          Stay Properties ({properties?.length || 0})
        </h3>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search properties..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className="space-y-3">
        {filtered?.map((prop, index) => (
          <motion.div
            key={prop.id}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.03 }}
            className="flex gap-4 p-4 rounded-xl border border-gray-200 bg-white"
          >
            <div className="w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-gray-100">
              <img
                src={prop.images[0]?.imageUrl || 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=200&h=200&fit=crop'}
                alt={prop.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-semibold line-clamp-1">{prop.title}</h4>
                  <p className="text-sm text-muted-foreground">{prop.location} &middot; {PROPERTY_TYPE_LABELS[prop.propertyType]}</p>
                  <p className="text-sm font-semibold text-gray-900 mt-0.5">₹{prop.priceMonthly.toLocaleString()}/mo</p>
                </div>
                <a
                  href={`/stay/property/${prop.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-400 hover:text-gray-600"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>

              <div className="flex items-center gap-2 mt-3 flex-wrap">
                <Button
                  size="sm" variant="outline"
                  className={cn('h-7 text-xs gap-1', prop.isVerified && 'bg-gray-100 border-gray-300 text-gray-900')}
                  onClick={() => verify.mutate({ id: prop.id, val: !prop.isVerified })}
                >
                  <BadgeCheck className="h-3 w-3" />
                  {prop.isVerified ? 'Verified' : 'Verify'}
                </Button>
                <Button
                  size="sm" variant="outline"
                  className={cn('h-7 text-xs gap-1', prop.isFeatured && 'bg-amber-50 border-amber-300 text-amber-700')}
                  onClick={() => feature.mutate({ id: prop.id, val: !prop.isFeatured })}
                >
                  <Star className="h-3 w-3" />
                  {prop.isFeatured ? 'Featured' : 'Feature'}
                </Button>
                <Button
                  size="sm" variant="outline"
                  className={cn('h-7 text-xs gap-1', !prop.isActive && 'bg-red-50 border-red-300 text-red-700')}
                  onClick={() => toggleActive.mutate({ id: prop.id, val: !prop.isActive })}
                >
                  {prop.isActive ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  {prop.isActive ? 'Active' : 'Hidden'}
                </Button>
              </div>
            </div>
          </motion.div>
        ))}

        {filtered?.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            No properties found.
          </div>
        )}
      </div>
    </div>
  );
}
