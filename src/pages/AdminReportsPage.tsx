import React, { useMemo, useState } from 'react';
import { DashboardShell } from '../components/layout/DashboardShell';
import { IconAlertTriangle, IconSearch } from '../components/ui/Icons';
import { NeoModal } from '../components/ui/NeoModal';
import { PaginationFooter } from '../components/ui/PaginationFooter';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useFindIt } from '../store/findItStore';
import type { ReportItem, ReportKind } from '../types/findit';

export const AdminReportsPage: React.FC = () => {
  const { reports, deactivateReport } = useFindIt();
  const [searchQuery, setSearchQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'Semua' | ReportKind>('Semua');
  const [statusFilter, setStatusFilter] = useState<'Semua' | 'Aktif' | 'Spam' | 'Dinonaktifkan'>('Semua');
  const [currentPage, setCurrentPage] = useState(1);

  const [detailReport, setDetailReport] = useState<ReportItem | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<ReportItem | null>(null);
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((r) => {
      const matchesKind = kindFilter === 'Semua' || r.kind === kindFilter;
      const matchesStatus =
        statusFilter === 'Semua'
          ? true
          : statusFilter === 'Dinonaktifkan'
            ? !r.isActive
            : statusFilter === 'Spam'
              ? Boolean(r.isSpamSuspect && r.isActive)
              : r.isActive;
      const matchesQuery =
        q === '' ||
        r.id.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        r.reporterName.toLowerCase().includes(q);
      return matchesKind && matchesStatus && matchesQuery;
    });
  }, [reports, searchQuery, kindFilter, statusFilter]);

  const pageSize = 6;
  const paginated = filteredReports.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const openDeactivate = (r: ReportItem) => {
    setDeactivateTarget(r);
    setReason('');
    setFormError(null);
  };

  const handleDeactivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deactivateTarget || isSubmitting) return;
    if (!reason.trim()) {
      setFormError('Alasan penonaktifan laporan wajib diisi.');
      return;
    }
    setIsSubmitting(true);
    try {
      await deactivateReport(deactivateTarget.id, reason);
      setDeactivateTarget(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardShell pageTitle="Manajemen Laporan" showBackButton backFallback="admin-dashboard">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-zinc-600">
            Moderasi, verifikasi, dan penonaktifan laporan barang hilang atau ditemukan di
            lingkungan FT Unmul.
          </p>
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-zinc-200/80 text-[13px] font-semibold text-zinc-900 shadow-xs">
            <span className="w-2 h-2 rounded-full bg-orange-500" />
            Total: {reports.length} Laporan
          </span>
        </div>

        <section className="neo-card overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-zinc-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
            <div className="relative w-full lg:flex-1 lg:max-w-[420px]">
              <IconSearch
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
              />
              <input
                type="text"
                maxLength={100}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari ID laporan, nama barang, atau pelapor..."
                className="neo-input pl-10"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-wrap w-full lg:w-auto">
              <div className="w-full sm:w-auto grid grid-cols-3 sm:flex items-center bg-zinc-100 border border-zinc-200/80 rounded-lg p-1 gap-1">
                {(['Semua', 'Barang Hilang', 'Barang Ditemukan'] as const).map((tab) => {
                  const active = kindFilter === tab;
                  const shortLabel =
                    tab === 'Semua' ? 'Semua' : tab === 'Barang Hilang' ? 'Hilang' : 'Ditemukan';
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => {
                        setKindFilter(tab);
                        setCurrentPage(1);
                      }}
                      className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] font-medium transition-colors duration-150 text-center truncate ${
                        active
                          ? 'bg-orange-500 text-white border border-orange-600 shadow-sm font-semibold'
                          : 'text-zinc-600 hover:text-zinc-900 border border-transparent'
                      }`}
                    >
                      {shortLabel}
                    </button>
                  );
                })}
              </div>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as typeof statusFilter);
                  setCurrentPage(1);
                }}
                className="neo-input w-full sm:w-auto font-medium"
              >
                <option value="Semua">Semua Status</option>
                <option value="Aktif">Aktif</option>
                <option value="Spam">Terindikasi Spam</option>
                <option value="Dinonaktifkan">Dinonaktifkan</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-muted border-b border-zinc-200/80 h-11">
                  <th className="py-3 px-5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    ID Laporan
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Jenis
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Nama Barang
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Pelapor
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Tanggal
                  </th>
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Status
                  </th>
                  <th className="py-3 px-5 text-xs font-semibold uppercase tracking-wider text-zinc-500 text-right">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200/80">
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-10 text-center text-sm text-zinc-500">
                      Tidak ada laporan yang cocok.
                    </td>
                  </tr>
                ) : (
                  paginated.map((r) => {
                    const rowBadge = !r.isActive
                      ? 'Dinonaktifkan'
                      : r.isSpamSuspect
                        ? 'Terindikasi Spam'
                        : 'Aktif';
                    return (
                      <tr
                        key={r.id}
                        className={`min-h-[56px] transition-colors duration-150 ${
                          r.isSpamSuspect && r.isActive
                            ? 'bg-orange-50/60 hover:bg-orange-50'
                            : 'hover:bg-surface-muted'
                        }`}
                      >
                        <td className="py-3.5 px-5 font-mono text-[13px] font-semibold text-zinc-900">
                          #{r.id}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center px-3 py-1 rounded-full border text-xs font-semibold ${
                              r.kind === 'Barang Hilang'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}
                          >
                            {r.kind === 'Barang Hilang' ? 'Hilang' : 'Ditemukan'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-sm font-medium text-zinc-900">
                          {r.name}
                        </td>
                        <td className="py-3.5 px-4 text-sm text-zinc-900">{r.reporterName}</td>
                        <td className="py-3.5 px-4 font-mono text-[13px] text-zinc-600 whitespace-nowrap">
                          {r.createdAt}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={rowBadge} />
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setDetailReport(r)}
                              className="neo-btn-secondary h-9 px-3 text-xs"
                            >
                              Detail
                            </button>
                            {r.isActive ? (
                              <button
                                type="button"
                                onClick={() => openDeactivate(r)}
                                className="neo-btn-danger h-9 px-3 text-xs"
                              >
                                Nonaktifkan
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled
                                className="h-9 px-3 rounded-lg bg-zinc-100 text-zinc-400 border border-zinc-200 text-xs font-semibold cursor-not-allowed"
                              >
                                Nonaktif
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <PaginationFooter
            totalItems={filteredReports.length}
            currentPage={currentPage}
            pageSize={pageSize}
            itemLabel="laporan"
            onPageChange={setCurrentPage}
          />
        </section>
      </div>

      {/* Detail Report Modal */}
      <NeoModal
        open={Boolean(detailReport)}
        onClose={() => setDetailReport(null)}
        title={`Detail Laporan #${detailReport?.id ?? ''}`}
        maxWidthClass="max-w-[600px]"
        badge={detailReport && <StatusBadge status={detailReport.status} />}
        footer={
          <button
            type="button"
            onClick={() => setDetailReport(null)}
            className="neo-btn-secondary h-10 px-5 ml-auto"
          >
            ← Kembali
          </button>
        }
      >
        {detailReport && (
          <div className="space-y-4 text-sm">
            <div className="bg-surface-muted border border-zinc-200/80 rounded-xl p-4 space-y-1">
              <div className="font-heading font-semibold tracking-tight text-lg text-zinc-900">
                {detailReport.name}
              </div>
              <div className="text-[13px] text-zinc-600">
                {detailReport.kind} • {detailReport.category}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 border border-zinc-200/80 rounded-xl">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Pelapor</div>
                <div className="font-medium text-zinc-900 mt-0.5">{detailReport.reporterName}</div>
                <div className="font-mono text-xs text-zinc-500">
                  {detailReport.reporterIdentifier}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Lokasi</div>
                <div className="text-zinc-900 mt-0.5">{detailReport.specificLocation}</div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Ciri Khusus</div>
                <div className="text-zinc-900 mt-0.5">{detailReport.specialTraits}</div>
              </div>
            </div>
            {detailReport.deactivationReason && (
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 text-rose-700">
                <strong>Alasan Dinonaktifkan:</strong> {detailReport.deactivationReason}
              </div>
            )}
          </div>
        )}
      </NeoModal>

      {/* Deactivate Report Modal (540px) */}
      <NeoModal
        open={Boolean(deactivateTarget)}
        onClose={() => setDeactivateTarget(null)}
        title="Nonaktifkan Laporan Bermasalah"
        maxWidthClass="max-w-[540px]"
        badge={
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold">
            Tindakan Moderasi
          </span>
        }
        footer={
          <div className="flex items-center justify-end gap-3 w-full">
            <button
              type="button"
              onClick={() => setDeactivateTarget(null)}
              className="neo-btn-secondary h-10 px-5"
            >
              Batalkan
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              form="deactivate-report-form"
              className="neo-btn-danger-solid h-10 px-5"
            >
              Nonaktifkan Laporan
            </button>
          </div>
        }
      >
        {deactivateTarget && (
          <form id="deactivate-report-form" onSubmit={handleDeactivate} className="space-y-5">
            <div className="bg-surface-muted border border-zinc-200/80 rounded-xl p-3.5 text-sm font-medium text-zinc-900">
              Laporan #{deactivateTarget.id} • {deactivateTarget.kind}: '{deactivateTarget.name}' •
              Pelapor: {deactivateTarget.reporterName}
            </div>

            {formError && (
              <div className="bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold text-rose-700">
                {formError}
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor="deactivate-reason" className="block text-[13px] font-semibold text-zinc-900">
                Alasan Penonaktifan Laporan <span className="text-orange-500">*</span>
              </label>
              <textarea
                id="deactivate-reason"
                rows={4}
                required
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Jelaskan alasan penonaktifan (misal: laporan duplikat, spam, atau konten tidak pantas)..."
                className="neo-textarea"
              />
            </div>

            <div className="bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5 flex items-start gap-2.5">
              <IconAlertTriangle size={16} className="text-rose-600 shrink-0 mt-0.5" />
              <p className="text-[13px] text-rose-700">
                Laporan akan disembunyikan dari sistem dan alasan tercatat permanen di Log
                Aktivitas.
              </p>
            </div>
          </form>
        )}
      </NeoModal>
    </DashboardShell>
  );
};
