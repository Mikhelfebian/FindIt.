import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { NEO_EASE, NEO_SPRING } from '../motion/motionTokens';
import { IconX } from './Icons';

interface NeoModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  badge?: React.ReactNode;
  maxWidthClass?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const NeoModal: React.FC<NeoModalProps> = ({
  open,
  onClose,
  title,
  badge,
  maxWidthClass = 'max-w-[680px]',
  children,
  footer,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: NEO_EASE }}
          className="fixed inset-0 z-50 neo-backdrop flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ scale: 0.96, y: 10, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.97, y: 6, opacity: 0 }}
            transition={NEO_SPRING}
            className={`w-full ${maxWidthClass} neo-modal flex flex-col max-h-[92vh] overflow-hidden`}
          >
            <div className="px-6 py-4 border-b-2 border-neo flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="font-bold text-lg leading-snug tracking-tight text-zinc-900">
                  {title}
                </h2>
                {badge}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup modal"
                className="w-9 h-9 rounded-lg bg-white hover:bg-zinc-100 border-2 border-neo shadow-neo-1 flex items-center justify-center text-zinc-900 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
              >
                <IconX size={16} />
              </button>
            </div>

            <div data-lenis-prevent className="p-6 overflow-y-auto flex-1">
              {children}
            </div>

            {footer && (
              <div className="px-6 py-4 border-t-2 border-neo bg-surface-muted flex flex-wrap items-center justify-between gap-3 shrink-0">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
