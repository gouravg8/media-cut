import type { HTMLAttributes } from 'react';

/** A white card on the warm page: soft edge, big round corners, no shadow. */
export function Card({ className = '', ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`bg-card border border-line rounded-panel ${className}`} {...rest} />;
}
