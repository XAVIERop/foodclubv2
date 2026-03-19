import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Plus, Trash2, Monitor } from 'lucide-react';

interface Counter {
  id: string;
  name: string;
  is_active: boolean;
}

interface POSCounterManagerProps {
  cafeId: string;
  activeCounterId: string | null;
  onCounterChange: (counterId: string | null) => void;
}

const POSCounterManager: React.FC<POSCounterManagerProps> = ({ cafeId, activeCounterId, onCounterChange }) => {
  const { toast } = useToast();
  const [counters, setCounters] = useState<Counter[]>([]);
  const [newCounterName, setNewCounterName] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCounters();
  }, [cafeId]);

  const fetchCounters = async () => {
    const { data } = await supabase
      .from('pos_counters')
      .select('id, name, is_active')
      .eq('cafe_id', cafeId)
      .order('name');

    setCounters(data || []);
    setLoading(false);
  };

  const addCounter = async () => {
    if (!newCounterName.trim()) return;
    const { error } = await supabase.from('pos_counters').insert({
      cafe_id: cafeId,
      name: newCounterName.trim()
    });
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      return;
    }
    setNewCounterName('');
    fetchCounters();
    toast({ title: 'Counter added' });
  };

  const removeCounter = async (id: string) => {
    await supabase.from('pos_counters').delete().eq('id', id);
    if (activeCounterId === id) onCounterChange(null);
    fetchCounters();
    toast({ title: 'Counter removed' });
  };

  if (loading) return null;

  return (
    <div className="space-y-3">
      <h4 className="text-sm font-semibold flex items-center gap-2">
        <Monitor className="w-4 h-4" />
        Counter Management
      </h4>

      {/* Active Counter Selector */}
      <div className="flex items-center gap-2">
        <span className="text-xs text-gray-500">Active Counter:</span>
        <Select value={activeCounterId || 'all'} onValueChange={(v) => onCounterChange(v === 'all' ? null : v)}>
          <SelectTrigger className="h-8 text-xs w-40">
            <SelectValue placeholder="All Counters" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Counters</SelectItem>
            {counters.filter(c => c.is_active).map(c => (
              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Counter List */}
      <div className="space-y-1.5">
        {counters.map(counter => (
          <div key={counter.id} className="flex items-center justify-between py-1.5 px-2 bg-gray-50 rounded">
            <div className="flex items-center gap-2">
              <Badge className={counter.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'} variant="secondary">
                {counter.is_active ? 'Active' : 'Inactive'}
              </Badge>
              <span className="text-sm">{counter.name}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={() => removeCounter(counter.id)} className="h-7 w-7 p-0 text-gray-400 hover:text-red-500">
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        ))}
      </div>

      {/* Add New Counter */}
      <div className="flex items-center gap-2">
        <Input
          placeholder="Counter name (e.g., Counter 1)"
          value={newCounterName}
          onChange={(e) => setNewCounterName(e.target.value)}
          className="h-8 text-xs flex-1"
          onKeyDown={(e) => e.key === 'Enter' && addCounter()}
        />
        <Button size="sm" className="h-8" onClick={addCounter} disabled={!newCounterName.trim()}>
          <Plus className="w-3.5 h-3.5 mr-1" />
          Add
        </Button>
      </div>
    </div>
  );
};

export default POSCounterManager;
