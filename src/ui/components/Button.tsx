import type { ButtonHTMLAttributes } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'md' | 'lg';
};

const base =
  'inline-flex items-center justify-center gap-2.5 font-semibold whitespace-nowrap transition ' +
  'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary ' +
  'disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer select-none';

const variants = {
  primary: 'bg-primary text-white shadow-[var(--shadow-primary)] hover:bg-primary-strong',
  secondary: 'bg-card text-ink border border-line hover:border-faint',
  ghost: 'text-primary hover:bg-primary-soft',
  danger: 'bg-card text-remove border border-line hover:border-remove',
};

const sizes = {
  md: 'h-[52px] px-3.5 sm:px-6 text-[17px] sm:text-[18px] rounded-xl [&_svg]:size-5',
  lg: 'h-14 sm:h-16 px-6 sm:px-10 text-[19px] sm:text-[21px] rounded-[14px] [&_svg]:size-6',
};

export function Button({ variant = 'secondary', size = 'md', className = '', ...rest }: Props) {
  return <button type="button" className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...rest} />;
}
