import React, { useMemo, useState } from 'react';
import { DashboardShell } from '../components/layout/DashboardShell';
import { IconAlertTriangle, IconCheckCircle, IconInfo, IconSearch } from '../components/ui/Icons';
import { ItemCodeBadge } from '../components/ui/ItemCodeBadge';
import { NeoModal } from '../components/ui/NeoModal';
import { PaginationFooter } from '../components/ui/PaginationFooter';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useFindIt } from '../store/findItStore';
import type { ClaimRecord } from '../types/findit';
import { sanitizeImageSrc } from '../utils/security';

export const SatpamClaimsPage: React.FC = () => {
  const { claims, reports, decideClaimOnline } = useFindIt();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<'Perlu Cek' | 'Semua' | 'Disetujui' | 'Ditolak'>('Perlu Cek');
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedClaim, setSelectedClaim] = useState<ClaimRecord | null>(null);
  const [decisionMode, setDecisionMode] = useState<'approve' | 'request_info' | 'reject'>('approve');
  const [noteOrReason, setNoteOrReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredClaims = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return claims.filter((c) => {
      const matchesTab =
        filterTab === 'Semua'
          ? true
          : filterTab === 'Perlu Cek'
            ? c.status === 'Menunggu Pemeriksaan' || c.status === 'Memerlukan Informasi Tambahan'
            : c.status === filterTab;
      const matchesQuery =
        q === '' ||
        c.itemCode.toLowerCase().includes(q) ||
        c.itemName.toLowerCase().includes(q) ||
        c.claimantName.toLowerCase().includes(q);
      return matchesTab && matchesQuery;
    });
  }, [claims, searchQuery, filterTab]);

  const pageSize = 6;
  const paginated = filteredClaims.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const targetItem = useMemo(
    () => (selectedClaim ? reports.find((r) => r.id === selectedClaim.reportItemId) ?? null : null),
    [selectedClaim, reports]
  );

  const conflictingApprovedClaim = useMemo(
    () =>
      selectedClaim
        ? claims.find(
            (claim) =>
              claim.id !== selectedClaim.id &&
              claim.reportItemId === selectedClaim.reportItemId &&
              claim.status === 'Disetujui'
          ) ?? null
        : null,
    [claims, selectedClaim]
  );

  const openVerificationModal = (claim: ClaimRecord) => {
    setSelectedClaim(claim);
    setDecisionMode('approve');
    setNoteOrReason('');
    setFormError(null);
  };

  const handleDecisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClaim || isSubmitting) return;
    setFormError(null);

    if (decisionMode === 'approve' && conflictingApprovedClaim) {
      setFormError(
        `Klaim #${conflictingApprovedClaim.id} sudah disetujui untuk barang ini. Selesaikan atau tolak klaim tersebut terlebih dahulu.`
      );
      return;
    }
    if ((decisionMode === 'reject' || decisionMode === 'request_info') && !noteOrReason.trim()) {
      setFormError(
        decisionMode === 'reject'
          ? 'Alasan penolakan WAJIB diisi untuk dicatat ke Log Aktivitas.'
          : 'Catatan pertanyaan tambahan untuk pelapor wajib diisi.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await decideClaimOnline({
        claimId: selectedClaim.id,
        decision: decisionMode,
        noteOrReason,
      });
      setSelectedClaim(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const canAct =
    selectedClaim &&
    (selectedClaim.status === 'Menunggu Pemeriksaan' ||
      selectedClaim.status === 'Memerlukan Informasi Tambahan');

  return (
    <DashboardShell
      pageTitle="Pengajuan Klaim - Verifikasi Online (Lapis 1)"
      showBackButton
      backFallback="satpam-dashboard"
    >
      <div className="space-y-6">
        <div className="neo-card-highlight px-5 py-4 flex items-start sm:items-center gap-3">
          <IconInfo size={20} className="text-orange-500 shrink-0 mt-0.5 sm:mt-0" />
          <p className="text-sm text-zinc-900">
            <strong>Verifikasi Lapis 1 (Online):</strong> Bandingkan ciri khusus rahasia barang
            temuan di pos dengan bukti yang dikirim pengklaim. Klaim yang disetujui otomatis masuk ke
            menu <strong>Menunggu Pengambilan</strong> untuk verifikasi identitas fisik (Lapis 2).
          </p>
        </div>

        <section className="neo-card overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-zinc-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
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
                placeholder="Cari Kode Barang, nama barang, atau pengklaim..."
                className="neo-input pl-10"
              />
            </div>

            <div className="w-full lg:w-auto grid grid-cols-2 sm:flex items-center gap-1 bg-zinc-100 p-1 rounded-lg border border-zinc-200/80">
              {(['Perlu Cek', 'Semua', 'Disetujui', 'Ditolak'] as const).map((tab) => {
                const active = filterTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setFilterTab(tab);
                      setCurrentPage(1);
                    }}
                    className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] font-medium transition-colors duration-150 text-center truncate ${
                      active
                        ? 'bg-orange-500 text-white border border-orange-600 shadow-sm font-semibold'
                        : 'text-zinc-600 hover:text-zinc-900 border border-transparent'
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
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
                    Pengklaim
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Tanggal
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Status Klaim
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
                      Tidak ada pengajuan klaim pada filter ini.
                    </td>
                  </tr>
                ) : (
                  paginated.map((c) => {
                    const pending =
                      c.status === 'Menunggu Pemeriksaan' ||
                      c.status === 'Memerlukan Informasi Tambahan';
                    return (
                      <tr key={c.id} className="min-h-[56px] hover:bg-surface-muted transition-colors duration-150">
                        <td className="px-5 py-4">
                          <ItemCodeBadge code={c.itemCode} />
                        </td>
                        <td className="px-5 py-4 text-sm font-medium text-zinc-900">
                          {c.itemName}
                        </td>
                        <td className="px-5 py-4 text-sm text-zinc-700">
                          <div>{c.claimantName}</div>
                          <div className="font-mono text-xs text-zinc-500">
                            {c.claimantIdentifier} • {c.claimantWhatsapp}
                          </div>
                        </td>
                        <td className="px-5 py-4 font-mono text-[13px] text-zinc-600 whitespace-nowrap">
                          {c.claimDate}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={c.status} />
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => openVerificationModal(c)}
                            className={`h-9 px-3.5 text-xs ${
                              pending ? 'neo-btn-primary' : 'neo-btn-secondary'
                            }`}
                          >
                            {pending ? 'Verifikasi →' : 'Detail'}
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
            totalItems={filteredClaims.length}
            currentPage={currentPage}
            pageSize={pageSize}
            itemLabel="pengajuan klaim"
            onPageChange={setCurrentPage}
          />
        </section>
      </div>

      {/* 960px Split-Screen Verifikasi Klaim Modal */}
      <NeoModal
        open={Boolean(selectedClaim)}
        onClose={() => setSelectedClaim(null)}
        title={`Verifikasi Klaim Online - #${selectedClaim?.id ?? ''}`}
        maxWidthClass="max-w-[960px]"
        badge={selectedClaim && <StatusBadge status={selectedClaim.status} />}
        footer={
          <>
            <button
              type="button"
              onClick={() => setSelectedClaim(null)}
              className="neo-btn-secondary h-10 px-4"
            >
              ← Kembali
            </button>
            {canAct && (
              <button
                type="submit"
                disabled={isSubmitting}
                form="satpam-claim-decision-form"
                className={`h-10 px-5 ${
                  decisionMode === 'reject' ? 'neo-btn-danger-solid' : 'neo-btn-primary'
                }`}
              >
                {decisionMode === 'approve'
                  ? 'Setujui Klaim (Lanjut Pengambilan) →'
                  : decisionMode === 'request_info'
                    ? 'Kirim Permintaan Info Tambahan →'
                    : 'Konfirmasi Tolak Klaim →'}
              </button>
            )}
          </>
        }
      >
        {selectedClaim && (
          <div className="space-y-6">
            {/* Split-Screen Comparison */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* LEFT: Data Barang Temuan Asli di Pos */}
              <div className="bg-surface-muted border border-zinc-200/80 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-200/80">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-900">
                    1. Data Barang Temuan (Pos Satpam)
                  </span>
                  <span className="font-mono text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white border border-zinc-200/80">
                    {selectedClaim.itemCode}
                  </span>
                </div>

                {sanitizeImageSrc(targetItem?.photoUrl) && (
                  <img
                    src={sanitizeImageSrc(targetItem?.photoUrl)}
                    alt={selectedClaim.itemName}
                    className="w-full h-44 object-cover rounded-xl border border-zinc-200/80 bg-white"
                  />
                )}

                <div className="space-y-2 text-[13px]">
                  <div className="font-heading font-semibold tracking-tight text-base text-zinc-900">
                    {selectedClaim.itemName}
                  </div>
                  {targetItem && (
                    <>
                      <div className="text-zinc-600">
                        Lokasi Temuan: <strong className="text-zinc-900">{targetItem.specificLocation}</strong>
                      </div>
                      <div className="text-zinc-600">
                        Loker Pos: <strong className="font-mono text-zinc-900">{targetItem.lockerCode ?? '-'}</strong>
                      </div>
                      <div className="bg-white border border-zinc-200/80 rounded-xl p-3.5 mt-2">
                        <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                          Ciri Khusus Fisik di Pos (Rahasia)
                        </div>
                        <p className="text-sm text-zinc-900 font-medium">
                          {targetItem.specialTraits}
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* RIGHT: Klaim & Bukti dari Pengklaim */}
              <div className="bg-orange-50 border border-orange-200 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-orange-200">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-900">
                    2. Pernyataan &amp; Bukti Pengklaim
                  </span>
                  <span className="font-mono text-xs font-medium text-zinc-600">
                    {selectedClaim.claimDate}
                  </span>
                </div>

                <div className="bg-white border border-zinc-200/80 rounded-xl p-3.5 space-y-1 text-[13px]">
                  <div className="font-heading font-semibold text-zinc-900">
                    {selectedClaim.claimantName}
                  </div>
                  <div className="font-mono text-xs text-zinc-600">
                    NIM/NIP: {selectedClaim.claimantIdentifier} • WA: {selectedClaim.claimantWhatsapp}
                  </div>
                </div>

                <div className="bg-white border border-zinc-200/80 rounded-xl p-3.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                    Bukti Ciri Khusus Awal
                  </div>
                  <p className="text-sm text-zinc-900">{selectedClaim.initialProof}</p>
                </div>

                {selectedClaim.additionalInfo && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5">
                    <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700 mb-1">
                      Jawaban / Informasi Tambahan Pelapor
                    </div>
                    <p className="text-sm text-emerald-800 font-medium">
                      {selectedClaim.additionalInfo}
                    </p>
                  </div>
                )}

                {sanitizeImageSrc(selectedClaim.proofPhotoUrl) && (
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-zinc-600 mb-1.5">
                      Foto Bukti Awal Pelapor
                    </div>
                    <img
                      src={sanitizeImageSrc(selectedClaim.proofPhotoUrl)}
                      alt="Bukti awal"
                      className="w-full h-36 object-cover rounded-xl border border-zinc-200/80 bg-white"
                    />
                  </div>
                )}

                {sanitizeImageSrc(selectedClaim.additionalPhotoUrl) && (
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-zinc-600 mb-1.5">
                      Foto Bukti Tambahan Pelapor
                    </div>
                    <img
                      src={sanitizeImageSrc(selectedClaim.additionalPhotoUrl)}
                      alt="Bukti tambahan"
                      className="w-full h-36 object-cover rounded-xl border border-zinc-200/80 bg-white"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Decision Form */}
            {canAct ? (
              <form
                id="satpam-claim-decision-form"
                onSubmit={handleDecisionSubmit}
                className="border-t border-zinc-200/80 pt-5 space-y-4"
              >
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-900">
                  Keputusan Verifikasi Online (Lapis 1)
                </div>

                {conflictingApprovedClaim && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 flex items-start gap-2.5">
                    <IconAlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-xs font-medium text-amber-800">
                      Klaim #{conflictingApprovedClaim.id} oleh {conflictingApprovedClaim.claimantName}{' '}
                      sudah disetujui untuk barang ini. Hanya satu klaim yang boleh disetujui; selesaikan
                      atau tolak klaim tersebut terlebih dahulu sebelum menyetujui klaim ini.
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    disabled={Boolean(conflictingApprovedClaim)}
                    onClick={() => {
                      setDecisionMode('approve');
                      setFormError(null);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${
                      decisionMode === 'approve'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-xs font-semibold'
                        : 'bg-white border-zinc-200/80 text-zinc-900 hover:bg-surface-muted'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm">
                      <IconCheckCircle size={16} />
                      <span>Setujui Klaim</span>
                    </div>
                    <div className="text-xs opacity-80 mt-0.5">
                      Lanjut ambil fisik di pos
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDecisionMode('request_info');
                      setFormError(null);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-colors duration-150 ${
                      decisionMode === 'request_info'
                        ? 'bg-orange-50 border-orange-300 text-orange-700 shadow-xs font-semibold'
                        : 'bg-white border-zinc-200/80 text-zinc-900 hover:bg-surface-muted'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm">
                      <IconInfo size={16} />
                      <span>Minta Info Tambahan</span>
                    </div>
                    <div className="text-xs opacity-80 mt-0.5">
                      Tanya ciri lebih spesifik
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDecisionMode('reject');
                      setFormError(null);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-colors duration-150 ${
                      decisionMode === 'reject'
                        ? 'bg-rose-50 border-rose-300 text-rose-700 shadow-xs font-semibold'
                        : 'bg-white border-zinc-200/80 text-zinc-900 hover:bg-surface-muted'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm">
                      <IconAlertTriangle size={16} />
                      <span>Tolak Klaim</span>
                    </div>
                    <div className="text-xs opacity-80 mt-0.5">
                      Wajib isi alasan penolakan
                    </div>
                  </button>
                </div>

                {formError && (
                  <div className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-2.5 text-[13px] font-semibold text-rose-700">
                    {formError}
                  </div>
                )}

                <div>
                  <label htmlFor="satpam-decision-note" className="block text-[13px] font-semibold text-zinc-900 mb-1.5">
                    {decisionMode === 'approve'
                      ? 'Catatan Pengambilan untuk Pengklaim (Opsional)'
                      : decisionMode === 'request_info'
                        ? 'Pertanyaan / Informasi Tambahan yang Diminta *'
                        : 'Alasan Penolakan Klaim *'}
                  </label>
                  <textarea
                    id="satpam-decision-note"
                    rows={3}
                    maxLength={600}
                    value={noteOrReason}
                    onChange={(e) => setNoteOrReason(e.target.value)}
                    placeholder={
                      decisionMode === 'approve'
                        ? 'Contoh: Ciri cocok. Silakan datang ke Pos Satpam Dalam membawa KTM asli.'
                        : decisionMode === 'request_info'
                          ? 'Contoh: Mohon sebutkan warna stiker di bagian bawah tumbler atau isi folder di dalam flashdisk...'
                          : 'Contoh: Ciri khusus yang disebutkan tidak sesuai dengan fisik barang di Pos Satpam...'
                    }
                    className="neo-textarea"
                  />
                </div>

                {decisionMode === 'reject' && (
                  <div className="bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5 flex items-start gap-2.5">
                    <IconAlertTriangle size={16} className="text-rose-600 shrink-0 mt-0.5" />
                    <p className="text-xs font-medium text-rose-700">
                      Wajib diisi. Penolakan klaim beserta alasan akan dicatat otomatis ke Log Aktivitas
                      (Audit Trail).
                    </p>
                  </div>
                )}
              </form>
            ) : (
              <div className="bg-surface-muted border border-zinc-200/80 rounded-xl p-4 text-[13px] text-zinc-600">
                Klaim ini sudah diputuskan ({selectedClaim.status}) oleh{' '}
                <strong className="text-zinc-900">{selectedClaim.verifiedOnlineBy ?? 'Satpam'}</strong>.
                {selectedClaim.rejectionReason && (
                  <p className="mt-1 text-rose-700 font-semibold">
                    Alasan: {selectedClaim.rejectionReason}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </NeoModal>
    </DashboardShell>
  );
};
