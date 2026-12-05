import React from 'react';
import { IconChevronLeft, IconChevronRight } from './Icons';

interface PaginationFooterProps {
  totalItems: number;
  currentPage: number;
  pageSize: number;
  itemLabel?: string;
  onPageChange: (page: number) => void;
  rightSlot?: React.ReactNode;
}

export const PaginationFooter: React.FC<PaginationFooterProps> = ({
  totalItems,
  currentPage,
  pageSize,
  itemLabel = 'data',
  onPageChange,
  rightSlot,
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const start = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const end = Math.min(totalItems, currentPage * pageSize);
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className="bg-surface-muted border-t-2 border-neo px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-4">
      <div className="text-xs sm:text-sm text-zinc-600">
        {totalItems === 0 ? (
          <span>Tidak ada {itemLabel} yang ditampilkan</span>
        ) : (
          <span>
            Menampilkan{' '}
            <strong className="font-mono font-semibold text-zinc-900">
              {start}-{end}
            </strong>{' '}
            dari <strong className="font-mono font-semibold text-zinc-900">{totalItems}</strong>{' '}
            {itemLabel}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
        <div className="inline-flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            aria-label="Halaman sebelumnya"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-white border-2 border-neo shadow-neo-1 flex items-center justify-center text-zinc-900 hover:bg-zinc-100 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <IconChevronLeft size={16} />
          </button>
          {pages.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg border-2 border-neo text-xs sm:text-sm font-mono font-bold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 ${
                p === currentPage
                  ? 'bg-orange-500 text-white shadow-neo-1'
                  : 'bg-white text-zinc-900 hover:bg-zinc-100'
              }`}
            >
              {p}
            </button>
          ))}
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            aria-label="Halaman berikutnya"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-white border-2 border-neo shadow-neo-1 flex items-center justify-center text-zinc-900 hover:bg-zinc-100 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <IconChevronRight size={16} />
          </button>
        </div>
        {rightSlot && <div className="w-full sm:w-auto">{rightSlot}</div>}
      </div>
    </div>
  );
};
