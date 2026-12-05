import React from 'react';
import { motion } from 'framer-motion';
import { CountUpNumber } from '../motion/MotionPrimitives';
import { NEO_SPRING } from '../motion/motionTokens';

interface KpiCardProps {
  label: string;
  value: string | number;
  caption: string;
  icon: React.ReactNode;
  highlight?: boolean;
  index?: number;
  onClick?: () => void;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  caption,
  icon,
  highlight = false,
  index = 0,
  onClick,
}) => {
  const isNumeric = typeof value === 'number';
  const percentMatch = typeof value === 'string' ? /^(\d+)%$/.exec(value.trim()) : null;

  return (
    <motion.article
      onClick={onClick}
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      whileHover={onClick ? { y: -2 } : undefined}
      whileTap={onClick ? { scale: 0.99 } : undefined}
      transition={{ ...NEO_SPRING, delay: index * 0.05 }}
      className={`${
        highlight ? 'neo-card-highlight' : 'neo-card'
      } p-6 flex flex-col justify-between gap-4 transition-colors duration-150 ${
        onClick
          ? 'cursor-pointer hover:border-orange-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40'
          : ''
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <span
          className={`text-sm font-medium leading-snug ${
            highlight ? 'text-zinc-900 font-semibold' : 'text-zinc-600'
          }`}
        >
          {label}
        </span>
        <div
          className={`w-10 h-10 rounded-lg border-2 border-neo shadow-neo-1 flex items-center justify-center shrink-0 ${
            highlight
              ? 'bg-orange-500 text-white'
              : 'bg-zinc-100 text-zinc-900'
          }`}
        >
          {icon}
        </div>
      </div>

      <div>
        <div
          className={`font-mono font-bold text-3xl leading-tight tracking-tight ${
            highlight ? 'text-orange-600' : 'text-zinc-900'
          }`}
        >
          {isNumeric ? (
            <CountUpNumber target={value} />
          ) : percentMatch ? (
            <CountUpNumber target={Number(percentMatch[1])} suffix="%" />
          ) : (
            value
          )}
        </div>
        <p
          className={`text-xs mt-1.5 ${
            highlight ? 'text-orange-700 font-medium' : 'text-zinc-500'
          }`}
        >
          {caption}
        </p>
      </div>
    </motion.article>
  );
};
