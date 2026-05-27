import logoBlack from '@/assets/logo-black.png';
import logoWhite from '@/assets/logo-white.png';
import { cn } from '@/lib/utils';

interface LogoProps {
  variant?: 'black' | 'white' | 'auto';
  className?: string;
}

export function Logo({ variant = 'auto', className }: LogoProps) {
  if (variant === 'auto') {
    return (
      <>
        <img
          src={logoBlack}
          alt="LP Genetic"
          className={cn('dark:hidden', className)}
        />
        <img
          src={logoWhite}
          alt="LP Genetic"
          className={cn('hidden dark:block', className)}
        />
      </>
    );
  }

  return (
    <img
      src={variant === 'black' ? logoBlack : logoWhite}
      alt="LP Genetic"
      className={className}
    />
  );
}
