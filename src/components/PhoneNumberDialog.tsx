import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Phone, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface PhoneNumberDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  userEmail?: string;
}

const PhoneNumberDialog = ({ isOpen, onClose, onSuccess, userEmail }: PhoneNumberDialogProps) => {
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { toast } = useToast();

  const validatePhone = (phoneNumber: string): boolean => {
    // Remove all non-digit characters
    const digitsOnly = phoneNumber.replace(/\D/g, '');
    // Check if it's 10 digits (Indian phone number)
    return digitsOnly.length === 10;
  };

  const formatPhone = (value: string): string => {
    // Remove all non-digit characters
    const digitsOnly = value.replace(/\D/g, '');
    // Limit to 10 digits
    const limited = digitsOnly.slice(0, 10);
    return limited;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!phone || phone.trim() === '') {
      setError('Phone number is required');
      return;
    }

    const formattedPhone = formatPhone(phone);
    if (!validatePhone(formattedPhone)) {
      setError('Please enter a valid 10-digit phone number');
      return;
    }

    setLoading(true);

    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not found');
      }

      // Update profile with phone number
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ 
          phone: formattedPhone,
          updated_at: new Date().toISOString()
        })
        .eq('id', user.id);

      if (updateError) throw updateError;

      // Also update user metadata
      const { error: metadataError } = await supabase.auth.updateUser({
        data: {
          phone: formattedPhone
        }
      });

      if (metadataError) {
        console.warn('Failed to update user metadata:', metadataError);
        // Don't fail if metadata update fails
      }

      toast({
        title: "Phone number added",
        description: "Your phone number has been saved successfully.",
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      console.error('Error updating phone number:', err);
      setError(err.message || 'Failed to save phone number. Please try again.');
      toast({
        title: "Error",
        description: err.message || "Failed to save phone number. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Phone className="w-5 h-5 text-primary" />
            Add Phone Number
          </DialogTitle>
          <DialogDescription>
            We need your phone number to contact you about your orders and delivery updates.
            {userEmail && (
              <span className="block mt-1 text-xs text-muted-foreground">
                Signed in as: {userEmail}
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="Enter your 10-digit phone number"
              value={phone}
              onChange={(e) => {
                const formatted = formatPhone(e.target.value);
                setPhone(formatted);
                setError('');
              }}
              maxLength={10}
              className={error ? 'border-red-500' : ''}
              disabled={loading}
              autoFocus
            />
            {error && (
              <div className="flex items-center gap-2 text-sm text-red-600">
                <AlertCircle className="w-4 h-4" />
                <span>{error}</span>
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Enter your 10-digit mobile number (e.g., 9876543210)
            </p>
          </div>

          <div className="flex gap-2 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              Skip for now
            </Button>
            <Button
              type="submit"
              disabled={loading || !phone || phone.length !== 10}
            >
              {loading ? 'Saving...' : 'Save Phone Number'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default PhoneNumberDialog;












