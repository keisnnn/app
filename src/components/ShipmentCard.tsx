import { Shipment } from '@/lib/types';
import { StatusBadge } from './StatusBadge';
import { ShipmentTimeline } from './ShipmentTimeline';
import { Package, Hash, Scale, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { cs } from 'date-fns/locale';

interface ShipmentCardProps {
  shipment: Shipment;
  onClick?: () => void;
  className?: string;
}

function formatQty(n: number | string, unit: 'ks' | 'kg') {
  const value = Number(n);

  if (unit === 'ks') {
    return `${Math.round(value)} ${unit}`;
  }

  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;

  return new Intl.NumberFormat('cs-CZ', {
    minimumFractionDigits: rounded % 1 === 0 ? 0 : 1,
    maximumFractionDigits: 2,
  }).format(rounded) + ' ' + unit;
}

export function ShipmentCard({ shipment, onClick, className }: ShipmentCardProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'shipment-card cursor-pointer group',
        className
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
            <Package className="w-5 h-5 text-primary" />
          </div>
          <div>

            <h3 className="font-semibold text-foreground">{shipment.product_name}</h3>
          </div>
        </div>
        <StatusBadge status={shipment.status} />
      </div>

      {/* Info */}
<div className="grid grid-cols-2 gap-3 mb-4 text-sm text-white font-bold">
  <div className="flex items-center gap-2">
    <Scale className="w-4 h-4 text-muted-foreground" /> 
    <span>
      {formatQty(shipment.current_quantity, shipment.unit)}
    </span>
  </div>

  <div className="flex items-center gap-2">
    <FileText className="w-4 h-4 text-muted-foreground" />
    <span className="truncate font-bold">
      {shipment.notes ? shipment.notes : '—'}
    </span>
  </div>
</div>

      {/* Timeline */}
      <ShipmentTimeline shipment={shipment} compact />

      {/* Footer */}
      <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
        <span>
          Vytvořeno: {format(new Date(shipment.created_at), 'd. M. yyyy HH:mm', { locale: cs })}
        </span>
      </div>
    </div>
  );
}