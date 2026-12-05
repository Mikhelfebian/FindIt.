import React, { useMemo, useState } from 'react';
import { DashboardShell } from '../components/layout/DashboardShell';
import { EmptyState } from '../components/ui/EmptyState';
import { IconClock, IconInfo, IconMapPin, IconSearch } from '../components/ui/Icons';
import { ItemCodeBadge } from '../components/ui/ItemCodeBadge';
import { NeoModal } from '../components/ui/NeoModal';
import { PaginationFooter } from '../components/ui/PaginationFooter';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useFindIt } from '../store/findItStore';
import type { ReportItem } from '../types/findit';
import { sanitizeImageSrc } from '../utils/security';

export const SatpamIncomingPage: React.FC = () => {
  const { reports, confirmPhysicalHandover, requestIncomingInfoUpdate } = useFindIt();
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedItem, setSelectedItem] = useState<ReportItem | null>(null);
  const [actionMode, setActionMode] = useState<'confirm' | 'revise'>('confirm');
  const [lockerCode, setLockerCode] = useState('Loker A-04');
  const [traitsNote, setTraitsNote] = useState('');
  const [revisionNote, setRevisionNote] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const incomingItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((r) => {
      if (!r.isActive || r.status !== 'Menunggu Penyerahan Fisik') return false;
      return (
        q === '' ||
        r.name.toLowerCase().includes(q) ||
        r.reporterName.toLowerCase().includes(q) ||
        r.reporterIdentifier.toLowerCase().includes(q)
      );
    });
  }, [reports, searchQuery]);

  const pageSize = 6;
  const paginated = incomingItems.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const openVerifyModal = (item: ReportItem) => {
    setSelectedItem(item);
    setActionMode('confirm');
    setLockerCode('Loker A-04');
    setTraitsNote('');
    setRevisionNote(item.satpamNote ?? '');
    setModalError(null);
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || isSubmitting) return;
    setModalError(null);

    if (actionMode === 'revise') {
      if (!revisionNote.trim()) {
        setModalError('Catatan perbaikan / informasi yang kurang wajib diisi.');
        return;
      }
      setIsSubmitting(true);
      try {
        await requestIncomingInfoUpdate({
          reportId: selectedItem.id,
          note: revisionNote,
        });
        setSelectedItem(null);
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (!lockerCode.trim()) {
      setModalError('Lokasi loker penyimpanan wajib diisi.');
      return;
    }
    setIsSubmitting(true);
    try {
      await confirmPhysicalHandover({
        reportId: selectedItem.id,
        lockerCode,
        verifiedTraitsNote: traitsNote,
      });
      setSelectedItem(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardShell
      pageTitle="Barang Masuk - Verifikasi Fisik"
      showBackButton
      backFallback="satpam-dashboard"
    >
      <div className="space-y-6">
        <div className="neo-card-highlight px-5 py-4 flex items-start sm:items-center gap-3">
          <IconInfo size={16} className="text-orange-600 shrink-0 mt-0.5 sm:mt-0" />
          <p className="text-sm text-zinc-700 leading-relaxed max-w-prose">
            Periksa kesesuaian barang fisik yang diserahkan pelapor sebelum mengonfirmasi penerimaan.
            Kode Barang (<span className="font-mono font-semibold text-zinc-900">FIT-2026-XXX</span>) terbit
            otomatis dan barang langsung tayang di Dashboard Publik.
          </p>
        </div>

        <section className="neo-card overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-zinc-200/80 flex flex-wrap items-center justify-between gap-4">
            <div className="relative w-full max-w-md">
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
                placeholder="Cari nama barang atau NIM / nama penemu..."
                className="neo-input pl-10"
              />
            </div>
            <span className="px-3 py-1 rounded-full bg-orange-50 text-orange-700 border border-orange-200 text-xs font-medium">
              <span className="font-mono font-semibold">{incomingItems.length}</span> Menunggu Penyerahan Fisik
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-muted border-b border-zinc-200/80 h-11">
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    ID LAPORAN
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    NAMA BARANG
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    PENEMU / PELAPOR
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    TANGGAL LAPOR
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
                    <td colSpan={6}>
                      <EmptyState
                        title="Antrean barang masuk kosong"
                        description="Seluruh barang masuk sudah diverifikasi dan diterima di Pos Satpam."
                      />
                    </td>
                  </tr>
                ) : (
                  paginated.map((item) => (
                    <tr key={item.id} className="min-h-[56px] hover:bg-surface-muted transition-colors duration-150">
                      <td className="px-5 py-4">
                        <ItemCodeBadge code={`#${item.id}`} />
                      </td>
                      <td className="px-5 py-4 text-sm font-medium text-zinc-900">
                        {item.name}
                      </td>
                      <td className="px-5 py-4 text-sm text-zinc-700">
                        <div>{item.reporterName}</div>
                        <div className="font-mono text-xs text-zinc-500">
                          {item.reporterIdentifier}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm font-mono text-zinc-600 whitespace-nowrap">
                        {item.dateOccurred}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={item.status} />
                          {item.satpamNote && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border-2 border-neo text-[11px] font-bold">
                              Menunggu Perbaikan Pelapor
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => openVerifyModal(item)}
                          className="neo-btn-primary h-9 px-3.5 text-xs"
                        >
                          Periksa Fisik
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <PaginationFooter
            totalItems={incomingItems.length}
            currentPage={currentPage}
            pageSize={pageSize}
            itemLabel="antrean barang masuk"
            onPageChange={setCurrentPage}
          />
        </section>
      </div>

      {/* Physical Verification Modal (720px) */}
      <NeoModal
        open={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        title="Verifikasi Fisik Barang Masuk"
        maxWidthClass="max-w-[720px]"
        badge={selectedItem && <StatusBadge status={selectedItem.status} />}
        footer={
          <>
            <button
              type="button"
              onClick={() => setSelectedItem(null)}
              className="neo-btn-secondary h-10 px-4"
            >
              Kembali
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              form="confirm-physical-form"
              className={
                actionMode === 'revise'
                  ? 'neo-btn-danger-solid h-10 px-5'
                  : 'neo-btn-primary h-10 px-5'
              }
            >
              {actionMode === 'revise'
                ? 'Kirim Permintaan Perbaikan Info'
                : 'Konfirmasi Penerimaan & Terbitkan Kode'}
            </button>
          </>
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
                    className="w-full h-48 object-cover rounded-xl border-2 border-neo bg-zinc-100"
                  />
                ) : (
                  <div className="w-full h-48 rounded-xl border-2 border-dashed border-neo bg-surface-muted flex items-center justify-center text-sm text-zinc-500">
                    Tidak ada foto terlampir
                  </div>
                )}
              </div>

              <div className="md:col-span-7 space-y-2.5 bg-surface-muted border-2 border-neo rounded-xl p-4">
                <div className="font-bold text-lg text-zinc-900">
                  {selectedItem.name}
                </div>
                <div className="text-xs text-zinc-600">
                  Kategori: <strong className="text-zinc-900">{selectedItem.category}</strong>
                </div>
                <div className="flex items-center gap-2 text-xs text-zinc-600">
                  <IconMapPin size={15} />
                  <span>
                    {selectedItem.area} - {selectedItem.specificLocation}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-zinc-600">
                  <IconClock size={15} />
                  <span>
                    {selectedItem.dateOccurred}, {selectedItem.timeOccurred}
                  </span>
                </div>
                <div className="pt-2 border-t-2 border-neo text-xs text-zinc-600">
                  <span className="font-semibold text-zinc-900">Pelapor: </span>
                  <span>
                    {selectedItem.reporterName} (<span className="font-mono">{selectedItem.reporterIdentifier}</span>)
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-orange-50 border-2 border-neo rounded-xl p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-orange-700 mb-1">
                Ciri-Ciri Khusus dari Pelapor (Rahasia)
              </div>
              <p className="text-sm text-zinc-900">{selectedItem.specialTraits}</p>
            </div>

            {/* Flowchart Hal. 9: Apakah barang sesuai dengan laporan? */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setActionMode('confirm');
                  setModalError(null);
                }}
                className={`p-3 rounded-xl border-2 border-neo text-left transition-colors duration-150 ${
                  actionMode === 'confirm'
                    ? 'bg-emerald-50 text-emerald-800 shadow-neo-1 font-bold'
                    : 'bg-white text-zinc-900 hover:bg-surface-muted'
                }`}
              >
                <div className="text-sm font-bold">Barang Sesuai Laporan</div>
                <div className="text-xs opacity-80 mt-0.5">
                  Konfirmasi penerimaan &amp; terbitkan kode barang
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActionMode('revise');
                  setModalError(null);
                }}
                className={`p-3 rounded-xl border-2 border-neo text-left transition-colors duration-150 ${
                  actionMode === 'revise'
                    ? 'bg-amber-50 text-amber-800 shadow-neo-1 font-bold'
                    : 'bg-white text-zinc-900 hover:bg-surface-muted'
                }`}
              >
                <div className="text-sm font-bold">Tidak Sesuai / Kurang Lengkap</div>
                <div className="text-xs opacity-80 mt-0.5">
                  Tahan penerimaan &amp; minta pelapor melengkapi info
                </div>
              </button>
            </div>

            {modalError && (
              <div className="bg-rose-50 border-2 border-neo shadow-neo-1 rounded-xl px-4 py-2.5 text-[13px] font-semibold text-rose-700">
                {modalError}
              </div>
            )}

            <form id="confirm-physical-form" onSubmit={handleConfirm} className="space-y-4">
              {actionMode === 'confirm' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="locker-code" className="block text-xs font-semibold text-zinc-900 mb-1.5">
                      Lokasi Loker Penyimpanan Pos <span className="text-orange-500">*</span>
                    </label>
                    <input
                      id="locker-code"
                      type="text"
                      required
                      maxLength={40}
                      value={lockerCode}
                      onChange={(e) => setLockerCode(e.target.value)}
                      placeholder="Contoh: Loker A-04"
                      className="neo-input font-mono font-medium"
                    />
                  </div>
                  <div>
                    <label htmlFor="traits-note" className="block text-xs font-semibold text-zinc-900 mb-1.5">
                      Catatan Kondisi Fisik (Opsional)
                    </label>
                    <input
                      id="traits-note"
                      type="text"
                      maxLength={240}
                      value={traitsNote}
                      onChange={(e) => setTraitsNote(e.target.value)}
                      placeholder="Contoh: Kondisi lengkap sesuai laporan"
                      className="neo-input"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label htmlFor="incoming-rev-note" className="block text-xs font-semibold text-zinc-900 mb-1.5">
                    Catatan Perbaikan untuk Pelapor <span className="text-orange-500">*</span>
                  </label>
                  <textarea
                    id="incoming-rev-note"
                    rows={3}
                    required
                    maxLength={400}
                    value={revisionNote}
                    onChange={(e) => setRevisionNote(e.target.value)}
                    placeholder="Contoh: Foto buram dan lokasi temuan kurang spesifik, mohon lengkapi nama ruangan sebelum barang dicatat di loker."
                    className="neo-textarea"
                  />
                </div>
              )}
            </form>
          </div>
        )}
      </NeoModal>
    </DashboardShell>
  );
};
