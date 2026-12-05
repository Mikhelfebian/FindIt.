import React, { useMemo, useState } from 'react';
import { DashboardShell } from '../components/layout/DashboardShell';
import {
  IconClock,
  IconEyeOff,
  IconMapPin,
  IconSearch,
  IconSparkles,
} from '../components/ui/Icons';
import { NeoModal } from '../components/ui/NeoModal';
import { PaginationFooter } from '../components/ui/PaginationFooter';
import { PhotoDropzone } from '../components/ui/PhotoDropzone';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useFindIt } from '../store/findItStore';
import type { ReportItem, ReportKind } from '../types/findit';

export const PelaporHistoryPage: React.FC = () => {
  const {
    currentUser,
    reports,
    settings,
    getMatchedFoundItems,
    submitClaim,
    updateIncomingReportInfo,
    navigateTo,
  } = useFindIt();

  const [searchQuery, setSearchQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'Semua' | ReportKind>('Semua');
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedReport, setSelectedReport] = useState<ReportItem | null>(null);
  const [claimingItemId, setClaimingItemId] = useState<string | null>(null);
  const [claimProof, setClaimProof] = useState('');
  const [claimPhoto, setClaimPhoto] = useState<string | undefined>(undefined);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [isSubmittingClaim, setIsSubmittingClaim] = useState(false);

  const [revLocation, setRevLocation] = useState('');
  const [revTraits, setRevTraits] = useState('');
  const [revPhoto, setRevPhoto] = useState<string | undefined>(undefined);
  const [revError, setRevError] = useState<string | null>(null);
  const [isSavingRev, setIsSavingRev] = useState(false);

  const userId = currentUser?.id ?? '';

  const myReports = useMemo(
    () => reports.filter((r) => r.reporterId === userId && r.isActive),
    [reports, userId]
  );

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return myReports.filter((r) => {
      const matchesKind = kindFilter === 'Semua' || r.kind === kindFilter;
      const matchesQuery =
        q === '' ||
        r.name.toLowerCase().includes(q) ||
        r.specificLocation.toLowerCase().includes(q);
      return matchesKind && matchesQuery;
    });
  }, [myReports, searchQuery, kindFilter]);

  const pageSize = 6;
  const paginated = filteredReports.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const matchedItems = useMemo(
    () => (selectedReport ? getMatchedFoundItems(selectedReport) : []),
    [selectedReport, getMatchedFoundItems]
  );

  if (!currentUser) return null;

  const openDetail = (report: ReportItem) => {
    setSelectedReport(report);
    const matches = getMatchedFoundItems(report);
    setClaimingItemId(matches[0]?.id ?? null);
    setClaimProof('');
    setClaimPhoto(undefined);
    setClaimError(null);
    setRevLocation(report.specificLocation);
    setRevTraits(report.specialTraits);
    setRevPhoto(report.photoUrl);
    setRevError(null);
  };

  const handleSaveRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport || isSavingRev) return;
    if (!revLocation.trim() || !revTraits.trim()) {
      setRevError('Lokasi spesifik dan ciri khusus wajib diisi.');
      return;
    }
    if (!revPhoto) {
      setRevError('Foto barang temuan wajib dilampirkan.');
      return;
    }
    setIsSavingRev(true);
    try {
      await updateIncomingReportInfo({
        reportId: selectedReport.id,
        specificLocation: revLocation,
        specialTraits: revTraits,
        photoUrl: revPhoto,
      });
      setSelectedReport(null);
    } catch (error) {
      setRevError(
        error instanceof Error ? error.message : 'Informasi laporan gagal diperbarui.'
      );
    } finally {
      setIsSavingRev(false);
    }
  };

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport || !claimingItemId || isSubmittingClaim) return;
    if (!claimProof.trim()) {
      setClaimError('Ciri khusus pembuktian kepemilikan wajib diisi.');
      return;
    }
    setIsSubmittingClaim(true);
    try {
      await submitClaim({
        foundItemId: claimingItemId,
        lostReportId: selectedReport.id,
        initialProof: claimProof,
        proofPhotoUrl: claimPhoto,
      });
      setSelectedReport(null);
      navigateTo('pelapor-klaim');
    } catch {
      setClaimError('Klaim untuk barang ini sudah aktif atau tidak dapat diajukan ulang.');
    } finally {
      setIsSubmittingClaim(false);
    }
  };

  return (
    <DashboardShell pageTitle="Riwayat Laporan Saya" showBackButton backFallback="pelapor-dashboard">
      <div className="neo-card overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 sm:p-6 border-b border-zinc-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative w-full lg:max-w-sm">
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
              placeholder="Cari nama barang atau lokasi..."
              className="neo-input pl-10"
            />
          </div>

          <div className="w-full lg:w-auto grid grid-cols-3 sm:flex items-center gap-1 bg-zinc-100 p-1 rounded-lg border border-zinc-200/80">
            {(['Semua', 'Barang Hilang', 'Barang Ditemukan'] as const).map((tab) => {
              const active = kindFilter === tab;
              const mobileLabel =
                tab === 'Semua' ? 'Semua' : tab === 'Barang Hilang' ? 'Hilang' : 'Temuan';
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setKindFilter(tab);
                    setCurrentPage(1);
                  }}
                  className={`px-2 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors duration-150 text-center truncate ${
                    active
                      ? 'bg-orange-500 text-white border border-orange-600 shadow-sm font-semibold'
                      : 'text-zinc-600 hover:text-zinc-900 border border-transparent'
                  }`}
                >
                  <span className="sm:hidden">{mobileLabel}</span>
                  <span className="hidden sm:inline">{tab}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-muted border-b border-zinc-200/80 h-11">
                <th className="py-3 px-5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  JENIS
                </th>
                <th className="py-3 px-5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  NAMA BARANG
                </th>
                <th className="py-3 px-5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  TANGGAL
                </th>
                <th className="py-3 px-5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  STATUS
                </th>
                <th className="py-3 px-5 text-xs font-semibold uppercase tracking-wider text-zinc-500 text-right">
                  AKSI
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/80">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 px-6 text-center text-sm text-zinc-500">
                    Belum ada laporan yang sesuai.
                  </td>
                </tr>
              ) : (
                paginated.map((r) => {
                  const hasMatch =
                    r.kind === 'Barang Hilang' &&
                    r.status !== 'Selesai' &&
                    getMatchedFoundItems(r).length > 0;
                  const displayStatus = hasMatch ? 'Ada Kecocokan' : r.status;
                  return (
                    <tr key={r.id} className="min-h-[56px] hover:bg-surface-muted transition-colors duration-150">
                      <td className="py-4 px-5">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-medium ${
                            r.kind === 'Barang Hilang'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          {r.kind === 'Barang Hilang' ? 'Hilang' : 'Ditemukan'}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-sm font-medium text-zinc-900">{r.name}</td>
                      <td className="py-4 px-5 text-sm font-mono text-zinc-600 whitespace-nowrap">
                        {r.createdAt}
                      </td>
                      <td className="py-4 px-5">
                        <StatusBadge status={displayStatus} />
                      </td>
                      <td className="py-4 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => openDetail(r)}
                          className="neo-btn-secondary h-9 px-3.5 text-xs"
                        >
                          Lihat Detail
                        </button>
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
      </div>

      {/* Detail & Match Recommendation Modal (780px) */}
      <NeoModal
        open={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        title="Detail Laporan & Rekomendasi Pencocokan"
        maxWidthClass="max-w-[780px]"
        badge={
          selectedReport && (
            <StatusBadge
              status={
                selectedReport.kind === 'Barang Hilang' &&
                selectedReport.status !== 'Selesai' &&
                matchedItems.length > 0
                  ? 'Ada Kecocokan'
                  : selectedReport.status
              }
            />
          )
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setSelectedReport(null)}
              className="neo-btn-secondary h-10 px-4"
            >
              Kembali ke Riwayat
            </button>
            {claimingItemId && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedReport(null)}
                  className="neo-btn-secondary h-10 px-4"
                >
                  Batalkan
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingClaim}
                  form="claim-from-match-form"
                  className="neo-btn-primary h-10 px-5"
                >
                  Kirim Pengajuan Klaim
                </button>
              </div>
            )}
            {selectedReport?.kind === 'Barang Ditemukan' &&
              selectedReport.status === 'Menunggu Penyerahan Fisik' &&
              Boolean(selectedReport.satpamNote) && (
                <button
                  type="submit"
                  disabled={isSavingRev}
                  form="revise-incoming-report-form"
                  className="neo-btn-primary h-10 px-5"
                >
                  Simpan Perbaikan Informasi
                </button>
              )}
          </>
        }
      >
        {selectedReport && (
          <div className="space-y-5">
            {/* Section A: Ringkasan Laporan Saya */}
            <section className="bg-surface-muted border border-zinc-200/80 rounded-xl p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                Ringkasan Laporan Saya (<span className="font-mono">{selectedReport.id}</span>)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2">
                <div>
                  <div className="font-semibold text-lg tracking-tight text-zinc-900">
                    {selectedReport.name}
                  </div>
                  <div className="text-sm text-zinc-600 mt-0.5">
                    Kategori:{' '}
                    <span className="text-zinc-900 font-medium">{selectedReport.category}</span>
                  </div>
                  <div className="text-xs text-zinc-600 mt-1">
                    Ciri Khusus: <span className="text-zinc-900">{selectedReport.specialTraits}</span>
                  </div>
                </div>
                <div className="flex flex-col justify-center space-y-1.5 text-sm text-zinc-600">
                  <div className="flex items-center gap-2">
                    <IconMapPin size={16} className="text-zinc-500" />
                    <span>
                      Lokasi:{' '}
                      <span className="text-zinc-900 font-medium">
                        {selectedReport.area} - {selectedReport.specificLocation}
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <IconClock size={16} className="text-zinc-500" />
                    <span>
                      Waktu:{' '}
                      <span className="text-zinc-900 font-medium">
                        {selectedReport.dateOccurred}, {selectedReport.timeOccurred}
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* Section Revision Request from Satpam (Flowchart Hal. 9) */}
            {selectedReport.kind === 'Barang Ditemukan' &&
              selectedReport.status === 'Menunggu Penyerahan Fisik' &&
              selectedReport.satpamNote && (
                <section className="bg-amber-50 border-2 border-neo shadow-neo-1 rounded-xl p-5 space-y-4">
                  <div className="space-y-1">
                    <div className="text-xs font-bold uppercase tracking-wider text-amber-800">
                      Permintaan Perbaikan Informasi dari Pos Satpam
                    </div>
                    <p className="text-sm font-medium text-zinc-900">{selectedReport.satpamNote}</p>
                  </div>

                  {revError && (
                    <div className="bg-rose-50 border-2 border-neo rounded-lg px-3.5 py-2 text-xs font-semibold text-rose-700">
                      {revError}
                    </div>
                  )}

                  <form
                    id="revise-incoming-report-form"
                    onSubmit={handleSaveRevision}
                    className="space-y-3"
                  >
                    <div>
                      <label htmlFor="rev-loc" className="block text-xs font-semibold text-zinc-900 mb-1">
                        Perbarui Lokasi Spesifik <span className="text-orange-500">*</span>
                      </label>
                      <input
                        id="rev-loc"
                        type="text"
                        required
                        maxLength={140}
                        value={revLocation}
                        onChange={(e) => setRevLocation(e.target.value)}
                        className="neo-input"
                      />
                    </div>
                    <div>
                      <label htmlFor="rev-traits" className="block text-xs font-semibold text-zinc-900 mb-1">
                        Perbarui Ciri-Ciri Khusus <span className="text-orange-500">*</span>
                      </label>
                      <textarea
                        id="rev-traits"
                        rows={2}
                        required
                        maxLength={600}
                        value={revTraits}
                        onChange={(e) => setRevTraits(e.target.value)}
                        className="neo-textarea"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-900 mb-1">
                        Foto Barang Temuan <span className="text-orange-500">*</span>
                      </label>
                      <PhotoDropzone
                        value={revPhoto}
                        onChange={setRevPhoto}
                        maxMb={settings.maxPhotoSizeMb}
                      />
                    </div>
                  </form>
                </section>
              )}

            {/* Section B: Rekomendasi Pencocokan Otomatis */}
            {selectedReport.kind === 'Barang Hilang' && matchedItems.length > 0 && (
              <section className="bg-orange-50 border border-orange-200 rounded-xl p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-orange-500 border border-orange-600 flex items-center justify-center text-white shrink-0 mt-0.5">
                    <IconSparkles size={16} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm text-zinc-900">
                      {matchedItems.length} Barang Temuan di Pos Satpam Mungkin Cocok
                    </h3>
                    <p className="text-xs text-zinc-600 mt-0.5">
                      Sistem hanya memberikan rekomendasi, keputusan akhir diverifikasi oleh Satpam.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {matchedItems.map((candidate) => {
                    const isSelected = claimingItemId === candidate.id;
                    return (
                      <div
                        key={candidate.id}
                        className={`bg-white border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors duration-150 ${
                          isSelected ? 'border-orange-500 shadow-sm' : 'border-zinc-200/80'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-base text-zinc-900">
                              {candidate.name}
                            </span>
                            <StatusBadge status={candidate.status} />
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-600">
                            <span>
                              Kategori: <strong className="text-zinc-900">{candidate.category}</strong>
                            </span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-zinc-100 border border-zinc-200/80 text-zinc-700 font-medium">
                              <IconEyeOff size={12} />
                              Foto &amp; detail dirahasiakan
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setClaimingItemId(candidate.id)}
                          className="neo-btn-primary h-9 px-4 shrink-0"
                        >
                          {isSelected ? 'Dipilih untuk Diklaim' : 'Ajukan Klaim'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Section C: Inline Form Ajukan Klaim */}
            {selectedReport.kind === 'Barang Hilang' && claimingItemId && (
              <form id="claim-from-match-form" onSubmit={handleSubmitClaim} className="space-y-4">
                {claimError && (
                  <div className="bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5 text-sm font-medium text-rose-700">
                    {claimError}
                  </div>
                )}
                <div>
                  <label
                    htmlFor="ciri-khusus-klaim"
                    className="block text-xs font-semibold text-zinc-900 mb-1.5"
                  >
                    Ciri Khusus Pembuktian Kepemilikan <span className="text-orange-500">*</span>
                  </label>
                  <textarea
                    id="ciri-khusus-klaim"
                    rows={3}
                    maxLength={600}
                    value={claimProof}
                    onChange={(e) => setClaimProof(e.target.value)}
                    placeholder="Sebutkan isi di dalam barang, merek, atau tanda khusus yang hanya Anda ketahui..."
                    className="neo-textarea"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-900 mb-1.5">
                    Bukti Tambahan (Opsional, Maks. {settings.maxPhotoSizeMb}MB)
                  </label>
                  <PhotoDropzone
                    value={claimPhoto}
                    onChange={setClaimPhoto}
                    label="Pilih foto struk / foto lama barang..."
                    maxMb={settings.maxPhotoSizeMb}
                  />
                </div>
              </form>
            )}
          </div>
        )}
      </NeoModal>
    </DashboardShell>
  );
};
