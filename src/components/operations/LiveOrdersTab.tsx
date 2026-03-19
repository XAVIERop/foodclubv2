import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Clock, 
  CheckCircle, 
  ChefHat, 
  Truck, 
  AlertCircle,
  Search,
  Filter,
  Eye,
  MoreVertical,
  Package
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatDistanceToNow } from 'date-fns';

interface OrderItem {
  id: string;
  menu_item_id: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  special_instructions?: string;
  menu_item: {
    name: string;
    description?: string;
    price: number;
    category: string;
  };
}

interface Order {
  id: string;
  order_number: string;
  status: 'received' | 'confirmed' | 'preparing' | 'on_the_way' | 'completed' | 'cancelled';
  total_amount: number;
  delivery_block: string;
  delivery_address?: string;
  delivery_notes?: string;
  payment_method: string;
  points_earned: number;
  estimated_delivery?: string;
  created_at: string;
  updated_at: string;
  status_updated_at?: string;
  user_id: string;
  cafe_id: string;
  phone_number?: string;
  customer_name?: string;
  table_number?: string;
  cafe?: {
    id: string;
    name: string;
    location?: string;
  };
  user?: {
    full_name: string;
    phone?: string;
    block: string;
    email: string;
  };
  order_items?: OrderItem[];
}

interface LiveOrdersTabProps {
  orders: Order[];
  onOrderClick?: (order: Order) => void;
  onStatusUpdate?: (orderId: string, newStatus: Order['status']) => void;
}

const LiveOrdersTab = ({ orders, onOrderClick, onStatusUpdate }: LiveOrdersTabProps) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [cafeFilter, setCafeFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('newest');

  // Get unique cafes
  const cafes = useMemo(() => {
    const uniqueCafes = new Map<string, string>();
    orders.forEach(order => {
      if (order.cafe?.id && order.cafe?.name) {
        uniqueCafes.set(order.cafe.id, order.cafe.name);
      }
    });
    return Array.from(uniqueCafes.entries()).map(([id, name]) => ({ id, name }));
  }, [orders]);

  // Filter and sort orders
  const filteredOrders = useMemo(() => {
    let filtered = orders.filter(order => {
      // Status filter
      if (statusFilter !== 'all' && order.status !== statusFilter) {
        return false;
      }

      // Cafe filter
      if (cafeFilter !== 'all' && order.cafe_id !== cafeFilter) {
        return false;
      }

      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesOrderNumber = order.order_number.toLowerCase().includes(query);
        const matchesCustomerName = order.user?.full_name?.toLowerCase().includes(query) ||
                                   order.customer_name?.toLowerCase().includes(query);
        const matchesEmail = order.user?.email?.toLowerCase().includes(query);
        const matchesCafe = order.cafe?.name?.toLowerCase().includes(query);
        
        if (!matchesOrderNumber && !matchesCustomerName && !matchesEmail && !matchesCafe) {
          return false;
        }
      }

      return true;
    });

    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        case 'oldest':
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        case 'amount_high':
          return b.total_amount - a.total_amount;
        case 'amount_low':
          return a.total_amount - b.total_amount;
        case 'status':
          return a.status.localeCompare(b.status);
        default:
          return 0;
      }
    });

    return filtered;
  }, [orders, statusFilter, cafeFilter, searchQuery, sortBy]);

  // Get status badge color
  const getStatusColor = (status: Order['status']) => {
    switch (status) {
      case 'received':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'confirmed':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'preparing':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'on_the_way':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'completed':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Get status icon
  const getStatusIcon = (status: Order['status']) => {
    switch (status) {
      case 'received':
        return <Clock className="w-4 h-4" />;
      case 'confirmed':
        return <CheckCircle className="w-4 h-4" />;
      case 'preparing':
        return <ChefHat className="w-4 h-4" />;
      case 'on_the_way':
        return <Truck className="w-4 h-4" />;
      case 'completed':
        return <CheckCircle className="w-4 h-4" />;
      case 'cancelled':
        return <AlertCircle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  // Check if order is stuck (more than 30 minutes in same status)
  const isStuck = (order: Order) => {
    if (!order.status_updated_at) return false;
    const updatedAt = new Date(order.status_updated_at);
    const now = new Date();
    const minutesDiff = (now.getTime() - updatedAt.getTime()) / (1000 * 60);
    return minutesDiff > 30 && order.status !== 'completed' && order.status !== 'cancelled';
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search orders..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Status Filter */}
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="received">Received</SelectItem>
                <SelectItem value="confirmed">Confirmed</SelectItem>
                <SelectItem value="preparing">Preparing</SelectItem>
                <SelectItem value="on_the_way">On the Way</SelectItem>
              </SelectContent>
            </Select>

            {/* Cafe Filter */}
            <Select value={cafeFilter} onValueChange={setCafeFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by cafe" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Cafes</SelectItem>
                {cafes.map(cafe => (
                  <SelectItem key={cafe.id} value={cafe.id}>
                    {cafe.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Sort */}
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger>
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest First</SelectItem>
                <SelectItem value="oldest">Oldest First</SelectItem>
                <SelectItem value="amount_high">Amount: High to Low</SelectItem>
                <SelectItem value="amount_low">Amount: Low to High</SelectItem>
                <SelectItem value="status">By Status</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Orders Count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">
          Showing <strong>{filteredOrders.length}</strong> of <strong>{orders.length}</strong> live orders
        </p>
      </div>

      {/* Orders Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredOrders.map((order) => {
          const stuck = isStuck(order);
          const timeAgo = formatDistanceToNow(new Date(order.created_at), { addSuffix: true });

          return (
            <Card
              key={order.id}
              className={`hover:shadow-lg transition-shadow cursor-pointer ${
                stuck ? 'border-2 border-red-300 bg-red-50' : ''
              }`}
              onClick={() => onOrderClick?.(order)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg flex items-center gap-2">
                      {order.order_number}
                      {stuck && (
                        <Badge variant="destructive" className="text-xs">
                          Stuck
                        </Badge>
                      )}
                    </CardTitle>
                    <p className="text-sm text-gray-500 mt-1">{timeAgo}</p>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" onClick={(e) => e.stopPropagation()}>
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={(e) => {
                        e.stopPropagation();
                        onOrderClick?.(order);
                      }}>
                        <Eye className="w-4 h-4 mr-2" />
                        View Details
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {/* Status */}
                  <div className="flex items-center gap-2">
                    <Badge className={getStatusColor(order.status)}>
                      <span className="flex items-center gap-1">
                        {getStatusIcon(order.status)}
                        {order.status.replace('_', ' ').toUpperCase()}
                      </span>
                    </Badge>
                  </div>

                  {/* Cafe */}
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {order.cafe?.name || 'Unknown Cafe'}
                    </p>
                  </div>

                  {/* Customer */}
                  <div>
                    <p className="text-sm text-gray-600">
                      <strong>Customer:</strong> {order.user?.full_name || order.customer_name || 'Guest'}
                    </p>
                    {order.user?.email && (
                      <p className="text-xs text-gray-500">{order.user.email}</p>
                    )}
                  </div>

                  {/* Delivery Info */}
                  <div>
                    <p className="text-sm text-gray-600">
                      <strong>Delivery:</strong> {order.delivery_address || order.delivery_block || 'N/A'}
                    </p>
                  </div>

                  {/* Payment */}
                  <div>
                    <p className="text-sm text-gray-600">
                      <strong>Payment:</strong> {order.payment_method.toUpperCase()}
                    </p>
                  </div>

                  {/* Amount */}
                  <div className="flex items-center justify-between pt-2 border-t">
                    <span className="text-sm text-gray-600">Total Amount</span>
                    <span className="text-lg font-bold text-green-600">
                      ₹{order.total_amount.toFixed(2)}
                    </span>
                  </div>

                  {/* Items Count */}
                  {order.order_items && order.order_items.length > 0 && (
                    <div className="text-xs text-gray-500">
                      {order.order_items.length} item{order.order_items.length !== 1 ? 's' : ''}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Empty State */}
      {filteredOrders.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No live orders found</p>
            <p className="text-sm text-gray-500 mt-2">
              {searchQuery || statusFilter !== 'all' || cafeFilter !== 'all'
                ? 'Try adjusting your filters'
                : 'All orders are completed or cancelled'}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default LiveOrdersTab;









