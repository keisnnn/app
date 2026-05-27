// Minor changes: remove scent from search and show unit in texts
import { useNavigate } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LoadingSpinner, PageLoader } from '@/components/ui/LoadingSpinner';
import { ArrowLeft, PackageOpen, Search } from 'lucide-react';
import { useShipments } from '@/hooks/useShipments';
import { ShipmentCard } from '@/components/ShipmentCard';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { useState } from 'react';

export default function Sklad() {
  const navigate = useNavigate();
  const { hasRole, loading } = useAuth();
  const { data: allShipments, isLoading: shipmentsLoading } = useShipments();
  const [searchQuery, setSearchQuery] = useState('');

  if (loading) return <PageLoader />;

  const canEdit = () => hasRole('admin') || hasRole('skladnik');

  const filtered = (allShipments || []).filter(s => s.status === 'warehouse');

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
          <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center">
            <PackageOpen className="w-7 h-7 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Sklad</h1>
            <p className="text-muted-foreground">Příjem a správa zásilek</p>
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
          {canEdit() && (
            <button onClick={() => navigate('/shipment/new')} className="btn-primary whitespace-nowrap">
              + Nová zásilka
            </button>
          )}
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