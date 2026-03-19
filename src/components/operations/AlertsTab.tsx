import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  AlertTriangle,
  AlertCircle,
  CheckCircle,
  X,
  Bell,
  Mail,
  MessageSquare,
  Filter,
  Clock
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

interface Order {
  id: string;
  order_number: string;
  status: 'received' | 'confirmed' | 'preparing' | 'on_the_way' | 'completed' | 'cancelled';
  total_amount: number;
  created_at: string;
  status_updated_at?: string;
  payment_method: string;
  cafe?: {
    id: string;
    name: string;
  };
  user?: {
    full_name: string;
    email: string;
  };
}

interface Alert {
  id: string;
  type: 'stuck_order' | 'failed_payment' | 'high_value' | 'long_delivery' | 'cancelled' | 'customer_complaint';
  severity: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  orderId: string;
  orderNumber: string;
  createdAt: Date;
  resolved: boolean;
  resolvedAt?: Date;
  order?: Order;
}

interface AlertsTabProps {
  orders: Order[];
  onOrderClick?: (order: Order) => void;
  onResolveAlert?: (alertId: string) => void;
}

const AlertsTab = ({ orders, onOrderClick, onResolveAlert }: AlertsTabProps) => {
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [resolvedFilter, setResolvedFilter] = useState<string>('active');
  const [notificationSettings, setNotificationSettings] = useState({
    inApp: true,
    email: true,
    sms: false
  });

  // Generate alerts from orders
  const alerts = useMemo(() => {
    const generatedAlerts: Alert[] = [];

    orders.forEach(order => {
      const now = new Date();
      const orderDate = new Date(order.created_at);
      const statusUpdatedAt = order.status_updated_at ? new Date(order.status_updated_at) : orderDate;
      
      // Stuck order alert (>30 min in same status)
      if (order.status !== 'completed' && order.status !== 'cancelled') {
        const minutesInStatus = (now.getTime() - statusUpdatedAt.getTime()) / (1000 * 60);
        if (minutesInStatus > 30) {
          generatedAlerts.push({
            id: `stuck-${order.id}`,
            type: 'stuck_order',
            severity: minutesInStatus > 60 ? 'high' : minutesInStatus > 45 ? 'medium' : 'low',
            title: `Stuck Order: ${order.order_number}`,
            description: `Order has been in "${order.status}" status for ${Math.round(minutesInStatus)} minutes`,
            orderId: order.id,
            orderNumber: order.order_number,
            createdAt: statusUpdatedAt,
            resolved: false,
            order
          });
        }
      }

      // High value order alert (>₹500)
      if (order.total_amount > 500 && order.status !== 'completed' && order.status !== 'cancelled') {
        generatedAlerts.push({
          id: `high-value-${order.id}`,
          type: 'high_value',
          severity: order.total_amount > 1000 ? 'high' : 'medium',
          title: `High Value Order: ${order.order_number}`,
          description: `Order value is ₹${order.total_amount.toFixed(2)} - requires attention`,
          orderId: order.id,
          orderNumber: order.order_number,
          createdAt: orderDate,
          resolved: false,
          order
        });
      }

      // Long delivery time alert (>2 hours from creation)
      if (order.status !== 'completed' && order.status !== 'cancelled') {
        const hoursSinceCreation = (now.getTime() - orderDate.getTime()) / (1000 * 60 * 60);
        if (hoursSinceCreation > 2) {
          generatedAlerts.push({
            id: `long-delivery-${order.id}`,
            type: 'long_delivery',
            severity: hoursSinceCreation > 3 ? 'high' : 'medium',
            title: `Long Delivery Time: ${order.order_number}`,
            description: `Order has been pending for ${Math.round(hoursSinceCreation)} hours`,
            orderId: order.id,
            orderNumber: order.order_number,
            createdAt: orderDate,
            resolved: false,
            order
          });
        }
      }

      // Cancelled order alert
      if (order.status === 'cancelled') {
        const minutesSinceCancellation = (now.getTime() - statusUpdatedAt.getTime()) / (1000 * 60);
        if (minutesSinceCancellation < 60) { // Only show recent cancellations
          generatedAlerts.push({
            id: `cancelled-${order.id}`,
            type: 'cancelled',
            severity: 'medium',
            title: `Order Cancelled: ${order.order_number}`,
            description: `Order was cancelled ${Math.round(minutesSinceCancellation)} minutes ago`,
            orderId: order.id,
            orderNumber: order.order_number,
            createdAt: statusUpdatedAt,
            resolved: false,
            order
          });
        }
      }
    });

    // Sort by severity and creation time
    generatedAlerts.sort((a, b) => {
      const severityOrder = { high: 0, medium: 1, low: 2 };
      if (severityOrder[a.severity] !== severityOrder[b.severity]) {
        return severityOrder[a.severity] - severityOrder[b.severity];
      }
      return b.createdAt.getTime() - a.createdAt.getTime();
    });

    return generatedAlerts;
  }, [orders]);

  // Filter alerts
  const filteredAlerts = useMemo(() => {
    return alerts.filter(alert => {
      if (severityFilter !== 'all' && alert.severity !== severityFilter) {
        return false;
      }
      if (typeFilter !== 'all' && alert.type !== typeFilter) {
        return false;
      }
      if (resolvedFilter === 'active' && alert.resolved) {
        return false;
      }
      if (resolvedFilter === 'resolved' && !alert.resolved) {
        return false;
      }
      return true;
    });
  }, [alerts, severityFilter, typeFilter, resolvedFilter]);

  // Get severity color
  const getSeverityColor = (severity: Alert['severity']) => {
    switch (severity) {
      case 'high':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'medium':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'low':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Get type icon
  const getTypeIcon = (type: Alert['type']) => {
    switch (type) {
      case 'stuck_order':
        return <AlertCircle className="w-4 h-4" />;
      case 'failed_payment':
        return <X className="w-4 h-4" />;
      case 'high_value':
        return <AlertTriangle className="w-4 h-4" />;
      case 'long_delivery':
        return <Clock className="w-4 h-4" />;
      case 'cancelled':
        return <X className="w-4 h-4" />;
      case 'customer_complaint':
        return <MessageSquare className="w-4 h-4" />;
      default:
        return <AlertCircle className="w-4 h-4" />;
    }
  };

  const handleResolve = (alertId: string) => {
    if (onResolveAlert) {
      onResolveAlert(alertId);
    }
  };

  const activeAlerts = alerts.filter(a => !a.resolved).length;
  const highSeverityAlerts = alerts.filter(a => !a.resolved && a.severity === 'high').length;

  return (
    <div className="space-y-6">
      {/* Alert Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Active Alerts</p>
                <p className="text-2xl font-bold">{activeAlerts}</p>
              </div>
              <Bell className="w-8 h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">High Severity</p>
                <p className="text-2xl font-bold text-red-600">{highSeverityAlerts}</p>
              </div>
              <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Resolved</p>
                <p className="text-2xl font-bold text-green-600">
                  {alerts.filter(a => a.resolved).length}
                </p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Select value={severityFilter} onValueChange={setSeverityFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Severities</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>

            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="stuck_order">Stuck Orders</SelectItem>
                <SelectItem value="high_value">High Value</SelectItem>
                <SelectItem value="long_delivery">Long Delivery</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
                <SelectItem value="failed_payment">Failed Payment</SelectItem>
                <SelectItem value="customer_complaint">Customer Complaints</SelectItem>
              </SelectContent>
            </Select>

            <Select value={resolvedFilter} onValueChange={setResolvedFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active Only</SelectItem>
                <SelectItem value="resolved">Resolved Only</SelectItem>
                <SelectItem value="all">All Alerts</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Notification Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Notification Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Bell className="w-5 h-5 text-gray-600" />
              <Label htmlFor="in-app">In-App Notifications</Label>
            </div>
            <Switch
              id="in-app"
              checked={notificationSettings.inApp}
              onCheckedChange={(checked) => 
                setNotificationSettings({ ...notificationSettings, inApp: checked })
              }
            />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-gray-600" />
              <Label htmlFor="email">Email Notifications</Label>
            </div>
            <Switch
              id="email"
              checked={notificationSettings.email}
              onCheckedChange={(checked) => 
                setNotificationSettings({ ...notificationSettings, email: checked })
              }
            />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <MessageSquare className="w-5 h-5 text-gray-600" />
              <Label htmlFor="sms">SMS Notifications</Label>
            </div>
            <Switch
              id="sms"
              checked={notificationSettings.sms}
              onCheckedChange={(checked) => 
                setNotificationSettings({ ...notificationSettings, sms: checked })
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Alerts List */}
      <div className="space-y-3">
        {filteredAlerts.length > 0 ? (
          filteredAlerts.map((alert) => (
            <Card
              key={alert.id}
              className={`${alert.resolved ? 'opacity-60' : ''} ${
                alert.severity === 'high' && !alert.resolved ? 'border-2 border-red-300' : ''
              }`}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <Badge className={getSeverityColor(alert.severity)}>
                        <span className="flex items-center gap-1">
                          {getTypeIcon(alert.type)}
                          {alert.severity.toUpperCase()}
                        </span>
                      </Badge>
                      <span className="text-sm text-gray-500">
                        {formatDistanceToNow(alert.createdAt, { addSuffix: true })}
                      </span>
                      {alert.resolved && (
                        <Badge variant="outline" className="bg-green-50">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Resolved
                        </Badge>
                      )}
                    </div>
                    <h3 className="font-semibold text-lg mb-1">{alert.title}</h3>
                    <p className="text-gray-600 mb-3">{alert.description}</p>
                    {alert.order && (
                      <div className="flex items-center gap-4 text-sm">
                        <span>
                          <strong>Cafe:</strong> {alert.order.cafe?.name || 'Unknown'}
                        </span>
                        {alert.order.user && (
                          <span>
                            <strong>Customer:</strong> {alert.order.user.full_name}
                          </span>
                        )}
                        <span>
                          <strong>Amount:</strong> ₹{alert.order.total_amount.toFixed(2)}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2 ml-4">
                    {alert.order && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onOrderClick?.(alert.order!)}
                      >
                        View Order
                      </Button>
                    )}
                    {!alert.resolved && (
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => handleResolve(alert.id)}
                      >
                        Mark Resolved
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="py-12 text-center">
              <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
              <p className="text-gray-600">No alerts found</p>
              <p className="text-sm text-gray-500 mt-2">
                {resolvedFilter === 'active' 
                  ? 'All systems running smoothly!'
                  : 'Try adjusting your filters'}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default AlertsTab;

