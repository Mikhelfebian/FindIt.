import React from 'react';
import { motion } from 'framer-motion';

const STATUS_STYLE_MAP: Record<string, string> = {
  // Emerald (Success / Active / Verified)
  'Diterima Satpam': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Disetujui: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Sudah Dikembalikan': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Selesai: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Aktif: 'bg-emerald-50 text-emerald-700 border-emerald-200',

  // Primary Accent (Match / Ready for Pickup)
  'Ada Kecocokan': 'bg-orange-50 text-orange-700 border-orange-200',
  'Menunggu Pengambilan': 'bg-orange-50 text-orange-700 border-orange-200',

  // Amber (Warning / Queue / Pending)
  'Menunggu Penyerahan Fisik': 'bg-amber-50 text-amber-800 border-amber-200',
  'Menunggu Pemeriksaan': 'bg-amber-50 text-amber-800 border-amber-200',
  'Dalam Proses Klaim': 'bg-amber-50 text-amber-800 border-amber-200',
  'Terindikasi Spam': 'bg-amber-50 text-amber-800 border-amber-200',

  // Neutral (Needs Info / Passive)
  'Memerlukan Informasi Tambahan': 'bg-zinc-100 text-zinc-800 border-zinc-200/80',
  'Belum Ditemukan': 'bg-zinc-100 text-zinc-600 border-zinc-200/80',
  Ditutup: 'bg-zinc-100 text-zinc-600 border-zinc-200/80',

  // Rose (Destructive / Rejected / Inactive)
  Ditolak: 'bg-rose-50 text-rose-700 border-rose-200',
  Nonaktif: 'bg-rose-50 text-rose-700 border-rose-200',
  Dinonaktifkan: 'bg-rose-50 text-rose-700 border-rose-200',
};

const PULSE_STATUSES = new Set([
  'Ada Kecocokan',
  'Menunggu Pemeriksaan',
  'DATA REAL-TIME POS SATPAM',
]);

interface PulseDotProps {
  colorClass?: string;
}

export const StatusPulseDot: React.FC<PulseDotProps> = ({ colorClass = 'bg-orange-500' }) => (
  <span className="relative inline-flex items-center justify-center w-2.5 h-2.5 shrink-0">
    <motion.span
      initial={{ scale: 1, opacity: 0.7 }}
      animate={{ scale: 2.1, opacity: 0 }}
      transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
      className={`absolute inset-0 rounded-full ${colorClass}`}
    />
    <span className={`relative w-2 h-2 rounded-full ${colorClass}`} />
  </span>
);

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className = '' }) => {
  const palette = STATUS_STYLE_MAP[status] ?? 'bg-zinc-100 text-zinc-600 border-zinc-200/80';
  const showPulse = PULSE_STATUSES.has(status);
  const pulseColor = status === 'Menunggu Pemeriksaan' ? 'bg-amber-500' : 'bg-orange-500';

  return (
    <span
      className={`inline-flex items-center gap-2 h-7 px-3 rounded-full border-2 border-neo shadow-neo-1 text-xs font-bold leading-none whitespace-nowrap ${palette} ${className}`}
    >
      {showPulse && <StatusPulseDot colorClass={pulseColor} />}
      <span>{status}</span>
    </span>
  );
};

export const StatusPulseBadge = StatusBadge;
