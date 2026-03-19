import { useState, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Upload, X, Loader2, Plus, ImagePlus, Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createProperty, updateProperty, uploadPropertyImage, deletePropertyImage,
  getPropertyById,
} from '@/services/stayService';
import type { PropertyType } from '@/types/stay';
import { toast } from '@/hooks/use-toast';

const propertyTypes: { value: PropertyType; label: string }[] = [
  { value: 'hostel', label: 'Hostel' },
  { value: 'pg', label: 'PG' },
  { value: 'flat', label: 'Flat' },
  { value: 'airbnb', label: 'Short Stay' },
  { value: 'hotel', label: 'Hotel' },
];

const genderOptions = [
  { value: 'boys', label: 'Boys Only' },
  { value: 'girls', label: 'Girls Only' },
  { value: 'co-ed', label: 'Co-ed' },
];

const furnishingOptions = [
  { value: 'furnished', label: 'Fully Furnished' },
  { value: 'semi', label: 'Semi Furnished' },
  { value: 'unfurnished', label: 'Unfurnished' },
];

const roomOptions = [
  { value: 'single', label: 'Single Room' },
  { value: 'double', label: 'Double Sharing' },
  { value: 'shared', label: 'Triple Sharing' },
];

const amenityList = [
  { key: 'ac', label: 'AC' },
  { key: 'wifi', label: 'WiFi' },
  { key: 'laundry', label: 'Laundry' },
  { key: 'food', label: 'Meals' },
  { key: 'parking', label: 'Parking' },
  { key: 'gym', label: 'Gym' },
  { key: 'security', label: 'Security' },
  { key: 'powerBackup', label: 'Power Backup' },
];

export default function StayAddProperty() {
  const { id: editId } = useParams();
  const isEdit = !!editId;
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: existing } = useQuery({
    queryKey: ['stay-property', editId],
    queryFn: () => getPropertyById(editId!),
    enabled: isEdit,
  });

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [images, setImages] = useState<Array<{ id?: string; url: string; file?: File }>>([]);
  const [imagesLoaded, setImagesLoaded] = useState(false);

  // Load existing images when editing
  if (isEdit && existing && !imagesLoaded) {
    setImages(existing.images.map((img) => ({ id: img.id, url: img.imageUrl })));
    setImagesLoaded(true);
  }

  const [form, setForm] = useState({
    title: '',
    description: '',
    propertyType: 'hostel' as PropertyType,
    priceMonthly: '',
    priceDaily: '',
    securityDeposit: '',
    location: '',
    area: '',
    city: 'Jaipur',
    genderPreference: 'co-ed',
    furnishing: 'furnished',
    roomType: 'single',
    amenities: {} as Record<string, boolean>,
    contactPhone: '',
    contactWhatsapp: '',
    landmarks: '',
    rules: '',
  });
  const [formLoaded, setFormLoaded] = useState(false);

  if (isEdit && existing && !formLoaded) {
    setForm({
      title: existing.title,
      description: existing.description,
      propertyType: existing.propertyType,
      priceMonthly: String(existing.priceMonthly),
      priceDaily: existing.priceDaily ? String(existing.priceDaily) : '',
      securityDeposit: existing.securityDeposit ? String(existing.securityDeposit) : '',
      location: existing.location,
      area: existing.area,
      city: existing.city,
      genderPreference: existing.genderPreference,
      furnishing: existing.furnishing,
      roomType: existing.roomType,
      amenities: existing.amenities as unknown as Record<string, boolean>,
      contactPhone: existing.contactPhone || '',
      contactWhatsapp: existing.contactWhatsapp || '',
      landmarks: existing.nearbyLandmarks.join(', '),
      rules: existing.houseRules.join('\n'),
    });
    setFormLoaded(true);
  }

  const set = (key: string, value: any) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const newImages = files.map((f) => ({ url: URL.createObjectURL(f), file: f }));
    setImages((prev) => [...prev, ...newImages]);
    e.target.value = '';
  };

  const removeImage = (index: number) => {
    const img = images[index];
    if (img.id && isEdit) {
      deletePropertyImage(img.id);
    }
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!form.title || !form.location || !form.area || !form.priceMonthly) {
      toast({ title: 'Missing fields', description: 'Please fill in title, location, area, and monthly price.', variant: 'destructive' });
      return;
    }

    setSaving(true);

    const propertyData = {
      title: form.title,
      description: form.description,
      propertyType: form.propertyType,
      priceMonthly: Number(form.priceMonthly),
      priceDaily: form.priceDaily ? Number(form.priceDaily) : undefined,
      securityDeposit: form.securityDeposit ? Number(form.securityDeposit) : undefined,
      location: form.location,
      area: form.area,
      city: form.city,
      genderPreference: form.genderPreference,
      furnishing: form.furnishing,
      roomType: form.roomType,
      amenities: form.amenities,
      nearbyLandmarks: form.landmarks.split(',').map((s) => s.trim()).filter(Boolean),
      houseRules: form.rules.split('\n').map((s) => s.trim()).filter(Boolean),
      contactPhone: form.contactPhone || undefined,
      contactWhatsapp: form.contactWhatsapp || undefined,
    };

    try {
      let propertyId = editId;

      if (isEdit && editId) {
        const res = await updateProperty(editId, propertyData);
        if (!res.success) {
          toast({ title: 'Error', description: res.error, variant: 'destructive' });
          setSaving(false);
          return;
        }
      } else {
        const res = await createProperty(user.id, propertyData);
        if (!res.success || !res.propertyId) {
          toast({ title: 'Error', description: res.error, variant: 'destructive' });
          setSaving(false);
          return;
        }
        propertyId = res.propertyId;
      }

      // Upload new images
      const newImages = images.filter((img) => img.file);
      if (newImages.length > 0 && propertyId) {
        setUploading(true);
        for (let i = 0; i < newImages.length; i++) {
          await uploadPropertyImage(propertyId, newImages[i].file!, i);
        }
        setUploading(false);
      }

      qc.invalidateQueries({ queryKey: ['stay-owner-properties'] });
      qc.invalidateQueries({ queryKey: ['stay-property', propertyId] });
      toast({ title: isEdit ? 'Property updated!' : 'Property listed!' });
      navigate('/stay/owner');
    } catch (err) {
      toast({ title: 'Error', description: 'Something went wrong.', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-8 font-bnb tracking-[Trim]">
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
        <div className="container flex items-center gap-3 h-14">
          <Button variant="ghost" size="icon" asChild className="h-8 w-8">
            <Link to="/stay/owner"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <span className="font-semibold">{isEdit ? 'Edit Property' : 'Add Property'}</span>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="container max-w-2xl py-6 space-y-6">
        {/* Images */}
        <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Label className="text-base font-semibold mb-3 block">Photos</Label>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {images.map((img, i) => (
              <div key={i} className="relative aspect-square rounded-lg overflow-hidden bg-gray-100">
                <img src={img.url} alt="" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeImage(i)}
                  className="absolute top-1 right-1 h-6 w-6 rounded-full bg-black/60 text-white flex items-center justify-center"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="aspect-square rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center gap-1 text-gray-400 hover:border-[#FF385C] hover:text-[#FF385C] transition-colors"
            >
              <ImagePlus className="h-6 w-6" />
              <span className="text-xs">Add</span>
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleImageSelect}
          />
        </motion.section>

        {/* Basic Info */}
        <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="space-y-4">
          <h3 className="font-semibold text-base">Basic Info</h3>
          <div>
            <Label htmlFor="title">Property Title *</Label>
            <Input id="title" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Sunrise Boys Hostel" required />
          </div>
          <div>
            <Label htmlFor="desc">Description</Label>
            <textarea
              id="desc" value={form.description} onChange={(e) => set('description', e.target.value)}
              placeholder="Describe your property..."
              className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm resize-none h-24"
            />
          </div>
          <div>
            <Label>Property Type *</Label>
            <div className="flex flex-wrap gap-2 mt-1">
              {propertyTypes.map((t) => (
                <button
                  key={t.value} type="button"
                  onClick={() => set('propertyType', t.value)}
                  className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                    form.propertyType === t.value
                      ? 'bg-[#FF385C] text-white border-[#FF385C]'
                      : 'border-gray-300 hover:border-black'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </motion.section>

        {/* Location */}
        <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="space-y-4">
          <h3 className="font-semibold text-base">Location</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="location">Address / Locality *</Label>
              <Input id="location" value={form.location} onChange={(e) => set('location', e.target.value)} placeholder="e.g. Near MUJ Main Gate" required />
            </div>
            <div>
              <Label htmlFor="area">Area *</Label>
              <Input id="area" value={form.area} onChange={(e) => set('area', e.target.value)} placeholder="e.g. Dehmi Kalan" required />
            </div>
          </div>
          <div>
            <Label htmlFor="city">City</Label>
            <Input id="city" value={form.city} onChange={(e) => set('city', e.target.value)} />
          </div>
          <div>
            <Label htmlFor="landmarks">Nearby Landmarks (comma separated)</Label>
            <Input id="landmarks" value={form.landmarks} onChange={(e) => set('landmarks', e.target.value)} placeholder="MUJ Main Gate, D-Mart, Hospital" />
          </div>
        </motion.section>

        {/* Pricing */}
        <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="space-y-4">
          <h3 className="font-semibold text-base">Pricing</h3>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label htmlFor="price">Monthly Rent (₹) *</Label>
              <Input id="price" type="number" value={form.priceMonthly} onChange={(e) => set('priceMonthly', e.target.value)} placeholder="8500" required />
            </div>
            <div>
              <Label htmlFor="daily">Daily Rate (₹)</Label>
              <Input id="daily" type="number" value={form.priceDaily} onChange={(e) => set('priceDaily', e.target.value)} placeholder="500" />
            </div>
            <div>
              <Label htmlFor="deposit">Security Deposit (₹)</Label>
              <Input id="deposit" type="number" value={form.securityDeposit} onChange={(e) => set('securityDeposit', e.target.value)} placeholder="5000" />
            </div>
          </div>
        </motion.section>

        {/* Details */}
        <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="space-y-4">
          <h3 className="font-semibold text-base">Details</h3>
          <div>
            <Label>Gender Preference</Label>
            <div className="flex gap-2 mt-1">
              {genderOptions.map((g) => (
                <button
                  key={g.value} type="button"
                  onClick={() => set('genderPreference', g.value)}
                  className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                    form.genderPreference === g.value ? 'bg-[#FF385C] text-white border-[#FF385C]' : 'border-gray-300'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <Label>Furnishing</Label>
            <div className="flex gap-2 mt-1">
              {furnishingOptions.map((f) => (
                <button
                  key={f.value} type="button"
                  onClick={() => set('furnishing', f.value)}
                  className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                    form.furnishing === f.value ? 'bg-[#FF385C] text-white border-[#FF385C]' : 'border-gray-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <Label>Room Type</Label>
            <div className="flex gap-2 mt-1">
              {roomOptions.map((r) => (
                <button
                  key={r.value} type="button"
                  onClick={() => set('roomType', r.value)}
                  className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                    form.roomType === r.value ? 'bg-[#FF385C] text-white border-[#FF385C]' : 'border-gray-300'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        </motion.section>

        {/* Amenities */}
        <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="space-y-4">
          <h3 className="font-semibold text-base">Amenities</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {amenityList.map((a) => (
              <button
                key={a.key} type="button"
                onClick={() => set('amenities', { ...form.amenities, [a.key]: !form.amenities[a.key] })}
                className={`px-3 py-2 rounded-lg text-sm border transition-colors ${
                  form.amenities[a.key] ? 'bg-[#FF385C] border-[#FF385C] text-white' : 'border-gray-200'
                }`}
              >
                {a.label}
              </button>
            ))}
          </div>
        </motion.section>

        {/* House Rules */}
        <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="space-y-4">
          <h3 className="font-semibold text-base">House Rules</h3>
          <textarea
            value={form.rules} onChange={(e) => set('rules', e.target.value)}
            placeholder={"One rule per line:\nNo smoking inside rooms\nGate closes at 11 PM"}
            className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm resize-none h-24"
          />
        </motion.section>

        {/* Contact */}
        <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="space-y-4">
          <h3 className="font-semibold text-base">Contact Info</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="phone">Phone Number</Label>
              <Input id="phone" value={form.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} placeholder="+919876543210" />
            </div>
            <div>
              <Label htmlFor="whatsapp">WhatsApp Number</Label>
              <Input id="whatsapp" value={form.contactWhatsapp} onChange={(e) => set('contactWhatsapp', e.target.value)} placeholder="919876543210" />
            </div>
          </div>
        </motion.section>

        {/* Submit */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <Button
            type="submit"
            size="lg"
            className="w-full bg-[#FF385C] hover:bg-[#E61E4D] gap-2"
            disabled={saving || uploading}
          >
            {saving ? (
              <><Loader2 className="h-4 w-4 animate-spin" /> {uploading ? 'Uploading images...' : 'Saving...'}</>
            ) : isEdit ? (
              'Update Property'
            ) : (
              <><Plus className="h-4 w-4" /> List Property</>
            )}
          </Button>
        </motion.div>
      </form>
    </div>
  );
}
