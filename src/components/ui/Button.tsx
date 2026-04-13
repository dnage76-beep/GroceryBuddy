import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  children?: ReactNode;
}

const variants: Record<Variant, string> = {
  primary:
    'bg-primary-600 text-white hover:bg-primary-700 active:bg-primary-800 border-2 border-primary-800/30',
  secondary:
    'paper-bg text-[#3d3527] border-2 border-sketch hover:bg-surface-tertiary active:bg-surface-tertiary',
  ghost:
    'text-[#5a4e3c] hover:bg-surface-tertiary active:bg-surface-tertiary',
  danger:
    'bg-danger-500 text-white hover:bg-danger-600 active:bg-danger-600 border-2 border-danger-600/30',
};

const sizes: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-sm gap-1.5',
  md: 'px-4 py-2 text-base gap-2',
  lg: 'px-6 py-3 text-lg gap-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  children,
  className = '',
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`
        inline-flex items-center justify-center font-[family-name:var(--font-sans)] font-medium
        transition-all duration-150 cursor-pointer
        disabled:opacity-50 disabled:cursor-not-allowed
        sketch-shadow hover:sketch-shadow-hover active:translate-y-0.5 active:shadow-none
        ${variant === 'secondary' ? 'sketch-border-sm' : 'sketch-border-alt'}
        ${variants[variant]} ${sizes[size]} ${className}
      `}
      disabled={disabled}
      {...props}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      {children}
    </button>
  );
}
