import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { 
  Search, 
  Edit, 
  RefreshCw, 
  Users, 
  UserCheck,
  UserX,
  Mail,
  Phone,
  Building2,
  Calendar,
  TrendingUp,
  ShoppingCart,
  DollarSign
} from 'lucide-react';
import { format } from 'date-fns';

interface User {
  id: string;
  email: string;
  full_name: string;
  student_id: string | null;
  block: string | null;
  phone: string | null;
  user_type: string;
  cafe_id: string | null;
  loyalty_points: number;
  loyalty_tier: string;
  total_orders: number;
  total_spent: number;
  created_at: string;
  cafe?: {
    name: string;
  };
}

interface Cafe {
  id: string;
  name: string;
}

interface SuperAdminUsersProps {
  cafes: Cafe[];
}

const SuperAdminUsers: React.FC<SuperAdminUsersProps> = ({ cafes }) => {
  const { toast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [userTypeFilter, setUserTypeFilter] = useState<string>('all');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    student_id: '',
    block: '',
    phone: '',
    user_type: 'student',
    cafe_id: '',
    loyalty_points: '0',
    loyalty_tier: 'foodie'
  });

  // Fetch all users
  const fetchUsers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          *,
          cafe:cafes(name)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUsers(data || []);
    } catch (error: any) {
      console.error('Error fetching users:', error);
      toast({
        title: "Error",
        description: "Failed to load users",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Calculate statistics
  const stats = {
    totalUsers: users.length,
    students: users.filter(u => u.user_type === 'student').length,
    cafeOwners: users.filter(u => u.user_type === 'cafe_owner').length,
    cafeStaff: users.filter(u => u.user_type === 'cafe_staff').length,
    superAdmins: users.filter(u => u.user_type === 'super_admin').length,
    totalOrders: users.reduce((sum, u) => sum + u.total_orders, 0),
    totalRevenue: users.reduce((sum, u) => sum + Number(u.total_spent), 0)
  };

  // Filter users
  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.student_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.phone?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = userTypeFilter === 'all' || user.user_type === userTypeFilter;
    return matchesSearch && matchesType;
  });

  const handleUpdate = async () => {
    if (!selectedUser) return;

    try {
      if (!formData.full_name || !formData.email) {
        toast({
          title: "Validation Error",
          description: "Name and email are required",
          variant: "destructive"
        });
        return;
      }

      const updateData: any = {
        full_name: formData.full_name,
        email: formData.email,
        student_id: formData.student_id || null,
        block: formData.block || null,
        phone: formData.phone || null,
        user_type: formData.user_type,
        loyalty_points: parseInt(formData.loyalty_points) || 0,
        loyalty_tier: formData.loyalty_tier
      };

      // Only update cafe_id if user_type is cafe_owner or cafe_staff
      if (formData.user_type === 'cafe_owner' || formData.user_type === 'cafe_staff') {
        updateData.cafe_id = formData.cafe_id || null;
      } else {
        updateData.cafe_id = null;
      }

      const { error } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('id', selectedUser.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "User updated successfully",
      });
      setIsEditModalOpen(false);
      setSelectedUser(null);
      fetchUsers();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update user",
        variant: "destructive"
      });
    }
  };

  const getUserTypeBadge = (userType: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      'super_admin': 'destructive',
      'cafe_owner': 'default',
      'cafe_staff': 'secondary',
      'student': 'outline'
    };
    return <Badge variant={variants[userType] || 'outline'}>{userType}</Badge>;
  };

  const getLoyaltyTierBadge = (tier: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      'connoisseur': 'default',
      'gourmet': 'secondary',
      'foodie': 'outline'
    };
    return <Badge variant={variants[tier] || 'outline'}>{tier}</Badge>;
  };

  return (
    <>
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Users</p>
                <p className="text-2xl font-bold">{stats.totalUsers}</p>
              </div>
              <Users className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Students</p>
                <p className="text-2xl font-bold">{stats.students}</p>
              </div>
              <UserCheck className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Cafe Owners</p>
                <p className="text-2xl font-bold">{stats.cafeOwners}</p>
              </div>
              <Building2 className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Orders</p>
                <p className="text-2xl font-bold">{stats.totalOrders}</p>
              </div>
              <ShoppingCart className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Users Management */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>All Users</CardTitle>
              <CardDescription>Manage all users in the system</CardDescription>
            </div>
            <Button onClick={fetchUsers} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <Label>Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search by name, email, student ID, or phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label>Filter by User Type</Label>
              <Select value={userTypeFilter} onValueChange={setUserTypeFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All User Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All User Types</SelectItem>
                  <SelectItem value="student">Students</SelectItem>
                  <SelectItem value="cafe_owner">Cafe Owners</SelectItem>
                  <SelectItem value="cafe_staff">Cafe Staff</SelectItem>
                  <SelectItem value="super_admin">Super Admins</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Users List */}
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No users found
            </div>
          ) : (
            <div className="space-y-2">
              {filteredUsers.map((user) => (
                <Card key={user.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 flex-wrap">
                          <h3 className="font-semibold">{user.full_name}</h3>
                          {getUserTypeBadge(user.user_type)}
                          {user.user_type === 'student' && getLoyaltyTierBadge(user.loyalty_tier)}
                          {user.cafe && (
                            <Badge variant="outline">{user.cafe.name}</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-4 mt-2 text-sm text-gray-500 flex-wrap">
                          <span className="flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {user.email}
                          </span>
                          {user.phone && (
                            <span className="flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {user.phone}
                            </span>
                          )}
                          {user.student_id && (
                            <span>Student ID: {user.student_id}</span>
                          )}
                          {user.block && (
                            <span>Block: {user.block}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                          <span className="flex items-center gap-1">
                            <ShoppingCart className="h-3 w-3" />
                            {user.total_orders} orders
                          </span>
                          <span className="flex items-center gap-1">
                            <DollarSign className="h-3 w-3" />
                            ₹{Number(user.total_spent).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                          </span>
                          {user.user_type === 'student' && (
                            <span>Points: {user.loyalty_points}</span>
                          )}
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {format(new Date(user.created_at), 'MMM dd, yyyy')}
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedUser(user);
                            setFormData({
                              full_name: user.full_name,
                              email: user.email,
                              student_id: user.student_id || '',
                              block: user.block || '',
                              phone: user.phone || '',
                              user_type: user.user_type,
                              cafe_id: user.cafe_id || '',
                              loyalty_points: user.loyalty_points.toString(),
                              loyalty_tier: user.loyalty_tier
                            });
                            setIsEditModalOpen(true);
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit User Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>Update user information and permissions</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-name">Full Name *</Label>
                <Input
                  id="edit-name"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="edit-email">Email *</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="edit-user-type">User Type *</Label>
              <Select value={formData.user_type} onValueChange={(value) => setFormData({ ...formData, user_type: value, cafe_id: value === 'student' ? '' : formData.cafe_id })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="student">Student</SelectItem>
                  <SelectItem value="cafe_owner">Cafe Owner</SelectItem>
                  <SelectItem value="cafe_staff">Cafe Staff</SelectItem>
                  <SelectItem value="super_admin">Super Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {(formData.user_type === 'cafe_owner' || formData.user_type === 'cafe_staff') && (
              <div>
                <Label htmlFor="edit-cafe">Associated Cafe</Label>
                <Select value={formData.cafe_id || "__none__"} onValueChange={(value) => setFormData({ ...formData, cafe_id: value === "__none__" ? '' : value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a cafe" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">No Cafe</SelectItem>
                    {cafes.map(cafe => (
                      <SelectItem key={cafe.id} value={cafe.id}>{cafe.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {formData.user_type === 'student' && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-student-id">Student ID</Label>
                    <Input
                      id="edit-student-id"
                      value={formData.student_id}
                      onChange={(e) => setFormData({ ...formData, student_id: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-block">Block</Label>
                    <Select value={formData.block || "__none__"} onValueChange={(value) => setFormData({ ...formData, block: value === "__none__" ? '' : value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select block" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">No Block</SelectItem>
                        <SelectItem value="B1">B1</SelectItem>
                        <SelectItem value="B2">B2</SelectItem>
                        <SelectItem value="B3">B3</SelectItem>
                        <SelectItem value="B4">B4</SelectItem>
                        <SelectItem value="B5">B5</SelectItem>
                        <SelectItem value="B6">B6</SelectItem>
                        <SelectItem value="B7">B7</SelectItem>
                        <SelectItem value="B8">B8</SelectItem>
                        <SelectItem value="B9">B9</SelectItem>
                        <SelectItem value="B10">B10</SelectItem>
                        <SelectItem value="B11">B11</SelectItem>
                        <SelectItem value="G1">G1</SelectItem>
                        <SelectItem value="G2">G2</SelectItem>
                        <SelectItem value="G3">G3</SelectItem>
                        <SelectItem value="G4">G4</SelectItem>
                        <SelectItem value="G5">G5</SelectItem>
                        <SelectItem value="G6">G6</SelectItem>
                        <SelectItem value="G7">G7</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-loyalty-points">Loyalty Points</Label>
                    <Input
                      id="edit-loyalty-points"
                      type="number"
                      value={formData.loyalty_points}
                      onChange={(e) => setFormData({ ...formData, loyalty_points: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-loyalty-tier">Loyalty Tier</Label>
                    <Select value={formData.loyalty_tier} onValueChange={(value) => setFormData({ ...formData, loyalty_tier: value })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="foodie">Foodie</SelectItem>
                        <SelectItem value="gourmet">Gourmet</SelectItem>
                        <SelectItem value="connoisseur">Connoisseur</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </>
            )}
            <div>
              <Label htmlFor="edit-phone">Phone</Label>
              <Input
                id="edit-phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditModalOpen(false)}>Cancel</Button>
            <Button onClick={handleUpdate}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default SuperAdminUsers;

