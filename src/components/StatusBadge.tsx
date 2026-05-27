import { ShipmentStatus, STATUS_LABELS } from '@/lib/types';
import { Package, Cog, Warehouse, Truck, History, PackageOpen, PackageCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

const STATUS_ICONS: Record<ShipmentStatus, typeof Package> = {
  warehouse: PackageOpen,
  production: Package,
  final_storage: PackageCheck,
  delivery: Truck,
  history: History,
};

interface StatusBadgeProps {
  status: ShipmentStatus;
  className?: string;
  showIcon?: boolean;
}

export function StatusBadge({ status, className, showIcon = true }: StatusBadgeProps) {
  const Icon = STATUS_ICONS[status];
  const statusClass = `status-${status === 'final_storage' ? 'final' : status}`;

  return (
    <span className={cn('status-badge', statusClass, className)}>
      {showIcon && <Icon className="w-3.5 h-3.5" />}
      {STATUS_LABELS[status]}
    </span>
  );
}
