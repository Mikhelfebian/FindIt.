import React, { useMemo, useState } from 'react';
import { DashboardShell } from '../components/layout/DashboardShell';
import { IconEye, IconSearch } from '../components/ui/Icons';
import { ItemCodeBadge } from '../components/ui/ItemCodeBadge';
import { NeoModal } from '../components/ui/NeoModal';
import { PaginationFooter } from '../components/ui/PaginationFooter';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useFindIt } from '../store/findItStore';
import type { ReportItem } from '../types/findit';

export const AdminMonitoringPage: React.FC = () => {
  const { reports } = useFindIt();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedItem, setSelectedItem] = useState<ReportItem | null>(null);

  const monitoredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((r) => {
      if (!r.isActive || !r.itemCode) return false;
      const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
      const matchesQuery =
        q === '' ||
        r.itemCode.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [reports, searchQuery, statusFilter]);

  const pageSize = 6;
  const paginated = monitoredItems.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <DashboardShell
      pageTitle="Monitoring Barang (Read-Only)"
      showBackButton
      backFallback="admin-dashboard"
    >
      <div className="space-y-6">
        {/* 1. Explicit Read-Only Info Banner */}
        <section
          aria-label="Informasi Mode Pemantauan"
          className="w-full neo-card bg-surface-muted px-[18px] py-3.5 flex items-center gap-3.5"
        >
          <div className="w-9 h-9 rounded-lg bg-white border border-zinc-200/80 flex items-center justify-center shrink-0 text-zinc-700">
            <IconEye size={16} />
          </div>
          <p className="text-sm font-medium text-zinc-700">
            Mode Pemantauan (Read-Only): Admin Sistem hanya dapat melihat status dan detail barang
            tanpa kewenangan verifikasi fisik atau serah terima operasional Pos Satpam.
          </p>
        </section>

        {/* 2. Table Card */}
        <section className="neo-card overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-zinc-200/80 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 sm:gap-4 bg-white">
            <div className="relative w-full sm:flex-1 sm:min-w-[240px] sm:max-w-md">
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
                placeholder="Cari Kode Barang atau Nama Barang..."
                className="neo-input pl-10"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
              <label htmlFor="mon-status-filter" className="text-[13px] font-semibold text-zinc-900">
                Filter Status:
              </label>
              <select
                id="mon-status-filter"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="neo-input w-full sm:w-auto font-medium"
              >
                <option value="ALL">Semua Status</option>
                <option value="Diterima Satpam">Diterima Satpam</option>
                <option value="Dalam Proses Klaim">Dalam Proses Klaim</option>
                <option value="Menunggu Pengambilan">Menunggu Pengambilan</option>
                <option value="Sudah Dikembalikan">Sudah Dikembalikan</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-muted border-b border-zinc-200/80 h-11">
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Kode Barang
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Nama Barang
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Kategori
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Lokasi
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Status Terbaru
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 text-right">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200/80">
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-sm text-zinc-500">
                      Tidak ada barang terdaftar yang cocok.
                    </td>
                  </tr>
                ) : (
                  paginated.map((item) => (
                    <tr key={item.id} className="min-h-[56px] hover:bg-surface-muted transition-colors duration-150">
                      <td className="px-5 py-4">
                        <ItemCodeBadge code={item.itemCode ?? item.id} />
                      </td>
                      <td className="px-5 py-4 text-sm font-medium text-zinc-900">
                        {item.name}
                      </td>
                      <td className="px-5 py-4 text-sm text-zinc-600">{item.category}</td>
                      <td className="px-5 py-4 text-sm text-zinc-600">
                        {item.specificLocation}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedItem(item)}
                          className="neo-btn-secondary h-9 px-3.5 text-xs"
                        >
                          Lihat Detail
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <PaginationFooter
            totalItems={monitoredItems.length}
            currentPage={currentPage}
            pageSize={pageSize}
            itemLabel="barang terdaftar"
            onPageChange={setCurrentPage}
          />
        </section>
      </div>

      {/* Read-Only Detail Modal (640px) */}
      <NeoModal
        open={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        title="Detail Barang (Read-Only)"
        maxWidthClass="max-w-[640px]"
        badge={
          selectedItem && (
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-full bg-surface-muted border border-zinc-200/80 text-zinc-900">
                {selectedItem.itemCode}
              </span>
              <StatusBadge status={selectedItem.status} />
            </div>
          )
        }
        footer={
          <button
            type="button"
            onClick={() => setSelectedItem(null)}
            className="neo-btn-secondary h-10 px-5 ml-auto"
          >
            ← Kembali
          </button>
        }
      >
        {selectedItem && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-surface-muted border border-zinc-200/80">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Nama Barang</div>
                <div className="text-sm font-medium text-zinc-900 mt-1">{selectedItem.name}</div>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Kategori</div>
                <div className="text-sm text-zinc-900 mt-1">{selectedItem.category}</div>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Lokasi Ditemukan</div>
                <div className="text-sm text-zinc-900 mt-1">{selectedItem.specificLocation}</div>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Tanggal Lapor</div>
                <div className="font-mono text-sm text-zinc-900 mt-1">
                  {selectedItem.dateOccurred}, {selectedItem.timeOccurred}
                </div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Catatan / Ciri</div>
                <div className="text-sm text-zinc-900 mt-1">{selectedItem.specialTraits}</div>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
                Timeline Status Barang
              </h3>
              <ol className="relative border-l border-zinc-300 ml-2.5 pl-5 flex flex-col gap-4">
                {selectedItem.timeline.map((t, i) => (
                  <li key={`${t.timestamp}-${i}`} className="relative">
                    <span
                      className={`absolute -left-[25px] top-1 w-2.5 h-2.5 rounded-full border ${
                        i === 0 ? 'bg-orange-500 border-orange-600' : 'bg-white border-zinc-400'
                      }`}
                    />
                    <div className="text-[13px] font-semibold text-zinc-900">{t.title}</div>
                    <div className="text-xs text-zinc-500">
                      {t.timestamp} - {t.description}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </NeoModal>
    </DashboardShell>
  );
};
