import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, CheckCircle2, XCircle, Trash2, Copy, Loader2, Pencil, AlertCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';

interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  is_available: boolean;
  is_vegetarian: boolean;
  image_url: string | null;
  daily_stock_quantity?: number | null;
  current_stock_quantity?: number | null;
  out_of_stock?: boolean;
  available_for_swj?: boolean;
}

interface SortableMenuItemProps {
  item: MenuItem;
  itemIndex: number;
  totalItems: number;
  editingItemOrder: string | null;
  onEditItemOrder: (itemId: string) => void;
  onItemOrderChange: (itemId: string, order: number, categoryName: string) => void;
  categoryName: string;
  onToggleAvailability: (itemId: string, currentStatus: boolean) => void;
  onToggleSWJAvailability?: (itemId: string, currentStatus: boolean) => void;
  onEdit?: (item: MenuItem) => void;
  onDelete?: (item: MenuItem) => void;
  onDuplicate?: (item: MenuItem) => void;
  isUpdating: boolean;
  isDuplicating?: boolean;
}

import { useState, useEffect } from 'react';

export function SortableMenuItem({ 
  item,
  itemIndex,
  totalItems,
  editingItemOrder,
  onEditItemOrder,
  onItemOrderChange,
  categoryName,
  onToggleAvailability,
  onToggleSWJAvailability,
  onEdit,
  onDelete,
  onDuplicate,
  isUpdating,
  isDuplicating = false,
}: SortableMenuItemProps) {
  const [itemOrderValue, setItemOrderValue] = useState(String(itemIndex + 1));

  useEffect(() => {
    setItemOrderValue(String(itemIndex + 1));
  }, [itemIndex]);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition: isDragging ? transition : undefined, // Only animate when dragging
    opacity: isDragging ? 0.6 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 p-3 sm:p-4 border rounded-lg transition-all ${
        isDragging 
          ? 'bg-blue-50 border-blue-300 shadow-lg scale-[1.02]' 
          : 'hover:bg-gray-50 hover:shadow-sm active:scale-[0.99]'
      }`}
    >
      {/* Top Row: Item Number + Drag Handle + Item Info + Price (Mobile) */}
      <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
        {/* Item Number */}
        {editingItemOrder === item.id ? (
          <Input
            type="number"
            min="1"
            max={totalItems}
            value={itemOrderValue}
            onChange={(e) => setItemOrderValue(e.target.value)}
            onBlur={() => {
              const num = parseInt(itemOrderValue);
              if (!isNaN(num)) {
                onItemOrderChange(item.id, num, categoryName);
              } else {
                setItemOrderValue(String(itemIndex + 1));
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const num = parseInt(itemOrderValue);
                if (!isNaN(num)) {
                  onItemOrderChange(item.id, num, categoryName);
                }
              } else if (e.key === 'Escape') {
                setItemOrderValue(String(itemIndex + 1));
                onEditItemOrder('');
              }
            }}
            className="w-10 h-8 text-center text-xs font-semibold"
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 font-semibold text-gray-600 hover:text-gray-900 text-xs"
            onClick={() => onEditItemOrder(item.id)}
            title="Click to edit order"
          >
            {itemIndex + 1}
          </Button>
        )}
        
        {/* Drag Handle */}
        <div
          {...attributes}
          {...listeners}
          className="flex-shrink-0 text-gray-400 cursor-move hover:text-gray-600 touch-none"
        >
          <GripVertical className="h-5 w-5" />
        </div>

        {/* Item Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-sm sm:text-base truncate">{item.name}</span>
            {item.is_vegetarian ? (
              <Badge variant="outline" className="bg-green-50 text-green-700 text-xs flex-shrink-0">
                Veg
              </Badge>
            ) : (
              <Badge variant="outline" className="bg-red-50 text-red-700 text-xs flex-shrink-0">
                Non-Veg
              </Badge>
            )}
            {!item.is_available && (
              <Badge variant="destructive" className="text-xs flex-shrink-0">Unavailable</Badge>
            )}
          </div>
          {item.description && (
            <p className="text-xs sm:text-sm text-gray-500 mt-1 line-clamp-1">{item.description}</p>
          )}
          {/* Stock Information */}
          {item.daily_stock_quantity !== null && item.daily_stock_quantity !== undefined && (
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <div className="flex items-center gap-1 text-xs">
                <span className="text-gray-500">Daily:</span>
                <span className="font-medium">{item.daily_stock_quantity}</span>
              </div>
              {item.current_stock_quantity !== null && item.current_stock_quantity !== undefined && (
                <div className={`flex items-center gap-1 text-xs ${
                  item.current_stock_quantity <= 0 
                    ? 'text-red-600 font-semibold' 
                    : item.current_stock_quantity <= 5 
                    ? 'text-orange-600' 
                    : 'text-green-600'
                }`}>
                  <span>Current:</span>
                  <span className="font-bold flex items-center gap-1">
                    {item.current_stock_quantity}
                    {item.current_stock_quantity <= 5 && item.current_stock_quantity > 0 && (
                      <AlertCircle className="h-3 w-3 text-orange-600" title="Low stock" />
                    )}
                    {item.current_stock_quantity < -10 && (
                      <Badge variant="destructive" className="ml-1 text-xs px-1 py-0 h-4">
                        Critical
                      </Badge>
                    )}
                    {item.current_stock_quantity < 0 && item.current_stock_quantity >= -10 && (
                      <Badge variant="outline" className="ml-1 text-xs px-1 py-0 h-4 border-orange-500 text-orange-700">
                        Oversold
                      </Badge>
                    )}
                    {item.current_stock_quantity <= 5 && item.current_stock_quantity > 0 && (
                      <Badge variant="outline" className="ml-1 text-xs px-1 py-0 h-4 border-orange-500 text-orange-700">
                        Low
                      </Badge>
                    )}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Price - Mobile */}
        <span className="font-semibold text-sm sm:text-base sm:hidden">₹{item.price}</span>
      </div>

      {/* Bottom Row: Actions (Mobile) / Right Side (Desktop) */}
      <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-4 flex-shrink-0">
        {/* Price - Desktop */}
        <span className="font-semibold min-w-[60px] text-right hidden sm:inline text-sm sm:text-base">₹{item.price}</span>
        
        {/* Availability Toggles */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Regular Availability */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {item.is_available ? (
              <CheckCircle2 className="h-4 w-4 text-green-600 hidden sm:block" />
            ) : (
              <XCircle className="h-4 w-4 text-red-600 hidden sm:block" />
            )}
            <div className="flex flex-col items-center">
              <Switch
                checked={item.is_available}
                onCheckedChange={() => onToggleAvailability(item.id, item.is_available)}
                disabled={isUpdating}
                className="data-[state=checked]:bg-green-600 scale-110 sm:scale-100"
              />
              <span className="text-[9px] sm:text-[10px] text-gray-500 mt-0.5 hidden sm:block">Regular</span>
            </div>
          </div>
          
          {/* SWJ Availability */}
          {onToggleSWJAvailability && (
            <div className="flex items-center gap-1.5 sm:gap-2">
              {(item.available_for_swj ?? true) ? (
                <CheckCircle2 className="h-4 w-4 text-blue-600 hidden sm:block" />
              ) : (
                <XCircle className="h-4 w-4 text-gray-400 hidden sm:block" />
              )}
              <div className="flex flex-col items-center">
                <Switch
                  checked={item.available_for_swj ?? true}
                  onCheckedChange={() => onToggleSWJAvailability(item.id, item.available_for_swj ?? true)}
                  disabled={isUpdating}
                  className="data-[state=checked]:bg-blue-600 scale-110 sm:scale-100"
                />
                <span className="text-[9px] sm:text-[10px] text-gray-500 mt-0.5 hidden sm:block">SWJ</span>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 sm:gap-3">
          {onDuplicate && (
            <Button 
              variant="ghost" 
              size="sm"
              className="h-10 w-10 sm:h-9 sm:w-auto sm:px-3 p-0 min-h-[44px] sm:min-h-0"
              onClick={() => onDuplicate(item)}
              disabled={isDuplicating}
              title="Duplicate item"
            >
              {isDuplicating ? (
                <Loader2 className="h-5 w-5 sm:h-4 sm:w-4 animate-spin" />
              ) : (
                <>
                  <Copy className="h-5 w-5 sm:h-4 sm:w-4 sm:mr-1.5" />
                  <span className="hidden sm:inline text-sm">Duplicate</span>
                </>
              )}
            </Button>
          )}
          {onEdit && (
            <Button 
              variant="ghost" 
              size="sm"
              className="h-10 w-10 sm:h-9 sm:w-auto sm:px-3 p-0 min-h-[44px] sm:min-h-0"
              onClick={() => onEdit(item)}
              title="Edit item"
            >
              <Pencil className="h-5 w-5 sm:h-4 sm:w-4 sm:mr-1.5" />
              <span className="hidden sm:inline text-sm">Edit</span>
            </Button>
          )}
          {onDelete && (
            <Button 
              variant="ghost" 
              size="sm"
              className="h-10 w-10 sm:h-9 sm:w-auto sm:px-3 p-0 min-h-[44px] sm:min-h-0 text-red-600 hover:text-red-700 hover:bg-red-50"
              onClick={() => onDelete(item)}
              title="Delete item"
            >
              <Trash2 className="h-5 w-5 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline sm:ml-1.5 text-sm">Delete</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

