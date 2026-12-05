import React from 'react';
import { DashboardShell } from '../components/layout/DashboardShell';
import Magnet from '../components/motion/Magnet';
import { NeoCardMotion } from '../components/motion/MotionPrimitives';
import { EmptyState } from '../components/ui/EmptyState';
import {
  IconClipboardCheck,
  IconHistory,
  IconInfo,
  IconPackage,
  IconUserCheck,
} from '../components/ui/Icons';
import { ItemCodeBadge } from '../components/ui/ItemCodeBadge';
import { KpiCard } from '../components/ui/KpiCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useFindIt } from '../store/findItStore';

export const SatpamDashboardPage: React.FC = () => {
  const { reports, claims, navigateTo } = useFindIt();

  const storedItemsCount = reports.filter(
    (r) =>
      r.isActive &&
      r.kind === 'Barang Ditemukan' &&
      (r.status === 'Diterima Satpam' ||
        r.status === 'Dalam Proses Klaim' ||
        r.status === 'Menunggu Pengambilan')
  ).length;

  const incomingItems = reports.filter(
    (r) => r.isActive && r.status === 'Menunggu Penyerahan Fisik'
  );

  const pendingClaims = claims.filter(
    (c) => c.status === 'Menunggu Pemeriksaan' || c.status === 'Memerlukan Informasi Tambahan'
  );

  const pickupCount = claims.filter((c) => c.status === 'Disetujui').length;
  const returnedCount = claims.filter((c) => c.status === 'Sudah Dikembalikan').length;

  return (
    <DashboardShell pageTitle="Dashboard Pos Satpam Dalam">
      <div className="space-y-6">
        {/* ROW 1: 4 KPI NEO-CARDS */}
        <section
          aria-label="Ringkasan Operasional"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6"
        >
          <KpiCard
            index={0}
            label="Barang Tersimpan di Pos"
            value={storedItemsCount}
            caption="Siap diverifikasi"
            icon={<IconPackage size={19} />}
            onClick={() => navigateTo('satpam-tersimpan')}
          />
          <KpiCard
            index={1}
            label="Klaim Masuk Perlu Cek"
            value={pendingClaims.length}
            caption="Menunggu keputusan online"
            icon={<IconClipboardCheck size={19} />}
            highlight
            onClick={() => navigateTo('satpam-klaim')}
          />
          <KpiCard
            index={2}
            label="Menunggu Pengambilan"
            value={pickupCount}
            caption="Siap serah terima fisik"
            icon={<IconUserCheck size={19} />}
            onClick={() => navigateTo('satpam-pengambilan')}
          />
          <KpiCard
            index={3}
            label="Riwayat Pengembalian"
            value={returnedCount}
            caption="Total berhasil dikembalikan"
            icon={<IconHistory size={19} />}
            onClick={() => navigateTo('satpam-riwayat')}
          />
        </section>

        {/* ROW 2: QUICK ACTION BAR */}
        <NeoCardMotion
          enterOnView
          className="neo-card px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-orange-50 border border-orange-200 flex items-center justify-center shrink-0 text-orange-600">
              <IconInfo size={16} />
            </div>
            <p className="text-sm font-medium text-zinc-700">
              Ada barang temuan titipan petugas kebersihan, pantry, atau tamu tanpa akun?
            </p>
          </div>
          <Magnet padding={70} magnetStrength={2.8} maxOffset={10}>
            <button
              type="button"
              onClick={() => navigateTo('satpam-walkin')}
              className="neo-btn-primary shrink-0 h-10 px-5"
            >
              + Input Temuan Walk-in
            </button>
          </Magnet>
        </NeoCardMotion>

        {/* ROW 3: 2-COLUMN OPERATIONAL QUEUE */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Card: Antrean Barang Masuk */}
          <NeoCardMotion enterOnView className="neo-card overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-zinc-200/80 bg-surface-muted flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <h2 className="font-semibold text-base tracking-tight text-zinc-900">
                  Antrean Barang Masuk - Cek Fisik
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 font-mono text-xs font-semibold">
                  {incomingItems.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => navigateTo('satpam-barang-masuk')}
                className="text-sm font-medium text-orange-600 hover:text-orange-700 transition-colors"
              >
                Lihat semua
              </button>
            </div>

            <div className="divide-y divide-zinc-200/80">
              {incomingItems.length === 0 ? (
                <EmptyState
                  title="Tidak ada antrean barang masuk"
                  description="Semua laporan barang temuan sudah diverifikasi fisiknya di Pos Satpam."
                />
              ) : (
                incomingItems.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-surface-muted transition-colors duration-150"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-zinc-900 truncate">
                        {item.name}
                      </div>
                      <div className="text-xs text-zinc-600 mt-0.5">
                        Penemu:{' '}
                        <span className="font-medium text-zinc-900">
                          {item.reporterIdentifier} / {item.reporterName}
                        </span>{' '}
                        • <span className="font-mono">{item.dateOccurred}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateTo('satpam-barang-masuk')}
                      className="neo-btn-secondary shrink-0 h-9 px-3.5 text-xs"
                    >
                      Periksa
                    </button>
                  </div>
                ))
              )}
            </div>
          </NeoCardMotion>

          {/* Right Card: Pengajuan Klaim Terbaru */}
          <NeoCardMotion
            enterOnView
            delay={0.08}
            className="neo-card overflow-hidden flex flex-col"
          >
            <div className="px-6 py-4 border-b border-zinc-200/80 bg-surface-muted flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <h2 className="font-semibold text-base tracking-tight text-zinc-900">
                  Pengajuan Klaim Terbaru
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-orange-500 text-white border border-orange-600 font-mono text-xs font-semibold">
                  {pendingClaims.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => navigateTo('satpam-klaim')}
                className="text-sm font-medium text-orange-600 hover:text-orange-700 transition-colors"
              >
                Lihat semua
              </button>
            </div>

            <div className="divide-y divide-zinc-200/80">
              {pendingClaims.length === 0 ? (
                <EmptyState
                  title="Belum ada pengajuan klaim baru"
                  description="Seluruh pengajuan klaim sudah ditindaklanjuti."
                />
              ) : (
                pendingClaims.slice(0, 4).map((claim) => (
                  <div
                    key={claim.id}
                    className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-surface-muted transition-colors duration-150"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <ItemCodeBadge code={claim.itemCode} />
                        <StatusBadge status={claim.status} />
                      </div>
                      <div className="text-sm font-medium text-zinc-900 truncate">
                        {claim.itemName}
                      </div>
                      <div className="text-xs text-zinc-600">
                        Pengklaim: {claim.claimantName} (<span className="font-mono">{claim.claimantIdentifier}</span>)
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateTo('satpam-klaim')}
                      className="neo-btn-primary shrink-0 h-9 px-3.5 text-xs"
                    >
                      Verifikasi
                    </button>
                  </div>
                ))
              )}
            </div>
          </NeoCardMotion>
        </section>
      </div>
    </DashboardShell>
  );
};
