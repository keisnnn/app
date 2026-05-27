import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface NavBoxProps {
  icon: LucideIcon;
  label: string;
  description?: string;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  badge?: number;
  className?: string;
}

export function NavBox({
  icon: Icon,
  label,
  description,
  active,
  disabled,
  onClick,
  badge,
  className,
}: NavBoxProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'nav-box w-full text-left',
        active && 'active',
        disabled && 'opacity-50 cursor-not-allowed hover:translate-y-0 hover:shadow-none',
        className
      )}
    >
      <div className="flex items-center gap-4">
        <div
          className={cn(
            'w-12 h-12 rounded-xl flex items-center justify-center transition-colors',
            active ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'
          )}
        >
          <Icon className="w-6 h-6" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold truncate">{label}</h3>
            {badge !== undefined && badge > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-primary text-primary-foreground text-xs font-medium">
                {badge}
              </span>
            )}
          </div>
          {description && (
            <p className="text-sm text-muted-foreground truncate">{description}</p>
          )}
        </div>
      </div>

      {/* Decorative gradient */}
      <div
        className={cn(
          'absolute inset-0 rounded-xl opacity-0 transition-opacity pointer-events-none',
          'bg-gradient-to-r from-primary/5 to-transparent',
          active && 'opacity-100'
        )}
      />
    </button>
  );
}
