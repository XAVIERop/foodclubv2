import { Link } from 'react-router-dom';
import { ArrowLeft, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';

export default function StayInbox() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0 font-bnb tracking-[Trim]">
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" asChild className="h-8 w-8">
              <Link to="/stay">
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </Button>
            <span className="font-semibold text-lg">Inbox</span>
          </div>
        </div>
      </header>

      <div className="container py-8">
        <div className="flex flex-col items-center justify-center py-24 text-center px-4 max-w-md mx-auto">
          <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-6">
            <MessageSquare className="h-8 w-8 text-gray-400" />
          </div>
          <h2 className="text-2xl font-bold mb-2">
            {!user ? 'Sign in to see messages' : 'You have no unread messages'}
          </h2>
          <p className="text-muted-foreground mb-8 text-base">
            {!user 
              ? 'Once you sign in, you will find messages from your hosts or students here.' 
              : 'When you contact a property owner or when someone messages you, it will show up here.'}
          </p>
          {!user ? (
            <Button size="lg" className="w-full sm:w-auto bg-[#FF385C] hover:bg-[#E61E4D] font-semibold" asChild>
              <Link to="/auth">Sign In</Link>
            </Button>
          ) : (
            <Button size="lg" variant="outline" className="w-full sm:w-auto font-semibold" asChild>
              <Link to="/stay">Explore properties</Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
