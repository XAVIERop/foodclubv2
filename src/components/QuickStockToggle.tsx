import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Search,
  Package,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Leaf,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';

interface MenuItem {
  id: string;
  name: string;
  category: string;
  price: number;
  is_available: boolean;
  out_of_stock: boolean;
  is_vegetarian: boolean | null;
  daily_stock_quantity: number | null;
  current_stock_quantity: number | null;
}

interface QuickStockToggleProps {
  cafeId: string | null;
  /** If true, render as inline panel instead of sheet */
  inline?: boolean;
  /** Trigger element for sheet mode */
  trigger?: React.ReactNode;
}

const QuickStockToggle: React.FC<QuickStockToggleProps> = ({ cafeId, inline = false, trigger }) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingItems, setUpdatingItems] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<string>('all'); // all, in_stock, out_of_stock
  const [isOpen, setIsOpen] = useState(false);

  const fetchMenuItems = useCallback(async () => {
    if (!cafeId) return;
    
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('menu_items')
        .select('id, name, category, price, is_available, out_of_stock, is_vegetarian, daily_stock_quantity, current_stock_quantity')
        .eq('cafe_id', cafeId)
        .eq('is_available', true)
        .order('category')
        .order('name');

      if (error) throw error;
      setMenuItems(data || []);
    } catch (error: any) {
      console.error('Error fetching menu items:', error);
      toast({
        title: 'Error',
        description: 'Failed to load menu items',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [cafeId, toast]);

  useEffect(() => {
    if (inline || isOpen) {
      fetchMenuItems();
    }
  }, [inline, isOpen, fetchMenuItems]);

  // Get unique categories
  const categories = useMemo(() => {
    const cats = [...new Set(menuItems.map(item => item.category))];
    return cats.sort();
  }, [menuItems]);

  // Filter items
  const filteredItems = useMemo(() => {
    let items = menuItems;

    if (categoryFilter !== 'all') {
      items = items.filter(item => item.category === categoryFilter);
    }

    if (stockFilter === 'in_stock') {
      items = items.filter(item => !item.out_of_stock);
    } else if (stockFilter === 'out_of_stock') {
      items = items.filter(item => item.out_of_stock);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      items = items.filter(item =>
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    }

    return items;
  }, [menuItems, categoryFilter, stockFilter, searchQuery]);

  // Group by category
  const groupedItems = useMemo(() => {
    const groups: Record<string, MenuItem[]> = {};
    filteredItems.forEach(item => {
      if (!groups[item.category]) {
        groups[item.category] = [];
      }
      groups[item.category].push(item);
    });
    return groups;
  }, [filteredItems]);

  const outOfStockCount = useMemo(() => {
    return menuItems.filter(item => item.out_of_stock).length;
  }, [menuItems]);

  // Toggle stock for single item
  const toggleStock = async (itemId: string, currentOutOfStock: boolean) => {
    setUpdatingItems(prev => new Set(prev).add(itemId));
    
    try {
      const { error } = await supabase
        .from('menu_items')
        .update({ 
          out_of_stock: !currentOutOfStock,
          updated_at: new Date().toISOString()
        })
        .eq('id', itemId);

      if (error) throw error;

      setMenuItems(prev => prev.map(item =>
        item.id === itemId ? { ...item, out_of_stock: !currentOutOfStock } : item
      ));

      toast({
        title: !currentOutOfStock ? '❌ Marked Out of Stock' : '✅ Back In Stock',
        description: menuItems.find(i => i.id === itemId)?.name || 'Item updated',
      });

      // Invalidate menu caches so customers see changes immediately
      queryClient.invalidateQueries({ queryKey: ['menu-items'] });
      queryClient.invalidateQueries({ queryKey: ['cafe-menu'] });
      queryClient.invalidateQueries({ queryKey: ['menu'] });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update stock',
        variant: 'destructive',
      });
    } finally {
      setUpdatingItems(prev => {
        const next = new Set(prev);
        next.delete(itemId);
        return next;
      });
    }
  };

  // Bulk mark all filtered items
  const bulkToggle = async (markOutOfStock: boolean) => {
    const itemIds = filteredItems
      .filter(item => item.out_of_stock !== markOutOfStock)
      .map(item => item.id);
    
    if (itemIds.length === 0) {
      toast({
        title: 'No changes needed',
        description: `All visible items are already ${markOutOfStock ? 'out of stock' : 'in stock'}`,
      });
      return;
    }

    setUpdatingItems(new Set(itemIds));

    try {
      const { error } = await supabase
        .from('menu_items')
        .update({ 
          out_of_stock: markOutOfStock,
          updated_at: new Date().toISOString()
        })
        .in('id', itemIds);

      if (error) throw error;

      setMenuItems(prev => prev.map(item =>
        itemIds.includes(item.id) ? { ...item, out_of_stock: markOutOfStock } : item
      ));

      toast({
        title: 'Success',
        description: `${itemIds.length} item(s) marked as ${markOutOfStock ? 'out of stock' : 'in stock'}`,
      });

      queryClient.invalidateQueries({ queryKey: ['menu-items'] });
      queryClient.invalidateQueries({ queryKey: ['cafe-menu'] });
      queryClient.invalidateQueries({ queryKey: ['menu'] });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update items',
        variant: 'destructive',
      });
    } finally {
      setUpdatingItems(new Set());
    }
  };

  const content = (
    <div className="flex flex-col h-full">
      {/* Header Stats */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <Badge variant="secondary" className="text-xs">
          <Package className="w-3 h-3 mr-1" />
          {menuItems.length} items
        </Badge>
        {outOfStockCount > 0 && (
          <Badge variant="destructive" className="text-xs">
            <XCircle className="w-3 h-3 mr-1" />
            {outOfStockCount} out of stock
          </Badge>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={fetchMenuItems}
          disabled={loading}
          className="ml-auto h-7 px-2"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
        </Button>
      </div>

      {/* Filters */}
      <div className="space-y-2 mb-4">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Search items..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 h-9 text-sm"
          />
        </div>
        <div className="flex gap-2">
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="h-8 text-xs flex-1">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map(cat => (
                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={stockFilter} onValueChange={setStockFilter}>
            <SelectTrigger className="h-8 text-xs flex-1">
              <SelectValue placeholder="Stock" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="in_stock">In Stock</SelectItem>
              <SelectItem value="out_of_stock">Out of Stock</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Bulk Actions */}
      {filteredItems.length > 0 && (
        <div className="flex gap-2 mb-3">
          <Button
            variant="outline"
            size="sm"
            className="flex-1 h-7 text-xs text-red-600 border-red-200 hover:bg-red-50"
            onClick={() => bulkToggle(true)}
            disabled={updatingItems.size > 0}
          >
            <XCircle className="w-3 h-3 mr-1" />
            Mark All Out
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="flex-1 h-7 text-xs text-green-600 border-green-200 hover:bg-green-50"
            onClick={() => bulkToggle(false)}
            disabled={updatingItems.size > 0}
          >
            <CheckCircle className="w-3 h-3 mr-1" />
            Mark All In
          </Button>
        </div>
      )}

      {/* Items List */}
      <ScrollArea className={inline ? "flex-1" : "flex-1 -mx-2 px-2"}>
        {loading ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            <RefreshCw className="w-5 h-5 animate-spin mr-2" />
            Loading menu...
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Package className="w-8 h-8 mb-2 opacity-50" />
            <p className="text-sm">No items found</p>
          </div>
        ) : (
          Object.entries(groupedItems).map(([category, items]) => (
            <div key={category} className="mb-4">
              <div className="flex items-center gap-2 mb-2 sticky top-0 bg-background/95 backdrop-blur-sm z-10 py-1">
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  {category}
                </h4>
                <Badge variant="outline" className="text-[10px] h-4 px-1">
                  {items.length}
                </Badge>
                <Separator className="flex-1" />
              </div>
              <div className="space-y-1">
                {items.map(item => (
                  <div
                    key={item.id}
                    className={`flex items-center gap-2 py-2 px-2 rounded-lg transition-colors ${
                      item.out_of_stock
                        ? 'bg-red-50/50 dark:bg-red-900/10'
                        : 'hover:bg-muted/50'
                    }`}
                  >
                    {/* Veg/Non-veg indicator */}
                    <div className="flex-shrink-0">
                      {item.is_vegetarian === true ? (
                        <div className="w-4 h-4 border-2 border-green-600 rounded-sm flex items-center justify-center">
                          <div className="w-2 h-2 bg-green-600 rounded-full" />
                        </div>
                      ) : item.is_vegetarian === false ? (
                        <div className="w-4 h-4 border-2 border-red-600 rounded-sm flex items-center justify-center">
                          <div className="w-2 h-2 bg-red-600 rounded-full" />
                        </div>
                      ) : (
                        <div className="w-4 h-4" />
                      )}
                    </div>

                    {/* Item name + price */}
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium truncate ${
                        item.out_of_stock ? 'text-muted-foreground line-through' : ''
                      }`}>
                        {item.name}
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">₹{item.price}</span>
                        {item.daily_stock_quantity !== null && item.current_stock_quantity !== null && (
                          <span className={`text-xs ${
                            item.current_stock_quantity <= 5 ? 'text-orange-500 font-medium' : 'text-muted-foreground'
                          }`}>
                            Stock: {item.current_stock_quantity}/{item.daily_stock_quantity}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Stock toggle */}
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {item.out_of_stock ? (
                        <span className="text-[10px] text-red-500 font-medium">OUT</span>
                      ) : (
                        <span className="text-[10px] text-green-600 font-medium">IN</span>
                      )}
                      <Switch
                        checked={!item.out_of_stock}
                        onCheckedChange={() => toggleStock(item.id, item.out_of_stock)}
                        disabled={updatingItems.has(item.id)}
                        className="data-[state=checked]:bg-green-500 data-[state=unchecked]:bg-red-400 scale-90"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </ScrollArea>
    </div>
  );

  // Inline mode - render directly
  if (inline) {
    return content;
  }

  // Sheet mode - render as slide-out panel
  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm" className="gap-1.5">
            <Package className="w-4 h-4" />
            Quick Stock
            {outOfStockCount > 0 && (
              <Badge variant="destructive" className="ml-1 h-5 px-1.5 text-[10px]">
                {outOfStockCount}
              </Badge>
            )}
          </Button>
        )}
      </SheetTrigger>
      <SheetContent side="right" className="w-[380px] sm:w-[420px] flex flex-col p-4">
        <SheetHeader className="pb-2">
          <SheetTitle className="flex items-center gap-2 text-base">
            <Package className="w-5 h-5" />
            Quick Stock Toggle
          </SheetTitle>
        </SheetHeader>
        {content}
      </SheetContent>
    </Sheet>
  );
};

export default QuickStockToggle;

