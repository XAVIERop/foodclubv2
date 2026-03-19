import React, { useState } from 'react';
import { ArrowRight, X, ChevronLeft, ChevronRight, Receipt, CheckCircle, ChefHat, Truck, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface ActiveOrder {
  id: string;
  status: string;
  estimatedTime: number; // in minutes
  cafeName: string;
  orderNumber: string;
  created_at: string;
}

interface ActiveOrderStatusBarProps {
  activeOrders: ActiveOrder[];
  onClose?: () => void;
}

const ActiveOrderStatusBar: React.FC<ActiveOrderStatusBarProps> = ({ 
  activeOrders, 
  onClose 
}) => {
  const navigate = useNavigate();
  const [currentOrderIndex, setCurrentOrderIndex] = useState(0);
  const [localActiveOrders, setLocalActiveOrders] = useState(activeOrders);
  const manuallyClosedOrders = React.useRef<Set<string>>(new Set());

  // Update local orders when props change - simplified logic
  React.useEffect(() => {
    // Filter out manually closed orders and expired orders
    const now = new Date();
    const threeHoursInMs = 3 * 60 * 60 * 1000;
    const fiveMinutesInMs = 5 * 60 * 1000;
    
    const filteredOrders = activeOrders.filter(order => {
      // Skip manually closed orders
      if (manuallyClosedOrders.current.has(order.id)) {
        return false;
      }
      
      // Check for expiry
      const orderCreatedAt = new Date(order.created_at);
      const timeSinceCreation = now.getTime() - orderCreatedAt.getTime();
      const isCompletedOrCancelled = order.status === 'completed' || order.status === 'cancelled';
      
      // Expire after 3 hours for all orders, or 5 minutes for completed/cancelled
      const shouldExpire = timeSinceCreation >= threeHoursInMs || 
                          (isCompletedOrCancelled && timeSinceCreation >= fiveMinutesInMs);
      
      return !shouldExpire;
    });
    
    setLocalActiveOrders(filteredOrders);
    
    // Reset index if current index is out of bounds
    if (currentOrderIndex >= filteredOrders.length && filteredOrders.length > 0) {
      setCurrentOrderIndex(filteredOrders.length - 1);
    } else if (filteredOrders.length === 0) {
      setCurrentOrderIndex(0);
    }
  }, [activeOrders, currentOrderIndex]);

  if (!localActiveOrders || localActiveOrders.length === 0) return null;

  const currentOrder = localActiveOrders[currentOrderIndex];
  const hasMultipleOrders = localActiveOrders.length > 1;

  const handleClick = () => {
    // Navigate to specific order confirmation page
    navigate(`/order-confirmation/${currentOrder.orderNumber}`);
  };

  const handlePreviousOrder = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentOrderIndex(prev => 
      prev === 0 ? localActiveOrders.length - 1 : prev - 1
    );
  };

  const handleNextOrder = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentOrderIndex(prev => 
      prev === localActiveOrders.length - 1 ? 0 : prev + 1
    );
  };

  const handleClose = (e: React.MouseEvent) => {
    e.stopPropagation();
    
    // Add current order to manually closed set
    manuallyClosedOrders.current.add(currentOrder.id);
    
    // Remove the current order from the local list
    const updatedOrders = localActiveOrders.filter((_, index) => index !== currentOrderIndex);
    setLocalActiveOrders(updatedOrders);
    
    // Adjust current index if needed
    if (updatedOrders.length > 0) {
      const newIndex = currentOrderIndex >= updatedOrders.length ? updatedOrders.length - 1 : currentOrderIndex;
      setCurrentOrderIndex(newIndex);
    }
  };


  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'received':
        return 'from-blue-500 to-blue-600';
      case 'confirmed':
        return 'from-purple-500 to-purple-600';
      case 'preparing':
        return 'from-yellow-500 to-yellow-600';
      case 'on_the_way':
        return 'from-green-500 to-green-600';
      case 'completed':
        return 'from-gray-500 to-gray-600';
      default:
        return 'from-orange-500 to-orange-600';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'received':
        return Receipt;
      case 'confirmed':
        return CheckCircle;
      case 'preparing':
        return ChefHat;
      case 'on_the_way':
        return Truck;
      case 'completed':
        return CheckCircle;
      default:
        return Clock;
    }
  };

  const getStatusProgress = (status: string) => {
    switch (status.toLowerCase()) {
      case 'received':
        return 20;
      case 'confirmed':
        return 40;
      case 'preparing':
        return 60;
      case 'on_the_way':
        return 80;
      case 'completed':
        return 100;
      default:
        return 0;
    }
  };

  const StatusIcon = getStatusIcon(currentOrder.status);
  const progress = getStatusProgress(currentOrder.status);

  return (
    <div 
      className={cn(
        // Mobile: Full width bar at bottom
        "fixed bottom-16 left-0 right-0 z-50 mx-4 mb-2",
        "lg:bottom-6 lg:left-auto lg:right-6 lg:mx-0 lg:mb-0",
        "lg:w-72 lg:max-w-xs",
        `bg-gradient-to-r ${getStatusColor(currentOrder.status)} rounded-xl shadow-xl cursor-pointer`,
        "transform transition-all duration-300 ease-in-out",
        "hover:shadow-2xl hover:scale-[1.02]",
        "border border-white/20",
        "overflow-hidden"
      )}
      onClick={handleClick}
    >
      {/* Progress bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-black/10">
        <div 
          className="h-full bg-white/40 transition-all duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="flex items-center justify-between p-2.5 lg:p-3 pt-3.5">
        {/* Left side - Icon and Navigation */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Status Icon */}
          <div className="flex items-center justify-center w-8 h-8 bg-white/20 rounded-full">
            <StatusIcon className="w-4 h-4 text-white" />
          </div>
          
          {/* Navigation arrows (if multiple orders) */}
          {hasMultipleOrders && (
            <button
              onClick={handlePreviousOrder}
              className="flex items-center justify-center w-6 h-6 bg-white/20 rounded-full hover:bg-white/30 transition-colors"
            >
              <ChevronLeft className="w-3 h-3 text-white" />
            </button>
          )}
        </div>

        {/* Center - Status text */}
        <div className="flex flex-col flex-1 min-w-0 px-2">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-white font-semibold text-xs lg:text-sm capitalize">
              {currentOrder.status.replace('_', ' ')}
            </span>
            {hasMultipleOrders && (
              <span className="text-white/70 text-[10px] bg-white/20 px-1.5 py-0.5 rounded-full">
                {currentOrderIndex + 1}/{localActiveOrders.length}
              </span>
            )}
          </div>
          <span className="text-white/95 text-xs truncate font-medium">
            {currentOrder.cafeName}
          </span>
          {currentOrder.orderNumber && (
            <span className="text-white/80 text-[10px] mt-0.5">
              #{currentOrder.orderNumber}
            </span>
          )}
        </div>

        {/* Right side - Navigation and close */}
        <div className="flex items-center space-x-1 shrink-0">
          {/* Next arrow (if multiple orders) */}
          {hasMultipleOrders && (
            <button
              onClick={handleNextOrder}
              className="flex items-center justify-center w-6 h-6 bg-white/20 rounded-full hover:bg-white/30 transition-colors"
            >
              <ChevronRight className="w-3 h-3 text-white" />
            </button>
          )}
          
          {/* Main arrow */}
          <button
            onClick={handleClick}
            className="flex items-center justify-center w-6 h-6 bg-white/20 rounded-full hover:bg-white/30 transition-colors"
          >
            <ArrowRight className="w-3 h-3 text-white" />
          </button>
          
          {/* Close button */}
          <button
            onClick={handleClose}
            className="flex items-center justify-center w-6 h-6 bg-white/20 rounded-full hover:bg-white/30 transition-colors"
          >
            <X className="w-3 h-3 text-white" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ActiveOrderStatusBar;
