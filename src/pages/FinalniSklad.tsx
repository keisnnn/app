// Removed scent from search, show unit in quantity displays
import { useNavigate } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LoadingSpinner, PageLoader } from '@/components/ui/LoadingSpinner';
import { ArrowLeft, Truck, Search } from 'lucide-react';
import { useShipments } from '@/hooks/useShipments';
import { ShipmentCard } from '@/components/ShipmentCard';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { useState } from 'react';

export default function FinalniSklad() {
  const navigate = useNavigate();
  const { hasRole, loading } = useAuth();
  const { data: allShipments, isLoading: shipmentsLoading } = useShipments();
  const [searchQuery, setSearchQuery] = useState('');

  if (loading) return <PageLoader />;

  const canEdit = () => hasRole('admin') || hasRole('finalni_skladnik');

  // zahrnou se i status 'delivery', jak bylo v Dashboard logice
  const filtered = (allShipments || []).filter(s => ['final_storage', 'delivery'].includes(s.status));

  const finalFiltered = searchQuery
    ? filtered.filter(
        s =>
          s.shipment_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
          s.product_name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : filtered;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate('/dashboard')} className="btn-ghost p-2">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <Logo className="h-24 w-auto hidden sm:block" />
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
            <Truck className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Finální sklad</h1>
            <p className="text-muted-foreground">Expedice zásilek</p>
          </div>
        </div>

        <div className="mb-4 flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Hledat zásilky..."
              className="input-field pl-10"
            />
          </div>
        </div>

        {shipmentsLoading ? (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : finalFiltered.length === 0 ? (
          <div className="glass-card rounded-2xl p-8 text-center">
            <p className="text-muted-foreground">V této sekci nejsou žádné zásilky</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {finalFiltered.map((shipment, index) => (
              <div key={shipment.id} className={cn('animate-fade-in', `stagger-${Math.min(index + 1, 5)}`)} style={{ opacity: 0 }}>
                <ShipmentCard shipment={shipment} onClick={() => navigate(`/shipment/${shipment.id}`)} />
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}