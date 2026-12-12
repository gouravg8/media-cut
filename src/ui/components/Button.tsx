import type { ButtonHTMLAttributes } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
};

const base =
  'inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap rounded-control cursor-pointer select-none ' +
  'transition-[background-color,border-color,color,transform,box-shadow] ' +
  'disabled:opacity-45 disabled:cursor-not-allowed';

const variants = {
  /** The one main action on a screen: coral, with a pressable edge. */
  primary: 'bg-coral text-on-coral pressable hover:bg-coral-strong disabled:hover:bg-coral',
  secondary: 'bg-card text-ink border-2 border-line-strong hover:bg-raised active:scale-[0.98] disabled:hover:bg-card disabled:active:scale-100',
  ghost: 'text-ink underline underline-offset-[5px] decoration-2 decoration-coral hover:bg-raised',
};

const sizes = {
  sm: 'h-11 px-3 text-body',
  md: 'h-12 px-5 sm:px-6 text-body',
  lg: 'h-14 px-7 sm:px-9 text-lead',
};

export function Button({ variant = 'secondary', size = 'md', className = '', ...rest }: Props) {
  return <button type="button" className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...rest} />;
}

/** A round 44px button holding one icon, for list rows and the back arrow. */
export function IconButton({ label, danger, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; danger?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`size-11 shrink-0 grid place-items-center rounded-full border-2 border-line-strong bg-card text-ink cursor-pointer
                  transition-colors hover:bg-raised disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-card
                  ${danger ? 'hover:text-remove-ink hover:bg-remove-soft' : ''} ${className}`}
      {...rest}
    />
  );
}
