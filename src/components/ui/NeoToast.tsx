import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { NEO_SPRING } from '../motion/motionTokens';
import { IconAlertTriangle, IconCheckCircle, IconInfo, IconX } from './Icons';

export type NeoToastVariant = 'success' | 'warning' | 'danger' | 'info';

interface NeoToastProps {
  open: boolean;
  message: string;
  variant?: NeoToastVariant;
  durationMs?: number;
  onClose: () => void;
}

export const NeoToast: React.FC<NeoToastProps> = ({
  open,
  message,
  variant = 'success',
  durationMs = 3600,
  onClose,
}) => {
  const palette =
    variant === 'danger'
      ? {
          badgeBg: 'bg-rose-50 text-rose-700 border-rose-200',
          barBg: 'bg-rose-500',
          icon: <IconAlertTriangle size={16} />,
        }
      : variant === 'warning'
        ? {
            badgeBg: 'bg-amber-50 text-amber-800 border-amber-200',
            barBg: 'bg-amber-500',
            icon: <IconAlertTriangle size={16} />,
          }
        : variant === 'info'
          ? {
              badgeBg: 'bg-orange-50 text-orange-700 border-orange-200',
              barBg: 'bg-orange-500',
              icon: <IconInfo size={16} />,
            }
          : {
              badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
              barBg: 'bg-emerald-500',
              icon: <IconCheckCircle size={16} />,
            };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="status"
          initial={{ x: 64, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 64, opacity: 0 }}
          transition={NEO_SPRING}
          className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-[60] max-w-md neo-modal overflow-hidden"
        >
          <div className="px-4 py-3 flex items-center gap-3">
            <div
              className={`w-8 h-8 rounded-lg border-2 border-neo shadow-neo-1 flex items-center justify-center shrink-0 ${palette.badgeBg}`}
            >
              {palette.icon}
            </div>
            <span className="text-sm font-semibold text-zinc-900 flex-1">{message}</span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup notifikasi"
              className="p-1.5 rounded-lg text-zinc-700 hover:text-zinc-900 hover:bg-zinc-100 border-2 border-transparent hover:border-neo transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
            >
              <IconX size={15} />
            </button>
          </div>
          <div className="h-1 w-full bg-zinc-200">
            <motion.div
              key={message}
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: durationMs / 1000, ease: 'linear' }}
              className={`h-full origin-left ${palette.barBg}`}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
