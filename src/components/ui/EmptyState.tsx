import React from 'react';
import { Button } from './Button';
import { IconSearch } from './Icons';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  actionLabel,
  onAction,
}) => {
  return (
    <div className="py-12 px-6 flex flex-col items-center justify-center text-center">
      <div className="w-11 h-11 rounded-full bg-zinc-100 border-2 border-neo shadow-neo-1 flex items-center justify-center text-zinc-900 mb-3">
        {icon ?? <IconSearch size={18} />}
      </div>
      <p className="font-semibold tracking-tight text-base text-zinc-900">{title}</p>
      {description && (
        <p className="text-sm text-zinc-600 mt-1 max-w-md leading-relaxed">{description}</p>
      )}
      {actionLabel && onAction && (
        <Button variant="secondary" size="sm" onClick={onAction} className="mt-4">
          {actionLabel}
        </Button>
      )}
    </div>
  );
};
