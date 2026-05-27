import React from 'react';
import { X } from 'lucide-react';

interface Props {
  open: boolean;
  title?: string;
  description?: string;
  unit: 'kg' | 'ks';
  max: number;
  value: number;
  onChange: (v: number) => void;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmQuantityModal({ open, title, description, unit, max, value, onChange, onConfirm, onClose }: Props) {
  if (!open) return null;

  const step = unit === 'kg' ? 0.01 : 1;

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md bg-card rounded-2xl p-6 shadow-lg">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold">{title || 'Potvrdit akci'}</h3>
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </div>
          <button onClick={onClose} className="p-1 text-muted-foreground hover:text-foreground">
            <X />
          </button>
        </div>

        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Vyberte, kolik ({unit}) chcete použít / přesunout. Maximum: {max} {unit}
          </p>

          <div className="flex items-center gap-2">
            <input
              type="number"
              step={step}
              min={unit === 'kg' ? 0.01 : 1}
              max={max}
              value={value}
              onChange={(e) => {
                let val = e.target.value === '' ? 0 : parseFloat(e.target.value);
                if (isNaN(val)) val = 0;
                if (val < 0) val = 0;
                if (val > max) val = max;
                if (unit === 'ks') val = Math.floor(val);
                onChange(val);
              }}
              className="input-field flex-1"
            />
            <div className="px-3 py-2 rounded-lg bg-secondary text-secondary-foreground">{unit}</div>
          </div>

          <div className="flex gap-3 justify-end pt-2">
            <button onClick={onClose} className="btn-secondary">Zrušit</button>
            <button
              onClick={onConfirm}
              className="btn-primary"
              disabled={value <= 0 || value > max}
            >
              Potvrdit ({value} {unit})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}