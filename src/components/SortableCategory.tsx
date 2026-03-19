import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Pencil, Trash2, Save, XCircle, ChevronDown, ChevronUp, Plus, Loader2 } from 'lucide-react';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { SortableMenuItem } from './SortableMenuItem';
import { DroppableCategory } from './DroppableCategory';
import { useState, useEffect } from 'react';

interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  is_available: boolean;
  is_vegetarian: boolean;
  image_url: string | null;
  display_order: number;
  available_for_swj?: boolean;
}

interface Category {
  name: string;
  items: MenuItem[];
  order?: number;
}

interface SortableCategoryProps {
  category: Category;
  categoryIndex: number;
  editingCategory: string | null;
  editCategoryName: string;
  setEditCategoryName: (name: string) => void;
  savingCategory: boolean;
  collapsedCategories: Set<string>;
  showPreview: boolean;
  editingCategoryOrder: string | null;
  onEditCategoryOrder: (name: string) => void;
  onCategoryOrderChange: (name: string, order: number) => void;
  onEditCategory: (name: string) => void;
  onSaveCategory: () => void;
  onCancelEditCategory: () => void;
  onDeleteCategory: (name: string) => void;
  onToggleCategoryCollapse: (name: string) => void;
  onToggleAvailability: (itemId: string, currentStatus: boolean) => void;
  onToggleSWJAvailability?: (itemId: string, currentStatus: boolean) => void;
  onEditItem: (item: MenuItem) => void;
  onDeleteItem: (item: MenuItem) => void;
  onDuplicateItem: (item: MenuItem) => void;
  onAddItem: (categoryName: string) => void;
  onItemOrderChange: (itemId: string, order: number, categoryName: string) => void;
  editingItemOrder: string | null;
  onEditItemOrder: (itemId: string) => void;
  updatingItems: Set<string>;
  duplicatingItem: string | null;
  totalCategories: number;
}

export function SortableCategory({
  category,
  categoryIndex,
  editingCategory,
  editCategoryName,
  setEditCategoryName,
  savingCategory,
  collapsedCategories,
  showPreview,
  editingCategoryOrder,
  onEditCategoryOrder,
  onCategoryOrderChange,
  onEditCategory,
  onSaveCategory,
  onCancelEditCategory,
  onDeleteCategory,
  onToggleCategoryCollapse,
  onToggleAvailability,
  onToggleSWJAvailability,
  onEditItem,
  onDeleteItem,
  onDuplicateItem,
  onAddItem,
  onItemOrderChange,
  editingItemOrder,
  onEditItemOrder,
  updatingItems,
  duplicatingItem,
  totalCategories,
}: SortableCategoryProps) {
  const [categoryOrderValue, setCategoryOrderValue] = useState(String(categoryIndex + 1));

  useEffect(() => {
    setCategoryOrderValue(String(categoryIndex + 1));
  }, [categoryIndex]);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: `category-${category.name}` });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition: isDragging ? transition : undefined, // Only animate when dragging
    opacity: isDragging ? 0.6 : 1,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <DroppableCategory id={category.name}>
        <Card className={`${isDragging ? 'ring-2 ring-blue-400 shadow-lg' : 'hover:shadow-md'} transition-all border-2 border-gray-200`}>
          <CardHeader className="p-4 sm:p-6 border-b border-gray-200">
            <CardTitle className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-0">
              <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0 w-full sm:w-auto">
                {/* Category Number */}
                {!showPreview && (
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {editingCategoryOrder === category.name ? (
                      <Input
                        type="number"
                        min="1"
                        max={totalCategories}
                        value={categoryOrderValue}
                        onChange={(e) => setCategoryOrderValue(e.target.value)}
                        onBlur={() => {
                          const num = parseInt(categoryOrderValue);
                          if (!isNaN(num)) {
                            onCategoryOrderChange(category.name, num);
                          } else {
                            setCategoryOrderValue(String(categoryIndex + 1));
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            const num = parseInt(categoryOrderValue);
                            if (!isNaN(num)) {
                              onCategoryOrderChange(category.name, num);
                            }
                          } else if (e.key === 'Escape') {
                            setCategoryOrderValue(String(categoryIndex + 1));
                            onEditCategoryOrder('');
                          }
                        }}
                        className="w-14 h-10 sm:w-12 sm:h-8 text-center text-base sm:text-sm font-semibold"
                        autoFocus
                        onClick={(e) => e.stopPropagation()}
                      />
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-10 w-10 sm:h-8 sm:w-8 p-0 font-semibold text-gray-600 hover:text-gray-900 min-h-[44px] sm:min-h-0 text-base sm:text-sm"
                        onClick={() => onEditCategoryOrder(category.name)}
                        title="Click to edit order"
                      >
                        {categoryIndex + 1}
                      </Button>
                    )}
                  </div>
                )}
                
                {/* Drag Handle */}
                {!showPreview && (
                  <div
                    {...attributes}
                    {...listeners}
                    className="flex-shrink-0 text-gray-400 cursor-move hover:text-gray-600 touch-none p-1"
                  >
                    <GripVertical className="h-6 w-6 sm:h-5 sm:w-5" />
                  </div>
                )}
                
                {editingCategory === category.name ? (
                  <Input
                    value={editCategoryName}
                    onChange={(e) => setEditCategoryName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        onSaveCategory();
                      } else if (e.key === 'Escape') {
                        onCancelEditCategory();
                      }
                    }}
                    className="max-w-xs w-full sm:w-auto h-10 sm:h-9 text-base sm:text-sm"
                    autoFocus
                    disabled={savingCategory}
                  />
                ) : (
                  <span className="truncate text-lg sm:text-xl font-semibold">{category.name}</span>
                )}
                {!showPreview && (
                  <>
                    {editingCategory === category.name ? (
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={onSaveCategory}
                          disabled={savingCategory}
                          className="h-10 w-10 sm:h-8 sm:w-8 p-0 min-h-[44px] sm:min-h-0"
                        >
                          {savingCategory ? (
                            <Loader2 className="h-5 w-5 sm:h-4 sm:w-4 animate-spin" />
                          ) : (
                            <Save className="h-5 w-5 sm:h-4 sm:w-4" />
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={onCancelEditCategory}
                          disabled={savingCategory}
                          className="h-10 w-10 sm:h-8 sm:w-8 p-0 min-h-[44px] sm:min-h-0"
                        >
                          <XCircle className="h-5 w-5 sm:h-4 sm:w-4" />
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => onEditCategory(category.name)}
                          className="h-10 w-10 sm:h-8 sm:w-8 p-0 min-h-[44px] sm:min-h-0"
                          title="Edit category name"
                        >
                          <Pencil className="h-5 w-5 sm:h-4 sm:w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => onDeleteCategory(category.name)}
                          className="h-10 w-10 sm:h-8 sm:w-8 p-0 min-h-[44px] sm:min-h-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                          title="Delete category"
                        >
                          <Trash2 className="h-5 w-5 sm:h-4 sm:w-4" />
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </div>
              <div className="flex items-center gap-3 flex-shrink-0 w-full sm:w-auto justify-end sm:justify-start">
                <Badge variant="secondary" className="text-sm sm:text-xs px-2.5 py-1">
                  {category.items.length} {category.items.length === 1 ? 'item' : 'items'}
                </Badge>
                {!showPreview && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onToggleCategoryCollapse(category.name)}
                    className="h-10 w-10 sm:h-8 sm:w-8 p-0 min-h-[44px] sm:min-h-0"
                    title={collapsedCategories.has(category.name) ? 'Expand category' : 'Collapse category'}
                  >
                    {collapsedCategories.has(category.name) ? (
                      <ChevronDown className="h-5 w-5 sm:h-4 sm:w-4" />
                    ) : (
                      <ChevronUp className="h-5 w-5 sm:h-4 sm:w-4" />
                    )}
                  </Button>
                )}
              </div>
            </CardTitle>
          </CardHeader>
          {!collapsedCategories.has(category.name) && (
            <CardContent className="p-4 sm:p-6">
              <SortableContext
                items={category.items.map(item => item.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-3 sm:space-y-2">
                  {category.items.map((item, itemIndex) => (
                    <SortableMenuItem
                      key={item.id}
                      item={item}
                      itemIndex={itemIndex}
                      totalItems={category.items.length}
                      editingItemOrder={editingItemOrder}
                      onEditItemOrder={onEditItemOrder}
                      onItemOrderChange={onItemOrderChange}
                      categoryName={category.name}
                      onToggleAvailability={onToggleAvailability}
                      onToggleSWJAvailability={onToggleSWJAvailability}
                      onEdit={onEditItem}
                      onDelete={onDeleteItem}
                      onDuplicate={onDuplicateItem}
                      isUpdating={updatingItems.has(item.id)}
                      isDuplicating={duplicatingItem === item.id}
                    />
                  ))}
                </div>
              </SortableContext>
              
              {/* Add Item Button */}
              {!showPreview && (
                <div className="mt-5 sm:mt-4 pt-4 sm:pt-5 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onAddItem(category.name)}
                    className="w-full h-11 sm:h-10 min-h-[44px] sm:min-h-0 text-sm"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Item to {category.name}
                  </Button>
                </div>
              )}
            </CardContent>
          )}
        </Card>
      </DroppableCategory>
    </div>
  );
}

