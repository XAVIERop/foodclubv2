import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Loader2, UtensilsCrossed } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { getTableOptions } from '@/utils/tableMapping';

interface Cafe {
  id: string;
  name: string;
  slug: string;
  description?: string;
  location?: string;
  image_url?: string;
  accepting_orders: boolean;
  accept_table_orders?: boolean;
}

const TableOrderSelection = () => {
  const { cafeSlug } = useParams<{ cafeSlug: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [cafe, setCafe] = useState<Cafe | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [tableNumbers, setTableNumbers] = useState<number[]>([]);

  // Load cafe info
  useEffect(() => {
    const loadCafe = async () => {
      if (!cafeSlug) {
        toast({
          title: 'Invalid Cafe',
          description: 'Cafe information is missing',
          variant: 'destructive'
        });
        navigate('/');
        return;
      }

      try {
        setIsLoading(true);

        // Fetch cafe by slug
        const { data: cafeData, error: cafeError } = await supabase
          .from('cafes')
          .select('id, name, slug, description, location, image_url, accepting_orders, accept_table_orders')
          .eq('slug', cafeSlug)
          .eq('is_active', true)
          .single();

        if (cafeError || !cafeData) {
          console.error('Cafe fetch error:', cafeError);
          toast({
            title: 'Cafe Not Found',
            description: 'This cafe is not available',
            variant: 'destructive'
          });
          navigate('/');
          return;
        }

        setCafe(cafeData);

        // Get table numbers for this cafe (defaults to 15 if not in mapping)
        const tables = getTableOptions(cafeData.name);
        setTableNumbers(tables.length > 0 ? tables : Array.from({ length: 15 }, (_, i) => i + 1));

        // Check if cafe accepts table orders
        const acceptsTableOrders = cafeData.accept_table_orders ?? cafeData.accepting_orders ?? true;
        if (!acceptsTableOrders) {
          toast({
            title: 'Table Orders Not Available',
            description: 'This cafe is not currently accepting table orders',
            variant: 'destructive'
          });
          navigate('/');
          return;
        }

      } catch (error) {
        console.error('Error loading cafe:', error);
        toast({
          title: 'Error',
          description: 'Failed to load cafe information',
          variant: 'destructive'
        });
        navigate('/');
      } finally {
        setIsLoading(false);
      }
    };

    loadCafe();
  }, [cafeSlug, navigate, toast]);

  const handleTableSelect = (tableNumber: number) => {
    if (!cafeSlug) return;
    
    // Navigate to the table order page with the selected table number
    navigate(`/table-order/${cafeSlug}/${tableNumber}`);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading cafe information...</p>
        </div>
      </div>
    );
  }

  if (!cafe) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Cafe Info Card */}
        <Card className="mb-8">
          <CardHeader>
            <div className="flex items-center gap-4">
              {cafe.image_url && (
                <img
                  src={cafe.image_url}
                  alt={cafe.name}
                  className="w-20 h-20 rounded-lg object-cover"
                />
              )}
              <div>
                <CardTitle className="text-2xl">{cafe.name}</CardTitle>
                {cafe.location && (
                  <p className="text-sm text-muted-foreground mt-1">{cafe.location}</p>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {cafe.description && (
              <p className="text-muted-foreground">{cafe.description}</p>
            )}
          </CardContent>
        </Card>

        {/* Table Selection Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UtensilsCrossed className="w-5 h-5" />
              Select Your Table Number
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-2">
              Please select your table number to continue with your order
            </p>
          </CardHeader>
          <CardContent>
            {/* Table Number Grid */}
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {tableNumbers.map((tableNumber) => (
                <Button
                  key={tableNumber}
                  onClick={() => handleTableSelect(tableNumber)}
                  className="h-16 text-lg font-semibold hover:scale-105 transition-transform"
                  variant="outline"
                >
                  Table {tableNumber}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Footer />
    </div>
  );
};

export default TableOrderSelection;

