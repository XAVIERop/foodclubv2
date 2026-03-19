import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { Bell, MessageSquare, X } from 'lucide-react';
import { useState } from 'react';

export default function MoveInbox() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showBanner, setShowBanner] = useState(true);

  if (!user) {
    return (
      <div className="min-h-screen bg-white md:bg-gray-50 flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-gray-500 mb-4">Sign in to see your messages</p>
          <button onClick={() => navigate('/auth')} className="bg-[#0f53fa] text-white px-6 py-3 rounded-xl font-medium">
            Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white md:bg-gray-50">
      {/* ========== DESKTOP ========== */}
      <div className="hidden md:block">
        <div className="max-w-2xl mx-auto py-10 px-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">Inbox</h1>

          {showBanner && (
            <div className="mb-6 bg-blue-50 border border-blue-100 rounded-xl p-5">
              <div className="flex items-start gap-3">
                <Bell className="h-5 w-5 text-[#0f53fa] flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-gray-900 text-sm font-medium">Notifications are disabled</p>
                  <p className="text-gray-500 text-xs mt-0.5">Activate them to be notified about new messages</p>
                  <button className="mt-3 bg-[#0f53fa] text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-[#0040e0] transition-colors">
                    Turn on push notifications
                  </button>
                </div>
                <button onClick={() => setShowBanner(false)} className="p-1 hover:bg-gray-100 rounded">
                  <X className="h-4 w-4 text-gray-400" />
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-col items-center justify-center px-8 py-16 text-center bg-white rounded-2xl border border-gray-200">
            <MessageSquare className="h-16 w-16 text-gray-200 mb-4" />
            <p className="text-gray-500 text-sm max-w-sm">
              No messages right now. Book or publish a ride to contact other members.
              If you have an upcoming ride, feel free to contact who you're travelling with!
            </p>
          </div>
        </div>
      </div>

      {/* ========== MOBILE ========== */}
      <div className="md:hidden min-h-[100dvh] bg-gray-50 pb-24">
        <div className="px-5 pt-12 pb-4 bg-white shadow-sm rounded-b-3xl relative z-10 mb-4">
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Inbox</h1>
        </div>

        {showBanner && (
          <div className="mx-5 mb-4 bg-white border border-gray-100 shadow-sm rounded-2xl p-4">
            <div className="flex items-start gap-3">
              <Bell className="h-5 w-5 text-gray-900 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-gray-900 text-sm font-bold">Notifications are disabled</p>
                <p className="text-gray-500 font-medium text-xs mt-0.5">Activate them to be notified about new messages</p>
                <button className="mt-3 w-full bg-gray-900 text-white text-sm font-bold py-3 rounded-xl hover:bg-black transition-colors active:scale-95">
                  Turn on push notifications
                </button>
              </div>
              <button onClick={() => setShowBanner(false)} className="p-1">
                <X className="h-4 w-4 text-gray-400" />
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-col items-center justify-center px-8 py-16 text-center mt-6">
          <div className="w-32 h-32 mb-6 bg-gray-100 rounded-full flex items-center justify-center shadow-inner">
             <MessageSquare className="h-12 w-12 text-gray-300" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">No messages right now.</h2>
          <p className="text-gray-500 font-medium text-sm">
            Book or publish a ride to contact other members.
            If you have an upcoming ride, feel free to contact who you're travelling with!
          </p>
        </div>
      </div>
    </div>
  );
}
