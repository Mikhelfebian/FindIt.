import React, { useMemo, useState } from 'react';
import { DashboardShell } from '../components/layout/DashboardShell';
import { NeoCardMotion } from '../components/motion/MotionPrimitives';
import { IconFileText, IconShield, IconTrendingUp, IconUsers } from '../components/ui/Icons';
import { KpiCard } from '../components/ui/KpiCard';
import { useFindIt } from '../store/findItStore';
import { useTheme } from '../store/themeStore';
import { getCurrentMonthBuckets } from '../utils/date';

export const AdminDashboardPage: React.FC = () => {
  const { users, reports, claims, auditLogs, navigateTo } = useFindIt();
  const { isDark } = useTheme();
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  const activeUsers = users.filter((u) => u.role === 'pelapor' && u.status === 'Aktif');
  const mahasiswaCount = activeUsers.filter((u) => u.subRoleLabel === 'Mahasiswa').length;
  const stafCount = activeUsers.filter((u) => u.subRoleLabel !== 'Mahasiswa').length;

  const activeReportsCount = reports.filter((r) => r.isActive).length;
  const inactiveReportsCount = reports.length - activeReportsCount;

  const activeSatpamCount = users.filter((u) => u.role === 'satpam' && u.status === 'Aktif').length;
  const totalFound = reports.filter((r) => r.isActive && r.kind === 'Barang Ditemukan').length;
  const returnedCount = claims.filter((c) => c.status === 'Sudah Dikembalikan').length;
  const returnRatio = totalFound > 0 ? Math.round((returnedCount / totalFound) * 100) : 0;

  const monthlyStats = useMemo(() => {
    return getCurrentMonthBuckets(6).map((b) => {
      const monthReports = reports.filter((r) => r.createdAt.includes(b.key));
      return {
        label: b.label,
        lost: monthReports.filter((r) => r.kind === 'Barang Hilang').length,
        found: monthReports.filter((r) => r.kind === 'Barang Ditemukan').length,
      };
    });
  }, [reports]);

  const maxCount = Math.max(
    4,
    ...monthlyStats.flatMap((m) => [m.lost, m.found])
  );
  const maxY = Math.ceil(maxCount / 4) * 4;
  const yTicks = [maxY, Math.round((maxY * 3) / 4), Math.round(maxY / 2), Math.round(maxY / 4), 0];

  return (
    <DashboardShell pageTitle="Dashboard Admin Sistem">
      <div className="space-y-6">
        {/* ROW 1: 4 KPI NEO-CARDS */}
        <section
          aria-label="Ringkasan Statistik Utama"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6"
        >
          <KpiCard
            index={0}
            label="Total Pengguna Aktif"
            value={activeUsers.length}
            caption={`${mahasiswaCount} Mahasiswa, ${stafCount} Staf`}
            icon={<IconUsers size={19} />}
            onClick={() => navigateTo('admin-pengguna')}
          />
          <KpiCard
            index={1}
            label="Total Laporan Masuk"
            value={reports.length}
            caption={`${activeReportsCount} aktif, ${inactiveReportsCount} nonaktif`}
            icon={<IconFileText size={19} />}
            onClick={() => navigateTo('admin-laporan')}
          />
          <KpiCard
            index={2}
            label="Rasio Pengembalian"
            value={`${returnRatio}%`}
            caption={`${returnedCount} dari ${totalFound} barang temuan`}
            icon={<IconTrendingUp size={19} />}
            highlight
            onClick={() => navigateTo('admin-monitoring')}
          />
          <KpiCard
            index={3}
            label="Petugas Satpam Aktif"
            value={activeSatpamCount}
            caption="Pos Satpam Dalam"
            icon={<IconShield size={19} />}
            onClick={() => navigateTo('admin-satpam')}
          />
        </section>

        {/* ROW 2: 2-COLUMN ANALYTICS & AUDIT */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Clean Grouped Bar Chart */}
          <NeoCardMotion
            enterOnView
            className="lg:col-span-7 xl:col-span-8 neo-card p-6 flex flex-col justify-between"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="font-heading font-semibold tracking-tight text-lg text-zinc-900">
                  Tren Laporan Bulanan - Hilang vs Ditemukan
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Periode Juli – Desember 2026 (Data langsung dari basis laporan)
                </p>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-3.5 h-3.5 rounded border-2 border-neo inline-block ${
                      isDark ? 'bg-zinc-300' : 'bg-zinc-900'
                    }`}
                  />
                  <span className="text-[13px] font-semibold text-zinc-900">Barang Hilang</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded bg-orange-500 border-2 border-neo inline-block" />
                  <span className="text-[13px] font-semibold text-zinc-900">Barang Ditemukan</span>
                </div>
              </div>
            </div>

            <div className="relative pt-4">
              <div className="flex">
                <div className="flex flex-col justify-between h-[240px] pr-3 text-right font-mono text-[13px] font-semibold text-zinc-500 select-none">
                  {yTicks.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>

                <div className="relative flex-1 h-[240px] border-b border-zinc-300">
                  <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                    <div className="border-t border-zinc-200/80 w-full" />
                    <div className="border-t border-zinc-200/80 w-full" />
                    <div className="border-t border-zinc-200/80 w-full" />
                    <div className="border-t border-zinc-200/80 w-full" />
                    <div className="w-full" />
                  </div>

                  <div className="relative z-10 h-full grid grid-cols-6 gap-2 sm:gap-4 px-2 sm:px-3 items-end">
                    {monthlyStats.map((m) => {
                      const lostPct = Math.round((m.lost / maxY) * 100);
                      const foundPct = Math.round((m.found / maxY) * 100);
                      const isHovered = hoveredMonth === m.label;
                      return (
                        <div
                          key={m.label}
                          onMouseEnter={() => setHoveredMonth(m.label)}
                          onMouseLeave={() => setHoveredMonth(null)}
                          className="relative flex items-end justify-center gap-1.5 h-full cursor-pointer"
                        >
                          {isHovered && (
                            <div
                              className={`absolute -top-9 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap text-[11px] font-mono font-semibold px-2.5 py-1 rounded-lg border shadow-sm ${
                                isDark
                                  ? 'bg-zinc-200 text-zinc-950 border-zinc-300'
                                  : 'bg-zinc-900 text-white border-zinc-900'
                              }`}
                            >
                              Hilang {m.lost} • Temuan {m.found}
                            </div>
                          )}
                          <div
                            className={`w-4 sm:w-6 border rounded-t-md transition-all ${
                              isDark ? 'bg-zinc-300 border-zinc-400' : 'bg-zinc-800 border-zinc-900'
                            }`}
                            style={{ height: `${lostPct}%`, minHeight: m.lost > 0 ? '8px' : '0px' }}
                          />
                          <div
                            className="w-4 sm:w-6 bg-orange-500 border border-orange-600 rounded-t-md transition-all"
                            style={{ height: `${foundPct}%`, minHeight: m.found > 0 ? '8px' : '0px' }}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex pl-8 mt-2.5">
                <div className="flex-1 grid grid-cols-6 gap-2 sm:gap-4 px-2 sm:px-3 text-center text-xs font-semibold text-zinc-700">
                  {monthlyStats.map((m) => (
                    <span key={m.label}>{m.label}</span>
                  ))}
                </div>
              </div>
            </div>
          </NeoCardMotion>

          {/* Right: Log Aktivitas Terbaru */}
          <NeoCardMotion
            enterOnView
            delay={0.08}
            className="lg:col-span-5 xl:col-span-4 neo-card p-6 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-3 mb-5">
                <h2 className="font-heading font-semibold tracking-tight text-lg text-zinc-900">
                  Log Aktivitas Terbaru
                </h2>
                <button
                  type="button"
                  onClick={() => navigateTo('admin-log')}
                  className="text-[13px] font-semibold text-orange-500 hover:text-orange-600 transition-colors duration-150 whitespace-nowrap"
                >
                  Semua Log →
                </button>
              </div>

              <div className="divide-y divide-zinc-200/80">
                {auditLogs.slice(0, 5).map((log) => {
                  const badgeStyle =
                    log.actorRole === 'Admin'
                      ? isDark
                        ? 'bg-zinc-200 text-zinc-950 border-zinc-300'
                        : 'bg-zinc-900 text-white border-zinc-900'
                      : log.actorRole === 'Satpam'
                        ? 'bg-orange-50 text-orange-700 border-orange-200'
                        : 'bg-surface-muted text-zinc-700 border-zinc-200/80';

                  return (
                    <div key={log.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${badgeStyle}`}
                        >
                          {log.actorName}
                        </span>
                        <span className="font-mono text-[11px] font-medium text-zinc-500">
                          {log.timestamp}
                        </span>
                      </div>
                      <p className="text-[13px] font-medium text-zinc-900">{log.action}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </NeoCardMotion>
        </section>
      </div>
    </DashboardShell>
  );
};
