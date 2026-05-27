import { useParams, useNavigate } from 'react-router-dom';
import { useShipment, useUpdateShipment, useMoveShipment, useDeleteShipment } from '@/hooks/useShipments';
import { useAuth } from '@/hooks/useAuth';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { StatusBadge } from '@/components/StatusBadge';
import { ShipmentTimeline } from '@/components/ShipmentTimeline';
import { LoadingSpinner, PageLoader } from '@/components/ui/LoadingSpinner';
import { ShipmentStatus, STATUS_ORDER, STATUS_LABELS, ROLE_LABELS, AppRole } from '@/lib/types';
import {
  ArrowLeft,
  Package,
  Scale,
  Calendar,
  User,
  Edit2,
  Trash2,
  ArrowRight,
  RotateCcw,
  Save,
  X,
  FileText,
} from 'lucide-react';
import { format } from 'date-fns';
import { cs } from 'date-fns/locale';
import { useState } from 'react';
import { cn } from '@/lib/utils';

export default function ShipmentDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { hasRole } = useAuth();

  const { data: shipment, isLoading } = useShipment(id);
  const updateShipment = useUpdateShipment();
  const moveShipment = useMoveShipment();
  const deleteShipment = useDeleteShipment();

  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    product_name: '',
    current_quantity: 0,
    notes: '',
    scent: '',
    taste: '',
  });

  // Modal state for moving quantity
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [moveTargetStatus, setMoveTargetStatus] = useState<ShipmentStatus | null>(null);
  const [moveAmount, setMoveAmount] = useState<string>('1');
  const [moveSubmitting, setMoveSubmitting] = useState(false);
  const [moveError, setMoveError] = useState<string | null>(null);

  if (isLoading) {
    return <PageLoader />;
  }

  if (!shipment) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Package className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
          <h1 className="text-2xl font-bold mb-2">Zásilka nenalezena</h1>
          <button onClick={() => navigate('/dashboard')} className="btn-primary">
            Zpět na přehled
          </button>
        </div>
      </div>
    );
  }

  const startEditing = () => {
    setEditData({
      product_name: shipment.product_name,
      current_quantity: shipment.current_quantity,
      notes: shipment.notes || '',
      scent: shipment.scent || '',
      taste: shipment.taste || '',
    });
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (editData.current_quantity > shipment.total_quantity) {
      return;
    }
    
    await updateShipment.mutateAsync({
      id: shipment.id,
      ...editData,
    });
    setIsEditing(false);
  };

  // Open move modal instead of moving immediately
  const openMoveModal = (newStatus: ShipmentStatus) => {
    setMoveError(null);
    setMoveTargetStatus(newStatus);
    // Remove any pre-filled amount — user must enter the amount manually.
    setMoveAmount('');
    setShowMoveModal(true);
  };

  const confirmMove = async () => {
    if (!moveTargetStatus) return;
    setMoveSubmitting(true);
    setMoveError(null);

    // parse based on unit, accept comma as decimal separator
    const normalized = moveAmount.replace(',', '.');
    const parsed = shipment.unit === 'ks' ? parseInt(normalized || '0', 10) || 0 : parseFloat(normalized || '0') || 0;

    if (parsed <= 0) {
      setMoveError('Zadejte platné množství větší než 0');
      setMoveSubmitting(false);
      return;
    }

    if (parsed > shipment.current_quantity + 1e-9) {
      setMoveError('Nelze přesunout více než je na skladě');
      setMoveSubmitting(false);
      return;
    }

    try {
      await moveShipment.mutateAsync({ id: shipment.id, newStatus: moveTargetStatus, amount: parsed });
      setShowMoveModal(false);
    } catch (err: any) {
      setMoveError(err?.message || 'Chyba při přesunu');
    } finally {
      setMoveSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (confirm('Opravdu chcete smazat tuto zásilku?')) {
      await deleteShipment.mutateAsync(shipment.id);
      navigate('/dashboard');
    }
  };

  const currentIndex = STATUS_ORDER.indexOf(shipment.status);
  const nextStatus = STATUS_ORDER[currentIndex + 1];
  const prevStatus = STATUS_ORDER[currentIndex - 1];

  const canEdit = () => {
    if (hasRole('admin')) return true;
    if (shipment.status === 'warehouse' && hasRole('skladnik')) return true;
    if (shipment.status === 'production' && hasRole('vyrobce')) return true;
    return false;
  };

  const canMoveForward = () => {
    if (!nextStatus) return false;
    if (hasRole('admin')) return true;
    if (hasRole('vyrobce')) {
      if (shipment.status === 'warehouse') return true;
      if (shipment.status === 'production') return true;
    }
    if (shipment.status === 'final_storage' && hasRole('finalni_skladnik')) {
      return true;
    }
    if (shipment.status === 'delivery' && hasRole('finalni_skladnik')) {
      return true;
    }
    return false;
  };

  const canMoveBack = () => {
    if (!prevStatus) return false;
    if (hasRole('admin')) return true;
    if (shipment.status === 'production' && hasRole('vyrobce')) return true;
    return false;
  };

  const canDelete = () => {
    if (hasRole('admin')) return true;
    if (shipment.status === 'warehouse' && hasRole('skladnik')) return true;
    return false;
  };

  const logs: any[] = (shipment as any).logs || [];

  // pick the latest log (logs are fetched ascending by performed_at)
  const latestLog = logs.length ? logs[logs.length - 1] : null;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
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

      <main className="container mx-auto px-4 py-6 max-w-4xl">
        {/* Header Card */}
        <div className="glass-card rounded-2xl p-6 mb-6 animate-fade-in">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center">
                <Package className="w-7 h-7 text-primary" />
              </div>
              <div>
                {isEditing ? (
                  <input
                    type="text"
                    value={editData.product_name}
                    onChange={(e) => setEditData({ ...editData, product_name: e.target.value })}
                    className="input-field mt-1 text-xl font-bold"
                  />
                ) : (
                  <h1 className="text-2xl font-bold">{shipment.product_name}</h1>
                )}
              </div>
            </div>
            <StatusBadge status={shipment.status} className="text-base px-4 py-2" />
          </div>

          {/* Timeline */}
          <ShipmentTimeline shipment={shipment} />
        </div>

        {/* Details Grid */}
        <div className="grid md:grid-cols-2 gap-6 mb-6">
          {/* Info Card */}
          <div className="glass-card rounded-2xl p-6 animate-fade-in stagger-1" style={{ opacity: 0 }}>
            <h2 className="font-semibold mb-4">Informace o zásilce</h2>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Scale className="w-5 h-5 text-muted-foreground" />
                <div className="flex-1">
                  <p className="text-sm text-muted-foreground">Množství</p>
                  {isEditing ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        value={editData.current_quantity}
                        onChange={(e) =>
                          setEditData({
                            ...editData,
                            current_quantity: Math.min(
                              parseFloat(e.target.value) || 0,
                              shipment.total_quantity
                            ),
                          })
                        }
                        max={shipment.total_quantity}
                        className="input-field w-24"
                      />
                      <span className="text-muted-foreground">{shipment.unit}</span>
                    </div>
                  ) : (
                    <p className="font-medium">
                      {shipment.current_quantity} {shipment.unit}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Calendar className="w-5 h-5 text-muted-foreground" />
                <div className="flex-1">
                  <p className="text-sm text-muted-foreground">Vytvořeno</p>
                  <p className="font-medium">
                    {format(new Date(shipment.created_at), 'd. MMMM yyyy HH:mm', { locale: cs })}
                  </p>
                </div>
              </div>

              {/* Poslední aktualizace: jedna řádka (nejnovější log) s jménem + badge + čas */}
              <div className="flex items-start gap-3">
                <User className="w-5 h-5 text-muted-foreground" />
                <div className="flex-1">
                  <p className="text-sm text-muted-foreground">Poslední aktualizace</p>

{latestLog ? (
  <div className="mt-1 flex flex-col gap-2">
    {/* První řádek: jméno + role badge */}
    <div className="flex items-center gap-3">
      <span className="font-medium">
        {latestLog.full_name ?? 'Neznámý uživatel'}
      </span>

      {latestLog.role ? (
        <span className="px-2 py-1 rounded-lg bg-primary/10 text-primary text-sm font-medium">
          {(ROLE_LABELS as any)[latestLog.role as AppRole] ?? latestLog.role}
        </span>
      ) : null}
    </div>

    {/* Druhý řádek: čas */}
    <div className="text-xs text-muted-foreground">
      {latestLog.performed_at
        ? format(new Date(latestLog.performed_at), 'd. M. yyyy HH:mm', { locale: cs })
        : ''}
    </div>
  </div>
) : (
  <p className="font-medium mt-1">—</p>
)}
                </div>
              </div>
            </div>
          </div>

          {/* Attributes Card */}
          <div className="glass-card rounded-2xl p-6 animate-fade-in stagger-2">
            <h2 className="font-semibold mb-4 flex items-center gap-2"><FileText className="w-5 h-5" /> Poznámky</h2>
            <div className="space-y-4">
              <div>
                {isEditing ? (
                  <textarea
                    value={editData.notes}
                    onChange={(e) => setEditData({ ...editData, notes: e.target.value.slice(0, 500) })}
                    placeholder="Zadejte poznámky..."
                    className="input-field resize-none h-20"
                    maxLength={500}
                  />
                ) : (
                  <p className="font-medium">{shipment.notes || '—'}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="glass-card rounded-2xl p-6 animate-fade-in stagger-3" style={{ opacity: 0 }}>
          <h2 className="font-semibold mb-4">Akce</h2>
          <div className="flex flex-wrap gap-3">
            {isEditing ? (
              <>
                <button
                  onClick={handleSave}
                  disabled={updateShipment.isPending}
                  className="btn-primary"
                >
                  {updateShipment.isPending ? (
                    <LoadingSpinner size="sm" />
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Uložit
                    </>
                  )}
                </button>
                <button onClick={() => setIsEditing(false)} className="btn-secondary">
                  <X className="w-4 h-4" />
                  Zrušit
                </button>
              </>
            ) : (
              <>
                {canEdit() && (
                  <button onClick={startEditing} className="btn-secondary">
                    <Edit2 className="w-4 h-4" />
                    Upravit
                  </button>
                )}

                {canMoveBack() && prevStatus && (
                  <button
                    onClick={() => openMoveModal(prevStatus)}
                    disabled={moveShipment.isPending}
                    className="btn-secondary"
                  >
                    {moveShipment.isPending ? (
                      <LoadingSpinner size="sm" />
                    ) : (
                      <>
                        <RotateCcw className="w-4 h-4" />
                        Vrátit do: {STATUS_LABELS[prevStatus]}
                      </>
                    )}
                  </button>
                )}

                {canMoveForward() && nextStatus && (
                  <button
                    onClick={() => openMoveModal(nextStatus)}
                    disabled={moveShipment.isPending}
                    className="btn-primary"
                  >
                    {moveShipment.isPending ? (
                      <LoadingSpinner size="sm" />
                    ) : (
                      <>
                        <ArrowRight className="w-4 h-4" />
                        Přesunout do: {STATUS_LABELS[nextStatus]}
                      </>
                    )}
                  </button>
                )}

                {canDelete() && (
                  <button
                    onClick={handleDelete}
                    disabled={deleteShipment.isPending}
                    className={cn(
                      'btn-ghost text-destructive hover:bg-destructive/10'
                    )}
                  >
                    {deleteShipment.isPending ? (
                      <LoadingSpinner size="sm" />
                    ) : (
                      <>
                        <Trash2 className="w-4 h-4" />
                        Smazat
                      </>
                    )}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {/* Move modal */}
      {showMoveModal && moveTargetStatus && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowMoveModal(false)} />
          <div className="glass-card rounded-2xl p-6 z-10 max-w-md w-full">
            <h3 className="text-lg font-semibold mb-2">Přesunout zásilku</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Přesouváš zásilku <strong>{shipment.product_name}</strong> do <strong>{STATUS_LABELS[moveTargetStatus]}</strong>.
            </p>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">Kolik chcete přesunout?</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={moveAmount}
                  onChange={(e) => {
                    const v = e.target.value.replace(/[^0-9.,]/g, '');
                    setMoveAmount(v);
                  }}
                  className="input-field flex-1"
                  placeholder={shipment.unit === 'ks' ? 'Např. 1' : 'Např. 1.5 nebo 1,5'}
                />
                <div className="input-field flex items-center justify-center w-28">
                  {shipment.unit}
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-1">Dostupné: {shipment.current_quantity} {shipment.unit}</p>
              {moveError && <p className="text-sm text-destructive mt-2">{moveError}</p>}
            </div>

            <div className="flex gap-3 justify-end">
              <button onClick={() => setShowMoveModal(false)} className="btn-secondary">Zpět</button>
              <button onClick={confirmMove} className="btn-primary" disabled={moveSubmitting}>
                {moveSubmitting ? <LoadingSpinner size="sm" /> : 'Potvrdit přesun'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}