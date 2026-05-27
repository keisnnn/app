import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { NavBox } from '@/components/NavBox';
import { LoadingSpinner, PageLoader } from '@/components/ui/LoadingSpinner';
import { ROLE_LABELS } from '@/lib/types';
import {
  PackageOpen,
  Package,
  Truck,
  History,
  Shield,
  LogOut,
  AlertTriangle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useShipments } from '@/hooks/useShipments';

export default function Dashboard() {
  const navigate = useNavigate();
  const { profile, roles, loading, signOut, hasRole, hasAnyRole } = useAuth();
  const { data: allShipments, isLoading: shipmentsLoading } = useShipments();

  if (loading) {
    return <PageLoader />;
  }

  // Nové rozlišení práva: view vs edit (logika může zůstat v jednotlivých stránkách)
  const canViewSection = () => {
    if (hasRole('admin')) return true;
    if (!hasAnyRole()) return false;
    return true;
  };

  // Badge counts (same logic we used previously when everything was on one page)
  const getShipmentCount = (section: 'warehouse' | 'production' | 'final_storage' | 'history') => {
    if (!allShipments) return 0;
    switch (section) {
      case 'warehouse':
        return allShipments.filter(s => s.status === 'warehouse').length;
      case 'production':
        return allShipments.filter(s => s.status === 'production').length;
      case 'final_storage':
        return allShipments.filter(s => ['final_storage', 'delivery'].includes(s.status)).length;
      case 'history':
        return allShipments.filter(s => s.status === 'history').length;
      default:
        return 0;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <Logo className="h-24 w-auto" />
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <button
              onClick={signOut}
              className="btn-ghost p-2"
              title="Odhlásit se"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        {/* User Info */}
        <div className="mb-6 animate-fade-in">
          <h1 className="text-2xl font-bold mb-1">
            Dobrý den, {profile?.full_name || 'Uživateli'}
          </h1>
          <div className="flex flex-wrap gap-2">
            {roles.length > 0 ? (
              roles.map(role => (
                <span
                  key={role}
                  className="px-2 py-1 rounded-lg bg-primary/10 text-primary text-sm font-medium"
                >
                  {ROLE_LABELS[role]}
                </span>
              ))
            ) : (
              <span className="px-2 py-1 rounded-lg bg-destructive/10 text-destructive text-sm font-medium flex items-center gap-1">
                <AlertTriangle className="w-4 h-4" />
                Bez role - Nemáte přiřazenou žádnou roli. 
              </span>
            )}
          </div>
        </div>

        <div className="grid lg:grid-cols-[300px_1fr] gap-6">
          {/* Navigation */}
          <nav className="space-y-3 animate-slide-up">
            {hasRole('admin') && (
              <NavBox
                icon={Shield}
                label="Admin panel"
                description="Správa uživatelů a rolí"
                onClick={() => navigate('/admin')}
              />
            )}

            <NavBox
              icon={PackageOpen}
              label="Sklad"
              description="Příjem a správa zásilek"
              disabled={!canViewSection()}
              badge={getShipmentCount('warehouse')}
              onClick={() => navigate('/sklad')}
            />

            <NavBox
              icon={Package}
              label="Aplikace"
              description="Zpracování a atributy"
              disabled={!canViewSection()}
              badge={getShipmentCount('production')}
              onClick={() => navigate('/aplikace')}
            />

            <NavBox
              icon={Truck}
              label="Finální sklad"
              description="Expedice zásilek"
              disabled={!canViewSection()}
              badge={getShipmentCount('final_storage')}
              onClick={() => navigate('/finalni-sklad')}
            />

            <NavBox
              icon={History}
              label="Historie"
              description="Přehled všech zásilek"
              disabled={!canViewSection()}
              badge={getShipmentCount('history')}
              onClick={() => navigate('/historie')}
            />
          </nav>

          {/* Krátké info / CTA */}
          <div className="animate-fade-in">
            <div className="glass-card rounded-2xl p-8 text-center">
              <h2 className="text-xl font-bold mb-2">Vítejte</h2>
              <p className="text-muted-foreground">
                Vyberte sekci pro pokračování.
              </p>
              {shipmentsLoading && (
                <div className="mt-4">
                  <LoadingSpinner />
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}