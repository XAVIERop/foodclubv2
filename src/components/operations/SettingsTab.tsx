import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Settings,
  Bell,
  Mail,
  MessageSquare,
  RefreshCw,
  Filter,
  Save
} from 'lucide-react';
import { toast } from 'sonner';

interface SettingsTabProps {
  onSettingsChange?: (settings: DashboardSettings) => void;
}

interface DashboardSettings {
  // Auto-refresh settings
  autoRefresh: boolean;
  refreshInterval: number; // in seconds
  
  // Notification settings
  notifications: {
    inApp: boolean;
    email: boolean;
    sms: boolean;
  };
  
  // Alert settings
  alerts: {
    stuckOrderThreshold: number; // minutes
    highValueThreshold: number; // amount
    longDeliveryThreshold: number; // hours
    enabled: boolean;
  };
  
  // Display settings
  display: {
    itemsPerPage: number;
    defaultTimePeriod: 'today' | 'week' | 'month' | 'all';
    showCompletedOrders: boolean;
    compactView: boolean;
  };
  
  // Filter presets
  filterPresets: Array<{
    name: string;
    filters: {
      status?: string;
      cafe?: string;
      payment?: string;
    };
  }>;
}

const SettingsTab = ({ onSettingsChange }: SettingsTabProps) => {
  const [settings, setSettings] = useState<DashboardSettings>({
    autoRefresh: true,
    refreshInterval: 30,
    notifications: {
      inApp: true,
      email: true,
      sms: false
    },
    alerts: {
      stuckOrderThreshold: 30,
      highValueThreshold: 500,
      longDeliveryThreshold: 2,
      enabled: true
    },
    display: {
      itemsPerPage: 50,
      defaultTimePeriod: 'today',
      showCompletedOrders: true,
      compactView: false
    },
    filterPresets: []
  });

  const [hasChanges, setHasChanges] = useState(false);

  const updateSetting = <K extends keyof DashboardSettings>(
    key: K,
    value: DashboardSettings[K]
  ) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const updateNestedSetting = <
    K extends keyof DashboardSettings,
    NK extends keyof DashboardSettings[K]
  >(
    key: K,
    nestedKey: NK,
    value: DashboardSettings[K][NK]
  ) => {
    setSettings(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        [nestedKey]: value
      }
    }));
    setHasChanges(true);
  };

  const handleSave = () => {
    // Save to localStorage
    localStorage.setItem('operations-dashboard-settings', JSON.stringify(settings));
    
    if (onSettingsChange) {
      onSettingsChange(settings);
    }
    
    toast.success('Settings saved successfully!');
    setHasChanges(false);
  };

  const handleReset = () => {
    const defaultSettings: DashboardSettings = {
      autoRefresh: true,
      refreshInterval: 30,
      notifications: {
        inApp: true,
        email: true,
        sms: false
      },
      alerts: {
        stuckOrderThreshold: 30,
        highValueThreshold: 500,
        longDeliveryThreshold: 2,
        enabled: true
      },
      display: {
        itemsPerPage: 50,
        defaultTimePeriod: 'today',
        showCompletedOrders: true,
        compactView: false
      },
      filterPresets: []
    };
    
    setSettings(defaultSettings);
    setHasChanges(true);
  };

  return (
    <div className="space-y-6">
      {/* Auto-Refresh Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="w-5 h-5" />
            Auto-Refresh Settings
          </CardTitle>
          <CardDescription>Configure automatic data refresh</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="auto-refresh">Enable Auto-Refresh</Label>
              <p className="text-sm text-gray-500">
                Automatically refresh order data at regular intervals
              </p>
            </div>
            <Switch
              id="auto-refresh"
              checked={settings.autoRefresh}
              onCheckedChange={(checked) => updateSetting('autoRefresh', checked)}
            />
          </div>
          
          {settings.autoRefresh && (
            <div className="space-y-2">
              <Label htmlFor="refresh-interval">Refresh Interval (seconds)</Label>
              <Select
                value={settings.refreshInterval.toString()}
                onValueChange={(value) => updateSetting('refreshInterval', parseInt(value))}
              >
                <SelectTrigger id="refresh-interval">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10 seconds</SelectItem>
                  <SelectItem value="30">30 seconds</SelectItem>
                  <SelectItem value="60">1 minute</SelectItem>
                  <SelectItem value="120">2 minutes</SelectItem>
                  <SelectItem value="300">5 minutes</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Notification Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5" />
            Notification Settings
          </CardTitle>
          <CardDescription>Configure how you receive notifications</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Bell className="w-5 h-5 text-gray-600" />
              <div className="space-y-0.5">
                <Label htmlFor="in-app-notifications">In-App Notifications</Label>
                <p className="text-sm text-gray-500">Show notifications in the dashboard</p>
              </div>
            </div>
            <Switch
              id="in-app-notifications"
              checked={settings.notifications.inApp}
              onCheckedChange={(checked) => 
                updateNestedSetting('notifications', 'inApp', checked)
              }
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-gray-600" />
              <div className="space-y-0.5">
                <Label htmlFor="email-notifications">Email Notifications</Label>
                <p className="text-sm text-gray-500">Receive alerts via email</p>
              </div>
            </div>
            <Switch
              id="email-notifications"
              checked={settings.notifications.email}
              onCheckedChange={(checked) => 
                updateNestedSetting('notifications', 'email', checked)
              }
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <MessageSquare className="w-5 h-5 text-gray-600" />
              <div className="space-y-0.5">
                <Label htmlFor="sms-notifications">SMS Notifications</Label>
                <p className="text-sm text-gray-500">Receive alerts via SMS (optional)</p>
              </div>
            </div>
            <Switch
              id="sms-notifications"
              checked={settings.notifications.sms}
              onCheckedChange={(checked) => 
                updateNestedSetting('notifications', 'sms', checked)
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Alert Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Alert Thresholds
          </CardTitle>
          <CardDescription>Configure when alerts should be triggered</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="alerts-enabled">Enable Alerts</Label>
              <p className="text-sm text-gray-500">Show alerts for problematic orders</p>
            </div>
            <Switch
              id="alerts-enabled"
              checked={settings.alerts.enabled}
              onCheckedChange={(checked) => 
                updateNestedSetting('alerts', 'enabled', checked)
              }
            />
          </div>
          
          {settings.alerts.enabled && (
            <>
              <div className="space-y-2">
                <Label htmlFor="stuck-threshold">Stuck Order Threshold (minutes)</Label>
                <Input
                  id="stuck-threshold"
                  type="number"
                  value={settings.alerts.stuckOrderThreshold}
                  onChange={(e) => 
                    updateNestedSetting('alerts', 'stuckOrderThreshold', parseInt(e.target.value) || 30)
                  }
                  min={5}
                  max={120}
                />
                <p className="text-xs text-gray-500">
                  Alert when order is in same status for this many minutes
                </p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="high-value-threshold">High Value Threshold (₹)</Label>
                <Input
                  id="high-value-threshold"
                  type="number"
                  value={settings.alerts.highValueThreshold}
                  onChange={(e) => 
                    updateNestedSetting('alerts', 'highValueThreshold', parseFloat(e.target.value) || 500)
                  }
                  min={100}
                  step={50}
                />
                <p className="text-xs text-gray-500">
                  Alert when order value exceeds this amount
                </p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="long-delivery-threshold">Long Delivery Threshold (hours)</Label>
                <Input
                  id="long-delivery-threshold"
                  type="number"
                  value={settings.alerts.longDeliveryThreshold}
                  onChange={(e) => 
                    updateNestedSetting('alerts', 'longDeliveryThreshold', parseFloat(e.target.value) || 2)
                  }
                  min={0.5}
                  max={24}
                  step={0.5}
                />
                <p className="text-xs text-gray-500">
                  Alert when order has been pending for this many hours
                </p>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Display Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Display Settings
          </CardTitle>
          <CardDescription>Customize how data is displayed</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="items-per-page">Items Per Page</Label>
            <Select
              value={settings.display.itemsPerPage.toString()}
              onValueChange={(value) => 
                updateNestedSetting('display', 'itemsPerPage', parseInt(value))
              }
            >
              <SelectTrigger id="items-per-page">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="25">25 items</SelectItem>
                <SelectItem value="50">50 items</SelectItem>
                <SelectItem value="100">100 items</SelectItem>
                <SelectItem value="200">200 items</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="default-time-period">Default Time Period</Label>
            <Select
              value={settings.display.defaultTimePeriod}
              onValueChange={(value: 'today' | 'week' | 'month' | 'all') => 
                updateNestedSetting('display', 'defaultTimePeriod', value)
              }
            >
              <SelectTrigger id="default-time-period">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
                <SelectItem value="all">All Time</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="show-completed">Show Completed Orders</Label>
              <p className="text-sm text-gray-500">Include completed orders in lists</p>
            </div>
            <Switch
              id="show-completed"
              checked={settings.display.showCompletedOrders}
              onCheckedChange={(checked) => 
                updateNestedSetting('display', 'showCompletedOrders', checked)
              }
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="compact-view">Compact View</Label>
              <p className="text-sm text-gray-500">Use more compact display mode</p>
            </div>
            <Switch
              id="compact-view"
              checked={settings.display.compactView}
              onCheckedChange={(checked) => 
                updateNestedSetting('display', 'compactView', checked)
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={handleReset}>
          Reset to Defaults
        </Button>
        <Button onClick={handleSave} disabled={!hasChanges}>
          <Save className="w-4 h-4 mr-2" />
          Save Settings
        </Button>
      </div>
    </div>
  );
};

export default SettingsTab;









