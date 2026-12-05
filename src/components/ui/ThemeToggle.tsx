import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTheme } from '../../store/themeStore';
import { NEO_SPRING } from '../motion/motionTokens';
import { IconMoon, IconSun } from './Icons';

interface ThemeToggleProps {
  compact?: boolean;
  floating?: boolean;
  hasBottomNav?: boolean;
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  compact = false,
  floating = false,
  hasBottomNav = false,
  className = '',
}) => {
  const { isDark, toggleTheme } = useTheme();

  if (floating) {
    return (
      <motion.button
        type="button"
        role="switch"
        aria-checked={isDark}
        aria-label={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
        title={
          isDark ? 'Mode Gelap aktif - klik untuk Mode Terang' : 'Mode Terang aktif - klik untuk Mode Gelap'
        }
        onClick={toggleTheme}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.94 }}
        transition={NEO_SPRING}
        className={`fixed right-4 md:right-6 z-40 w-11 h-11 rounded-full border-2 border-neo shadow-neo-2 flex items-center justify-center transition-all duration-150 hover:-translate-y-0.5 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 ${
          isDark ? 'bg-zinc-900 text-orange-400' : 'bg-white text-zinc-900'
        } ${
          hasBottomNav ? 'bottom-[80px] md:bottom-6' : 'bottom-5 md:bottom-6'
        } ${className}`}
      >
        <AnimatePresence mode="wait" initial={false}>
          {isDark ? (
            <motion.span
              key="sun"
              initial={{ rotate: -45, scale: 0.6, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ rotate: 45, scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex items-center justify-center text-orange-400"
            >
              <IconSun size={18} />
            </motion.span>
          ) : (
            <motion.span
              key="moon"
              initial={{ rotate: 45, scale: 0.6, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ rotate: -45, scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex items-center justify-center text-zinc-900"
            >
              <IconMoon size={18} />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    );
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
      title={isDark ? 'Mode Gelap aktif - klik untuk Mode Terang' : 'Mode Terang aktif - klik untuk Mode Gelap'}
      onClick={toggleTheme}
      className={`inline-flex items-center gap-2 h-10 px-2.5 rounded-full border-2 border-neo shadow-neo-2 shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 ${
        isDark ? 'bg-zinc-900 text-zinc-100' : 'bg-white text-zinc-900'
      } ${className}`}
    >
      <span
        className={`relative w-11 h-6 rounded-full border-2 border-neo flex items-center px-0.5 transition-colors ${
          isDark ? 'bg-orange-500' : 'bg-zinc-100'
        }`}
      >
        <motion.span
          layout
          transition={NEO_SPRING}
          className={`w-4 h-4 rounded-full border-2 border-neo flex items-center justify-center bg-white text-zinc-900 ${
            isDark ? 'ml-auto' : 'mr-auto'
          }`}
        >
          {isDark ? <IconMoon size={10} /> : <IconSun size={10} />}
        </motion.span>
      </span>

      {!compact && (
        <span className="hidden sm:inline font-medium text-xs pr-1">
          {isDark ? 'Gelap' : 'Terang'}
        </span>
      )}
    </button>
  );
};
