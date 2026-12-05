import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string | null;
}

export const Input: React.FC<InputProps> = ({
  error,
  disabled,
  className = '',
  ...props
}) => {
  return (
    <div className="w-full">
      <input
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        className={`${disabled ? 'neo-input-disabled' : 'neo-input'} ${
          error ? 'border-rose-500 focus-visible:ring-rose-500/35 focus:border-rose-500' : ''
        } ${className}`}
        {...props}
      />
      {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
};

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string | null;
}

export const Textarea: React.FC<TextareaProps> = ({
  error,
  className = '',
  ...props
}) => {
  return (
    <div className="w-full">
      <textarea
        aria-invalid={error ? true : undefined}
        className={`neo-textarea ${
          error ? 'border-rose-500 focus-visible:ring-rose-500/35 focus:border-rose-500' : ''
        } ${className}`}
        {...props}
      />
      {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
};

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  error?: string | null;
}

export const Select: React.FC<SelectProps> = ({
  error,
  disabled,
  className = '',
  children,
  ...props
}) => {
  return (
    <div className="w-full">
      <select
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        className={`${disabled ? 'neo-input-disabled' : 'neo-input'} ${
          error ? 'border-rose-500 focus-visible:ring-rose-500/35 focus:border-rose-500' : ''
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
};
