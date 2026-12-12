import type { ButtonHTMLAttributes } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
};

const base =
  'inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap rounded-control cursor-pointer select-none ' +
  'transition-[background-color,border-color,color,transform] active:scale-[0.98] ' +
  'disabled:opacity-45 disabled:cursor-not-allowed disabled:active:scale-100';

const variants = {
  /** The one main action on a screen: splice yellow. */
  primary: 'bg-tape text-on-tape hover:bg-tape-strong disabled:hover:bg-tape',
  secondary: 'bg-card text-ink border border-line-strong hover:bg-raised disabled:hover:bg-card',
  ghost: 'text-ink underline underline-offset-4 decoration-line-strong hover:decoration-ink hover:bg-raised',
};

const sizes = {
  sm: 'h-11 px-3 text-body',
  md: 'h-12 px-4 sm:px-5 text-body',
  lg: 'h-14 px-6 sm:px-8 text-lead',
};

export function Button({ variant = 'secondary', size = 'md', className = '', ...rest }: Props) {
  return <button type="button" className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...rest} />;
}

/** A square 44px button holding one icon, for list rows and the back arrow. */
export function IconButton({ label, danger, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; danger?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`size-11 shrink-0 grid place-items-center rounded-control border border-line-strong bg-card text-ink cursor-pointer
                  transition-colors hover:bg-raised disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-card
                  ${danger ? 'hover:text-remove-ink' : ''} ${className}`}
      {...rest}
    />
  );
}
