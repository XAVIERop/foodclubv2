import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { moveDb as supabase } from '@/lib/moveSupabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Bike, Car, ArrowLeft, Loader2, Camera, X } from 'lucide-react';
import { toast } from 'sonner';

const AddVehicle: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [shopId, setShopId] = useState<string | null>(null);
  const [vehicle, setVehicle] = useState({
    vehicle_type: '',
    model: '',
    vehicle_number: '',
    year: new Date().getFullYear().toString(),
    hourly_rate: '',
    daily_rate: '',
    weekly_rate: '',
    image_url: '',
  });
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const fetchShop = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from('rental_shops')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) {
        console.error('Error fetching shop:', error);
        toast.error('Failed to fetch shop information.');
        setLoading(false);
        return;
      }

      if (data) {
        setShopId(data.id);
      } else {
        // Shop doesn't exist - create a default one
        console.warn('No shop found for user, creating default shop');
        const { data: newShop, error: createError } = await supabase
          .from('rental_shops')
          .insert({
            user_id: user.id,
            shop_name: 'My Rental Shop',
            rating: 4.5
          })
          .select('id')
          .single();

        if (createError) {
          console.error('Error creating shop:', createError);
          toast.error('Failed to create shop. Please contact support.');
          navigate('/move/rental-dashboard');
        } else if (newShop) {
          setShopId(newShop.id);
          toast.success('Shop created successfully!');
        }
      }
    } catch (err) {
      console.error('Unexpected error fetching shop:', err);
      toast.error('An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  }, [user, navigate]);

  useEffect(() => {
    fetchShop();
  }, [fetchShop]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!user) return;
    
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size should be less than 5MB');
      return;
    }

    setUploadingPhoto(true);

    try {
      // Create preview first (so user sees the image immediately)
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);

      // Generate unique filename
      const fileExt = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const timestamp = Date.now();
      const randomStr = Math.random().toString(36).substring(2, 9);
      const fileName = `${user.id}/${timestamp}-${randomStr}.${fileExt}`;

      // Check if bucket exists
      const { data: buckets, error: listError } = await supabase.storage.listBuckets();
      
      if (listError) {
        console.error('Error listing buckets:', listError);
        toast.error('Unable to access storage. Please check your connection.');
        setUploadingPhoto(false);
        setPhotoPreview(null);
        return;
      }

      const bucketExists = buckets?.some(b => b.name === 'vehicle-photos');
      
      if (!bucketExists) {
        // Try to create bucket
        const { error: createError } = await supabase.storage.createBucket('vehicle-photos', {
          public: true,
          fileSizeLimit: 5242880, // 5MB
          allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
        });

        if (createError) {
          console.error('Bucket creation error:', createError);
          toast.error(
            'Storage bucket not set up. Please create the "vehicle-photos" bucket in Supabase Storage settings.',
            { duration: 6000 }
          );
          setUploadingPhoto(false);
          setPhotoPreview(null);
          return;
        }
      }

      // Upload file
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('vehicle-photos')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) {
        console.error('Upload error details:', {
          message: uploadError.message,
          statusCode: uploadError.statusCode,
          error: uploadError
        });

        // Provide specific error messages
        if (uploadError.message?.includes('Bucket not found') || uploadError.message?.includes('does not exist')) {
          toast.error(
            'Storage bucket "vehicle-photos" not found. Please create it in Supabase Dashboard > Storage.',
            { duration: 6000 }
          );
        } else if (uploadError.message?.includes('row-level security') || uploadError.message?.includes('RLS')) {
          toast.error(
            'Permission denied. Storage policies need to be configured. Check PHOTO_UPLOAD_SETUP.md for instructions.',
            { duration: 7000 }
          );
        } else if (uploadError.statusCode === '409') {
          toast.error('A file with this name already exists. Please try again.');
        } else {
          toast.error(`Upload failed: ${uploadError.message || 'Unknown error. Please try again.'}`, { duration: 5000 });
        }
        
        setUploadingPhoto(false);
        setPhotoPreview(null);
        return;
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('vehicle-photos')
        .getPublicUrl(fileName);

      if (!urlData?.publicUrl) {
        console.error('Failed to get public URL for:', fileName);
        toast.error('Upload succeeded but failed to get image URL. Please try again.');
        setUploadingPhoto(false);
        setPhotoPreview(null);
        return;
      }

      const publicUrl = urlData.publicUrl;
      setVehicle({ ...vehicle, image_url: publicUrl });
      toast.success('Photo uploaded successfully!');
      console.log('Photo uploaded successfully:', publicUrl);
    } catch (error: any) {
      console.error('Unexpected error uploading photo:', error);
      toast.error(`Unexpected error: ${error?.message || 'Please try again.'}`);
      setUploadingPhoto(false);
      setPhotoPreview(null);
    }
  };

  const handleRemovePhoto = () => {
    setPhotoPreview(null);
    setVehicle({ ...vehicle, image_url: '' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!shopId) {
      toast.error('Shop not found');
      return;
    }

    if (!vehicle.vehicle_type || !vehicle.model || !vehicle.vehicle_number || !vehicle.daily_rate) {
      toast.error('Please fill in all required fields');
      return;
    }

    setLoading(true);

    const { error } = await supabase.from('rental_vehicles').insert({
      shop_id: shopId,
      vehicle_type: vehicle.vehicle_type,
      model: vehicle.model,
      vehicle_number: vehicle.vehicle_number,
      year: vehicle.year ? parseInt(vehicle.year) : new Date().getFullYear(),
      image_url: vehicle.image_url || null,
      hourly_rate: vehicle.hourly_rate ? parseFloat(vehicle.hourly_rate) : null,
      daily_rate: parseFloat(vehicle.daily_rate),
      weekly_rate: vehicle.weekly_rate ? parseFloat(vehicle.weekly_rate) : null,
    });

    if (error) {
      console.error('Error adding vehicle:', error);
      toast.error(`Failed to add vehicle: ${error.message}`);
      setLoading(false);
      return;
    }

    toast.success('Vehicle added successfully!');
    setLoading(false);
    
    // Small delay to ensure toast is visible, then navigate
    setTimeout(() => {
      navigate('/move/my-vehicles', { replace: true });
    }, 500);
  };

  return (
    <div className="min-h-screen bg-[#F6F7F8] p-4 pb-20 animate-fade-in flex flex-col">
      <div className="flex items-center gap-3 mb-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h2 className="text-2xl font-bold text-foreground">Add Vehicle</h2>
          <p className="text-muted-foreground">List a new vehicle for rent</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 flex flex-col">
        <Card className="border border-[#E5E7EB] shadow-[0_1px_4px_rgba(15,23,42,0.06)] rounded-[10px] bg-white flex-1 flex flex-col">
          <CardContent className="p-4 sm:p-6 flex-1 flex flex-col">
            <div className="space-y-4 flex-1 overflow-y-auto">
              {/* Vehicle Photo Upload */}
              <div className="space-y-2">
                <Label>Vehicle Photo</Label>
                <div className="flex items-center gap-4">
                  <div className="relative">
                    {photoPreview ? (
                      <div className="relative">
                        <img
                          src={photoPreview}
                          alt="Vehicle preview"
                          className="w-32 h-32 object-cover rounded-lg border-2 border-[#E5E7EB]"
                        />
                        <button
                          type="button"
                          onClick={handleRemovePhoto}
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md hover:bg-red-600 transition-colors"
                          disabled={uploadingPhoto}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <label
                        htmlFor="vehicle-photo-upload"
                        className="cursor-pointer flex flex-col items-center justify-center w-32 h-32 border-2 border-dashed border-[#E5E7EB] rounded-lg hover:border-primary transition-colors"
                      >
                        {uploadingPhoto ? (
                          <Loader2 className="w-6 h-6 animate-spin text-primary" />
                        ) : (
                          <>
                            <Camera className="w-6 h-6 text-[#6B7280] mb-1" />
                            <span className="text-xs text-[#6B7280]">Add Photo</span>
                          </>
                        )}
                      </label>
                    )}
                    <input
                      id="vehicle-photo-upload"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handlePhotoUpload}
                      disabled={uploadingPhoto}
                    />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground">
                      Upload a clear photo of your vehicle. This will be visible to all students.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Vehicle Type *</Label>
                <Select
                  value={vehicle.vehicle_type}
                  onValueChange={(value) => setVehicle({ ...vehicle, vehicle_type: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Bike">Bike</SelectItem>
                    <SelectItem value="Scooty">Scooty</SelectItem>
                    <SelectItem value="Car">Car</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="model">Model / Name *</Label>
                <Input
                  id="model"
                  placeholder="e.g., Honda Activa, Royal Enfield Classic"
                  value={vehicle.model}
                  onChange={(e) => setVehicle({ ...vehicle, model: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="vehicle_number">Vehicle Number *</Label>
                <Input
                  id="vehicle_number"
                  placeholder="e.g., RJ14 AB 1234"
                  value={vehicle.vehicle_number}
                  onChange={(e) => setVehicle({ ...vehicle, vehicle_number: e.target.value })}
                  required
                />
                <p className="text-xs text-muted-foreground">Vehicle registration number</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="year">Year *</Label>
                <Input
                  id="year"
                  type="number"
                  placeholder="2024"
                  min="1900"
                  max={new Date().getFullYear() + 1}
                  value={vehicle.year}
                  onChange={(e) => setVehicle({ ...vehicle, year: e.target.value })}
                  required
                />
                <p className="text-xs text-muted-foreground">Vehicle manufacturing year</p>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="hourly">Hourly (₹)</Label>
                  <Input
                    id="hourly"
                    type="number"
                    placeholder="50"
                    value={vehicle.hourly_rate}
                    onChange={(e) => setVehicle({ ...vehicle, hourly_rate: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="daily">Daily (₹) *</Label>
                  <Input
                    id="daily"
                    type="number"
                    placeholder="300"
                    value={vehicle.daily_rate}
                    onChange={(e) => setVehicle({ ...vehicle, daily_rate: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="weekly">Weekly (₹)</Label>
                  <Input
                    id="weekly"
                    type="number"
                    placeholder="1500"
                    value={vehicle.weekly_rate}
                    onChange={(e) => setVehicle({ ...vehicle, weekly_rate: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-[#E5E7EB]">
              <Button
                type="submit"
                size="lg"
                className="w-full h-11 rounded-md bg-[#10B981] hover:bg-[#059669] text-white font-semibold"
                disabled={loading}
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  'Add Vehicle'
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
};

export default AddVehicle;
