import React, { useMemo, useState } from 'react';
import { DashboardShell } from '../components/layout/DashboardShell';
import { EmptyState } from '../components/ui/EmptyState';
import { IconSearch } from '../components/ui/Icons';
import { PaginationFooter } from '../components/ui/PaginationFooter';
import { useFindIt } from '../store/findItStore';
import { useTheme } from '../store/themeStore';
import type { AuditActorRole } from '../types/findit';

export const AdminAuditLogPage: React.FC = () => {
  const { auditLogs, navigateTo } = useFindIt();
  const { isDark } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'Semua' | AuditActorRole>('Semua');
  const [dateFilter, setDateFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return auditLogs.filter((log) => {
      const matchesRole = roleFilter === 'Semua' || log.actorRole === roleFilter;
      const matchesDate = dateFilter === '' || log.isoDate === dateFilter;
      const matchesQuery =
        q === '' ||
        log.actorName.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.reasonOrNote.toLowerCase().includes(q);
      return matchesRole && matchesDate && matchesQuery;
    });
  }, [auditLogs, searchQuery, roleFilter, dateFilter]);

  const pageSize = 8;
  const paginated = filteredLogs.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <DashboardShell
      pageTitle="Log Aktivitas Sistem (Audit Trail)"
      showBackButton
      backFallback="admin-dashboard"
    >
      <section className="neo-card overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-zinc-200/80 bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
          <div className="relative w-full lg:flex-1 lg:max-w-[420px]">
            <IconSearch
              size={16}
              className="text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="text"
              maxLength={100}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari pengguna, aktivitas, atau alasan..."
              className="neo-input pl-10"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 w-full lg:w-auto">
            <div className="w-full sm:w-auto grid grid-cols-4 sm:flex items-center gap-1 bg-zinc-100 p-1 rounded-lg border border-zinc-200/80">
              {(['Semua', 'Pelapor', 'Satpam', 'Admin'] as const).map((r) => {
                const active = roleFilter === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setRoleFilter(r);
                      setCurrentPage(1);
                    }}
                    className={`px-2 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] font-medium transition-colors duration-150 text-center truncate ${
                      active
                        ? 'bg-orange-500 text-white border border-orange-600 shadow-sm font-semibold'
                        : 'text-zinc-600 hover:text-zinc-900 border border-transparent'
                    }`}
                  >
                    {r}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <input
                type="date"
                aria-label="Filter Tanggal"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="neo-input flex-1 sm:w-auto font-medium"
              />
              {dateFilter && (
                <button
                  type="button"
                  onClick={() => setDateFilter('')}
                  className="neo-btn-secondary h-11 px-3 text-xs"
                >
                  Reset Tgl
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-muted border-b border-zinc-200/80 h-11">
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 w-[180px]">
                  Waktu
                </th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 w-[240px]">
                  Pengguna &amp; Peran
                </th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 w-[280px]">
                  Aktivitas / Aksi
                </th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Alasan / Catatan
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/80">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={4}>
                    <EmptyState
                      title="Tidak ada log aktivitas yang cocok"
                      description="Coba ubah kata kunci pencarian, peran, atau tanggal filter lainnya."
                    />
                  </td>
                </tr>
              ) : (
                paginated.map((log) => {
                  const rolePill =
                    log.actorRole === 'Admin'
                      ? isDark
                        ? 'bg-zinc-200 text-zinc-950 border-zinc-300'
                        : 'bg-zinc-900 text-white border-zinc-900'
                      : log.actorRole === 'Satpam'
                        ? 'bg-orange-500 text-white border-orange-600'
                        : 'bg-orange-50 text-orange-700 border-orange-200';

                  return (
                    <tr key={log.id} className="hover:bg-surface-muted transition-colors duration-150">
                      <td className="px-5 py-4 font-mono text-[13px] font-semibold text-zinc-900 whitespace-nowrap">
                        {log.timestamp}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="text-sm font-medium text-zinc-900">
                            {log.actorName}
                          </span>
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${rolePill}`}
                          >
                            {log.actorRole}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm font-medium text-zinc-900">
                        {log.action}
                      </td>
                      <td className="px-5 py-4 text-sm text-zinc-600">{log.reasonOrNote}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <PaginationFooter
          totalItems={filteredLogs.length}
          currentPage={currentPage}
          pageSize={pageSize}
          itemLabel="log aktivitas"
          onPageChange={setCurrentPage}
          rightSlot={
            <button
              type="button"
              onClick={() => navigateTo('admin-dashboard')}
              className="neo-btn-secondary h-9 px-4 text-xs"
            >
              ← Kembali ke Dashboard
            </button>
          }
        />
      </section>
    </DashboardShell>
  );
};
