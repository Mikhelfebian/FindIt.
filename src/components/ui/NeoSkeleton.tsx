import React from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../store/themeStore';

interface NeoSkeletonBlockProps {
  className?: string;
}

export const NeoSkeletonBlock: React.FC<NeoSkeletonBlockProps> = ({ className = '' }) => {
  const { isDark } = useTheme();
  return (
    <div
      aria-hidden="true"
      className={`border rounded-lg relative overflow-hidden ${
        isDark ? 'bg-zinc-800/80 border-white/10' : 'bg-zinc-200/70 border-zinc-200/80'
      } ${className}`}
    >
      <motion.div
        initial={{ x: '-100%' }}
        animate={{ x: '200%' }}
        transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
        className={`absolute inset-y-0 w-1/2 -skew-x-12 pointer-events-none ${
          isDark ? 'bg-white/10' : 'bg-white/60'
        }`}
      />
    </div>
  );
};

export const KpiCardSkeleton: React.FC = () => {
  return (
    <div className="neo-card p-6 flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <NeoSkeletonBlock className="h-4 w-32" />
        <NeoSkeletonBlock className="w-9 h-9 rounded-lg shrink-0" />
      </div>
      <div className="space-y-2">
        <NeoSkeletonBlock className="h-8 w-16" />
        <NeoSkeletonBlock className="h-3.5 w-36" />
      </div>
    </div>
  );
};

interface TableRowSkeletonProps {
  columns?: number;
  rows?: number;
}

export const TableRowSkeleton: React.FC<TableRowSkeletonProps> = ({
  columns = 3,
  rows = 5,
}) => {
  return (
    <>
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <tr key={`skeleton-row-${rowIdx}`} className="min-h-[56px]">
          {Array.from({ length: columns }).map((__, colIdx) => {
            const isLast = colIdx === columns - 1;
            const isMiddlePill = columns === 3 && colIdx === 1;
            return (
              <td key={`skeleton-cell-${rowIdx}-${colIdx}`} className="py-4 px-6">
                {isLast || isMiddlePill ? (
                  <NeoSkeletonBlock className="h-6 w-32 rounded-full" />
                ) : (
                  <NeoSkeletonBlock className="h-5 w-48 max-w-full" />
                )}
              </td>
            );
          })}
        </tr>
      ))}
    </>
  );
};

export const DetailModalSkeleton: React.FC = () => {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-5">
          <NeoSkeletonBlock className="w-full h-44 rounded-xl" />
        </div>
        <div className="md:col-span-7 space-y-3">
          <NeoSkeletonBlock className="h-6 w-3/4" />
          <NeoSkeletonBlock className="h-4 w-1/2" />
          <NeoSkeletonBlock className="h-4 w-2/3" />
          <NeoSkeletonBlock className="h-4 w-1/3" />
        </div>
      </div>
      <NeoSkeletonBlock className="h-20 w-full rounded-xl" />
      <div className="flex items-center justify-end gap-3 pt-2">
        <NeoSkeletonBlock className="h-10 w-28 rounded-lg" />
        <NeoSkeletonBlock className="h-10 w-40 rounded-lg" />
      </div>
    </div>
  );
};
