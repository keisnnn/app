import React from "react";

interface ConfirmModalProps {
  open: boolean;
  title?: React.ReactNode;
  description?: React.ReactNode;
  max: number;
  step?: number;
  initial?: number;
  unit?: string;
  onConfirm: (value: number) => void;
  onClose: () => void;
}

export default function ConfirmModal({
  open,
  title,
  description,
  max,
  step = 1,
  initial,
  unit,
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  const [value, setValue] = React.useState<number>(initial ?? max);

  React.useEffect(() => {
    if (open) {
      setValue(initial ?? max);
    }
  }, [open, initial, max]);

  if (!open) return null;

  const decimals = (step < 1) ? Math.max(0, Math.ceil(-Math.log10(step))) : 0;

  const onChange = (v: number) => {
    if (isNaN(v)) return;
    if (v < step) {
      setValue(step);
      return;
    }
    if (v > max) {
      setValue(max);
      return;
    }
    // normalize decimals
    const normalized = decimals ? parseFloat(v.toFixed(decimals)) : Math.round(v);
    setValue(normalized);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-card rounded-2xl p-6 w-full max-w-md shadow-lg">
        <div className="mb-4">
          <h3 className="text-lg font-semibold">{title}</h3>
          {description && <p className="text-sm text-muted-foreground mt-1">{description}</p>}
        </div>

        <div className="mb-4">
          <label className="block text-sm text-muted-foreground mb-2">Vyberte množství {unit ? `(${unit})` : ''}</label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChange(Math.max(step, +(value - step)))}
              className="btn-ghost px-3 py-1"
            >
              −
            </button>
            <input
              type="number"
              value={value}
              step={step}
              min={step}
              max={max}
              onChange={(e) => onChange(parseFloat(e.target.value))}
              className="input-field text-center w-40"
            />
            <button
              type="button"
              onClick={() => onChange(Math.min(max, +(value + step)))}
              className="btn-ghost px-3 py-1"
            >
              +
            </button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Dostupné: {max} {unit}
          </p>
        </div>

        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="btn-secondary">Zrušit</button>
          <button
            onClick={() => onConfirm(value)}
            className="btn-primary"
          >
            Potvrdit
          </button>
        </div>
      </div>
    </div>
  );
}