import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { ArrowLeft } from 'lucide-react';
import StudentDashboard from '@/components/move/dashboards/StudentDashboard';

export default function MoveDashboard() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white md:bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-2 border-[#0f53fa] border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <div className="min-h-screen bg-white md:bg-gray-50">
      {/* Desktop header */}
      <div className="hidden md:block sticky top-16 z-30 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center h-14 gap-4">
            <button onClick={() => navigate('/move')} className="flex items-center gap-2 text-gray-500 hover:text-gray-700 text-sm">
              <ArrowLeft className="h-4 w-4" />
              Back to Move
            </button>
            <span className="text-gray-900 font-semibold">Solo Cab Booking</span>
          </div>
        </div>
      </div>

      {/* Mobile header */}
      <div className="md:hidden sticky top-0 z-40 bg-white border-b border-gray-200">
        <div className="flex items-center gap-3 px-4 py-3">
          <button onClick={() => navigate('/move')} className="p-1">
            <ArrowLeft className="h-5 w-5 text-gray-900" />
          </button>
          <span className="text-gray-900 text-sm font-medium">Solo Cab Booking</span>
        </div>
      </div>

      <StudentDashboard />
    </div>
  );
}
