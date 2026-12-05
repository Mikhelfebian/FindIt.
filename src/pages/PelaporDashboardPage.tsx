import React from 'react';
import { DashboardShell } from '../components/layout/DashboardShell';
import Magnet from '../components/motion/Magnet';
import { NeoCardMotion } from '../components/motion/MotionPrimitives';
import {
  IconCheckCircle,
  IconFileText,
  IconMegaphone,
  IconShield,
  IconShieldCheck,
  IconSparkles,
} from '../components/ui/Icons';
import { KpiCard } from '../components/ui/KpiCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useFindIt } from '../store/findItStore';

export const PelaporDashboardPage: React.FC = () => {
  const { currentUser, reports, claims, navigateTo, getMatchedFoundItems } = useFindIt();

  if (!currentUser) return null;

  const myReports = reports.filter((r) => r.reporterId === currentUser.id && r.isActive);
  const myLostCount = myReports.filter((r) => r.kind === 'Barang Hilang').length;
  const myFoundCount = myReports.filter((r) => r.kind === 'Barang Ditemukan').length;
  const myMatchCount = myReports.filter(
    (r) => r.kind === 'Barang Hilang' && r.status !== 'Selesai' && getMatchedFoundItems(r).length > 0
  ).length;
  const myClaims = claims.filter((c) => c.claimantId === currentUser.id);
  const myProcessingClaims = myClaims.filter(
    (c) => c.status === 'Menunggu Pemeriksaan' || c.status === 'Memerlukan Informasi Tambahan'
  ).length;
  const completedLostIds = new Set(
    myReports
      .filter((r) => r.kind === 'Barang Hilang' && r.status === 'Selesai')
      .map((r) => r.id)
  );
  const myCompletedCount =
    myReports.filter((r) => r.status === 'Selesai' || r.status === 'Sudah Dikembalikan').length +
    myClaims.filter(
      (c) =>
        c.status === 'Sudah Dikembalikan' &&
        !(c.lostReportId && completedLostIds.has(c.lostReportId))
    ).length;

  // Combined recent rows matching Panel 3 layout
  const activityRows = [
    ...myReports.map((r) => ({
      id: r.id,
      name: r.name,
      jenis: r.kind === 'Barang Hilang' ? 'Hilang' : 'Ditemukan',
      date: r.createdAt,
      status:
        r.kind === 'Barang Hilang' && r.status !== 'Selesai' && getMatchedFoundItems(r).length > 0
          ? 'Ada Kecocokan'
          : r.status,
      targetPage: 'pelapor-riwayat' as const,
      actionLabel:
        r.kind === 'Barang Hilang' && r.status !== 'Selesai' && getMatchedFoundItems(r).length > 0
          ? 'Cek Cocok'
          : 'Detail',
      isPrimaryAction:
        r.kind === 'Barang Hilang' && r.status !== 'Selesai' && getMatchedFoundItems(r).length > 0,
    })),
    ...myClaims.map((c) => ({
      id: c.id,
      name: c.itemName,
      jenis: 'Klaim Saya',
      date: c.claimDate,
      status: c.status,
      targetPage: 'pelapor-klaim' as const,
      actionLabel: c.status === 'Memerlukan Informasi Tambahan' ? 'Lengkapi' : 'Detail',
      isPrimaryAction: c.status === 'Memerlukan Informasi Tambahan',
    })),
  ].slice(0, 6);

  return (
    <DashboardShell pageTitle="Dashboard Pelapor">
      <div className="flex flex-col gap-6">
        {/* ROW 1: 4 KPI NEO-CARDS */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
          <KpiCard
            index={0}
            label="Total Laporan Saya"
            value={myReports.length}
            caption={`${myLostCount} Hilang, ${myFoundCount} Ditemukan`}
            icon={<IconFileText size={19} />}
            onClick={() => navigateTo('pelapor-riwayat')}
          />
          <KpiCard
            index={1}
            label="Ada Kecocokan Baru"
            value={myMatchCount}
            caption="Segera cek & ajukan klaim"
            icon={<IconSparkles size={19} />}
            highlight
            onClick={() => navigateTo('pelapor-riwayat')}
          />
          <KpiCard
            index={2}
            label="Klaim Sedang Diproses"
            value={myProcessingClaims}
            caption="Menunggu verifikasi / info"
            icon={<IconShieldCheck size={19} />}
            onClick={() => navigateTo('pelapor-klaim')}
          />
          <KpiCard
            index={3}
            label="Laporan Selesai"
            value={myCompletedCount}
            caption="Barang telah kembali"
            icon={<IconCheckCircle size={19} />}
          />
        </section>

        {/* ROW 2: QUICK ACTION BANNER */}
        <NeoCardMotion
          enterOnView
          className="neo-card px-6 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-lg bg-orange-500 border border-orange-600 flex items-center justify-center text-white shrink-0 shadow-sm">
              <IconMegaphone size={20} />
            </div>
            <div>
              <h2 className="font-semibold text-lg tracking-tight text-zinc-900">
                Kehilangan atau Menemukan Barang di FT Unmul?
              </h2>
              <p className="text-sm text-zinc-600 mt-0.5 max-w-prose">
                Laporkan melalui satu form terpadu agar sistem dapat mencocokkan otomatis.
              </p>
            </div>
          </div>
          <Magnet padding={70} magnetStrength={2.8} maxOffset={10}>
            <button
              type="button"
              onClick={() => navigateTo('pelapor-lapor')}
              className="neo-btn-primary h-10 px-5 shrink-0"
            >
              + Laporkan Barang Sekarang
            </button>
          </Magnet>
        </NeoCardMotion>

        {/* ROW 3: 2-COLUMN SECTION (8/4 Split) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <NeoCardMotion enterOnView className="lg:col-span-8 neo-card overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-200/80 flex items-center justify-between gap-4">
              <h2 className="font-semibold text-base tracking-tight text-zinc-900">
                Aktivitas Laporan &amp; Klaim Terbaru
              </h2>
              <button
                type="button"
                onClick={() => navigateTo('pelapor-riwayat')}
                className="text-sm font-medium text-orange-600 hover:text-orange-700 transition-colors"
              >
                Lihat Semua
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-muted border-b border-zinc-200/80 h-11">
                    <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      NAMA BARANG
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      JENIS
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      TANGGAL
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      STATUS
                    </th>
                    <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 text-right">
                      AKSI
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/80">
                  {activityRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-10 text-center text-sm text-zinc-500">
                        Belum ada aktivitas laporan atau klaim.
                      </td>
                    </tr>
                  ) : (
                    activityRows.map((row) => (
                      <tr key={row.id} className="min-h-[56px] hover:bg-surface-muted transition-colors duration-150">
                        <td className="px-6 py-3.5 text-sm font-medium text-zinc-900">
                          {row.name}
                        </td>
                        <td className="px-4 py-3.5 text-sm text-zinc-600">{row.jenis}</td>
                        <td className="px-4 py-3.5 text-sm font-mono text-zinc-600 whitespace-nowrap">
                          {row.date}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={row.status} />
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => navigateTo(row.targetPage)}
                            className={`h-9 px-3.5 whitespace-nowrap ${
                              row.isPrimaryAction ? 'neo-btn-primary text-xs' : 'neo-btn-secondary text-xs'
                            }`}
                          >
                            {row.actionLabel}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </NeoCardMotion>

          <NeoCardMotion enterOnView delay={0.08} className="lg:col-span-4 neo-card p-6 flex flex-col gap-5">
            <div className="flex items-center gap-2.5">
              <IconShield size={18} className="text-orange-500" />
              <h2 className="font-semibold text-base tracking-tight text-zinc-900">
                Pengingat Prosedur Pos Satpam
              </h2>
            </div>

            <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
              <p className="text-sm font-medium text-orange-700 leading-relaxed">
                Barang temuan yang Anda laporkan baru tayang di publik setelah diserahkan secara
                fisik ke Pos Satpam Dalam.
              </p>
            </div>

            <ul className="flex flex-col gap-3">
              <li className="flex items-start gap-2.5 text-sm text-zinc-600">
                <IconCheckCircle size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>1. Pastikan nomor WhatsApp di Profil selalu aktif.</span>
              </li>
              <li className="flex items-start gap-2.5 text-sm text-zinc-600">
                <IconCheckCircle size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>2. Bawa KTM / ID Staf / KTP asli saat mengambil barang yang disetujui.</span>
              </li>
            </ul>
          </NeoCardMotion>
        </section>
      </div>
    </DashboardShell>
  );
};
