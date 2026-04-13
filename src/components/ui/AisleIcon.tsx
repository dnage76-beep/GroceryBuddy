import type { ReactElement } from 'react';
import type { AisleCategory } from '../../types';

interface AisleIconProps {
  category: AisleCategory;
  size?: number;
  className?: string;
}

// Hand-drawn style SVG icons for each grocery aisle category
// Styled with a sketchy, slightly imperfect look that feels prestigious yet approachable

const icons: Record<AisleCategory, (size: number, cls: string) => ReactElement> = {
  produce: (size, cls) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {/* Leaf / carrot top */}
      <path d="M12 3c-1 2-3 3.5-3 3.5s2.5.5 4 0c1.5-.5 2-2 2-2" strokeWidth="1.3" />
      <path d="M11 6c0 0 .5 1 1 1s1-1 1-1" strokeWidth="1.2" />
      {/* Carrot body */}
      <path d="M8.5 9c-.3 1.5-.5 3.5 0 5.5.5 2 1.5 3.5 3.5 4.5 2-1 3-2.5 3.5-4.5.5-2 .3-4 0-5.5-.5-2-2.5-2.5-3.5-2.5s-3 .5-3.5 2.5z" strokeWidth="1.4" />
      {/* Detail lines */}
      <path d="M10.5 12c1 .3 2.5.3 3 0" strokeWidth="1" opacity="0.5" />
      <path d="M10.2 15c1 .4 2.8.4 3.5 0" strokeWidth="1" opacity="0.5" />
    </svg>
  ),

  dairy: (size, cls) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {/* Milk bottle */}
      <path d="M9 4h6v2.5l1.5 2v10c0 1-1 1.5-2 1.5h-5c-1 0-2-.5-2-1.5v-10l1.5-2V4z" strokeWidth="1.4" />
      {/* Cap */}
      <path d="M9 4h6" strokeWidth="1.8" />
      {/* Milk level */}
      <path d="M7.5 13c1 .5 3.5.8 5 .5 1.5-.3 3-.5 4-.5" strokeWidth="1.2" opacity="0.4" />
      {/* Label line */}
      <path d="M9.5 16h5" strokeWidth="1" opacity="0.3" />
    </svg>
  ),

  meat: (size, cls) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {/* Drumstick */}
      <path d="M15 4c2.5 0 4.5 2 4.5 4.5 0 2-1 3.5-3 4.5l-2 1-1.5 3c-.5 1-1 2-2 2.5-1 .5-2 .5-3 0l-1-1c-.5-1-.5-2 0-3l1-2 .5-2.5c-.5-2 .5-4 2-5.5C11.5 4.5 13 4 15 4z" strokeWidth="1.4" />
      {/* Bone detail */}
      <path d="M7 17.5c-.5.5-1.5 1-2 .5s0-1.5.5-2" strokeWidth="1.3" />
      {/* Marbling */}
      <path d="M13 8c.5.5 1.5 1 2 .5" strokeWidth="1" opacity="0.4" />
      <path d="M12 11c.5.3 1.5.5 2 .2" strokeWidth="1" opacity="0.3" />
    </svg>
  ),

  bakery: (size, cls) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {/* Bread loaf */}
      <path d="M4 14c0 0 0-3 2-4.5C7.5 8 9 7.5 12 7.5s4.5.5 6 2C19.5 11 20 14 20 14" strokeWidth="1.4" />
      <path d="M4 14c0 1.5.5 3 2 3h12c1.5 0 2-1.5 2-3" strokeWidth="1.4" />
      {/* Score marks */}
      <path d="M8 9.5c1 1.5 1 3.5 0 5" strokeWidth="1" opacity="0.35" />
      <path d="M12 8.5c.8 2 .8 4.5 0 6" strokeWidth="1" opacity="0.35" />
      <path d="M16 9.5c-1 1.5-1 3.5 0 5" strokeWidth="1" opacity="0.35" />
    </svg>
  ),

  pantry: (size, cls) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {/* Jar */}
      <path d="M8 6h8v1.5H8V6z" strokeWidth="1.4" />
      <path d="M7.5 7.5h9c.5 0 1 .5 1 1v10c0 1-.5 1.5-1.5 1.5h-8c-1 0-1.5-.5-1.5-1.5v-10c0-.5.5-1 1-1z" strokeWidth="1.4" />
      {/* Label */}
      <rect x="9" y="11" width="6" height="4" rx="0.5" strokeWidth="1.1" opacity="0.5" />
      {/* Label detail */}
      <path d="M10.5 13h3" strokeWidth="0.8" opacity="0.3" />
    </svg>
  ),

  frozen: (size, cls) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {/* Snowflake */}
      <path d="M12 3v18" strokeWidth="1.4" />
      <path d="M3 12h18" strokeWidth="1.4" />
      <path d="M5.5 5.5l13 13" strokeWidth="1.2" />
      <path d="M18.5 5.5l-13 13" strokeWidth="1.2" />
      {/* Crystal tips */}
      <path d="M12 3l-1.5 2.5M12 3l1.5 2.5" strokeWidth="1.1" />
      <path d="M12 21l-1.5-2.5M12 21l1.5-2.5" strokeWidth="1.1" />
      <path d="M3 12l2.5 1.5M3 12l2.5-1.5" strokeWidth="1.1" />
      <path d="M21 12l-2.5 1.5M21 12l-2.5-1.5" strokeWidth="1.1" />
    </svg>
  ),

  beverages: (size, cls) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {/* Cup */}
      <path d="M7 7h10l-1.5 12c-.1.8-.7 1-1.5 1h-4c-.8 0-1.4-.2-1.5-1L7 7z" strokeWidth="1.4" />
      {/* Rim */}
      <path d="M6.5 7h11" strokeWidth="1.6" />
      {/* Straw */}
      <path d="M14 3l-1.5 4" strokeWidth="1.3" />
      <path d="M14 3l1 .5" strokeWidth="1.2" />
      {/* Liquid level */}
      <path d="M8.5 12c1.5.5 4.5.5 6.5 0" strokeWidth="1" opacity="0.35" />
    </svg>
  ),

  snacks: (size, cls) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {/* Cookie */}
      <circle cx="12" cy="12" r="7.5" strokeWidth="1.4" />
      {/* Chocolate chips */}
      <circle cx="10" cy="9.5" r="1" strokeWidth="1.1" fill="currentColor" opacity="0.3" />
      <circle cx="14" cy="11" r="1" strokeWidth="1.1" fill="currentColor" opacity="0.3" />
      <circle cx="10.5" cy="14" r="1" strokeWidth="1.1" fill="currentColor" opacity="0.3" />
      <circle cx="14" cy="15" r="0.8" strokeWidth="1" fill="currentColor" opacity="0.2" />
      {/* Crack detail */}
      <path d="M8 12.5c.5-.5 1.5-.3 2 0" strokeWidth="0.8" opacity="0.25" />
    </svg>
  ),

  household: (size, cls) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={cls} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {/* Spray bottle */}
      <path d="M10 8h4v2h-4V8z" strokeWidth="1.3" />
      <path d="M9 10h6l.5 9c0 .8-.5 1.5-1.5 1.5h-4c-1 0-1.5-.7-1.5-1.5L9 10z" strokeWidth="1.4" />
      {/* Trigger */}
      <path d="M14 5h2.5c.5 0 1 .3 1 .8v1.4c0 .5-.5.8-1 .8H14" strokeWidth="1.3" />
      <path d="M12 5v3" strokeWidth="1.3" />
      <path d="M10 5h4" strokeWidth="1.5" />
      {/* Spray lines */}
      <path d="M18 5l1.5-1M18 7h2M18 9l1.5 1" strokeWidth="1" opacity="0.35" />
    </svg>
  ),
};

export function AisleIcon({ category, size = 20, className = '' }: AisleIconProps) {
  const baseClass = `inline-block ${className}`;
  return icons[category](size, baseClass);
}
