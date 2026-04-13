import type { ReactNode } from 'react';

type BadgeVariant = 'default' | 'primary' | 'accent' | 'danger' | 'success';

interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

const variants: Record<BadgeVariant, string> = {
  default: 'bg-surface-tertiary text-[#5a4e3c] border-sketch',
  primary: 'bg-primary-100 text-primary-700 border-primary-300',
  accent: 'bg-accent-100 text-accent-700 border-accent-300',
  danger: 'bg-danger-100 text-danger-600 border-danger-400/50',
  success: 'bg-primary-100 text-primary-700 border-primary-300',
};

export function Badge({ variant = 'default', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`
        inline-flex items-center px-2.5 py-0.5 text-xs font-medium
        border sketch-border-sm
        ${variants[variant]} ${className}
      `}
    >
      {children}
    </span>
  );
}
