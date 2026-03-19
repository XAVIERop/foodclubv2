import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Download, Search, Mail, Calendar, MapPin, Users, Filter } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import Header from '@/components/Header';

interface Event {
  id: string;
  name: string;
  event_date: string;
  event_time: string | null;
  location: string;
  capacity: number | null;
}

interface Registration {
  id: string;
  event_id: string;
  user_id: string | null;
  name: string;
  email: string;
  phone: string;
  accommodation_type: 'hosteller' | 'day_scholar';
  registration_status: string;
  notes: string | null;
  created_at: string;
  event?: Event;
}

const EventRegistrationsDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterAccommodation, setFilterAccommodation] = useState<string>('all');

  useEffect(() => {
    // Check if user is admin
    if (!user || !profile) {
      navigate('/auth');
      return;
    }

    if (profile.user_type !== 'super_admin' && profile.user_type !== 'admin') {
      toast({
        title: "Access Denied",
        description: "You don't have permission to access this page",
        variant: "destructive"
      });
      navigate('/');
      return;
    }

    fetchEvents();
  }, [user, profile, navigate, toast]);

  useEffect(() => {
    if (selectedEventId) {
      fetchRegistrations(selectedEventId);
    }
  }, [selectedEventId]);

  const fetchEvents = async () => {
    try {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .eq('is_active', true)
        .order('event_date', { ascending: false });

      if (error) throw error;

      setEvents(data || []);
      if (data && data.length > 0) {
        setSelectedEventId(data[0].id);
      }
    } catch (error: any) {
      console.error('Error fetching events:', error);
      toast({
        title: "Error",
        description: "Failed to fetch events",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchRegistrations = async (eventId: string) => {
    try {
      const { data, error } = await supabase
        .from('event_registrations')
        .select(`
          *,
          event:events(id, name, event_date, event_time, location, capacity)
        `)
        .eq('event_id', eventId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setRegistrations(data || []);
    } catch (error: any) {
      console.error('Error fetching registrations:', error);
      toast({
        title: "Error",
        description: "Failed to fetch registrations",
        variant: "destructive"
      });
    }
  };

  const exportToCSV = () => {
    const filteredRegistrations = getFilteredRegistrations();
    
    if (filteredRegistrations.length === 0) {
      toast({
        title: "No Data",
        description: "No registrations to export",
        variant: "destructive"
      });
      return;
    }

    // CSV Headers
    const headers = [
      'Name',
      'Email',
      'Phone',
      'Accommodation Type',
      'Registration Status',
      'Registration Date',
      'Notes'
    ];

    // CSV Rows
    const rows = filteredRegistrations.map(reg => [
      reg.name,
      reg.email,
      reg.phone,
      reg.accommodation_type === 'hosteller' ? 'Hosteller' : 'Day Scholar',
      reg.registration_status,
      new Date(reg.created_at).toLocaleString('en-IN'),
      reg.notes || ''
    ]);

    // Combine headers and rows
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    
    const selectedEvent = events.find(e => e.id === selectedEventId);
    const eventName = selectedEvent?.name.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'event';
    link.setAttribute('download', `${eventName}_registrations_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast({
      title: "Export Successful",
      description: `Exported ${filteredRegistrations.length} registrations to CSV`,
    });
  };

  const getFilteredRegistrations = (): Registration[] => {
    return registrations.filter(reg => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        if (
          !reg.name.toLowerCase().includes(query) &&
          !reg.email.toLowerCase().includes(query) &&
          !reg.phone.includes(query)
        ) {
          return false;
        }
      }

      // Status filter
      if (filterStatus !== 'all' && reg.registration_status !== filterStatus) {
        return false;
      }

      // Accommodation filter
      if (filterAccommodation !== 'all' && reg.accommodation_type !== filterAccommodation) {
        return false;
      }

      return true;
    });
  };

  const updateRegistrationStatus = async (registrationId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('event_registrations')
        .update({ registration_status: newStatus })
        .eq('id', registrationId);

      if (error) throw error;

      toast({
        title: "Status Updated",
        description: "Registration status updated successfully",
      });

      if (selectedEventId) {
        fetchRegistrations(selectedEventId);
      }
    } catch (error: any) {
      console.error('Error updating status:', error);
      toast({
        title: "Error",
        description: "Failed to update status",
        variant: "destructive"
      });
    }
  };

  const selectedEvent = events.find(e => e.id === selectedEventId);
  const filteredRegistrations = getFilteredRegistrations();
  const registrationCount = registrations.length;
  const hostellerCount = registrations.filter(r => r.accommodation_type === 'hosteller').length;
  const dayScholarCount = registrations.filter(r => r.accommodation_type === 'day_scholar').length;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Event Registrations Dashboard</h1>
          <p className="text-gray-600 mt-2">Manage and export event registrations</p>
        </div>

        {/* Event Selector */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Select Event</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {events.map(event => (
                <Button
                  key={event.id}
                  variant={selectedEventId === event.id ? 'default' : 'outline'}
                  onClick={() => setSelectedEventId(event.id)}
                >
                  {event.name}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {selectedEvent && (
          <>
            {/* Event Info & Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Total Registrations</p>
                      <p className="text-2xl font-bold">{registrationCount}</p>
                    </div>
                    <Users className="w-8 h-8 text-blue-500" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Hostellers</p>
                      <p className="text-2xl font-bold">{hostellerCount}</p>
                    </div>
                    <Users className="w-8 h-8 text-green-500" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Day Scholars</p>
                      <p className="text-2xl font-bold">{dayScholarCount}</p>
                    </div>
                    <Users className="w-8 h-8 text-orange-500" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Capacity</p>
                      <p className="text-2xl font-bold">
                        {selectedEvent.capacity ? `${registrationCount} / ${selectedEvent.capacity}` : 'Unlimited'}
                      </p>
                    </div>
                    <Calendar className="w-8 h-8 text-purple-500" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Filters & Export */}
            <Card className="mb-6">
              <CardHeader>
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <CardTitle>Registrations</CardTitle>
                  <div className="flex flex-wrap gap-2">
                    <Button onClick={exportToCSV} variant="outline">
                      <Download className="w-4 h-4 mr-2" />
                      Export to CSV
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col md:flex-row gap-4 mb-4">
                  <div className="flex-1">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <Input
                        placeholder="Search by name, email, or phone..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                      className="px-3 py-2 border rounded-md"
                    >
                      <option value="all">All Status</option>
                      <option value="registered">Registered</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="cancelled">Cancelled</option>
                      <option value="attended">Attended</option>
                    </select>
                    <select
                      value={filterAccommodation}
                      onChange={(e) => setFilterAccommodation(e.target.value)}
                      className="px-3 py-2 border rounded-md"
                    >
                      <option value="all">All Types</option>
                      <option value="hosteller">Hosteller</option>
                      <option value="day_scholar">Day Scholar</option>
                    </select>
                  </div>
                </div>

                {/* Registrations Table */}
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-3">Name</th>
                        <th className="text-left p-3">Email</th>
                        <th className="text-left p-3">Phone</th>
                        <th className="text-left p-3">Type</th>
                        <th className="text-left p-3">Status</th>
                        <th className="text-left p-3">Registered</th>
                        <th className="text-left p-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRegistrations.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="text-center p-8 text-gray-500">
                            No registrations found
                          </td>
                        </tr>
                      ) : (
                        filteredRegistrations.map(reg => (
                          <tr key={reg.id} className="border-b hover:bg-gray-50">
                            <td className="p-3 font-medium">{reg.name}</td>
                            <td className="p-3">{reg.email}</td>
                            <td className="p-3">{reg.phone}</td>
                            <td className="p-3">
                              <Badge variant={reg.accommodation_type === 'hosteller' ? 'default' : 'secondary'}>
                                {reg.accommodation_type === 'hosteller' ? 'Hosteller' : 'Day Scholar'}
                              </Badge>
                            </td>
                            <td className="p-3">
                              <Badge
                                variant={
                                  reg.registration_status === 'registered' ? 'default' :
                                  reg.registration_status === 'confirmed' ? 'default' :
                                  reg.registration_status === 'attended' ? 'default' :
                                  'destructive'
                                }
                              >
                                {reg.registration_status}
                              </Badge>
                            </td>
                            <td className="p-3 text-sm text-gray-600">
                              {new Date(reg.created_at).toLocaleString('en-IN')}
                            </td>
                            <td className="p-3">
                              <select
                                value={reg.registration_status}
                                onChange={(e) => updateRegistrationStatus(reg.id, e.target.value)}
                                className="text-sm border rounded px-2 py-1"
                              >
                                <option value="registered">Registered</option>
                                <option value="confirmed">Confirmed</option>
                                <option value="cancelled">Cancelled</option>
                                <option value="attended">Attended</option>
                              </select>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
};

export default EventRegistrationsDashboard;





