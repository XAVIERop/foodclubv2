import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Search, Plus, Edit, Trash2, RefreshCw, Filter } from 'lucide-react';

interface MenuItem {
  id: string;
  cafe_id: string;
  name: string;
  description: string | null;
  price: number;
  category: string;
  is_available: boolean;
  out_of_stock: boolean;
  preparation_time: number | null;
  is_vegetarian: boolean | null;
  image_url: string | null;
  cafe?: {
    name: string;
  };
}

interface Cafe {
  id: string;
  name: string;
}

interface SuperAdminMenuItemsProps {
  cafes: Cafe[];
}

const SuperAdminMenuItems: React.FC<SuperAdminMenuItemsProps> = ({ cafes }) => {
  const { toast } = useToast();
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCafeFilter, setSelectedCafeFilter] = useState<string>('all');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedMenuItem, setSelectedMenuItem] = useState<MenuItem | null>(null);
  const [formData, setFormData] = useState({
    cafe_id: '',
    name: '',
    description: '',
    price: '',
    category: '',
    is_available: true,
    out_of_stock: false,
    preparation_time: '15',
    is_vegetarian: true,
    image_url: ''
  });

  // Fetch all menu items
  const fetchMenuItems = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('menu_items')
        .select(`
          *,
          cafe:cafes(name)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setMenuItems(data || []);
    } catch (error: any) {
      console.error('Error fetching menu items:', error);
      toast({
        title: "Error",
        description: "Failed to load menu items",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMenuItems();
  }, []);

  // Get unique categories
  const categories = Array.from(new Set(menuItems.map(item => item.category))).sort();

  // Filter menu items
  const filteredItems = menuItems.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         item.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCafe = selectedCafeFilter === 'all' || item.cafe_id === selectedCafeFilter;
    const matchesCategory = selectedCategoryFilter === 'all' || item.category === selectedCategoryFilter;
    return matchesSearch && matchesCafe && matchesCategory;
  });

  const handleCreate = async () => {
    try {
      if (!formData.cafe_id || !formData.name || !formData.price || !formData.category) {
        toast({
          title: "Validation Error",
          description: "Please fill in all required fields",
          variant: "destructive"
        });
        return;
      }

      const { error } = await supabase
        .from('menu_items')
        .insert({
          cafe_id: formData.cafe_id,
          name: formData.name,
          description: formData.description || null,
          price: parseFloat(formData.price),
          category: formData.category,
          is_available: formData.is_available,
          out_of_stock: formData.out_of_stock,
          preparation_time: formData.preparation_time ? parseInt(formData.preparation_time) : null,
          is_vegetarian: formData.is_vegetarian,
          image_url: formData.image_url || null
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Menu item created successfully",
      });
      setIsCreateModalOpen(false);
      setFormData({
        cafe_id: '',
        name: '',
        description: '',
        price: '',
        category: '',
        is_available: true,
        out_of_stock: false,
        preparation_time: '15',
        is_vegetarian: true,
        image_url: ''
      });
      fetchMenuItems();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to create menu item",
        variant: "destructive"
      });
    }
  };

  const handleUpdate = async () => {
    if (!selectedMenuItem) return;

    try {
      if (!formData.name || !formData.price || !formData.category) {
        toast({
          title: "Validation Error",
          description: "Please fill in all required fields",
          variant: "destructive"
        });
        return;
      }

      const { error } = await supabase
        .from('menu_items')
        .update({
          name: formData.name,
          description: formData.description || null,
          price: parseFloat(formData.price),
          category: formData.category,
          is_available: formData.is_available,
          out_of_stock: formData.out_of_stock,
          preparation_time: formData.preparation_time ? parseInt(formData.preparation_time) : null,
          is_vegetarian: formData.is_vegetarian,
          image_url: formData.image_url || null,
          updated_at: new Date().toISOString()
        })
        .eq('id', selectedMenuItem.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Menu item updated successfully",
      });
      setIsEditModalOpen(false);
      setSelectedMenuItem(null);
      fetchMenuItems();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update menu item",
        variant: "destructive"
      });
    }
  };

  const handleDelete = async (itemId: string, itemName: string) => {
    if (!confirm(`Are you sure you want to delete "${itemName}"?`)) return;

    try {
      const { error } = await supabase
        .from('menu_items')
        .delete()
        .eq('id', itemId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Menu item deleted successfully",
      });
      fetchMenuItems();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete menu item",
        variant: "destructive"
      });
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>All Menu Items</CardTitle>
              <CardDescription>Manage menu items across all cafes</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button onClick={fetchMenuItems} variant="outline" size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
              <Button onClick={() => {
                setFormData({
                  cafe_id: '',
                  name: '',
                  description: '',
                  price: '',
                  category: '',
                  is_available: true,
                  out_of_stock: false,
                  preparation_time: '15',
                  is_vegetarian: true,
                  image_url: ''
                });
                setIsCreateModalOpen(true);
              }} size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Add Menu Item
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <Label>Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search menu items..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <Label>Filter by Cafe</Label>
              <Select value={selectedCafeFilter} onValueChange={setSelectedCafeFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Cafes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Cafes</SelectItem>
                  {cafes.map(cafe => (
                    <SelectItem key={cafe.id} value={cafe.id}>{cafe.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Filter by Category</Label>
              <Select value={selectedCategoryFilter} onValueChange={setSelectedCategoryFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map(cat => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Menu Items List */}
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No menu items found
            </div>
          ) : (
            <div className="space-y-2">
              {filteredItems.map((item) => (
                <Card key={item.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold">{item.name}</h3>
                          <Badge variant="outline">{item.cafe?.name || 'Unknown Cafe'}</Badge>
                          <Badge variant={item.is_available ? "default" : "secondary"}>
                            {item.is_available ? "Available" : "Unavailable"}
                          </Badge>
                          {item.out_of_stock && (
                            <Badge variant="destructive">Out of Stock</Badge>
                          )}
                          {item.is_vegetarian !== null && (
                            <Badge variant={item.is_vegetarian ? "default" : "secondary"}>
                              {item.is_vegetarian ? "Veg" : "Non-Veg"}
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 mt-1">{item.description || 'No description'}</p>
                        <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                          <span>Category: {item.category}</span>
                          <span>Price: ₹{item.price}</span>
                          {item.preparation_time && <span>Prep: {item.preparation_time} min</span>}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedMenuItem(item);
                            setFormData({
                              cafe_id: item.cafe_id,
                              name: item.name,
                              description: item.description || '',
                              price: item.price.toString(),
                              category: item.category,
                              is_available: item.is_available,
                              out_of_stock: item.out_of_stock,
                              preparation_time: item.preparation_time?.toString() || '15',
                              is_vegetarian: item.is_vegetarian ?? true,
                              image_url: item.image_url || ''
                            });
                            setIsEditModalOpen(true);
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(item.id, item.name)}
                        >
                          <Trash2 className="h-4 w-4" />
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

      {/* Create Menu Item Modal */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Menu Item</DialogTitle>
            <DialogDescription>Add a new menu item to a cafe</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="create-cafe">Cafe *</Label>
              <Select value={formData.cafe_id} onValueChange={(value) => setFormData({ ...formData, cafe_id: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a cafe" />
                </SelectTrigger>
                <SelectContent>
                  {cafes.map(cafe => (
                    <SelectItem key={cafe.id} value={cafe.id}>{cafe.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="create-name">Item Name *</Label>
              <Input
                id="create-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Cold Coffee"
              />
            </div>
            <div>
              <Label htmlFor="create-description">Description</Label>
              <textarea
                id="create-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full min-h-[80px] px-3 py-2 border rounded-md"
                placeholder="Item description..."
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="create-price">Price (₹) *</Label>
                <Input
                  id="create-price"
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              <div>
                <Label htmlFor="create-category">Category *</Label>
                <Input
                  id="create-category"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  placeholder="e.g., Beverages, Main Course"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="create-prep-time">Preparation Time (minutes)</Label>
                <Input
                  id="create-prep-time"
                  type="number"
                  value={formData.preparation_time}
                  onChange={(e) => setFormData({ ...formData, preparation_time: e.target.value })}
                  placeholder="15"
                />
              </div>
              <div>
                <Label htmlFor="create-image-url">Image URL</Label>
                <Input
                  id="create-image-url"
                  value={formData.image_url}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                  placeholder="https://..."
                />
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <Switch
                  id="create-available"
                  checked={formData.is_available}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_available: checked })}
                />
                <Label htmlFor="create-available">Available</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="create-out-of-stock"
                  checked={formData.out_of_stock}
                  onCheckedChange={(checked) => setFormData({ ...formData, out_of_stock: checked })}
                />
                <Label htmlFor="create-out-of-stock">Out of Stock</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="create-vegetarian"
                  checked={formData.is_vegetarian}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_vegetarian: checked })}
                />
                <Label htmlFor="create-vegetarian">Vegetarian</Label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate}>Create Menu Item</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Menu Item Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Menu Item</DialogTitle>
            <DialogDescription>Update menu item information</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="edit-cafe">Cafe</Label>
              <Select value={formData.cafe_id} onValueChange={(value) => setFormData({ ...formData, cafe_id: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {cafes.map(cafe => (
                    <SelectItem key={cafe.id} value={cafe.id}>{cafe.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="edit-name">Item Name *</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="edit-description">Description</Label>
              <textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full min-h-[80px] px-3 py-2 border rounded-md"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-price">Price (₹) *</Label>
                <Input
                  id="edit-price"
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="edit-category">Category *</Label>
                <Input
                  id="edit-category"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-prep-time">Preparation Time (minutes)</Label>
                <Input
                  id="edit-prep-time"
                  type="number"
                  value={formData.preparation_time}
                  onChange={(e) => setFormData({ ...formData, preparation_time: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="edit-image-url">Image URL</Label>
                <Input
                  id="edit-image-url"
                  value={formData.image_url}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                />
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <Switch
                  id="edit-available"
                  checked={formData.is_available}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_available: checked })}
                />
                <Label htmlFor="edit-available">Available</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="edit-out-of-stock"
                  checked={formData.out_of_stock}
                  onCheckedChange={(checked) => setFormData({ ...formData, out_of_stock: checked })}
                />
                <Label htmlFor="edit-out-of-stock">Out of Stock</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="edit-vegetarian"
                  checked={formData.is_vegetarian}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_vegetarian: checked })}
                />
                <Label htmlFor="edit-vegetarian">Vegetarian</Label>
              </div>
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

export default SuperAdminMenuItems;



