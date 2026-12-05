import React from 'react';
import { BrandLogo } from '../components/ui/BrandLogo';
import { IconArrowLeft } from '../components/ui/Icons';
import { useFindIt } from '../store/findItStore';

export const NotFoundPage: React.FC = () => {
  const { navigateTo } = useFindIt();

  return (
    <div className="min-h-screen bg-dot-grid text-zinc-900 flex flex-col py-6">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigateTo('public')}
          className="flex items-center gap-2.5 text-left rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
        >
          <BrandLogo sizeClass="w-9 h-9" />
          <span className="font-bold text-lg tracking-tight text-zinc-900">FindIT.</span>
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 py-10">
        <main className="w-full max-w-lg neo-card p-8 text-center space-y-5">
          <div className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-orange-50 text-orange-700 border-2 border-neo shadow-neo-1 font-mono font-bold text-xs">
            ERROR 404
          </div>
          <h1 className="font-bold text-2xl sm:text-3xl leading-tight tracking-tight text-zinc-900">
            Halaman Tidak Ditemukan
          </h1>
          <p className="text-sm text-zinc-600 leading-relaxed max-w-prose mx-auto">
            Alamat halaman yang Anda tuju tidak tersedia atau sudah dipindahkan di sistem FindIT FT
            Unmul.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigateTo('public')}
              className="neo-btn-primary h-11 px-6"
            >
              <IconArrowLeft size={16} />
              <span>Kembali ke Beranda</span>
            </button>
          </div>
        </main>
      </div>
    </div>
  );
};
