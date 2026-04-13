import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hover?: boolean;
}

const paddings = {
  none: '',
  sm: 'p-3',
  md: 'p-4',
  lg: 'p-6',
};

export function Card({
  children,
  padding = 'md',
  hover = false,
  className = '',
  ...props
}: CardProps) {
  return (
    <div
      className={`
        paper-bg sketch-border sketch-shadow
        ${hover ? 'hover:sketch-shadow-hover transition-shadow cursor-pointer' : ''}
        ${paddings[padding]} ${className}
      `}
      {...props}
    >
      {children}
    </div>
  );
}
