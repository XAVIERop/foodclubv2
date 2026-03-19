import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, Bike } from 'lucide-react';
import { toast } from 'sonner';

export default function MoveRentalSignup() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [shopName, setShopName] = useState('');

  if (!user) {
    navigate('/auth');
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim()) {
      toast.error('Please enter your shop name');
      return;
    }

    setLoading(true);
    try {
      const { error } = await (supabase as any)
        .from('rental_owner_applications')
        .insert({
          user_id: user.id,
          shop_name: shopName.trim(),
        });

      if (error) throw error;

      toast.success('Application submitted! You will be notified once approved.');
      navigate('/move');
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit application');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-md mx-auto space-y-4">
        <Button variant="ghost" onClick={() => navigate('/move')}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back
        </Button>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-orange-100 flex items-center justify-center">
                <Bike className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <CardTitle>List Your Vehicles</CardTitle>
                <CardDescription>Register your rental shop and start listing vehicles</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Shop / Business Name</Label>
                <Input
                  placeholder="e.g. Campus Rentals, MUJ Bikes"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                />
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Submitting...' : 'Submit Application'}
              </Button>

              <p className="text-xs text-muted-foreground text-center">
                Your application will be reviewed by an admin before approval.
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
