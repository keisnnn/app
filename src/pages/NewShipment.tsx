import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCreateShipment } from '@/hooks/useShipments';
import { useAuth } from '@/hooks/useAuth';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LoadingSpinner, PageLoader } from '@/components/ui/LoadingSpinner';
import { ArrowLeft, Package, Save } from 'lucide-react';
import { z } from 'zod';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { Unit } from '@/lib/types';

const shipmentSchema = z.object({
  product_name: z.string().min(2, 'Název produktu musí mít alespoň 2 znaky').max(100),
  // Allow small decimals, require strictly > 0
  total_quantity: z.number().min(0.0001, 'Množství musí být větší než 0'),
  unit: z.enum(['ks', 'kg']),
  notes: z.string().max(500).optional(),
});

export default function NewShipment() {
  const navigate = useNavigate();
  const { hasRole, loading } = useAuth();
  const createShipment = useCreateShipment();

  const [productName, setProductName] = useState('');
  const [totalQuantityRaw, setTotalQuantityRaw] = useState(''); // raw string to sanitize
  const [unit, setUnit] = useState<Unit>('kg'); // <-- DEFAULT SET TO 'kg'
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmQty, setConfirmQty] = useState<number>(0);

  if (loading) {
    return <PageLoader />;
  }

  if (!hasRole('skladnik') && !hasRole('admin')) {
    navigate('/dashboard');
    return null;
  }

  const sanitizeForKg = (raw: string) => {
    // allow comma or dot, normalize to dot, keep only digits and dot, keep only first dot
    let v = raw.replace(',', '.');
    v = v.replace(/[^0-9.]/g, '');
    const firstDot = v.indexOf('.');
    if (firstDot !== -1) {
      // keep first dot, remove others
      v = v.slice(0, firstDot + 1) + v.slice(firstDot + 1).replace(/\./g, '');
    }
    return v;
  };

  const onQuantityChange = (raw: string) => {
    if (unit === 'ks') {
      // only digits
      const digits = raw.replace(/\D+/g, '');
      setTotalQuantityRaw(digits);
    } else {
      const sanitized = sanitizeForKg(raw);
      setTotalQuantityRaw(sanitized);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const normalized = totalQuantityRaw.replace(',', '.');
    const totalQuantity = unit === 'kg'
      ? parseFloat(normalized || '0')
      : parseInt(totalQuantityRaw || '0', 10);

    const validation = shipmentSchema.safeParse({
      product_name: productName,
      total_quantity: totalQuantity,
      unit,
      notes: notes || undefined,
    });

    if (!validation.success) {
      setError(validation.error.errors[0].message);
      return;
    }

    setConfirmQty(totalQuantity);
    setConfirmOpen(true);
  };

  const handleConfirmCreate = async () => {
    setConfirmOpen(false);
    setError(null);
    const normalized = totalQuantityRaw.replace(',', '.');
    const totalQuantity = unit === 'kg' ? parseFloat(normalized || '0') : parseInt(totalQuantityRaw || '0', 10);

    try {
      const shipment = await createShipment.mutateAsync({
        product_name: productName,
        total_quantity: totalQuantity,
        unit, // ensure unit is passed explicitly
        notes: notes || undefined,
      });
      navigate(`/shipment/${shipment.id}`);
    } catch {
      // handled in hook
    }
  };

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

      <main className="container mx-auto px-4 py-6 max-w-lg">
        <div className="glass-card rounded-2xl p-6 animate-fade-in">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
              <Package className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Nová zásilka</h1>
              <p className="text-sm text-muted-foreground">Přidejte novou zásilku do skladu</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">
                Název produktu *
              </label>
              <input
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="Např. CBD olej 10%"
                className="input-field"
                required
                maxLength={100}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">
                Celkové množství *
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode={unit === 'kg' ? 'decimal' : 'numeric'}
                  value={totalQuantityRaw}
                  onChange={(e) => onQuantityChange(e.target.value)}
                  placeholder={unit === 'kg' ? 'Např. 1.00 nebo 1,5' : 'Např. 2'}
                  className="input-field flex-1"
                  required
                />
                <select
                  value={unit}
                  onChange={(e) => {
                    const newUnit = e.target.value as Unit;
                    setUnit(newUnit);
                    if (newUnit === 'ks') {
                      // drop decimals when switching to ks
                      setTotalQuantityRaw((prev) => prev.replace(/\D/g, ''));
                    } else {
                      // normalize comma to dot when switching to kg
                      setTotalQuantityRaw((prev) => prev.replace(',', '.'));
                    }
                  }}
                  className="input-field w-28"
                >
                  <option value="kg">kg</option>
                  <option value="ks">ks</option>
                </select>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Pro kg povoleno desetinné (tečka nebo čárka); pro ks pouze celá čísla.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">Poznámky</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value.slice(0, 500))}
                placeholder="Volitelné poznámky k zásilce..."
                className="input-field resize-none h-24"
                maxLength={500}
              />
              <p className="text-xs text-muted-foreground mt-1">
                {notes.length}/500 znaků
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">
                {error}
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="btn-secondary flex-1"
              >
                Zrušit
              </button>
              <button
                type="submit"
                disabled={createShipment.isPending}
                className="btn-primary flex-1"
              >
                {createShipment.isPending ? (
                  <LoadingSpinner size="sm" />
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Vytvořit
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </main>

      <ConfirmModal
        open={confirmOpen}
        title="Potvrdit vytvoření zásilky"
        description={`Opravdu chcete vytvořit zásilku: ${productName}`}
        max={unit === 'kg' ? parseFloat((totalQuantityRaw || '0').replace(',', '.')) : parseInt(totalQuantityRaw || '0', 10)}
        step={unit === 'kg' ? 0.01 : 1}
        initial={unit === 'kg' ? parseFloat((totalQuantityRaw || '0').replace(',', '.')) : parseInt(totalQuantityRaw || '0', 10)}
        unit={unit}
        onConfirm={handleConfirmCreate}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  );
}