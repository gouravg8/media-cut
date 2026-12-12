import type { HTMLAttributes } from 'react';

export function Card({ className = '', ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`bg-card border border-line rounded-[var(--radius-card)] shadow-[var(--shadow-card)] ${className}`}
      {...rest}
    />
  );
}
