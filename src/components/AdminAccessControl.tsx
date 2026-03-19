import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Lock } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';

interface AdminAccessControlProps {
  children: React.ReactNode;
}

const AdminAccessControl: React.FC<AdminAccessControlProps> = ({ children }) => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const isSuperAdmin = !!user && profile?.user_type === 'super_admin';

  if (isSuperAdmin) {
    return (
      <div className="min-h-screen pb-24 lg:pb-8">
        {/* Admin Header */}
        <div className="bg-gray-900 text-white p-4">
          <div className="max-w-7xl mx-auto flex justify-between items-center">
            <div>
              <h1 className="text-xl font-bold">Admin Dashboard</h1>
              <p className="text-gray-300">Welcome, {profile?.full_name || user?.email || 'Super Admin'}</p>
            </div>
          </div>
        </div>
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 pb-24 lg:pb-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 bg-gray-900 rounded-full flex items-center justify-center mb-4">
            <Lock className="h-6 w-6 text-white" />
          </div>
          <CardTitle className="text-2xl">Admin Access</CardTitle>
          <CardDescription>
            Super Admin role is required to access this dashboard.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertDescription>
              You are not authorized. Please sign in with a Super Admin account.
            </AlertDescription>
          </Alert>
          
          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>Note:</strong> Client-side passwords were removed for security.
              Access is now controlled by server-authenticated user roles.
            </p>
          </div>
          <Button className="w-full mt-4" onClick={() => navigate('/auth')}>
            Go to Login
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminAccessControl;
