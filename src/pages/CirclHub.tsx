import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { UtensilsCrossed, Building2, BookOpen, ArrowRight, Sparkles, Car } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

interface ServiceCard {
  title: string;
  description: string;
  icon: typeof UtensilsCrossed;
  gradient: string;
  iconBg: string;
  href: string;
  tag?: string;
  available: boolean;
}

const services: ServiceCard[] = [
  {
    title: 'Food',
    description: 'Order from your favourite campus cafes. Fast delivery, great food.',
    icon: UtensilsCrossed,
    gradient: 'from-orange-500 to-red-500',
    iconBg: 'bg-orange-100 text-orange-600',
    href: '/',
    tag: 'MUJ Food Club',
    available: true,
  },
  {
    title: 'Stay',
    description: 'Find hostels, PGs, flats, and short stays near MUJ.',
    icon: Building2,
    gradient: 'from-blue-500 to-indigo-500',
    iconBg: 'bg-blue-100 text-blue-600',
    href: '/stay',
    tag: 'StayCircl',
    available: true,
  },
  {
    title: 'Move',
    description: 'Campus cabs, shared rides, and vehicle rentals at student prices.',
    icon: Car,
    gradient: 'from-violet-500 to-purple-500',
    iconBg: 'bg-violet-100 text-violet-600',
    href: '/move',
    tag: 'MoveCircl',
    available: true,
  },
  {
    title: 'Study Resources',
    description: 'Notes, papers, and study materials shared by MUJ students.',
    icon: BookOpen,
    gradient: 'from-emerald-500 to-teal-500',
    iconBg: 'bg-emerald-100 text-emerald-600',
    href: '/study',
    tag: 'Coming Soon',
    available: false,
  },
];

export default function CirclHub() {
  const { user, profile } = useAuth();

  const greeting = profile?.full_name
    ? `Hey, ${profile.full_name.split(' ')[0]}`
    : user
    ? 'Hey there'
    : 'Welcome to Circl';

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center">
            <img
              src="https://ik.imagekit.io/foodclub/Circl/food%20club%20logo%20(14).png"
              alt="Circl"
              className="h-10 w-10 object-contain"
            />
          </div>
          <div className="flex items-center gap-2">
            {user ? (
              <Link
                to="/profile"
                className="h-8 w-8 rounded-full bg-gradient-to-br from-orange-400 to-rose-400 flex items-center justify-center text-white text-sm font-bold"
              >
                {(profile?.full_name || user.email || '?')[0].toUpperCase()}
              </Link>
            ) : (
              <Link
                to="/auth"
                className="text-sm font-medium text-orange-500 hover:text-orange-600"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="container py-8 md:py-12">
        {/* Greeting */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-8"
        >
          <h1 className="text-3xl md:text-4xl font-bold mb-1">{greeting}</h1>
          <p className="text-muted-foreground text-lg">What would you like to do today?</p>
        </motion.div>

        {/* Service Cards */}
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service, index) => (
            <motion.div
              key={service.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: index * 0.1 }}
            >
              {service.available ? (
                <Link to={service.href} className="block group">
                  <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-white p-6 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1 h-full">
                    <div
                      className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl ${service.gradient} opacity-[0.07] rounded-bl-full`}
                    />
                    <div className="relative">
                      <div className="flex items-center justify-between mb-4">
                        <div className={`h-12 w-12 rounded-xl ${service.iconBg} flex items-center justify-center`}>
                          <service.icon className="h-6 w-6" />
                        </div>
                        {service.tag && (
                          <span className="text-xs font-medium text-muted-foreground bg-gray-100 px-2.5 py-1 rounded-full">
                            {service.tag}
                          </span>
                        )}
                      </div>
                      <h2 className="text-xl font-bold mb-2 group-hover:text-orange-500 transition-colors">
                        {service.title}
                      </h2>
                      <p className="text-muted-foreground text-sm mb-4">{service.description}</p>
                      <div className="flex items-center gap-1 text-orange-500 text-sm font-medium">
                        Open
                        <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </div>
                </Link>
              ) : (
                <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-white p-6 opacity-70 h-full">
                  <div
                    className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl ${service.gradient} opacity-[0.05] rounded-bl-full`}
                  />
                  <div className="relative">
                    <div className="flex items-center justify-between mb-4">
                      <div className={`h-12 w-12 rounded-xl ${service.iconBg} flex items-center justify-center`}>
                        <service.icon className="h-6 w-6" />
                      </div>
                      <span className="text-xs font-medium text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full">
                        {service.tag}
                      </span>
                    </div>
                    <h2 className="text-xl font-bold mb-2">{service.title}</h2>
                    <p className="text-muted-foreground text-sm">{service.description}</p>
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </div>

        {/* Bottom branding */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="text-center mt-16 text-sm text-muted-foreground"
        >
          <p>
            Circl &middot; Everything for MUJ students, in one place.
          </p>
        </motion.div>
      </main>
    </div>
  );
}
