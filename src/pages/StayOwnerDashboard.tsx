import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Plus, Building2, MessageCircle, Eye, EyeOff,
  Phone, Clock, CheckCircle, XCircle, Loader2, MoreVertical,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getOwnerProperties, getPropertyEnquiries, updateEnquiryStatus, updateProperty,
} from '@/services/stayService';
import { PROPERTY_TYPE_LABELS } from '@/types/stay';
import { toast } from '@/hooks/use-toast';

export default function StayOwnerDashboard() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: properties, isLoading: loadingProps } = useQuery({
    queryKey: ['stay-owner-properties', user?.id],
    queryFn: () => getOwnerProperties(user!.id),
    enabled: !!user,
  });

  const { data: enquiries, isLoading: loadingEnq } = useQuery({
    queryKey: ['stay-owner-enquiries', user?.id],
    queryFn: () => getPropertyEnquiries(user!.id),
    enabled: !!user,
  });

  const toggleActive = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      updateProperty(id, { isActive: active }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['stay-owner-properties'] });
      toast({ title: 'Property updated' });
    },
  });

  const updateEnq = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'pending' | 'contacted' | 'closed' }) =>
      updateEnquiryStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['stay-owner-enquiries'] });
      toast({ title: 'Enquiry updated' });
    },
  });

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-muted-foreground">Please sign in to manage your properties.</p>
        <Button asChild><Link to="/auth">Sign In</Link></Button>
      </div>
    );
  }

  const pendingEnquiries = enquiries?.filter((e: any) => e.status === 'pending').length || 0;

  return (
    <div className="min-h-screen bg-background font-bnb tracking-[Trim]">
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" asChild className="h-8 w-8">
              <Link to="/stay"><ArrowLeft className="h-4 w-4" /></Link>
            </Button>
            <span className="font-semibold">My Properties</span>
          </div>
          <Button asChild size="sm" className="bg-[#FF385C] hover:bg-[#E61E4D] gap-1">
            <Link to="/stay/owner/add"><Plus className="h-4 w-4" /> Add Property</Link>
          </Button>
        </div>
      </header>

      <div className="container py-6">
        <Tabs defaultValue="properties">
          <TabsList className="mb-6">
            <TabsTrigger value="properties" className="gap-1">
              <Building2 className="h-4 w-4" /> Properties ({properties?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="enquiries" className="gap-1">
              <MessageCircle className="h-4 w-4" /> Enquiries
              {pendingEnquiries > 0 && (
                <span className="ml-1 bg-[#FF385C] text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {pendingEnquiries}
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="properties">
            {loadingProps ? (
              <div className="flex justify-center py-16">
                <Loader2 className="h-8 w-8 animate-spin text-gray-900" />
              </div>
            ) : properties && properties.length > 0 ? (
              <div className="space-y-4">
                {properties.map((prop, index) => (
                  <motion.div
                    key={prop.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="flex gap-4 p-4 rounded-xl border border-gray-200 bg-white"
                  >
                    <div className="w-24 h-24 rounded-lg overflow-hidden shrink-0 bg-gray-100">
                      <img
                        src={prop.images[0]?.imageUrl || 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=200&h=200&fit=crop'}
                        alt={prop.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-semibold line-clamp-1">{prop.title}</h3>
                          <p className="text-sm text-muted-foreground">{prop.location}</p>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                              <Link to={`/stay/owner/edit/${prop.id}`}>Edit Property</Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link to={`/stay/property/${prop.id}`}>View Listing</Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => toggleActive.mutate({ id: prop.id, active: !prop.isActive })}
                            >
                              {prop.isActive ? 'Deactivate' : 'Activate'}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      <div className="flex items-center gap-3 mt-2 text-sm">
                        <span className="font-semibold text-gray-900">₹{prop.priceMonthly.toLocaleString()}/mo</span>
                        <span className="px-2 py-0.5 rounded bg-gray-100 text-xs">{PROPERTY_TYPE_LABELS[prop.propertyType]}</span>
                        <span className={`flex items-center gap-1 text-xs ${prop.isActive ? 'text-gray-900 font-medium' : 'text-gray-400'}`}>
                          {prop.isActive ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                          {prop.isActive ? 'Live' : 'Hidden'}
                        </span>
                        {prop.isVerified && (
                          <span className="text-xs text-gray-900 bg-gray-100 px-2 py-0.5 rounded-full font-medium">Verified</span>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <Building2 className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No properties yet</h3>
                <p className="text-muted-foreground mb-6">List your first property and start getting enquiries.</p>
                <Button asChild className="bg-[#FF385C] hover:bg-[#E61E4D]">
                  <Link to="/stay/owner/add">Add Your First Property</Link>
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="enquiries">
            {loadingEnq ? (
              <div className="flex justify-center py-16">
                <Loader2 className="h-8 w-8 animate-spin text-gray-900" />
              </div>
            ) : enquiries && enquiries.length > 0 ? (
              <div className="space-y-3">
                {enquiries.map((enq: any, index: number) => (
                  <motion.div
                    key={enq.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="p-4 rounded-xl border border-gray-200 bg-white"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 mb-1">{enq.propertyTitle}</p>
                        <p className="text-sm">{enq.message || 'No message'}</p>
                        <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {enq.phoneNumber || 'No phone'}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {new Date(enq.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {enq.status === 'pending' && (
                          <>
                            <Button
                              size="sm" variant="outline"
                              className="h-7 text-xs gap-1"
                              onClick={() => updateEnq.mutate({ id: enq.id, status: 'contacted' })}
                            >
                              <CheckCircle className="h-3 w-3" /> Contacted
                            </Button>
                            <Button
                              size="sm" variant="ghost"
                              className="h-7 text-xs gap-1 text-gray-400"
                              onClick={() => updateEnq.mutate({ id: enq.id, status: 'closed' })}
                            >
                              <XCircle className="h-3 w-3" />
                            </Button>
                          </>
                        )}
                        {enq.status === 'contacted' && (
                          <span className="text-xs text-gray-500 flex items-center gap-1">
                            <CheckCircle className="h-3 w-3" /> Contacted
                          </span>
                        )}
                        {enq.status === 'closed' && (
                          <span className="text-xs text-gray-400">Closed</span>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <MessageCircle className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No enquiries yet</h3>
                <p className="text-muted-foreground">When students enquire about your properties, they'll show up here.</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
