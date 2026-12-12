import type { HTMLAttributes } from 'react';

/** A sheet of paper on the light table: hairline edge, no shadow. */
export function Card({ className = '', ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`bg-card border border-line rounded-panel ${className}`} {...rest} />;
}
