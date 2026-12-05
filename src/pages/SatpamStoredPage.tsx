import React, { useMemo, useState } from 'react';
import { DashboardShell } from '../components/layout/DashboardShell';
import { IconClock, IconMapPin, IconSearch } from '../components/ui/Icons';
import { ItemCodeBadge } from '../components/ui/ItemCodeBadge';
import { NeoModal } from '../components/ui/NeoModal';
import { PaginationFooter } from '../components/ui/PaginationFooter';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useFindIt } from '../store/findItStore';
import type { ReportItem } from '../types/findit';
import { sanitizeImageSrc } from '../utils/security';

export const SatpamStoredPage: React.FC = () => {
  const { reports } = useFindIt();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedItem, setSelectedItem] = useState<ReportItem | null>(null);

  const storedItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((r) => {
      if (!r.isActive || r.kind !== 'Barang Ditemukan') return false;
      if (
        r.status !== 'Diterima Satpam' &&
        r.status !== 'Dalam Proses Klaim' &&
        r.status !== 'Menunggu Pengambilan'
      ) {
        return false;
      }
      const matchesStatus = statusFilter === 'Semua' || r.status === statusFilter;
      const matchesQuery =
        q === '' ||
        (r.itemCode ?? '').toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        (r.lockerCode ?? '').toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [reports, searchQuery, statusFilter]);

  const pageSize = 6;
  const paginated = storedItems.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <DashboardShell pageTitle="Barang Tersimpan di Pos" showBackButton backFallback="satpam-dashboard">
      <section className="neo-card overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-zinc-200/80 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-4">
          <div className="relative w-full sm:flex-1 sm:min-w-[240px] sm:max-w-md">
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
              placeholder="Cari Kode Barang, nama barang, atau loker..."
              className="neo-input pl-10"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="neo-input w-full sm:w-auto sm:min-w-[210px] font-medium"
          >
            <option value="Semua">Semua Status Pos</option>
            <option value="Diterima Satpam">Diterima Satpam</option>
            <option value="Dalam Proses Klaim">Dalam Proses Klaim</option>
            <option value="Menunggu Pengambilan">Menunggu Pengambilan</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-muted border-b border-zinc-200/80 h-11">
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  KODE BARANG
                </th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  NAMA BARANG
                </th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  LOKER
                </th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  LOKASI TEMUAN
                </th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  STATUS
                </th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 text-right">
                  AKSI
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/80">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-zinc-500">
                    Tidak ada barang tersimpan yang cocok.
                  </td>
                </tr>
              ) : (
                paginated.map((item) => (
                  <tr key={item.id} className="min-h-[56px] hover:bg-surface-muted transition-colors duration-150">
                    <td className="px-5 py-4">
                      <ItemCodeBadge code={item.itemCode ?? item.id} />
                    </td>
                    <td className="px-5 py-4 text-sm font-medium text-zinc-900">{item.name}</td>
                    <td className="px-5 py-4 font-mono text-xs font-semibold text-zinc-700">
                      {item.lockerCode ?? '-'}
                    </td>
                    <td className="px-5 py-4 text-sm text-zinc-600">{item.specificLocation}</td>
                    <td className="px-5 py-4">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        className="neo-btn-secondary h-9 px-3.5 text-xs"
                      >
                        Detail
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <PaginationFooter
          totalItems={storedItems.length}
          currentPage={currentPage}
          pageSize={pageSize}
          itemLabel="barang tersimpan"
          onPageChange={setCurrentPage}
        />
      </section>

      <NeoModal
        open={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        title="Detail Inventaris Pos Satpam"
        maxWidthClass="max-w-[720px]"
        badge={
          selectedItem && (
            <div className="flex items-center gap-2">
              <ItemCodeBadge code={selectedItem.itemCode ?? selectedItem.id} />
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
            Kembali
          </button>
        }
      >
        {selectedItem && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              <div className="md:col-span-5">
                {sanitizeImageSrc(selectedItem.photoUrl) ? (
                  <img
                    src={sanitizeImageSrc(selectedItem.photoUrl)}
                    alt={selectedItem.name}
                    className="w-full h-48 object-cover rounded-xl border border-zinc-200/80"
                  />
                ) : (
                  <div className="w-full h-48 rounded-xl border border-dashed border-zinc-300 bg-surface-muted flex items-center justify-center text-sm text-zinc-500">
                    Tidak ada foto
                  </div>
                )}
              </div>
              <div className="md:col-span-7 bg-surface-muted border border-zinc-200/80 rounded-xl p-4 space-y-2">
                <div className="font-semibold text-lg text-zinc-900">
                  {selectedItem.name}
                </div>
                <div className="text-xs text-zinc-600">
                  Loker: <strong className="font-mono text-zinc-900">{selectedItem.lockerCode}</strong> •
                  Penerima: <strong className="text-zinc-900">{selectedItem.receivedBySatpam ?? '-'}</strong>
                </div>
                <div className="flex items-center gap-2 text-xs text-zinc-600">
                  <IconMapPin size={15} />
                  <span>{selectedItem.specificLocation}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-zinc-600">
                  <IconClock size={15} />
                  <span>
                    {selectedItem.dateOccurred}, {selectedItem.timeOccurred}
                  </span>
                </div>
                <div className="text-xs text-zinc-600 pt-1.5 border-t border-zinc-200/80">
                  Penemu: <strong className="text-zinc-900">{selectedItem.reporterName}</strong>
                </div>
              </div>
            </div>

            <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-orange-700 mb-1">
                Ciri Khusus Rahasia (Bahan Verifikasi Klaim)
              </div>
              <p className="text-sm text-zinc-900">{selectedItem.specialTraits}</p>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-3">
                Timeline Status Barang
              </h3>
              <ol className="relative border-l border-zinc-200/80 ml-2.5 pl-5 space-y-3">
                {selectedItem.timeline.map((t, i) => (
                  <li key={`${t.timestamp}-${i}`} className="relative">
                    <span
                      className={`absolute -left-[25px] top-1 w-2.5 h-2.5 rounded-full border ${
                        i === 0 ? 'bg-orange-500 border-orange-600' : 'bg-white border-zinc-300'
                      }`}
                    />
                    <div className="text-xs font-semibold text-zinc-900">{t.title}</div>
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
