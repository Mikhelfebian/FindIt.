import React, { useMemo, useState } from 'react';
import { DashboardShell } from '../components/layout/DashboardShell';
import { IconAlertTriangle, IconInfo, IconMessageSquare } from '../components/ui/Icons';
import { NeoModal } from '../components/ui/NeoModal';
import { PaginationFooter } from '../components/ui/PaginationFooter';
import { PhotoDropzone } from '../components/ui/PhotoDropzone';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useFindIt } from '../store/findItStore';
import type { ClaimRecord } from '../types/findit';

export const PelaporClaimsPage: React.FC = () => {
  const { currentUser, claims, settings, submitAdditionalClaimInfo } = useFindIt();
  const [selectedClaim, setSelectedClaim] = useState<ClaimRecord | null>(null);
  const [additionalText, setAdditionalText] = useState('');
  const [additionalPhoto, setAdditionalPhoto] = useState<string | undefined>(undefined);
  const [currentPage, setCurrentPage] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const userId = currentUser?.id ?? '';

  const myClaims = useMemo(
    () => claims.filter((c) => c.claimantId === userId),
    [claims, userId]
  );

  if (!currentUser) return null;

  const pageSize = 6;
  const paginated = myClaims.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const openModal = (claim: ClaimRecord) => {
    setSelectedClaim(claim);
    setAdditionalText(claim.additionalInfo ?? '');
    setAdditionalPhoto(claim.additionalPhotoUrl);
  };

  const handleSubmitAdditional = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClaim || !additionalText.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await submitAdditionalClaimInfo({
        claimId: selectedClaim.id,
        additionalInfo: additionalText,
        additionalPhotoUrl: additionalPhoto,
      });
      setSelectedClaim(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardShell pageTitle="Klaim Barang Saya" showBackButton backFallback="pelapor-dashboard">
      <div className="space-y-6">
        <p className="text-sm text-zinc-600 max-w-prose">
          Pantau status pengajuan klaim barang Anda dan lengkapi informasi tambahan jika diminta oleh
          petugas Satpam.
        </p>

        <section className="neo-card overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-200/80 flex items-center justify-between bg-white">
            <h2 className="font-semibold text-base tracking-tight text-zinc-900">
              Daftar Pengajuan Klaim
            </h2>
            <span className="text-xs text-zinc-500 font-mono">
              Menampilkan {myClaims.length} pengajuan klaim
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-muted border-b border-zinc-200/80 h-11">
                  <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    NAMA BARANG
                  </th>
                  <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    TANGGAL KLAIM
                  </th>
                  <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    STATUS KLAIM
                  </th>
                  <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    CATATAN SATPAM
                  </th>
                  <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 text-right">
                    AKSI
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200/80">
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-sm text-zinc-500">
                      Anda belum memiliki pengajuan klaim barang.
                    </td>
                  </tr>
                ) : (
                  paginated.map((claim) => (
                    <tr
                      key={claim.id}
                      className="min-h-[56px] hover:bg-surface-muted transition-colors duration-150"
                    >
                      <td className="px-6 py-4 text-sm font-medium text-zinc-900">
                        {claim.itemName}
                      </td>
                      <td className="px-6 py-4 text-sm font-mono text-zinc-600 whitespace-nowrap">
                        {claim.claimDate}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={claim.status} />
                      </td>
                      <td className="px-6 py-4 text-sm text-zinc-600 max-w-xs truncate">
                        {claim.rejectionReason ??
                          claim.satpamNote ??
                          'Sedang dalam antrean verifikasi petugas Pos Satpam Dalam.'}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => openModal(claim)}
                          className={`h-9 px-3.5 text-xs ${
                            claim.status === 'Memerlukan Informasi Tambahan'
                              ? 'neo-btn-primary'
                              : 'neo-btn-secondary'
                          }`}
                        >
                          {claim.status === 'Memerlukan Informasi Tambahan'
                            ? 'Lengkapi'
                            : 'Lihat Detail'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <PaginationFooter
            totalItems={myClaims.length}
            currentPage={currentPage}
            pageSize={pageSize}
            itemLabel="pengajuan klaim"
            onPageChange={setCurrentPage}
          />
        </section>
      </div>

      {/* Open Claim Detail Modal (700px) */}
      <NeoModal
        open={Boolean(selectedClaim)}
        onClose={() => setSelectedClaim(null)}
        title="Detail Pengajuan Klaim"
        maxWidthClass="max-w-[700px]"
        badge={selectedClaim && <StatusBadge status={selectedClaim.status} />}
        footer={
          <>
            <button
              type="button"
              onClick={() => setSelectedClaim(null)}
              className="neo-btn-secondary h-10 px-4"
            >
              Kembali
            </button>
            {selectedClaim?.status === 'Memerlukan Informasi Tambahan' && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedClaim(null)}
                  className="neo-btn-secondary h-10 px-4"
                >
                  Batalkan
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  form="additional-info-form"
                  className="neo-btn-primary h-10 px-5"
                >
                  Kirim Informasi Tambahan
                </button>
              </div>
            )}
          </>
        }
      >
        {selectedClaim && (
          <div className="space-y-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">
                    Barang yang Diklaim
                  </span>
                  <p className="font-semibold text-lg text-zinc-900 mt-0.5">
                    {selectedClaim.itemName}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">
                    Diajukan
                  </span>
                  <p className="text-sm font-mono font-medium text-zinc-900 mt-0.5">
                    {selectedClaim.claimDate}
                  </p>
                </div>
              </div>

              <div className="bg-surface-muted border border-zinc-200/80 rounded-xl p-4">
                <span className="text-xs font-semibold text-zinc-500 block mb-1">
                  Bukti awal yang dikirim pelapor
                </span>
                <p className="text-sm text-zinc-900">{selectedClaim.initialProof}</p>
              </div>
            </div>

            {selectedClaim.satpamNote && (
              <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-zinc-900 font-semibold text-sm">
                  <IconMessageSquare size={16} className="text-orange-500" />
                  <span>Catatan Petugas Satpam:</span>
                </div>
                <p className="text-sm font-medium text-zinc-700 pl-6">
                  "{selectedClaim.satpamNote}"
                </p>
              </div>
            )}

            {selectedClaim.status === 'Ditolak' && selectedClaim.rejectionReason && (
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-start gap-2.5">
                <IconAlertTriangle size={16} className="text-rose-700 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-sm text-rose-700">
                    Alasan Penolakan Klaim
                  </div>
                  <p className="text-sm text-rose-700 mt-1">{selectedClaim.rejectionReason}</p>
                </div>
              </div>
            )}

            {selectedClaim.status === 'Memerlukan Informasi Tambahan' && (
              <form id="additional-info-form" onSubmit={handleSubmitAdditional} className="space-y-4">
                <div>
                  <label
                    htmlFor="jawaban-tambahan"
                    className="block text-xs font-semibold text-zinc-900 mb-1.5"
                  >
                    Jawaban &amp; Ciri Tambahan <span className="text-orange-500">*</span>
                  </label>
                  <textarea
                    id="jawaban-tambahan"
                    rows={3}
                    required
                    maxLength={600}
                    value={additionalText}
                    onChange={(e) => setAdditionalText(e.target.value)}
                    placeholder="Tuliskan jawaban detail untuk membuktikan kepemilikan..."
                    className="neo-textarea"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-900 mb-1.5">
                    Unggah Foto Bukti Tambahan (Opsional, maks. {settings.maxPhotoSizeMb}MB)
                  </label>
                  <PhotoDropzone
                    value={additionalPhoto}
                    onChange={setAdditionalPhoto}
                    maxMb={settings.maxPhotoSizeMb}
                  />
                </div>
              </form>
            )}

            <div className="bg-surface-muted rounded-lg px-4 py-3 flex items-start gap-2.5 border border-zinc-200/80">
              <IconInfo size={16} className="text-zinc-500 shrink-0 mt-0.5" />
              <p className="text-xs text-zinc-600 leading-relaxed">
                Jika klaim disetujui, status berubah menjadi{' '}
                <strong className="text-zinc-900">Disetujui</strong> dan Anda dapat mengambil barang
                di {settings.servicePostName} dengan membawa KTM / ID Staf / KTP asli.
              </p>
            </div>
          </div>
        )}
      </NeoModal>
    </DashboardShell>
  );
};
