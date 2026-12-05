import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'danger-solid' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white border-2 border-neo shadow-neo-2 font-bold active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
  secondary:
    'bg-white hover:bg-zinc-100 active:bg-zinc-200/70 text-zinc-900 border-2 border-neo shadow-neo-2 font-semibold active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
  danger:
    'bg-rose-50 hover:bg-rose-100 active:bg-rose-200/70 text-rose-700 border-2 border-neo shadow-neo-2 font-semibold active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
  'danger-solid':
    'bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white border-2 border-neo shadow-neo-2 font-bold active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
  ghost:
    'bg-transparent hover:bg-zinc-100 active:bg-zinc-200/70 text-zinc-700 hover:text-zinc-900 border-2 border-transparent font-medium',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-11 px-5 text-sm',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  children,
  ...props
}) => {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium leading-none transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};
