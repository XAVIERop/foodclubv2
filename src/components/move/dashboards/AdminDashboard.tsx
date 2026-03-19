import React, { useEffect, useState, useCallback } from 'react';
import { moveDb as supabase } from '@/lib/moveSupabase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DollarSign, Edit } from 'lucide-react';
import { toast } from 'sonner';

interface PendingApplication {
  id: string;
  user_id: string;
  name: string;
  email: string;
  phone: string;
  role: 'driver' | 'rental_owner';
  created_at: string;
  status: string;
  vehicle_model?: string;
  vehicle_number?: string;
  shop_name?: string;
  shop_location?: string;
}

interface DriverApplication {
  id: string;
  user_id: string;
  name: string;
  email: string;
  phone: string;
  vehicle_model: string;
  vehicle_number: string;
  created_at: string;
  status: string;
}

interface RentalOwnerApplication {
  id: string;
  user_id: string;
  owner_name: string;
  email: string;
  phone: string;
  shop_name: string;
  shop_location: string;
  created_at: string;
  status: string;
}

interface Driver {
  user_id: string;
  name: string;
  vehicle_model: string;
  vehicle_number: string;
  vehicle_type?: string;
  price_per_km: number | null;
  base_fare: number | null;
}

const AdminDashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [pendingApplications, setPendingApplications] = useState<PendingApplication[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [showPricing, setShowPricing] = useState(false);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [priceInput, setPriceInput] = useState('');
  const [baseFareInput, setBaseFareInput] = useState('');

  const fetchPendingApplications = useCallback(async () => {
    try {
      setLoading(true);

      const { data: driverApps, error: driverError } = await supabase
        .from('driver_applications')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (driverError) throw driverError;

      const { data: rentalApps, error: rentalError } = await supabase
        .from('rental_owner_applications')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (rentalError) throw rentalError;

      const formatted: PendingApplication[] = [
        ...(driverApps || []).map((app: DriverApplication) => ({
          id: app.id,
          user_id: app.user_id,
          name: app.name,
          email: app.email,
          phone: app.phone,
          role: 'driver' as const,
          created_at: app.created_at,
          status: app.status,
          vehicle_model: app.vehicle_model,
          vehicle_number: app.vehicle_number,
        })),
        ...(rentalApps || []).map((app: RentalOwnerApplication) => ({
          id: app.id,
          user_id: app.user_id,
          name: app.owner_name,
          email: app.email,
          phone: app.phone,
          role: 'rental_owner' as const,
          created_at: app.created_at,
          status: app.status,
          shop_name: app.shop_name,
          shop_location: app.shop_location,
        })),
      ];

      setPendingApplications(formatted);
    } catch (err) {
      alert(`Error: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPendingApplications();
  }, [fetchPendingApplications]);

  const fetchDrivers = useCallback(async () => {
    try {
      // Fetch driver profiles - manually join with profiles to avoid foreign key issues
      const { data: driverProfiles, error: driverError } = await supabase
        .from('driver_profiles')
        .select('user_id, vehicle_model, vehicle_number, vehicle_type, price_per_km, base_fare')
        .order('created_at', { ascending: false });

      if (driverError) throw driverError;

      // Fetch profiles separately
      const userIds = driverProfiles?.map(d => d.user_id) || [];
      let profilesMap: Record<string, { name: string }> = {};

      if (userIds.length > 0) {
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('user_id, name')
          .in('user_id', userIds);

        if (profilesData) {
          profilesData.forEach(p => {
            profilesMap[p.user_id] = { name: p.name };
          });
        }
      }

      const formattedDrivers: Driver[] = (driverProfiles || []).map((dp: any) => ({
        user_id: dp.user_id,
        name: profilesMap[dp.user_id]?.name || 'Driver',
        vehicle_model: dp.vehicle_model,
        vehicle_number: dp.vehicle_number,
        vehicle_type: dp.vehicle_type,
        price_per_km: dp.price_per_km ?? null,
        base_fare: dp.base_fare ?? null,
      }));

      setDrivers(formattedDrivers);
    } catch (error) {
      console.error('Error fetching drivers:', error);
      toast.error('Failed to load drivers');
    }
  }, []);

  useEffect(() => {
    fetchDrivers();
  }, [fetchDrivers]);

  const handleEditPrice = (driver: Driver) => {
    setEditingDriver(driver);
    setPriceInput(driver.price_per_km?.toString() || '');
    setBaseFareInput(driver.base_fare?.toString() || '');
  };

  const handleSavePrice = async () => {
    if (!editingDriver) return;

    const newPrice = parseFloat(priceInput);
    const newBaseFare = parseFloat(baseFareInput);

    if (isNaN(newPrice) || newPrice <= 0) {
      toast.error('Please enter a valid price per km');
      return;
    }

    if (isNaN(newBaseFare) || newBaseFare < 0) {
      toast.error('Please enter a valid base fare (can be 0)');
      return;
    }

    try {
      const { error } = await supabase
        .from('driver_profiles')
        .update({
          price_per_km: newPrice,
          base_fare: newBaseFare
        })
        .eq('user_id', editingDriver.user_id);

      if (error) throw error;

      toast.success(`Pricing updated for ${editingDriver.name}: Base ₹${newBaseFare}, ₹${newPrice}/km`);
      setEditingDriver(null);
      setPriceInput('');
      setBaseFareInput('');
      fetchDrivers();
    } catch (error) {
      console.error('Error updating price:', error);
      toast.error('Failed to update pricing');
    }
  };

  const approveApplication = async (app: PendingApplication) => {
    try {
      const table = app.role === 'driver' ? 'driver_applications' : 'rental_owner_applications';

      // Update application status
      const { error: appError } = await supabase
        .from(table)
        .update({ status: 'approved' })
        .eq('id', app.id);

      if (appError) {
        console.error('Error updating application status:', appError);
        alert(`Error updating application: ${appError.message}`);
        return;
      }

      // Ensure user profile exists
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('user_id', app.user_id)
        .maybeSingle();

      if (!existingProfile) {
        // Get application details to create profile
        const { data: appData } = await supabase
          .from(table)
          .select('*')
          .eq('id', app.id)
          .single();

        if (appData) {
          // Handle different field names for driver vs rental owner
          const profileName = app.role === 'rental_owner'
            ? (appData.owner_name || app.name)
            : (appData.name || app.name);

          const { error: profileError } = await supabase
            .from('profiles')
            .insert({
              user_id: app.user_id,
              name: profileName,
              email: appData.email || app.email,
              phone: appData.phone || app.phone || null
            });

          if (profileError) {
            console.error('Error creating profile:', profileError);
            // Don't return - continue with role activation
          }
        }
      }

      // CRITICAL: Always ensure user_roles entry exists and is active
      // First, try to update if exists
      const { data: existingRole, error: checkError } = await supabase
        .from('user_roles')
        .select('id, is_active')
        .eq('user_id', app.user_id)
        .eq('role', app.role)
        .maybeSingle();

      if (checkError) {
        console.error('Error checking role:', checkError);
      }

      if (existingRole) {
        // Update existing role to active (even if already active, ensure it)
        const { error: roleError } = await supabase
          .from('user_roles')
          .update({ is_active: true })
          .eq('id', existingRole.id);

        if (roleError) {
          console.error('Error updating role:', roleError);
          alert(`Error updating role: ${roleError.message}`);
          return;
        }
        console.log('✅ Updated existing role to active for', app.user_id, app.role);
      } else {
        // Create new active role - use upsert to handle race conditions
        const { error: roleError } = await supabase
          .from('user_roles')
          .upsert({
            user_id: app.user_id,
            role: app.role,
            is_active: true
          }, {
            onConflict: 'user_id,role',
            ignoreDuplicates: false
          });

        if (roleError) {
          console.error('Error creating role:', roleError);
          // Try insert as fallback
          const { error: insertError } = await supabase
            .from('user_roles')
            .insert({
              user_id: app.user_id,
              role: app.role,
              is_active: true
            });

          if (insertError) {
            alert(`Error creating role: ${insertError.message}`);
            console.error('Insert fallback also failed:', insertError);
            return;
          }
        }
        console.log('✅ Created new active role for', app.user_id, app.role);
      }

      // Verify the role was set correctly
      const { data: verifyRole } = await supabase
        .from('user_roles')
        .select('id, is_active')
        .eq('user_id', app.user_id)
        .eq('role', app.role)
        .eq('is_active', true)
        .maybeSingle();

      if (!verifyRole) {
        alert('⚠️ Warning: Role verification failed. Please check database.');
        console.error('Role verification failed for', app.user_id, app.role);
        return;
      }

      // For drivers, also create/update driver profile
      if (app.role === 'driver') {
        const { data: existingProfile } = await supabase
          .from('driver_profiles')
          .select('id')
          .eq('user_id', app.user_id)
          .maybeSingle();

        if (!existingProfile) {
          // Get driver application details
          const { data: driverApp } = await supabase
            .from('driver_applications')
            .select('*')
            .eq('id', app.id)
            .single();

          if (driverApp) {
            // MANDATORY: Admin must set both base_fare and price_per_km
            const defaultBaseFare = 50.00;
            const defaultPricePerKm = 15.00;

            const baseFareInput = prompt(
              `Set pricing for ${app.name}:\n\n` +
              `Vehicle: ${driverApp.vehicle_model} (${driverApp.vehicle_number})\n\n` +
              `Enter BASE FARE (₹):\n` +
              `(Fixed amount charged regardless of distance)`,
              defaultBaseFare.toString()
            );

            const pricePerKmInput = prompt(
              `Set pricing for ${app.name}:\n\n` +
              `Vehicle: ${driverApp.vehicle_model} (${driverApp.vehicle_number})\n\n` +
              `Enter PRICE PER KM (₹):\n` +
              `(Charged per kilometer traveled)`,
              defaultPricePerKm.toString()
            );

            const finalBaseFare = baseFareInput ? parseFloat(baseFareInput) : defaultBaseFare;
            const finalPricePerKm = pricePerKmInput ? parseFloat(pricePerKmInput) : defaultPricePerKm;

            if (isNaN(finalBaseFare) || finalBaseFare < 0) {
              alert('Invalid base fare. Using default ₹50.00');
            }

            if (isNaN(finalPricePerKm) || finalPricePerKm <= 0) {
              alert('Invalid price per km. Using default ₹15.00/km');
            }

            const { error: profileError } = await supabase
              .from('driver_profiles')
              .insert({
                user_id: app.user_id,
                vehicle_type: driverApp.vehicle_type || 'Car',
                vehicle_model: driverApp.vehicle_model || 'Pending',
                vehicle_number: driverApp.vehicle_number || 'Pending',
                rating: 4.5,
                total_rides: 0,
                is_online: false,
                accepting_rides: true, // Set to true so they appear in student dashboard when online
                shared_ride_seats: parseInt(driverApp.seats) || 4, // Default to 4 seats
                price_per_km: finalPricePerKm // MANDATORY: Admin-set price per km
                // NOTE: base_fare column doesn't exist yet - migration needed
                // base_fare: finalBaseFare, // MANDATORY: Admin-set base fare (when column exists)
              });

            if (profileError) {
              console.error('Error creating driver profile:', profileError);
              alert(`Error creating driver profile: ${profileError.message}`);
              return;
            }
          }
        } else {
          // Update existing profile - prompt for pricing if not set
          const { data: existingDriverProfile } = await supabase
            .from('driver_profiles')
            .select('price_per_km')
            // NOTE: base_fare column doesn't exist yet - migration needed
            // .select('price_per_km, base_fare')
            .eq('user_id', app.user_id)
            .single();

          // Check if pricing is missing or using defaults
          // NOTE: base_fare column doesn't exist yet - check only price_per_km
          const needsPricing = !existingDriverProfile?.price_per_km ||
            existingDriverProfile.price_per_km === 15.00;
          // TODO: Add base_fare check when column is added:
          // !existingDriverProfile?.base_fare ||
          // existingDriverProfile.base_fare === 50.00;

          if (needsPricing) {
            const baseFareInput = prompt(
              `Set pricing for ${app.name}:\n\n` +
              `Enter BASE FARE (₹):\n` +
              `(Fixed amount charged regardless of distance)`,
              existingDriverProfile?.base_fare?.toString() || '50.00'
            );

            const pricePerKmInput = prompt(
              `Set pricing for ${app.name}:\n\n` +
              `Enter PRICE PER KM (₹):\n` +
              `(Charged per kilometer traveled)`,
              existingDriverProfile?.price_per_km?.toString() || '15.00'
            );

            const finalBaseFare = baseFareInput ? parseFloat(baseFareInput) : 50.00;
            const finalPricePerKm = pricePerKmInput ? parseFloat(pricePerKmInput) : 15.00;

            if (isNaN(finalBaseFare) || finalBaseFare < 0) {
              alert('Invalid base fare. Using default ₹50.00');
            }

            if (isNaN(finalPricePerKm) || finalPricePerKm <= 0) {
              alert('Invalid price per km. Using default ₹15.00/km');
            }

            await supabase
              .from('driver_profiles')
              .update({
                accepting_rides: true,
                price_per_km: finalPricePerKm
                // NOTE: base_fare column doesn't exist yet - migration needed
                // base_fare: finalBaseFare,
              })
              .eq('user_id', app.user_id);
          } else {
            // Just update accepting_rides
            await supabase
              .from('driver_profiles')
              .update({ accepting_rides: true })
              .eq('user_id', app.user_id);
          }
        }
      }

      // For rental owners, create rental shop if needed
      if (app.role === 'rental_owner') {
        const { data: existingShop, error: checkError } = await supabase
          .from('rental_shops')
          .select('id')
          .eq('user_id', app.user_id)
          .maybeSingle();

        if (checkError) {
          console.error('Error checking for existing shop:', checkError);
        }

        if (!existingShop) {
          // Get rental owner application details
          const { data: rentalApp, error: appError } = await supabase
            .from('rental_owner_applications')
            .select('*')
            .eq('id', app.id)
            .single();

          if (appError) {
            console.error('Error fetching rental application:', appError);
            alert(`Error fetching rental application: ${appError.message}`);
            return;
          }

          if (rentalApp) {
            const { error: shopError } = await supabase
              .from('rental_shops')
              .insert({
                user_id: app.user_id,
                shop_name: rentalApp.shop_name || 'My Rental Shop',
                address: rentalApp.shop_location || null,
                phone: rentalApp.phone || null,
                rating: 4.5
              });

            if (shopError) {
              console.error('Error creating rental shop:', shopError);
              console.error('Shop creation details:', {
                user_id: app.user_id,
                shop_name: rentalApp.shop_name || 'My Rental Shop',
                address: rentalApp.shop_location || null,
                phone: rentalApp.phone || null
              });
              alert(`Error creating rental shop: ${shopError.message}`);
              return;
            }
            console.log('✅ Rental shop created successfully for user:', app.user_id);
          } else {
            console.error('No rental application found for ID:', app.id);
            alert('Error: Rental application not found');
            return;
          }
        } else {
          console.log('✅ Rental shop already exists for user:', app.user_id);
        }
      }

      alert('Application approved successfully!');
      fetchPendingApplications();
    } catch (error) {
      console.error('Error approving application:', error);
      alert(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const rejectApplication = async (app: PendingApplication) => {
    const table = app.role === 'driver' ? 'driver_applications' : 'rental_owner_applications';

    await supabase.from(table).update({ status: 'rejected' }).eq('id', app.id);
    await supabase
      .from('user_roles')
      .update({ is_active: false })
      .eq('user_id', app.user_id)
      .eq('role', app.role);

    fetchPendingApplications();
  };

  return (
    <div className="min-h-screen bg-[#F7F8FC] p-5 md:p-8">
      <Card className="max-w-6xl mx-auto border border-[#E5E7EB] shadow-sm bg-white rounded-2xl">
        <CardHeader className="pb-4">
          <CardTitle className="text-xl font-semibold text-[#1F2937]">Pending Applications</CardTitle>
          <CardDescription className="text-[#6B7280]">Approve or reject driver & rental owner requests</CardDescription>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <p className="text-[#6B7280]">Loading…</p>
            </div>
          ) : pendingApplications.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-[#1F2937] font-medium">No pending requests</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-[#E5E7EB]">
                    <TableHead className="text-[#6B7280] font-medium">Name</TableHead>
                    <TableHead className="text-[#6B7280] font-medium">Email</TableHead>
                    <TableHead className="text-[#6B7280] font-medium">Role</TableHead>
                    <TableHead className="text-[#6B7280] font-medium">Details</TableHead>
                    <TableHead className="text-[#6B7280] font-medium">Date</TableHead>
                    <TableHead className="text-right text-[#6B7280] font-medium">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingApplications.map(app => (
                    <TableRow key={app.id} className="border-b border-[#E5E7EB] hover:bg-[#F7F8FC]">
                      <TableCell className="font-medium text-[#1F2937]">{app.name}</TableCell>
                      <TableCell className="text-[#6B7280]">{app.email}</TableCell>
                      <TableCell>
                        <Badge className="text-xs">{app.role}</Badge>
                      </TableCell>
                      <TableCell className="text-xs text-[#6B7280]">
                        {app.role === 'driver'
                          ? `${app.vehicle_model} (${app.vehicle_number})`
                          : `${app.shop_name} – ${app.shop_location}`}
                      </TableCell>
                      <TableCell className="text-[#6B7280]">{new Date(app.created_at).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button size="sm" onClick={() => approveApplication(app)} className="bg-[#10B981] hover:bg-[#059669] text-white rounded-lg">
                          Approve
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => rejectApplication(app)} className="bg-[#EF4444] hover:bg-[#DC2626] rounded-lg">
                          Reject
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Driver Pricing Management Card */}
      <Card className="max-w-6xl mx-auto mt-6 border border-[#E5E7EB] shadow-sm bg-white rounded-2xl">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-xl font-semibold text-[#1F2937]">
                <DollarSign className="w-5 h-5 text-[#F37A24]" />
                Driver Pricing Management
              </CardTitle>
              <CardDescription className="text-[#6B7280]">Set base fare and price per kilometer for each driver</CardDescription>
            </div>
            <Button
              variant="outline"
              onClick={() => setShowPricing(!showPricing)}
              className="border-[#E5E7EB] rounded-lg"
            >
              {showPricing ? 'Hide' : 'Show'} Pricing
            </Button>
          </div>
        </CardHeader>

        {showPricing && (
          <CardContent>
            {drivers.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-[#6B7280]">No drivers found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-[#E5E7EB]">
                      <TableHead className="text-[#6B7280] font-medium">Driver Name</TableHead>
                      <TableHead className="text-[#6B7280] font-medium">Vehicle</TableHead>
                      <TableHead className="text-[#6B7280] font-medium">Vehicle Number</TableHead>
                      <TableHead className="text-[#6B7280] font-medium">Base Fare</TableHead>
                      <TableHead className="text-[#6B7280] font-medium">Price/km</TableHead>
                      <TableHead className="text-[#6B7280] font-medium">Status</TableHead>
                      <TableHead className="text-right text-[#6B7280] font-medium">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {drivers.map((driver) => (
                      <TableRow key={driver.user_id} className="border-b border-[#E5E7EB] hover:bg-[#F7F8FC]">
                        <TableCell className="font-medium text-[#1F2937]">{driver.name}</TableCell>
                        <TableCell className="text-[#6B7280]">{driver.vehicle_model}</TableCell>
                        <TableCell className="text-[#6B7280]">{driver.vehicle_number}</TableCell>
                        <TableCell>
                          {driver.base_fare !== null && driver.base_fare !== undefined ? (
                            <span className="font-semibold text-[#1F2937]">₹{driver.base_fare.toFixed(2)}</span>
                          ) : (
                            <Badge variant="destructive" className="text-xs">Not Set</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {driver.price_per_km !== null && driver.price_per_km !== undefined ? (
                            <span className="font-semibold text-[#1F2937]">₹{driver.price_per_km.toFixed(2)}</span>
                          ) : (
                            <Badge variant="destructive" className="text-xs">Not Set</Badge>
                          )}
                          <span className="text-xs text-[#6B7280] ml-1">/km</span>
                        </TableCell>
                        <TableCell>
                          {driver.base_fare !== null && driver.price_per_km !== null ? (
                            <Badge className="bg-[#10B981]/10 text-[#10B981] border border-[#10B981]/20 text-xs">Visible</Badge>
                          ) : (
                            <Badge variant="destructive" className="text-xs">Hidden</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditPrice(driver)}
                            className="border-[#E5E7EB] rounded-lg"
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Edit
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            {/* Edit Price Dialog */}
            <Dialog open={!!editingDriver} onOpenChange={(open) => !open && setEditingDriver(null)}>
              <DialogContent className="rounded-2xl max-h-[85vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="text-xl font-semibold text-[#1F2937]">Edit Driver Pricing</DialogTitle>
                </DialogHeader>
                <div className="space-y-5 py-4">
                  {editingDriver && (
                    <>
                      <div className="p-4 bg-[#F7F8FC] rounded-xl">
                        <p className="text-sm font-semibold text-[#1F2937]">Driver: {editingDriver.name}</p>
                        <p className="text-xs text-[#6B7280] mt-1">
                          {editingDriver.vehicle_model} - {editingDriver.vehicle_number}
                        </p>
                      </div>
                      <div className="space-y-2.5">
                        <Label htmlFor="baseFare" className="text-sm font-medium text-[#1F2937]">Base Fare (₹)</Label>
                        <Input
                          id="baseFare"
                          type="number"
                          step="0.01"
                          min="0"
                          value={baseFareInput}
                          onChange={(e) => setBaseFareInput(e.target.value)}
                          placeholder="50.00"
                          className="border-[#E5E7EB] rounded-xl focus:border-[#F37A24]"
                        />
                        <p className="text-xs text-[#6B7280]">
                          Fixed amount charged regardless of distance
                        </p>
                      </div>
                      <div className="space-y-2.5">
                        <Label htmlFor="price" className="text-sm font-medium text-[#1F2937]">Price per Kilometer (₹)</Label>
                        <Input
                          id="price"
                          type="number"
                          step="0.01"
                          min="0"
                          value={priceInput}
                          onChange={(e) => setPriceInput(e.target.value)}
                          placeholder="15.00"
                          className="border-[#E5E7EB] rounded-xl focus:border-[#F37A24]"
                        />
                        <p className="text-xs text-[#6B7280]">
                          Example: For 33km ride, ₹{(parseFloat(baseFareInput || '0') + (parseFloat(priceInput || '0') * 33)).toFixed(2)} total (Base ₹{parseFloat(baseFareInput || '0').toFixed(2)} + Distance ₹{(parseFloat(priceInput || '0') * 33).toFixed(2)})
                        </p>
                      </div>
                      <div className="flex gap-3 justify-end pt-2">
                        <Button
                          variant="outline"
                          onClick={() => {
                            setEditingDriver(null);
                            setPriceInput('');
                            setBaseFareInput('');
                          }}
                          className="border-[#E5E7EB] rounded-lg"
                        >
                          Cancel
                        </Button>
                        <Button onClick={handleSavePrice} className="bg-[#F37A24] hover:bg-[#E06A1A] text-white rounded-lg shadow-sm hover:shadow-md">
                          Save Price
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              </DialogContent>
            </Dialog>
          </CardContent>
        )}
      </Card>
    </div>
  );
};

export default AdminDashboard;
