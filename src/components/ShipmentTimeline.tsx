import { Shipment, ShipmentStatus, STATUS_LABELS, STATUS_ORDER } from '@/lib/types';
import { Package, Cog, Warehouse, Truck, History, Check, PackageOpen, Package2, PackageCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { cs } from 'date-fns/locale';

const STATUS_ICONS: Record<ShipmentStatus, typeof Package> = {
  warehouse: PackageOpen,
  production: Package,
  final_storage: PackageCheck,
  delivery: Truck,
  history: History,
};

interface ShipmentTimelineProps {
  shipment: Shipment;
  className?: string;
  compact?: boolean;
}

export function ShipmentTimeline({ shipment, className, compact = false }: ShipmentTimelineProps) {
  const currentIndex = STATUS_ORDER.indexOf(shipment.status);

  const getTimestamp = (status: ShipmentStatus): string | null => {
    const fieldMap: Record<ShipmentStatus, keyof Shipment> = {
      warehouse: 'warehouse_at',
      production: 'production_at',
      final_storage: 'final_storage_at',
      delivery: 'delivery_at',
      history: 'history_at',
    };
    return shipment[fieldMap[status]] as string | null;
  };

  return (
    <div className={cn('flex items-start justify-between gap-2', className)}>
      {STATUS_ORDER.map((status, index) => {
        const Icon = STATUS_ICONS[status];
        const isActive = index === currentIndex;
        const isCompleted = index < currentIndex;
        const isPending = index > currentIndex;
        const timestamp = getTimestamp(status);

        return (
          <div
            key={status}
            className={cn(
              'timeline-step flex-1',
              index < STATUS_ORDER.length - 1 && 'relative'
            )}
          >
            {/* Connector line */}
            {index < STATUS_ORDER.length - 1 && (
              <div
                className={cn(
                  'absolute top-5 left-[calc(50%+20px)] right-0 h-0.5 transition-colors duration-500',
                  isCompleted ? 'bg-primary' : 'bg-border'
                )}
              />
            )}

            {/* Dot */}
            <div
              className={cn(
                'timeline-dot relative z-10',
                isActive && 'active animate-pulse-glow',
                isCompleted && 'completed',
                isPending && 'pending'
              )}
            >
              {isCompleted ? (
                <Check className="w-4 h-4" />
              ) : (
                <Icon className={cn('w-4 h-4', isActive && 'animate-box-open')} />
              )}
            </div>

            {/* Label */}
            {!compact && (
              <div className="mt-2 text-center">
                <p
                  className={cn(
                    'text-xs font-medium',
                    isActive && 'text-primary',
                    isCompleted && 'text-primary/70',
                    isPending && 'text-muted-foreground'
                  )}
                >
                  {STATUS_LABELS[status]}
                </p>
                {timestamp && (
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {format(new Date(timestamp), 'd. M. yyyy', { locale: cs })}
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
