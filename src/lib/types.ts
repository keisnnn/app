export type AppRole = 'admin' | 'skladnik' | 'vyrobce' | 'finalni_skladnik';

export type ShipmentStatus = 'warehouse' | 'production' | 'final_storage' | 'delivery' | 'history';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  created_at: string;
  updated_at: string;
}

export interface UserRole {
  id: string;
  user_id: string;
  role: AppRole;
  created_at: string;
}

export interface Shipment {
  id: string;
  shipment_number: string;
  product_name: string;
  total_quantity: number;
  current_quantity: number;
  // new: unit of measurement ('kg' or 'ks')
  unit: 'kg' | 'ks';
  notes: string | null;
  status: ShipmentStatus;
  created_by: string;
  created_at: string;
  updated_at: string;
  warehouse_at: string | null;
  production_at: string | null;
  final_storage_at: string | null;
  delivery_at: string | null;
  history_at: string | null;
  last_updated_by?: string | null;
  last_updated_at?: string | null;
}

export interface ShipmentLog {
  id: string;
  shipment_id: string;
  action: string;
  old_status: ShipmentStatus | null;
  new_status: ShipmentStatus | null;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  performed_by: string;
  performed_at: string;
}

export const STATUS_LABELS: Record<ShipmentStatus, string> = {
  warehouse: 'Sklad',
  production: 'Výroba',
  final_storage: 'Finální sklad',
  delivery: 'Expedice',
  history: 'Historie',
};

export const STATUS_ORDER: ShipmentStatus[] = [
  'warehouse',
  'production',
  'final_storage',
  'delivery',
  'history',
];

export const ROLE_LABELS: Record<AppRole, string> = {
  admin: 'Administrátor',
  skladnik: 'Skladník',
  vyrobce: 'Výrobce',
  finalni_skladnik: 'Finální skladník',
};