import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Plus, Search, Eye, Save, Loader2, GripVertical, CheckCircle2, XCircle, Pencil, Trash2, ChevronDown, ChevronUp, ChevronsDownUp, ChevronsUpDown, RefreshCw, AlertCircle, Package, TrendingUp, UtensilsCrossed, QrCode } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import LoadingSpinner from '@/components/LoadingSpinner';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  useDroppable,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { SortableMenuItem } from '@/components/SortableMenuItem';
import { DroppableCategory } from '@/components/DroppableCategory';
import { SortableCategory } from '@/components/SortableCategory';

interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category: string;
  is_available: boolean;
  is_vegetarian: boolean;
  image_url: string | null;
  display_order: number;
  daily_stock_quantity: number | null;
  current_stock_quantity: number | null;
  out_of_stock: boolean;
  available_for_normal_order?: boolean;
  available_for_table_order?: boolean;
  table_order_price?: number | null;
}

interface Category {
  name: string;
  items: MenuItem[];
  order?: number; // Category display order
}

const MenuOrganizer = () => {
  const { cafeId } = useParams<{ cafeId: string }>();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'available' | 'unavailable' | 'low_stock' | 'out_of_stock'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'veg' | 'non-veg'>('all');
  const [selectedCafe, setSelectedCafe] = useState<{ id: string; name: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'regular' | 'table'>('regular'); // New state for tab selection
  const [updatingItems, setUpdatingItems] = useState<Set<string>>(new Set());
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [editFormData, setEditFormData] = useState({ 
    name: '', 
    price: '', 
    description: '', 
    is_vegetarian: true, 
    daily_stock_quantity: '',
    table_order_price: '',
    available_for_normal_order: true,
    available_for_table_order: false,
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editCategoryName, setEditCategoryName] = useState('');
  const [savingCategory, setSavingCategory] = useState(false);
  const [addingItem, setAddingItem] = useState<string | null>(null); // category name where item is being added
  const [newItemData, setNewItemData] = useState({ 
    name: '', 
    price: '', 
    description: '', 
    is_vegetarian: true, 
    daily_stock_quantity: '',
    table_order_price: '',
    available_for_normal_order: true,
    available_for_table_order: false
  });
  const [savingNewItem, setSavingNewItem] = useState(false);
  const [deletingItem, setDeletingItem] = useState<MenuItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [savingNewCategory, setSavingNewCategory] = useState(false);
  const [deletingCategory, setDeletingCategory] = useState<string | null>(null);
  const [deletingCategoryItems, setDeletingCategoryItems] = useState<MenuItem[]>([]);
  const [moveToCategory, setMoveToCategory] = useState<string>('');
  const [deletingCategoryState, setDeletingCategoryState] = useState(false);
  const [duplicatingItem, setDuplicatingItem] = useState<string | null>(null); // item ID being duplicated
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set());
  const [editingCategoryOrder, setEditingCategoryOrder] = useState<string | null>(null); // category name being edited
  const [editingItemOrder, setEditingItemOrder] = useState<string | null>(null); // item ID being edited
  
  // Bulk stock operations state
  const [bulkFilterType, setBulkFilterType] = useState<'all' | 'category' | 'veg' | 'non-veg'>('all');
  const [bulkFilterCategory, setBulkFilterCategory] = useState<string>('all');
  const [showBulkConfirmDialog, setShowBulkConfirmDialog] = useState(false);
  const [pendingBulkAction, setPendingBulkAction] = useState<'out-of-stock' | 'in-stock' | null>(null);
  
  // Manual stock reset state
  const [resettingStock, setResettingStock] = useState(false);

  // Drag & Drop sensors with activation distance for smoother dragging
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // Require 8px movement before drag starts
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Check access: cafe owners (their cafe) or admins
  useEffect(() => {
    const checkAccess = async () => {
      if (!user || !profile) {
        navigate('/');
        return;
      }

      // Super admin has access to all cafes
      if (profile.user_type === 'super_admin') {
        if (cafeId) {
          // Load the specified cafe
          const { data: cafe } = await supabase
            .from('cafes')
            .select('id, name')
            .eq('id', cafeId)
            .single();
          
          if (cafe) {
            setSelectedCafe(cafe);
            return;
          }
        }
        // Super admin can select any cafe - we'll add cafe selector
        setLoading(false);
        return;
      }

      // Cafe owners can only access their own cafe
      if (profile.user_type === 'cafe_owner' && profile.cafe_id) {
        if (cafeId && cafeId !== profile.cafe_id) {
          toast({
            title: 'Access Denied',
            description: 'You can only manage your own cafe menu.',
            variant: 'destructive',
          });
          navigate('/');
          return;
        }
        
        // Load their cafe
        const { data: cafe } = await supabase
          .from('cafes')
          .select('id, name')
          .eq('id', profile.cafe_id)
          .single();
        
        if (cafe) {
          setSelectedCafe(cafe);
        } else {
          toast({
            title: 'Error',
            description: 'Cafe not found.',
            variant: 'destructive',
          });
          navigate('/');
        }
        return;
      }

      // No access
      toast({
        title: 'Access Denied',
        description: 'You do not have permission to access this page.',
        variant: 'destructive',
      });
      navigate('/');
    };

    checkAccess();
  }, [user, profile, cafeId, navigate, toast]);

  // Fetch menu items
  useEffect(() => {
    if (!selectedCafe) return;

    const fetchMenu = async () => {
      setLoading(true);
      try {
        // Build query based on active tab
        let query = supabase
          .from('menu_items')
          .select('*')
          .eq('cafe_id', selectedCafe.id);
        
        // Filter based on active tab
        if (activeTab === 'regular') {
          // Show items available for normal orders
          query = query.eq('available_for_normal_order', true);
        } else if (activeTab === 'table') {
          // Show items available for table orders
          query = query.eq('available_for_table_order', true);
        }
        
        const { data, error } = await query
          .order('category')
          .order('name');

        if (error) throw error;

        // Group by category and preserve display_order
        const categoryMap = new Map<string, MenuItem[]>();
        
        data.forEach((item: any) => {
          // Ensure display_order exists (default to 0 if null or undefined)
          // Handle case where column doesn't exist yet in database
          const menuItem: MenuItem = {
            ...item,
            display_order: item.display_order ?? 0,
            available_for_normal_order: item.available_for_normal_order ?? true,
            available_for_table_order: item.available_for_table_order ?? false,
            table_order_price: item.table_order_price ?? null,
          };
          
          if (!categoryMap.has(menuItem.category)) {
            categoryMap.set(menuItem.category, []);
          }
          categoryMap.get(menuItem.category)!.push(menuItem);
        });

        // Fetch category order from menu_categories table
        const { data: categoryOrders } = await supabase
          .from('menu_categories')
          .select('category_name, display_order')
          .eq('cafe_id', selectedCafe.id)
          .order('display_order', { ascending: true });

        // Create a map of category name to order
        const categoryOrderMap = new Map<string, number>();
        if (categoryOrders) {
          categoryOrders.forEach((co: any) => {
            categoryOrderMap.set(co.category_name, co.display_order);
          });
        }

        // Convert to array, sort items by display_order within each category
        const categoriesArray: Category[] = Array.from(categoryMap.entries())
          .map(([name, items], catIndex) => ({
            name,
            order: categoryOrderMap.get(name) ?? catIndex, // Use saved order or fallback to index
            items: items.map((item, index) => ({
              ...item,
              display_order: item.display_order ?? index, // Use index as fallback
            })).sort((a, b) => {
              // First by display_order, then by name
              const orderA = a.display_order ?? 0;
              const orderB = b.display_order ?? 0;
              if (orderA !== orderB) {
                return orderA - orderB;
              }
              return a.name.localeCompare(b.name);
            }),
          }))
          .sort((a, b) => {
            // Sort by order if available, otherwise alphabetically
            const orderA = a.order ?? 9999;
            const orderB = b.order ?? 9999;
            if (orderA !== orderB) {
              return orderA - orderB;
            }
            return a.name.localeCompare(b.name);
          });

        // Preserve empty categories from local state that don't exist in database yet
        setCategories(prevCategories => {
          const dbCategoryNames = new Set(categoriesArray.map(cat => cat.name.toLowerCase()));
          const emptyCategoriesFromState = prevCategories.filter(
            cat => cat.items.length === 0 && !dbCategoryNames.has(cat.name.toLowerCase())
          );
          
          // Merge: database categories + empty categories from state
          const merged = [...categoriesArray, ...emptyCategoriesFromState];
          // Preserve order from state if available, otherwise sort alphabetically
          return merged.sort((a, b) => {
            const orderA = a.order ?? 9999;
            const orderB = b.order ?? 9999;
            if (orderA !== orderB && orderA !== 9999 && orderB !== 9999) {
              return orderA - orderB;
            }
            return a.name.localeCompare(b.name);
          });
        });
      } catch (error) {
        console.error('Error fetching menu:', error);
        toast({
          title: 'Error',
          description: 'Failed to load menu items.',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchMenu();
  }, [selectedCafe, toast, activeTab]);

  // Handle drag end - reorder items within category OR reorder categories
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) return;

    // Check if we're dragging a category (starts with "category-")
    const activeId = String(active.id);
    const overId = String(over.id);
    
    if (activeId.startsWith('category-') && overId.startsWith('category-')) {
      // Dragging categories
      const activeCategoryName = activeId.replace('category-', '');
      const overCategoryName = overId.replace('category-', '');
      
      const activeIndex = categories.findIndex(cat => cat.name === activeCategoryName);
      const overIndex = categories.findIndex(cat => cat.name === overCategoryName);
      
      if (activeIndex === -1 || overIndex === -1) return;
      
      // Reorder categories
      const newCategories = arrayMove(categories, activeIndex, overIndex);
      // Update category order
      const updatedCategories = newCategories.map((cat, index) => ({
        ...cat,
        order: index,
      }));
      setCategories(updatedCategories);
      setHasUnsavedChanges(true);
      return;
    }

    // Otherwise, we're dragging items
    // Check if dragging between different categories
    let sourceCategory: Category | null = null;
    let targetCategory: Category | null = null;
    let sourceIndex = -1;
    let targetIndex = -1;

    // Find source category and item
    for (const category of categories) {
      const itemIndex = category.items.findIndex(item => item.id === active.id);
      if (itemIndex !== -1) {
        sourceCategory = category;
        sourceIndex = itemIndex;
        break;
      }
    }

    // Find target - could be an item or a category drop zone
    if (overId.startsWith('category-')) {
      // Dropping on a category (moving item to different category)
      const targetCategoryName = overId.replace('category-', '');
      targetCategory = categories.find(cat => cat.name === targetCategoryName) || null;
      
      if (!sourceCategory || !targetCategory) return;
      
      // Move item to target category
      const item = sourceCategory.items[sourceIndex];
      const newItem = { ...item, category: targetCategory.name };
      
      setCategories(prevCategories =>
        prevCategories.map(cat => {
          if (cat.name === sourceCategory!.name) {
            // Remove from source
            return {
              ...cat,
              items: cat.items.filter((_, idx) => idx !== sourceIndex),
            };
          }
          if (cat.name === targetCategory!.name) {
            // Add to target at the end
            return {
              ...cat,
              items: [...cat.items, { ...newItem, display_order: cat.items.length }],
            };
          }
          return cat;
        })
      );
      
      setHasUnsavedChanges(true);
      return;
    }

    // Dropping on another item (reordering within same category or moving between categories)
    for (const category of categories) {
      const itemIndex = category.items.findIndex(item => item.id === over.id);
      if (itemIndex !== -1) {
        targetCategory = category;
        targetIndex = itemIndex;
        break;
      }
    }

    if (!sourceCategory || !targetCategory || sourceIndex === -1 || targetIndex === -1) return;

    if (sourceCategory.name === targetCategory.name) {
      // Reordering within same category
      const newItems = arrayMove(sourceCategory.items, sourceIndex, targetIndex);
      
      // Update display_order for all items in the category
      const updatedItems = newItems.map((item, index) => ({
        ...item,
        display_order: index,
      }));

      // Update local state
      setCategories(prevCategories =>
        prevCategories.map(cat =>
          cat.name === sourceCategory!.name
            ? { ...cat, items: updatedItems }
            : cat
        )
      );
    } else {
      // Moving item between categories
      const item = sourceCategory.items[sourceIndex];
      const newItem = { ...item, category: targetCategory.name, display_order: targetIndex };
      
      // Remove from source, insert at target position
      const sourceItems = sourceCategory.items.filter((_, idx) => idx !== sourceIndex);
      const targetItems = [...targetCategory.items];
      targetItems.splice(targetIndex, 0, newItem);
      
      // Update display_order for both categories
      const updatedSourceItems = sourceItems.map((item, index) => ({
        ...item,
        display_order: index,
      }));
      const updatedTargetItems = targetItems.map((item, index) => ({
        ...item,
        display_order: index,
      }));

      setCategories(prevCategories =>
        prevCategories.map(cat => {
          if (cat.name === sourceCategory!.name) {
            return { ...cat, items: updatedSourceItems };
          }
          if (cat.name === targetCategory!.name) {
            return { ...cat, items: updatedTargetItems };
          }
          return cat;
        })
      );
    }

    setHasUnsavedChanges(true);
  };

  // Save display order changes to database
  const handleSaveChanges = async () => {
    if (!selectedCafe || !hasUnsavedChanges) return;

    setSaving(true);
    try {
      // First, check if display_order column exists by trying to update one item
      // If it fails, show helpful message
      const testUpdate = await supabase
        .from('menu_items')
        .update({ updated_at: new Date().toISOString() })
        .eq('cafe_id', selectedCafe.id)
        .limit(1)
        .select();

      // Check if display_order column exists
      const { data: testData } = await supabase
        .from('menu_items')
        .select('display_order')
        .eq('cafe_id', selectedCafe.id)
        .limit(1);

      // If display_order doesn't exist, show helpful error
      if (testData === null || (testData.length > 0 && testData[0].display_order === undefined)) {
        toast({
          title: 'Database Setup Required',
          description: 'Please run the SQL script to add display_order column first. See scripts/add_display_order_to_menu_items.sql',
          variant: 'destructive',
        });
        setSaving(false);
        return;
      }

      // Collect all items that need updating (display_order and category)
      const updates: Array<{ id: string; display_order: number; category: string }> = [];
      
      categories.forEach(category => {
        category.items.forEach((item, index) => {
          updates.push({
            id: item.id,
            display_order: index,
            category: category.name, // Include category in case it changed
          });
        });
      });

      // Update all items in batch (both display_order and category)
      const updatePromises = updates.map(update =>
        supabase
          .from('menu_items')
          .update({ 
            display_order: update.display_order,
            category: update.category,
            updated_at: new Date().toISOString()
          })
          .eq('id', update.id)
      );

      // Save category order to menu_categories table
      const categoryOrderUpdates = categories.map((category, index) => ({
        cafe_id: selectedCafe.id,
        category_name: category.name,
        display_order: index,
      }));

      // Upsert category orders (insert or update)
      const categoryOrderPromises = categoryOrderUpdates.map(co =>
        supabase
          .from('menu_categories')
          .upsert({
            cafe_id: co.cafe_id,
            category_name: co.category_name,
            display_order: co.display_order,
            updated_at: new Date().toISOString()
          }, {
            onConflict: 'cafe_id,category_name'
          })
      );

      const results = await Promise.all([...updatePromises, ...categoryOrderPromises]);
      const errors = results.filter(r => r.error);

      if (errors.length > 0) {
        // Check if it's a column missing error
        const firstError = errors[0].error;
        if (firstError?.code === '42703' || firstError?.message?.includes('display_order')) {
          toast({
            title: 'Database Setup Required',
            description: 'Please run: scripts/add_display_order_to_menu_items.sql in Supabase SQL Editor',
            variant: 'destructive',
          });
        } else {
          throw new Error(`Failed to update ${errors.length} items`);
        }
        return;
      }

      setHasUnsavedChanges(false);
      
      // Invalidate all menu-related caches to force refresh
      queryClient.invalidateQueries({ queryKey: ['menu-items'] });
      queryClient.invalidateQueries({ queryKey: ['cafe-menu'] });
      queryClient.invalidateQueries({ queryKey: ['menu'] });
      
      toast({
        title: 'Success',
        description: 'Menu order saved successfully. Customer menu will update on next refresh.',
      });
    } catch (error: any) {
      console.error('Error saving order:', error);
      if (error.code === '42703' || error.message?.includes('display_order')) {
        toast({
          title: 'Database Setup Required',
          description: 'Please run: scripts/add_display_order_to_menu_items.sql in Supabase SQL Editor',
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Error',
          description: error.message || 'Failed to save menu order.',
          variant: 'destructive',
        });
      }
    } finally {
      setSaving(false);
    }
  };

  // Handle edit item
  const handleEditItem = (item: MenuItem) => {
    setEditingItem(item);
    setEditFormData({
      name: item.name,
      price: item.price.toString(), // Always use regular price
      description: item.description || '',
      is_vegetarian: item.is_vegetarian,
      daily_stock_quantity: item.daily_stock_quantity?.toString() || '',
      table_order_price: item.table_order_price?.toString() || '',
      available_for_normal_order: item.available_for_normal_order ?? true,
      available_for_table_order: item.available_for_table_order ?? false,
    });
  };

  // Handle create new category
  const handleCreateCategory = () => {
    setCreatingCategory(true);
    setNewCategoryName('');
  };

  // Save new category
  const handleSaveNewCategory = async () => {
    if (!selectedCafe) return;

    const categoryName = newCategoryName.trim();
    if (!categoryName) {
      toast({
        title: 'Invalid Category Name',
        description: 'Category name cannot be empty.',
        variant: 'destructive',
      });
      return;
    }

    // Check if category already exists
    const categoryExists = categories.some(
      cat => cat.name.toLowerCase() === categoryName.toLowerCase()
    );

    if (categoryExists) {
      toast({
        title: 'Category Exists',
        description: 'A category with this name already exists.',
        variant: 'destructive',
      });
      return;
    }

    setSavingNewCategory(true);
    try {
      // Add new empty category to local state
      const maxOrder = categories.length > 0 
        ? Math.max(...categories.map(cat => cat.order ?? 0))
        : -1;
      setCategories(prevCategories => [
        ...prevCategories,
        {
          name: categoryName,
          items: [],
          order: maxOrder + 1,
        },
      ].sort((a, b) => {
        const orderA = a.order ?? 9999;
        const orderB = b.order ?? 9999;
        return orderA - orderB;
      }));

      toast({
        title: 'Success',
        description: 'Category created successfully. You can now add items to it.',
      });

      setCreatingCategory(false);
      setNewCategoryName('');
    } catch (error: any) {
      console.error('Error creating category:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to create category.',
        variant: 'destructive',
      });
    } finally {
      setSavingNewCategory(false);
    }
  };

  // Handle delete category
  const handleDeleteCategory = (categoryName: string) => {
    const category = categories.find(cat => cat.name === categoryName);
    if (!category) return;

    // If category has items, ask what to do
    if (category.items.length > 0) {
      setDeletingCategory(categoryName);
      setDeletingCategoryItems(category.items);
      setMoveToCategory(''); // Reset move target
    } else {
      // Empty category - just delete it
      setDeletingCategory(categoryName);
      setDeletingCategoryItems([]);
    }
  };

  // Confirm delete category
  const handleConfirmDeleteCategory = async () => {
    if (!deletingCategory || !selectedCafe) return;

    setDeletingCategoryState(true);
    try {
      const category = categories.find(cat => cat.name === deletingCategory);
      if (!category) return;

      // If category has items and user wants to move them
      if (category.items.length > 0 && moveToCategory) {
        // Move all items to the target category
        const { error } = await supabase
          .from('menu_items')
          .update({ category: moveToCategory })
          .eq('cafe_id', selectedCafe.id)
          .eq('category', deletingCategory);

        if (error) throw error;

        // Update local state - move items to new category
        setCategories(prevCategories => {
          const updated = prevCategories.map(cat => {
            if (cat.name === deletingCategory) {
              return { ...cat, items: [] }; // Clear items from deleted category
            }
            if (cat.name === moveToCategory) {
              // Add items to target category
              const movedItems = category.items.map(item => ({
                ...item,
                category: moveToCategory,
              }));
              return {
                ...cat,
                items: [...cat.items, ...movedItems].sort((a, b) => {
                  const orderA = a.display_order ?? 9999;
                  const orderB = b.display_order ?? 9999;
                  return orderA - orderB;
                }),
              };
            }
            return cat;
          });
          // Remove empty category
          return updated.filter(cat => cat.items.length > 0 || cat.name !== deletingCategory);
        });

        toast({
          title: 'Success',
          description: `Category deleted. ${category.items.length} item(s) moved to "${moveToCategory}".`,
        });
      } else if (category.items.length > 0 && !moveToCategory) {
        // User wants to delete category with items - delete all items first
        const itemIds = category.items.map(item => item.id);
        
        const { error } = await supabase
          .from('menu_items')
          .delete()
          .in('id', itemIds);

        if (error) throw error;

        // Update local state - remove category
        setCategories(prevCategories =>
          prevCategories.filter(cat => cat.name !== deletingCategory)
        );

        toast({
          title: 'Success',
          description: `Category and ${category.items.length} item(s) deleted.`,
        });
      } else {
        // Empty category - just remove from state (no DB operation needed)
        setCategories(prevCategories =>
          prevCategories.filter(cat => cat.name !== deletingCategory)
        );

        toast({
          title: 'Success',
          description: 'Empty category deleted.',
        });
      }

      // Remove category from menu_categories table
      const { error: categoryDeleteError } = await supabase
        .from('menu_categories')
        .delete()
        .eq('cafe_id', selectedCafe.id)
        .eq('category_name', deletingCategory);

      if (categoryDeleteError) {
        console.error('Error deleting category from menu_categories:', categoryDeleteError);
        // Don't throw - main deletion succeeded, this is just cleanup
      }

      // Invalidate caches
      queryClient.invalidateQueries({ queryKey: ['menu-items'] });
      queryClient.invalidateQueries({ queryKey: ['cafe-menu'] });
      queryClient.invalidateQueries({ queryKey: ['menu'] });

      setDeletingCategory(null);
      setDeletingCategoryItems([]);
      setMoveToCategory('');
    } catch (error: any) {
      console.error('Error deleting category:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete category.',
        variant: 'destructive',
      });
    } finally {
      setDeletingCategoryState(false);
    }
  };

  // Handle edit category
  const handleEditCategory = (categoryName: string) => {
    setEditingCategory(categoryName);
    setEditCategoryName(categoryName);
  };

  // Save edited category
  const handleSaveCategory = async () => {
    if (!editingCategory || !selectedCafe) return;

    const newCategoryName = editCategoryName.trim();
    if (!newCategoryName) {
      toast({
        title: 'Invalid Category Name',
        description: 'Category name cannot be empty.',
        variant: 'destructive',
      });
      return;
    }

    // Check if category name already exists (different from current)
    const categoryExists = categories.some(
      cat => cat.name.toLowerCase() === newCategoryName.toLowerCase() && cat.name !== editingCategory
    );

    if (categoryExists) {
      toast({
        title: 'Category Exists',
        description: 'A category with this name already exists.',
        variant: 'destructive',
      });
      return;
    }

    setSavingCategory(true);
    try {
      // Update all menu items in this category
      const { error } = await supabase
        .from('menu_items')
        .update({
          category: newCategoryName,
          updated_at: new Date().toISOString(),
        })
        .eq('cafe_id', selectedCafe.id)
        .eq('category', editingCategory);

      if (error) throw error;

      // Update category name in menu_categories table
      const { error: categoryError } = await supabase
        .from('menu_categories')
        .update({
          category_name: newCategoryName,
          updated_at: new Date().toISOString(),
        })
        .eq('cafe_id', selectedCafe.id)
        .eq('category_name', editingCategory);

      if (categoryError) {
        console.error('Error updating category name in menu_categories:', categoryError);
        // Don't throw - menu_items update succeeded, this is just cleanup
      }

      // Update local state
      setCategories(prevCategories =>
        prevCategories.map(cat =>
          cat.name === editingCategory
            ? { ...cat, name: newCategoryName }
            : cat
        ).map(cat => ({
          ...cat,
          items: cat.items.map(item =>
            item.category === editingCategory
              ? { ...item, category: newCategoryName }
              : item
          ),
        }))
      );

      toast({
        title: 'Success',
        description: 'Category renamed successfully.',
      });

      setEditingCategory(null);
      setEditCategoryName('');
    } catch (error: any) {
      console.error('Error updating category:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to update category.',
        variant: 'destructive',
      });
    } finally {
      setSavingCategory(false);
    }
  };

  // Handle add new item
  const handleAddItem = (categoryName: string) => {
    setAddingItem(categoryName);
    setNewItemData({ 
      name: '', 
      price: '', 
      description: '', 
      is_vegetarian: true, 
      daily_stock_quantity: '',
      table_order_price: '',
      available_for_normal_order: activeTab === 'regular',
      available_for_table_order: activeTab === 'table',
    });
  };

  // Save new item
  const handleSaveNewItem = async () => {
    if (!addingItem || !selectedCafe) return;

    const price = parseFloat(newItemData.price);
    if (!newItemData.name.trim()) {
      toast({
        title: 'Invalid Name',
        description: 'Please enter an item name.',
        variant: 'destructive',
      });
      return;
    }
    if (isNaN(price) || price < 0) {
      toast({
        title: 'Invalid Price',
        description: 'Please enter a valid price.',
        variant: 'destructive',
      });
      return;
    }

    // Parse daily stock quantity
    const stockValue = newItemData.daily_stock_quantity.trim() === '' ? null : parseInt(newItemData.daily_stock_quantity);
    if (stockValue !== null && (isNaN(stockValue) || stockValue < 0)) {
      toast({
        title: 'Invalid Stock',
        description: 'Please enter a valid positive number or leave empty for unlimited.',
        variant: 'destructive',
      });
      return;
    }

    setSavingNewItem(true);
    try {
      // Get the max display_order for this category
      const categoryItems = categories.find(cat => cat.name === addingItem)?.items || [];
      const maxDisplayOrder = categoryItems.length > 0 
        ? Math.max(...categoryItems.map(item => item.display_order))
        : -1;

      // Parse table order price if provided
      const tablePrice = newItemData.table_order_price.trim() === '' 
        ? null 
        : parseFloat(newItemData.table_order_price);
      
      if (newItemData.table_order_price.trim() !== '' && (isNaN(tablePrice!) || tablePrice! < 0)) {
        toast({
          title: 'Invalid Table Price',
          description: 'Please enter a valid table order price or leave empty to use regular price.',
          variant: 'destructive',
        });
        setSavingNewItem(false);
        return;
      }

      const insertData: any = {
        cafe_id: selectedCafe.id,
        name: newItemData.name.trim(),
        price: price, // Always set regular price
        description: newItemData.description.trim() || null,
        category: addingItem,
        is_vegetarian: newItemData.is_vegetarian,
        is_available: true,
        display_order: maxDisplayOrder + 1,
        daily_stock_quantity: stockValue,
        available_for_normal_order: newItemData.available_for_normal_order,
        available_for_table_order: newItemData.available_for_table_order,
      };

      // Add table price if provided (in table tab or if user set it)
      if (tablePrice !== null) {
        insertData.table_order_price = tablePrice;
      }

      // If setting daily stock, initialize current stock
      if (stockValue !== null) {
        insertData.current_stock_quantity = stockValue;
        insertData.last_stock_reset = new Date().toISOString();
      }

      const { data: newItem, error } = await supabase
        .from('menu_items')
        .insert(insertData)
        .select()
        .single();

      if (error) throw error;

      // Update local state
      setCategories(prevCategories =>
        prevCategories.map(cat =>
          cat.name === addingItem
            ? {
                ...cat,
                items: [...cat.items, { ...newItem, display_order: maxDisplayOrder + 1 }],
              }
            : cat
        )
      );

      toast({
        title: 'Success',
        description: 'Item added successfully.',
      });

      setAddingItem(null);
      setNewItemData({ 
        name: '', 
        price: '', 
        description: '', 
        is_vegetarian: true, 
        daily_stock_quantity: '',
        table_order_price: '',
        available_for_normal_order: true,
        available_for_table_order: false,
      });
    } catch (error: any) {
      console.error('Error adding item:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to add item.',
        variant: 'destructive',
      });
    } finally {
      setSavingNewItem(false);
    }
  };

  // Handle delete item
  const handleDeleteItem = async () => {
    if (!deletingItem || !selectedCafe) return;

    setDeleting(true);
    try {
      const { error } = await supabase
        .from('menu_items')
        .delete()
        .eq('id', deletingItem.id);

      if (error) throw error;

      // Update local state
      setCategories(prevCategories =>
        prevCategories.map(cat => ({
          ...cat,
          items: cat.items.filter(item => item.id !== deletingItem.id),
        })).filter(cat => cat.items.length > 0) // Remove empty categories
      );

      toast({
        title: 'Success',
        description: 'Item deleted successfully.',
      });

      setDeletingItem(null);
    } catch (error: any) {
      console.error('Error deleting item:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete item.',
        variant: 'destructive',
      });
    } finally {
      setDeleting(false);
    }
  };

  // Save edited item
  const handleSaveEdit = async () => {
    if (!editingItem) return;

    const price = parseFloat(editFormData.price);
    if (isNaN(price) || price < 0) {
      toast({
        title: 'Invalid Price',
        description: 'Please enter a valid price.',
        variant: 'destructive',
      });
      return;
    }

    // Parse daily stock quantity
    const stockValue = editFormData.daily_stock_quantity.trim() === '' ? null : parseInt(editFormData.daily_stock_quantity);
    if (stockValue !== null && (isNaN(stockValue) || stockValue < 0)) {
      toast({
        title: 'Invalid Stock',
        description: 'Please enter a valid positive number or leave empty for unlimited.',
        variant: 'destructive',
      });
      return;
    }

    setSavingEdit(true);
    try {
      // Parse table order price if provided
      const tablePrice = editFormData.table_order_price.trim() === '' 
        ? null 
        : parseFloat(editFormData.table_order_price);
      
      if (editFormData.table_order_price.trim() !== '' && (isNaN(tablePrice!) || tablePrice! < 0)) {
        toast({
          title: 'Invalid Table Price',
          description: 'Please enter a valid table order price or leave empty to use regular price.',
          variant: 'destructive',
        });
        setSavingEdit(false);
        return;
      }

      const updateData: any = {
        name: editFormData.name.trim(),
        price: price, // Always update regular price
        description: editFormData.description.trim() || null,
        is_vegetarian: editFormData.is_vegetarian,
        daily_stock_quantity: stockValue,
        updated_at: new Date().toISOString(),
      };

      // Update availability based on active tab
      if (activeTab === 'regular') {
        updateData.available_for_normal_order = editFormData.available_for_normal_order;
      } else if (activeTab === 'table') {
        updateData.available_for_table_order = editFormData.available_for_table_order;
        updateData.table_order_price = tablePrice; // Update table price
      }

      // If setting daily stock for the first time, initialize current stock
      if (stockValue !== null && editingItem.current_stock_quantity === null) {
        updateData.current_stock_quantity = stockValue;
        updateData.last_stock_reset = new Date().toISOString();
      }

      // Update menu item
      let { error } = await supabase
        .from('menu_items')
        .update(updateData)
        .eq('id', editingItem.id);

      // If error is about schema cache, log warning
      if (error && error.message?.includes('schema cache')) {
        console.warn('Schema cache issue, retrying update:', error.message);
        
        // Create update data without problematic fields
        const updateDataWithoutSWJ: any = {
          name: editFormData.name.trim(),
          price: price,
          description: editFormData.description.trim() || null,
          is_vegetarian: editFormData.is_vegetarian,
          daily_stock_quantity: stockValue,
          updated_at: new Date().toISOString(),
        };

        // Update availability based on active tab
        if (activeTab === 'regular') {
          updateDataWithoutSWJ.available_for_normal_order = editFormData.available_for_normal_order;
        } else if (activeTab === 'table') {
          updateDataWithoutSWJ.available_for_table_order = editFormData.available_for_table_order;
          updateDataWithoutSWJ.table_order_price = tablePrice;
        }

        // If setting daily stock for the first time, initialize current stock
        if (stockValue !== null && editingItem.current_stock_quantity === null) {
          updateDataWithoutSWJ.current_stock_quantity = stockValue;
          updateDataWithoutSWJ.last_stock_reset = new Date().toISOString();
        }

        // Retry update
        const retryResult = await supabase
          .from('menu_items')
          .update(updateDataWithoutSWJ)
          .eq('id', editingItem.id);

        if (retryResult.error) {
          throw retryResult.error;
        }

        // Show warning
        toast({
          title: 'Item Updated',
          description: 'Item updated successfully, but SWJ-specific fields could not be saved. Please run the database migration script to add SWJ columns.',
          variant: 'default',
        });
      } else if (error) {
        throw error;
      }

          // Update local state
      setCategories(prevCategories =>
        prevCategories.map(cat => ({
          ...cat,
          items: cat.items.map(item =>
            item.id === editingItem.id
              ? {
                  ...item,
                  name: editFormData.name.trim(),
                  price: price,
                  description: editFormData.description.trim() || null,
                  is_vegetarian: editFormData.is_vegetarian,
                  daily_stock_quantity: stockValue,
                  current_stock_quantity: stockValue !== null && editingItem.current_stock_quantity === null 
                    ? stockValue 
                    : item.current_stock_quantity,
                }
              : item
          ),
        }))
      );

      toast({
        title: 'Success',
        description: 'Item updated successfully.',
      });

      setEditingItem(null);
      setEditFormData({ 
        name: '', 
        price: '', 
        description: '', 
        is_vegetarian: true, 
        daily_stock_quantity: '',
        table_order_price: '',
        available_for_normal_order: true,
        available_for_table_order: false,
      });
    } catch (error: any) {
      console.error('Error updating item:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to update item.',
        variant: 'destructive',
      });
    } finally {
      setSavingEdit(false);
    }
  };

  // Toggle category collapse/expand
  const handleToggleCategoryCollapse = (categoryName: string) => {
    setCollapsedCategories(prev => {
      const next = new Set(prev);
      if (next.has(categoryName)) {
        next.delete(categoryName);
      } else {
        next.add(categoryName);
      }
      return next;
    });
  };

  // Expand all categories
  const handleExpandAll = () => {
    setCollapsedCategories(new Set());
  };

  // Collapse all categories
  const handleCollapseAll = () => {
    setCollapsedCategories(new Set(categories.map(cat => cat.name)));
  };

  // Handle category order change via number input
  const handleCategoryOrderChange = (categoryName: string, newOrder: number) => {
    const numOrder = Math.max(1, Math.min(newOrder, categories.length));
    const categoryIndex = categories.findIndex(cat => cat.name === categoryName);
    if (categoryIndex === -1) return;

    // Calculate target index (0-based)
    const targetIndex = numOrder - 1;
    
    // If already at target position, do nothing
    if (categoryIndex === targetIndex) {
      setEditingCategoryOrder(null);
      return;
    }

    // Create new array with updated order
    const newCategories = [...categories];
    const category = newCategories[categoryIndex];
    
    // Remove from current position
    newCategories.splice(categoryIndex, 1);
    
    // Calculate correct insert index after removal
    // If moving forward (targetIndex < categoryIndex), insert at targetIndex
    // If moving backward (targetIndex > categoryIndex), insert at targetIndex (no adjustment needed)
    const insertIndex = targetIndex;
    
    // Insert at new position
    newCategories.splice(insertIndex, 0, category);
    
    // Update all orders
    const updatedCategories = newCategories.map((cat, index) => ({
      ...cat,
      order: index,
    }));
    
    setCategories(updatedCategories);
    setHasUnsavedChanges(true);
    setEditingCategoryOrder(null);
  };

  // Handle item order change via number input
  const handleItemOrderChange = (itemId: string, newOrder: number, categoryName: string) => {
    const category = categories.find(cat => cat.name === categoryName);
    if (!category) return;

    const numOrder = Math.max(1, Math.min(newOrder, category.items.length));
    const itemIndex = category.items.findIndex(item => item.id === itemId);
    if (itemIndex === -1) return;

    // Calculate target index (0-based)
    const targetIndex = numOrder - 1;
    
    // If already at target position, do nothing
    if (itemIndex === targetIndex) {
      setEditingItemOrder(null);
      return;
    }

    // Create new array with updated order
    const newItems = [...category.items];
    const item = newItems[itemIndex];
    
    // Remove from current position
    newItems.splice(itemIndex, 1);
    
    // Calculate correct insert index after removal
    // If moving forward (targetIndex < itemIndex), insert at targetIndex
    // If moving backward (targetIndex > itemIndex), insert at targetIndex (no adjustment needed)
    const insertIndex = targetIndex;
    
    // Insert at new position
    newItems.splice(insertIndex, 0, item);
    
    // Update all display_orders
    const updatedItems = newItems.map((item, index) => ({
      ...item,
      display_order: index,
    }));

    setCategories(prevCategories =>
      prevCategories.map(cat =>
        cat.name === categoryName
          ? { ...cat, items: updatedItems }
          : cat
      )
    );
    
    setHasUnsavedChanges(true);
    setEditingItemOrder(null);
  };

  // Handle duplicate item
  const handleDuplicateItem = async (item: MenuItem) => {
    if (!selectedCafe) return;

    setDuplicatingItem(item.id);
    try {
      // Generate new name - append "Copy" or increment number if already has "Copy"
      let newName = item.name;
      if (newName.includes('Copy')) {
        // If already has "Copy", try to increment the number
        const match = newName.match(/^(.+?)\s+Copy\s*(\d*)$/);
        if (match) {
          const baseName = match[1];
          const copyNum = match[2] ? parseInt(match[2]) : 1;
          newName = `${baseName} Copy ${copyNum + 1}`;
        } else {
          newName = `${newName} Copy`;
        }
      } else {
        newName = `${newName} Copy`;
      }

      // Get the max display_order for this category
      const categoryItems = categories.find(cat => cat.name === item.category)?.items || [];
      const maxDisplayOrder = categoryItems.length > 0 
        ? Math.max(...categoryItems.map(i => i.display_order))
        : -1;

      // Insert duplicate item
      const { data: duplicatedItem, error } = await supabase
        .from('menu_items')
        .insert({
          cafe_id: selectedCafe.id,
          name: newName,
          price: item.price,
          description: item.description,
          category: item.category,
          is_vegetarian: item.is_vegetarian,
          is_available: item.is_available,
          display_order: maxDisplayOrder + 1,
        })
        .select()
        .single();

      if (error) throw error;

      // Update local state - add duplicated item to the same category
      setCategories(prevCategories =>
        prevCategories.map(cat =>
          cat.name === item.category
            ? {
                ...cat,
                items: [...cat.items, { ...duplicatedItem, display_order: maxDisplayOrder + 1 }],
              }
            : cat
        )
      );

      // Invalidate caches
      queryClient.invalidateQueries({ queryKey: ['menu-items'] });
      queryClient.invalidateQueries({ queryKey: ['cafe-menu'] });
      queryClient.invalidateQueries({ queryKey: ['menu'] });

      toast({
        title: 'Success',
        description: 'Item duplicated successfully.',
      });
    } catch (error: any) {
      console.error('Error duplicating item:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to duplicate item.',
        variant: 'destructive',
      });
    } finally {
      setDuplicatingItem(null);
    }
  };

  // Helper function to check if item is low stock
  // Only items with stock tracking enabled can be low stock
  const isLowStock = (item: MenuItem) => {
    return item.daily_stock_quantity !== null && 
           item.daily_stock_quantity !== undefined &&
           item.current_stock_quantity !== null && 
           item.current_stock_quantity !== undefined &&
           item.current_stock_quantity <= 5 && 
           item.current_stock_quantity > 0 &&
           !item.out_of_stock;
  };

  // Get all menu items (flattened from categories)
  const allMenuItems = useMemo(() => {
    return categories.flatMap(cat => cat.items);
  }, [categories]);

  // Get low stock items (stock ≤ 5)
  // Only items with stock tracking enabled (daily_stock_quantity !== null) can be low stock
  const lowStockItems = useMemo(() => {
    return allMenuItems.filter(item => isLowStock(item));
  }, [allMenuItems]);

  // Get out of stock items
  const outOfStockItems = useMemo(() => {
    return allMenuItems.filter(item => item.out_of_stock);
  }, [allMenuItems]);

  // Get items matching bulk filter
  const getBulkFilteredItems = useMemo(() => {
    let filtered = allMenuItems;

    if (bulkFilterType === 'category') {
      if (bulkFilterCategory !== 'all') {
        filtered = filtered.filter(item => item.category === bulkFilterCategory);
      }
    } else if (bulkFilterType === 'veg') {
      filtered = filtered.filter(item => item.is_vegetarian === true);
    } else if (bulkFilterType === 'non-veg') {
      filtered = filtered.filter(item => item.is_vegetarian === false);
    }
    // 'all' means all items, no filtering needed

    return filtered;
  }, [allMenuItems, bulkFilterType, bulkFilterCategory]);

  // Handle bulk action click
  const handleBulkActionClick = (action: 'out-of-stock' | 'in-stock') => {
    const count = getBulkFilteredItems.length;
    if (count === 0) {
      toast({
        title: 'No Items',
        description: 'No items match the selected filter',
        variant: 'destructive',
      });
      return;
    }
    setPendingBulkAction(action);
    setShowBulkConfirmDialog(true);
  };

  // Execute bulk stock update
  const executeBulkStockUpdate = async () => {
    if (!selectedCafe || !pendingBulkAction) return;

    const itemIds = getBulkFilteredItems.map(item => item.id);
    const newStockStatus = pendingBulkAction === 'out-of-stock';

    setUpdatingItems(new Set(itemIds));
    try {
      const { error } = await supabase
        .from('menu_items')
        .update({ 
          out_of_stock: newStockStatus,
          updated_at: new Date().toISOString()
        })
        .in('id', itemIds);

      if (error) throw error;

      // Update local state
      setCategories(prevCategories =>
        prevCategories.map(cat => ({
          ...cat,
          items: cat.items.map(item =>
            itemIds.includes(item.id) ? { ...item, out_of_stock: newStockStatus } : item
          ),
        }))
      );

      const actionText = newStockStatus ? 'out of stock' : 'in stock';
      const filterText = 
        bulkFilterType === 'all' ? 'all items' :
        bulkFilterType === 'category' ? `${bulkFilterCategory} category` :
        bulkFilterType === 'veg' ? 'vegetarian items' :
        'non-vegetarian items';

      toast({
        title: 'Success',
        description: `Marked ${itemIds.length} item(s) as ${actionText} (${filterText})`,
      });

      // Invalidate caches
      queryClient.invalidateQueries({ queryKey: ['menu-items'] });
      queryClient.invalidateQueries({ queryKey: ['cafe-menu'] });
      queryClient.invalidateQueries({ queryKey: ['menu'] });

      setShowBulkConfirmDialog(false);
      setPendingBulkAction(null);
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

  // Manual stock reset for a cafe
  const manualResetStock = async () => {
    if (!selectedCafe) return;
    
    setResettingStock(true);
    try {
      const { error } = await supabase.rpc('manual_reset_stock', {
        p_cafe_id: selectedCafe.id
      });

      if (error) throw error;

      // Refresh menu items to get updated stock
      // Trigger the fetchMenu effect by updating a dependency or calling it directly
      const { data, error: fetchError } = await supabase
        .from('menu_items')
        .select('*')
        .eq('cafe_id', selectedCafe.id)
        .order('category')
        .order('name');

      if (fetchError) throw fetchError;

      // Group by category and preserve display_order
      const categoryMap = new Map<string, MenuItem[]>();
      
      data.forEach((menuItem: MenuItem) => {
        if (!categoryMap.has(menuItem.category)) {
          categoryMap.set(menuItem.category, []);
        }
        categoryMap.get(menuItem.category)!.push(menuItem);
      });

      // Fetch category order from menu_categories table
      const { data: categoryOrders } = await supabase
        .from('menu_categories')
        .select('category_name, display_order')
        .eq('cafe_id', selectedCafe.id)
        .order('display_order', { ascending: true });

      // Create a map of category name to order
      const categoryOrderMap = new Map<string, number>();
      if (categoryOrders) {
        categoryOrders.forEach((co: any) => {
          categoryOrderMap.set(co.category_name, co.display_order);
        });
      }

      // Convert to array, sort items by display_order within each category
      const categoriesArray: Category[] = Array.from(categoryMap.entries())
        .map(([name, items], catIndex) => ({
          name,
          order: categoryOrderMap.get(name) ?? catIndex,
          items: items.map((item, index) => ({
            ...item,
            display_order: item.display_order ?? index,
          })).sort((a, b) => {
            const orderA = a.display_order ?? 0;
            const orderB = b.display_order ?? 0;
            if (orderA !== orderB) {
              return orderA - orderB;
            }
            return a.name.localeCompare(b.name);
          }),
        }))
        .sort((a, b) => {
          const orderA = a.order ?? 9999;
          const orderB = b.order ?? 9999;
          if (orderA !== orderB) {
            return orderA - orderB;
          }
          return a.name.localeCompare(b.name);
        });

      setCategories(categoriesArray);
      
      // Invalidate caches
      queryClient.invalidateQueries({ queryKey: ['menu-items'] });
      queryClient.invalidateQueries({ queryKey: ['cafe-menu'] });
      queryClient.invalidateQueries({ queryKey: ['menu'] });
      
      toast({
        title: 'Success',
        description: 'Stock reset successfully for all items',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to reset stock',
        variant: 'destructive',
      });
    } finally {
      setResettingStock(false);
    }
  };

  // Toggle item availability
  const handleToggleAvailability = async (itemId: string, currentStatus: boolean) => {
    setUpdatingItems(prev => new Set(prev).add(itemId));
    
    try {
      const { error } = await supabase
        .from('menu_items')
        .update({ is_available: !currentStatus, updated_at: new Date().toISOString() })
        .eq('id', itemId);

      if (error) throw error;

      // Update local state
      setCategories(prevCategories =>
        prevCategories.map(cat => ({
          ...cat,
          items: cat.items.map(item =>
            item.id === itemId ? { ...item, is_available: !currentStatus } : item
          ),
        }))
      );

      toast({
        title: 'Success',
        description: `Item ${!currentStatus ? 'enabled' : 'disabled'} successfully.`,
      });
    } catch (error: any) {
      console.error('Error updating availability:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to update item availability.',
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


  // Filter categories based on search, availability, and type
  // IMPORTANT: Don't filter out empty categories - they should still be visible
  const filteredCategories = categories
    .map(cat => ({
      ...cat,
      items: cat.items.filter(item => {
        // Search filter
        const matchesSearch = !searchQuery.trim() ||
          item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.description?.toLowerCase().includes(searchQuery.toLowerCase());
        
        // Availability filter
        const matchesAvailability = 
          availabilityFilter === 'all' ||
          (availabilityFilter === 'available' && item.is_available && !item.out_of_stock) ||
          (availabilityFilter === 'unavailable' && !item.is_available) ||
          (availabilityFilter === 'low_stock' && isLowStock(item)) ||
          (availabilityFilter === 'out_of_stock' && item.out_of_stock);
        
        // Type filter
        const matchesType =
          typeFilter === 'all' ||
          (typeFilter === 'veg' && item.is_vegetarian) ||
          (typeFilter === 'non-veg' && !item.is_vegetarian);
        
        return matchesSearch && matchesAvailability && matchesType;
      }),
    }))
    .sort((a, b) => {
      // Sort by order if available, otherwise alphabetically
      const orderA = a.order ?? 9999;
      const orderB = b.order ?? 9999;
      if (orderA !== orderB) {
        return orderA - orderB;
      }
      return a.name.localeCompare(b.name);
    }); // Removed .filter(cat => cat.items.length > 0) to show empty categories

  if (loading) {
    return <LoadingSpinner size="lg" text="Loading menu organizer..." />;
  }

  if (!selectedCafe) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <Card>
          <CardContent className="p-6">
            <p className="text-center text-gray-500">Please select a cafe to manage.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header with Professional Gradient */}
      <div className="bg-gradient-to-r from-slate-700 via-slate-800 to-slate-900 sticky top-0 z-10 shadow-md border-b border-slate-600">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-4 w-full sm:w-auto">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(-1)}
                className="flex-shrink-0 h-10 w-10 sm:h-9 sm:w-9 text-white/90 hover:bg-white/10 hover:text-white"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div className="min-w-0 flex-1 sm:flex-none">
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold truncate text-white">Menu Organizer</h1>
                <p className="text-xs sm:text-sm text-white/80 truncate">{selectedCafe.name}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto justify-end sm:justify-start flex-wrap">
              {!showPreview && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={manualResetStock}
                  disabled={resettingStock}
                  className="flex-1 sm:flex-none h-10 sm:h-9 min-h-[44px] sm:min-h-0 text-sm bg-white/10 border-white/20 text-white/90 hover:bg-white/15 hover:text-white"
                  title="Reset stock for all items to daily quantity"
                >
                  {resettingStock ? (
                    <>
                      <Loader2 className="h-4 w-4 sm:mr-2 animate-spin" />
                      <span className="hidden sm:inline">Resetting...</span>
                      <span className="sm:hidden">Resetting...</span>
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4 sm:mr-2" />
                      <span className="hidden sm:inline">Reset Stock</span>
                      <span className="sm:hidden">Reset</span>
                    </>
                  )}
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowPreview(!showPreview)}
                className="flex-1 sm:flex-none h-10 sm:h-9 min-h-[44px] sm:min-h-0 text-sm bg-white/10 border-white/20 text-white/90 hover:bg-white/15 hover:text-white"
              >
                <Eye className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">{showPreview ? 'Edit Mode' : 'Preview'}</span>
                <span className="sm:hidden">{showPreview ? 'Edit' : 'Preview'}</span>
              </Button>
              <Button 
                onClick={handleSaveChanges}
                disabled={saving || !hasUnsavedChanges}
                variant={hasUnsavedChanges ? 'default' : 'outline'}
                size="sm"
                className={`flex-1 sm:flex-none h-10 sm:h-9 min-h-[44px] sm:min-h-0 text-sm font-medium ${
                  hasUnsavedChanges 
                    ? 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-md' 
                    : 'bg-white/10 border-white/20 text-white/90 hover:bg-white/15'
                }`}
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 sm:mr-2 animate-spin" />
                    <span className="hidden sm:inline">Saving...</span>
                    <span className="sm:hidden">Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 sm:mr-2" />
                    <span className="hidden sm:inline">Save Changes</span>
                    <span className="sm:hidden">Save</span>
                    {hasUnsavedChanges && (
                      <Badge variant="destructive" className="ml-2 h-5 w-5 p-0 flex items-center justify-center text-xs">
                        !
                      </Badge>
                    )}
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs for Regular Menu vs Table Menu */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-4 sm:pt-5">
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'regular' | 'table')} className="w-full">
          <TabsList className="grid w-full grid-cols-2 h-12 sm:h-10 bg-gray-100 border border-gray-200 shadow-sm p-1 rounded-lg">
            <TabsTrigger 
              value="regular" 
              className={`flex items-center gap-2 text-sm sm:text-base font-semibold transition-all rounded-md ${
                activeTab === 'regular' 
                  ? 'bg-white text-primary shadow-md border-2 border-primary' 
                  : 'text-gray-600 hover:text-primary hover:bg-white/50'
              }`}
            >
              <UtensilsCrossed className={`h-4 w-4 ${activeTab === 'regular' ? 'text-primary' : 'text-gray-500'}`} />
              <span>Regular Menu</span>
            </TabsTrigger>
            <TabsTrigger 
              value="table" 
              className={`flex items-center gap-2 text-sm sm:text-base font-semibold transition-all rounded-md ${
                activeTab === 'table' 
                  ? 'bg-white text-slate-700 shadow-md border-2 border-slate-700' 
                  : 'text-gray-600 hover:text-slate-700 hover:bg-white/50'
              }`}
            >
              <QrCode className={`h-4 w-4 ${activeTab === 'table' ? 'text-slate-700' : 'text-gray-500'}`} />
              <span>Table Menu</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Search Bar & Filters & Actions */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-5">
        <div className="flex flex-col gap-4 sm:gap-5">
          {/* Search and Quick Actions Row */}
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-gray-400" />
              <Input
                placeholder="Search items..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 sm:pl-12 h-11 sm:h-10 text-base sm:text-sm border-2 border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 shadow-sm"
              />
            </div>
            {!showPreview && (
              <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0 flex-wrap">
                {categories.length > 0 && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleExpandAll}
                      title="Expand all categories"
                      className="flex-1 sm:flex-none h-11 sm:h-9 min-h-[44px] sm:min-h-0 text-sm border-gray-300 hover:border-gray-400 hover:bg-gray-50"
                    >
                      <ChevronsDownUp className="h-4 w-4 sm:mr-1" />
                      <span className="hidden sm:inline">Expand All</span>
                      <span className="sm:hidden">Expand</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleCollapseAll}
                      title="Collapse all categories"
                      className="flex-1 sm:flex-none h-11 sm:h-9 min-h-[44px] sm:min-h-0 text-sm border-gray-300 hover:border-gray-400 hover:bg-gray-50"
                    >
                      <ChevronsUpDown className="h-4 w-4 sm:mr-1" />
                      <span className="hidden sm:inline">Collapse All</span>
                      <span className="sm:hidden">Collapse</span>
                    </Button>
                  </>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCreateCategory}
                  className="flex-1 sm:flex-none h-11 sm:h-9 min-h-[44px] sm:min-h-0 text-sm border-primary/30 hover:border-primary/50 hover:bg-primary/5"
                >
                  <Plus className="h-4 w-4 sm:mr-2" />
                  <span className="hidden sm:inline">New Category</span>
                  <span className="sm:hidden">New</span>
                </Button>
              </div>
            )}
          </div>
          
          {/* Filters Row */}
          {!showPreview && (
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 items-stretch sm:items-center bg-white p-4 rounded-lg border-2 border-gray-200 shadow-sm">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 flex-1 sm:flex-none">
                <Label htmlFor="availability-filter" className="text-sm font-medium whitespace-nowrap pt-2 sm:pt-0 text-gray-700">
                  Availability:
                </Label>
                <Select value={availabilityFilter} onValueChange={(value: 'all' | 'available' | 'unavailable' | 'low_stock' | 'out_of_stock') => setAvailabilityFilter(value)}>
                  <SelectTrigger id="availability-filter" className="w-full sm:w-[160px] h-11 sm:h-10 text-base sm:text-sm border-2 border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Items</SelectItem>
                    <SelectItem value="available">Available</SelectItem>
                    <SelectItem value="unavailable">Unavailable</SelectItem>
                    <SelectItem value="low_stock">Low Stock (≤5)</SelectItem>
                    <SelectItem value="out_of_stock">Out of Stock</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 flex-1 sm:flex-none">
                <Label htmlFor="type-filter" className="text-sm font-medium whitespace-nowrap pt-2 sm:pt-0 text-gray-700">
                  Type:
                </Label>
                <Select value={typeFilter} onValueChange={(value: 'all' | 'veg' | 'non-veg') => setTypeFilter(value)}>
                  <SelectTrigger id="type-filter" className="w-full sm:w-[160px] h-11 sm:h-10 text-base sm:text-sm border-2 border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="veg">Vegetarian</SelectItem>
                    <SelectItem value="non-veg">Non-Vegetarian</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              {(availabilityFilter !== 'all' || typeFilter !== 'all') && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setAvailabilityFilter('all');
                    setTypeFilter('all');
                  }}
                  className="text-sm w-full sm:w-auto h-11 sm:h-9 min-h-[44px] sm:min-h-0 justify-start sm:justify-center text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                >
                  Clear Filters
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Stock Stats Cards */}
      {!showPreview && (
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-5">
            {/* Total Items Card */}
            <Card className="hover:shadow-md transition-shadow border-2 border-gray-200">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs sm:text-sm text-muted-foreground mb-1">Total Items</p>
                    <p className="text-2xl sm:text-3xl lg:text-4xl font-bold">{allMenuItems.length}</p>
                  </div>
                  <Package className="h-7 w-7 sm:h-9 sm:w-9 lg:h-10 lg:w-10 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>

            {/* Low Stock Card */}
            <Card 
              className={`${lowStockItems.length > 0 ? 'border-2 border-orange-400 bg-orange-50/50 cursor-pointer hover:bg-orange-100/50 hover:shadow-md active:scale-[0.98] transition-all' : 'hover:shadow-md transition-shadow border-2 border-gray-200'} ${availabilityFilter === 'low_stock' ? 'ring-2 ring-orange-500 shadow-md' : ''}`}
              onClick={() => {
                if (lowStockItems.length > 0) {
                  setAvailabilityFilter(availabilityFilter === 'low_stock' ? 'all' : 'low_stock');
                }
              }}
            >
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs sm:text-sm text-muted-foreground mb-1">Low Stock (≤5)</p>
                    <p className={`text-2xl sm:text-3xl lg:text-4xl font-bold ${lowStockItems.length > 0 ? 'text-orange-600' : 'text-muted-foreground'}`}>
                      {lowStockItems.length}
                    </p>
                    {lowStockItems.length > 0 && (
                      <p className="text-xs sm:text-sm text-muted-foreground mt-1.5">
                        {availabilityFilter === 'low_stock' ? 'Tap to show all' : 'Tap to filter'}
                      </p>
                    )}
                  </div>
                  <AlertCircle className={`h-7 w-7 sm:h-9 sm:w-9 lg:h-10 lg:w-10 ${lowStockItems.length > 0 ? 'text-orange-600' : 'text-muted-foreground'}`} />
                </div>
              </CardContent>
            </Card>

            {/* Out of Stock Card */}
            <Card 
              className={`${outOfStockItems.length > 0 ? 'border-2 border-red-400 bg-red-50/50 cursor-pointer hover:bg-red-100/50 hover:shadow-md active:scale-[0.98] transition-all' : 'hover:shadow-md transition-shadow border-2 border-gray-200'} ${availabilityFilter === 'out_of_stock' ? 'ring-2 ring-red-500 shadow-md' : ''}`}
              onClick={() => {
                if (outOfStockItems.length > 0) {
                  setAvailabilityFilter(availabilityFilter === 'out_of_stock' ? 'all' : 'out_of_stock');
                }
              }}
            >
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs sm:text-sm text-muted-foreground mb-1">Out of Stock</p>
                    <p className={`text-2xl sm:text-3xl lg:text-4xl font-bold ${outOfStockItems.length > 0 ? 'text-red-600' : 'text-muted-foreground'}`}>
                      {outOfStockItems.length}
                    </p>
                    {outOfStockItems.length > 0 && (
                      <p className="text-xs sm:text-sm text-muted-foreground mt-1.5">
                        {availabilityFilter === 'out_of_stock' ? 'Tap to show all' : 'Tap to filter'}
                      </p>
                    )}
                  </div>
                  <TrendingUp className={`h-7 w-7 sm:h-9 sm:w-9 lg:h-10 lg:w-10 ${outOfStockItems.length > 0 ? 'text-red-600' : 'text-muted-foreground'}`} />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Bulk Stock Management */}
      {!showPreview && (
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-5">
          <Card className="shadow-sm border-2 border-gray-200">
            <CardHeader className="pb-4 border-b border-gray-200">
              <CardTitle className="text-lg sm:text-xl">Bulk Stock Management</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 sm:space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
                  {/* Filter Type Selector */}
                  <div className="space-y-2">
                    <Label>Filter By</Label>
                    <Select
                      value={bulkFilterType}
                      onValueChange={(value: 'all' | 'category' | 'veg' | 'non-veg') => {
                        setBulkFilterType(value);
                        if (value !== 'category') {
                          setBulkFilterCategory('all');
                        }
                      }}
                    >
                      <SelectTrigger className="border-2 border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Items</SelectItem>
                        <SelectItem value="category">By Category</SelectItem>
                        <SelectItem value="veg">🥬 All Vegetarian</SelectItem>
                        <SelectItem value="non-veg">🍗 All Non-Vegetarian</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Category Selector (only shown when filter type is 'category') */}
                  {bulkFilterType === 'category' && (
                    <div className="space-y-2">
                      <Label>Category</Label>
                      <Select
                        value={bulkFilterCategory}
                        onValueChange={setBulkFilterCategory}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Categories</SelectItem>
                          {Array.from(new Set(categories.map(cat => cat.name))).sort().map(cat => (
                            <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="space-y-2">
                    <Label className="text-sm">Actions</Label>
                    <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                      <Button
                        variant="outline"
                        onClick={() => handleBulkActionClick('out-of-stock')}
                        disabled={getBulkFilteredItems.length === 0}
                        className="flex-1 h-11 sm:h-10 min-h-[44px] sm:min-h-0 text-sm border-2 border-gray-300 hover:border-gray-400 hover:bg-gray-50"
                      >
                        Mark Out of Stock
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => handleBulkActionClick('in-stock')}
                        disabled={getBulkFilteredItems.length === 0}
                        className="flex-1 h-11 sm:h-10 min-h-[44px] sm:min-h-0 text-sm border-2 border-gray-300 hover:border-gray-400 hover:bg-gray-50"
                      >
                        Mark In Stock
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Items Count Preview */}
                <div className="text-sm text-muted-foreground bg-muted p-3 rounded-md text-center md:text-left border-2 border-gray-200">
                  <strong>{getBulkFilteredItems.length}</strong> item(s) will be affected
                  {bulkFilterType === 'category' && bulkFilterCategory !== 'all' && (
                    <span> in <strong>{bulkFilterCategory}</strong> category</span>
                  )}
                  {bulkFilterType === 'veg' && (
                    <span> (all vegetarian items)</span>
                  )}
                  {bulkFilterType === 'non-veg' && (
                    <span> (all non-vegetarian items)</span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Menu Content */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 pb-8 sm:pb-10">
        {filteredCategories.length === 0 ? (
          <Card className="border-2 border-gray-200">
            <CardContent className="p-8 text-center">
              <p className="text-gray-500">No menu items found.</p>
              <Button className="mt-4" onClick={() => {}}>
                <Plus className="h-4 w-4 mr-2" />
                Add First Item
              </Button>
            </CardContent>
          </Card>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={filteredCategories.map(cat => `category-${cat.name}`)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-4">
                {filteredCategories.map((category, categoryIndex) => (
                  <SortableCategory
                    key={category.name}
                    category={category}
                    categoryIndex={categoryIndex}
                    editingCategory={editingCategory}
                    editCategoryName={editCategoryName}
                    setEditCategoryName={setEditCategoryName}
                    savingCategory={savingCategory}
                    collapsedCategories={collapsedCategories}
                    showPreview={showPreview}
                    editingCategoryOrder={editingCategoryOrder}
                    onEditCategoryOrder={setEditingCategoryOrder}
                    onCategoryOrderChange={handleCategoryOrderChange}
                    onEditCategory={handleEditCategory}
                    onSaveCategory={handleSaveCategory}
                    onCancelEditCategory={() => {
                      setEditingCategory(null);
                      setEditCategoryName('');
                    }}
                    onDeleteCategory={handleDeleteCategory}
                    onToggleCategoryCollapse={handleToggleCategoryCollapse}
                    onToggleAvailability={handleToggleAvailability}
                    onEditItem={handleEditItem}
                    onDeleteItem={setDeletingItem}
                    onDuplicateItem={handleDuplicateItem}
                    onAddItem={handleAddItem}
                    onItemOrderChange={handleItemOrderChange}
                    editingItemOrder={editingItemOrder}
                    onEditItemOrder={setEditingItemOrder}
                    updatingItems={updatingItems}
                    duplicatingItem={duplicatingItem}
                    totalCategories={filteredCategories.length}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>

      {/* Edit Item Dialog */}
      <Dialog open={!!editingItem} onOpenChange={(open) => !open && setEditingItem(null)}>
        <DialogContent className="max-w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg sm:text-xl">Edit Menu Item</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 sm:space-y-5 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name" className="text-sm font-medium">Item Name</Label>
              <Input
                id="edit-name"
                value={editFormData.name}
                onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                placeholder="Enter item name"
                className="h-11 sm:h-10 text-base sm:text-sm border-2 border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            {activeTab === 'regular' ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="edit-price" className="text-sm font-medium">Regular Price (₹)</Label>
                  <Input
                    id="edit-price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={editFormData.price}
                    onChange={(e) => setEditFormData({ ...editFormData, price: e.target.value })}
                    placeholder="Enter regular price"
                    className="h-11 sm:h-10 text-base sm:text-sm border-2 border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>

              </>
            ) : (
              <>
                <div className="space-y-2">
                  <Label htmlFor="edit-regular-price" className="text-sm font-medium">Regular Price (₹) - Reference</Label>
                  <Input
                    id="edit-regular-price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={editingItem?.price?.toString() || editFormData.price || '0'}
                    disabled
                    className="h-11 sm:h-10 text-base sm:text-sm bg-gray-50"
                  />
                  <p className="text-xs sm:text-sm text-gray-500">
                    Regular price (shown for reference). Edit in Regular Menu tab to change.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-table-price" className="text-sm font-medium">Table Order Price (₹) - Optional</Label>
                  <Input
                    id="edit-table-price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={editFormData.table_order_price}
                    onChange={(e) => setEditFormData({ ...editFormData, table_order_price: e.target.value })}
                    placeholder="Leave empty to use regular price"
                    className="h-11 sm:h-10 text-base sm:text-sm border-2 border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                  <p className="text-xs sm:text-sm text-gray-500">
                    Set a different price for table orders. If empty, regular price ({editingItem?.price || editFormData.price || '0'}) will be used.
                  </p>
                </div>
              </>
            )}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Availability</Label>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={activeTab === 'regular' ? editFormData.available_for_normal_order : editFormData.available_for_table_order}
                    onCheckedChange={(checked) => {
                      if (activeTab === 'regular') {
                        setEditFormData({ ...editFormData, available_for_normal_order: checked });
                      } else {
                        setEditFormData({ ...editFormData, available_for_table_order: checked });
                      }
                    }}
                  />
                  <Label className="text-sm">
                    {activeTab === 'regular' ? 'Available for Regular Orders' : 'Available for Table Orders'}
                  </Label>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-description" className="text-sm font-medium">Description (Optional)</Label>
              <Textarea
                id="edit-description"
                value={editFormData.description}
                onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                placeholder="Enter item description"
                rows={3}
                className="text-base sm:text-sm resize-none border-2 border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-vegetarian" className="text-sm font-medium">Type</Label>
              <Select
                value={editFormData.is_vegetarian ? 'veg' : 'non-veg'}
                onValueChange={(value) => setEditFormData({ ...editFormData, is_vegetarian: value === 'veg' })}
              >
                <SelectTrigger id="edit-vegetarian" className="h-11 sm:h-10 text-base sm:text-sm border-2 border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="veg">Vegetarian</SelectItem>
                  <SelectItem value="non-veg">Non-Vegetarian</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-daily-stock" className="text-sm font-medium">Daily Stock Quantity (Optional)</Label>
              <Input
                id="edit-daily-stock"
                type="number"
                min="0"
                value={editFormData.daily_stock_quantity}
                onChange={(e) => setEditFormData({ ...editFormData, daily_stock_quantity: e.target.value })}
                placeholder="Leave empty for unlimited"
                className="h-11 sm:h-10 text-base sm:text-sm border-2 border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
              <p className="text-xs sm:text-sm text-gray-500">
                Set daily stock quantity to enable stock tracking. Leave empty for unlimited stock.
              </p>
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setEditingItem(null);
                setEditFormData({ name: '', price: '', swj_price: '', swj_name: '', swj_description: '', description: '', is_vegetarian: true, daily_stock_quantity: '', table_order_price: '', available_for_normal_order: true, available_for_table_order: false, available_for_swj: true });
              }}
              disabled={savingEdit}
              className="w-full sm:w-auto h-11 sm:h-10 min-h-[44px] sm:min-h-0"
            >
              Cancel
            </Button>
            <Button onClick={handleSaveEdit} disabled={savingEdit} className="w-full sm:w-auto h-11 sm:h-10 min-h-[44px] sm:min-h-0">
              {savingEdit ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add New Item Dialog */}
      <Dialog open={!!addingItem} onOpenChange={(open) => !open && setAddingItem(null)}>
        <DialogContent className="max-w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg sm:text-xl">Add New Item to {addingItem}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 sm:space-y-5 py-4">
            <div className="space-y-2">
              <Label htmlFor="new-name" className="text-sm font-medium">Item Name *</Label>
              <Input
                id="new-name"
                value={newItemData.name}
                onChange={(e) => setNewItemData({ ...newItemData, name: e.target.value })}
                placeholder="Enter item name"
                className="h-11 sm:h-10 text-base sm:text-sm border-2 border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            {activeTab === 'regular' ? (
              <div className="space-y-2">
                <Label htmlFor="new-price" className="text-sm font-medium">Regular Price (₹) *</Label>
                <Input
                  id="new-price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={newItemData.price}
                  onChange={(e) => setNewItemData({ ...newItemData, price: e.target.value })}
                  placeholder="Enter regular price"
                  className="h-11 sm:h-10 text-base sm:text-sm border-2 border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <Label htmlFor="new-regular-price" className="text-sm font-medium">Regular Price (₹) *</Label>
                  <Input
                    id="new-regular-price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={newItemData.price}
                    onChange={(e) => setNewItemData({ ...newItemData, price: e.target.value })}
                    placeholder="Enter regular price"
                    className="h-11 sm:h-10 text-base sm:text-sm border-2 border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                  <p className="text-xs sm:text-sm text-gray-500">
                    Regular price for normal customer orders.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-table-price" className="text-sm font-medium">Table Order Price (₹) - Optional</Label>
                  <Input
                    id="new-table-price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={newItemData.table_order_price}
                    onChange={(e) => setNewItemData({ ...newItemData, table_order_price: e.target.value })}
                    placeholder="Leave empty to use regular price"
                    className="h-11 sm:h-10 text-base sm:text-sm border-2 border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                  <p className="text-xs sm:text-sm text-gray-500">
                    Set a different price for table orders. If empty, regular price will be used.
                  </p>
                </div>
              </>
            )}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Availability</Label>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={activeTab === 'regular' ? newItemData.available_for_normal_order : newItemData.available_for_table_order}
                    onCheckedChange={(checked) => {
                      if (activeTab === 'regular') {
                        setNewItemData({ ...newItemData, available_for_normal_order: checked });
                      } else {
                        setNewItemData({ ...newItemData, available_for_table_order: checked });
                      }
                    }}
                  />
                  <Label className="text-sm">
                    {activeTab === 'regular' ? 'Available for Regular Orders' : 'Available for Table Orders'}
                  </Label>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-description" className="text-sm font-medium">Description (Optional)</Label>
              <Textarea
                id="new-description"
                value={newItemData.description}
                onChange={(e) => setNewItemData({ ...newItemData, description: e.target.value })}
                placeholder="Enter item description"
                rows={3}
                className="text-base sm:text-sm resize-none border-2 border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-vegetarian" className="text-sm font-medium">Type</Label>
              <Select
                value={newItemData.is_vegetarian ? 'veg' : 'non-veg'}
                onValueChange={(value) => setNewItemData({ ...newItemData, is_vegetarian: value === 'veg' })}
              >
                <SelectTrigger id="new-vegetarian" className="h-11 sm:h-10 text-base sm:text-sm border-2 border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="veg">Vegetarian</SelectItem>
                  <SelectItem value="non-veg">Non-Vegetarian</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-daily-stock" className="text-sm font-medium">Daily Stock Quantity (Optional)</Label>
              <Input
                id="new-daily-stock"
                type="number"
                min="0"
                value={newItemData.daily_stock_quantity}
                onChange={(e) => setNewItemData({ ...newItemData, daily_stock_quantity: e.target.value })}
                placeholder="Leave empty for unlimited"
                className="h-11 sm:h-10 text-base sm:text-sm border-2 border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
              <p className="text-xs sm:text-sm text-gray-500">
                Set daily stock quantity to enable stock tracking. Leave empty for unlimited stock.
              </p>
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setAddingItem(null);
                setNewItemData({ name: '', price: '', description: '', is_vegetarian: true, daily_stock_quantity: '' });
              }}
              disabled={savingNewItem}
              className="w-full sm:w-auto h-11 sm:h-10 min-h-[44px] sm:min-h-0"
            >
              Cancel
            </Button>
            <Button onClick={handleSaveNewItem} disabled={savingNewItem} className="w-full sm:w-auto h-11 sm:h-10 min-h-[44px] sm:min-h-0">
              {savingNewItem ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Adding...
                </>
              ) : (
                'Add Item'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create New Category Dialog */}
      <Dialog open={creatingCategory} onOpenChange={(open) => !open && setCreatingCategory(false)}>
        <DialogContent className="max-w-[95vw] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg sm:text-xl">Create New Category</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 sm:space-y-5 py-4">
            <div className="space-y-2">
              <Label htmlFor="new-category-name" className="text-sm font-medium">Category Name *</Label>
              <Input
                id="new-category-name"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="Enter category name (e.g., Desserts, Beverages)"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSaveNewCategory();
                  } else if (e.key === 'Escape') {
                    setCreatingCategory(false);
                    setNewCategoryName('');
                  }
                }}
                autoFocus
                disabled={savingNewCategory}
                className="h-11 sm:h-10 text-base sm:text-sm border-2 border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
              <p className="text-xs sm:text-sm text-gray-500">
                This will create an empty category. You can add items to it afterwards.
              </p>
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setCreatingCategory(false);
                setNewCategoryName('');
              }}
              disabled={savingNewCategory}
              className="w-full sm:w-auto h-11 sm:h-10 min-h-[44px] sm:min-h-0"
            >
              Cancel
            </Button>
            <Button onClick={handleSaveNewCategory} disabled={savingNewCategory || !newCategoryName.trim()} className="w-full sm:w-auto h-11 sm:h-10 min-h-[44px] sm:min-h-0">
              {savingNewCategory ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                'Create Category'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Category Confirmation Dialog */}
      <AlertDialog open={!!deletingCategory} onOpenChange={(open) => !open && setDeletingCategory(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {deletingCategoryItems.length > 0 
                ? `Delete Category "${deletingCategory}"?` 
                : `Delete Empty Category "${deletingCategory}"?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deletingCategoryItems.length > 0 ? (
                <div className="space-y-4">
                  <p>
                    This category contains <strong>{deletingCategoryItems.length}</strong> item(s). 
                    What would you like to do?
                  </p>
                  <div className="space-y-2">
                    <Label htmlFor="move-to-category">Move items to another category:</Label>
                    <Select
                      value={moveToCategory}
                      onValueChange={setMoveToCategory}
                    >
                      <SelectTrigger id="move-to-category" className="border-2 border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20">
                        <SelectValue placeholder="Select a category (or leave empty to delete items)" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories
                          .filter(cat => cat.name !== deletingCategory)
                          .map(cat => (
                            <SelectItem key={cat.name} value={cat.name}>
                              {cat.name} ({cat.items.length} items)
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-gray-500">
                      Or leave empty to delete all items along with the category.
                    </p>
                  </div>
                </div>
              ) : (
                <p>This category is empty. It will be removed from your menu.</p>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel 
              disabled={deletingCategoryState}
              onClick={() => {
                setDeletingCategory(null);
                setDeletingCategoryItems([]);
                setMoveToCategory('');
              }}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDeleteCategory}
              disabled={deletingCategoryState}
              className="bg-red-600 hover:bg-red-700"
            >
              {deletingCategoryState ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                deletingCategoryItems.length > 0 && moveToCategory
                  ? 'Move & Delete'
                  : deletingCategoryItems.length > 0
                  ? 'Delete All'
                  : 'Delete'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Item Confirmation Dialog */}
      <AlertDialog open={!!deletingItem} onOpenChange={(open) => !open && setDeletingItem(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Menu Item?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deletingItem?.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteItem}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Stock Update Confirmation Dialog */}
      <Dialog open={showBulkConfirmDialog} onOpenChange={setShowBulkConfirmDialog}>
        <DialogContent className="max-w-[95vw] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg sm:text-xl">Confirm Bulk Stock Update</DialogTitle>
            <DialogDescription className="text-sm sm:text-base">
              {pendingBulkAction === 'out-of-stock' 
                ? 'Are you sure you want to mark these items as out of stock?'
                : 'Are you sure you want to mark these items as in stock?'}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="bg-muted p-4 sm:p-5 rounded-md space-y-2 sm:space-y-3">
              <p className="font-semibold text-sm sm:text-base">This will affect <strong className="text-primary">{getBulkFilteredItems.length}</strong> item(s):</p>
              <div className="text-sm sm:text-base text-muted-foreground">
                {bulkFilterType === 'all' && (
                  <p>• All menu items</p>
                )}
                {bulkFilterType === 'category' && bulkFilterCategory !== 'all' && (
                  <p>• All items in <strong>{bulkFilterCategory}</strong> category</p>
                )}
                {bulkFilterType === 'veg' && (
                  <p>• All vegetarian items</p>
                )}
                {bulkFilterType === 'non-veg' && (
                  <p>• All non-vegetarian items</p>
                )}
              </div>
              <div className="pt-2 border-t">
                <p className="text-sm sm:text-base">
                  <strong>Action:</strong> Mark as {pendingBulkAction === 'out-of-stock' ? 'Out of Stock' : 'In Stock'}
                </p>
              </div>
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setShowBulkConfirmDialog(false);
                setPendingBulkAction(null);
              }}
              className="w-full sm:w-auto h-11 sm:h-10 min-h-[44px] sm:min-h-0"
            >
              Cancel
            </Button>
            <Button
              onClick={executeBulkStockUpdate}
              variant={pendingBulkAction === 'out-of-stock' ? 'destructive' : 'default'}
              className="w-full sm:w-auto h-11 sm:h-10 min-h-[44px] sm:min-h-0"
            >
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MenuOrganizer;

