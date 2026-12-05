import React from 'react';

interface ItemCodeBadgeProps {
  code: string;
  className?: string;
}

export const ItemCodeBadge: React.FC<ItemCodeBadgeProps> = ({ code, className = '' }) => {
  return (
    <span
      className={`inline-flex items-center font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-zinc-100 border-2 border-neo shadow-neo-1 text-zinc-900 whitespace-nowrap ${className}`}
    >
      {code}
    </span>
  );
};
