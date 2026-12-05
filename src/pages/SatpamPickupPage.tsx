import React, { useMemo, useState } from 'react';
import { DashboardShell } from '../components/layout/DashboardShell';
import { IconCheckCircle, IconInfo, IconSearch, IconUserCheck } from '../components/ui/Icons';
import { ItemCodeBadge } from '../components/ui/ItemCodeBadge';
import { NeoModal } from '../components/ui/NeoModal';
import { PaginationFooter } from '../components/ui/PaginationFooter';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useFindIt } from '../store/findItStore';
import type { ClaimRecord } from '../types/findit';
import { sanitizeImageSrc } from '../utils/security';

export const SatpamPickupPage: React.FC = () => {
  const { claims, reports, completePhysicalPickup, rejectPhysicalPickup } = useFindIt();
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedClaim, setSelectedClaim] = useState<ClaimRecord | null>(null);
  const [handoverMode, setHandoverMode] = useState<'approve' | 'reject'>('approve');
  const [identityType, setIdentityType] = useState<'KTM' | 'ID Staf' | 'KTP'>('KTM');
  const [identityNumber, setIdentityNumber] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [physicalChecked, setPhysicalChecked] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const waitingClaims = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return claims.filter((c) => {
      if (c.status !== 'Disetujui') return false;
      return (
        q === '' ||
        c.itemCode.toLowerCase().includes(q) ||
        c.itemName.toLowerCase().includes(q) ||
        c.claimantName.toLowerCase().includes(q)
      );
    });
  }, [claims, searchQuery]);

  const pageSize = 6;
  const paginated = waitingClaims.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const targetItem = useMemo(
    () => (selectedClaim ? reports.find((r) => r.id === selectedClaim.reportItemId) ?? null : null),
    [selectedClaim, reports]
  );

  const openHandoverModal = (claim: ClaimRecord) => {
    setSelectedClaim(claim);
    setHandoverMode('approve');
    setIdentityType('KTM');
    setIdentityNumber(claim.claimantIdentifier);
    setRecipientName(claim.claimantName);
    setPhysicalChecked(false);
    setRejectReason('');
    setErrorMsg(null);
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClaim || isSubmitting) return;
    setErrorMsg(null);

    if (handoverMode === 'reject') {
      if (!rejectReason.trim()) {
        setErrorMsg('Alasan penolakan penyerahan barang wajib diisi.');
        return;
      }
      setIsSubmitting(true);
      try {
        await rejectPhysicalPickup({
          claimId: selectedClaim.id,
          reason: rejectReason,
        });
        setSelectedClaim(null);
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (!identityNumber.trim() || !recipientName.trim()) {
      setErrorMsg('Nomor identitas dan nama penerima wajib diisi.');
      return;
    }
    if (!physicalChecked) {
      setErrorMsg('Centang konfirmasi pemeriksaan kartu identitas fisik terlebih dahulu.');
      return;
    }

    setIsSubmitting(true);
    try {
      await completePhysicalPickup({
        claimId: selectedClaim.id,
        identityType,
        identityNumber,
        recipientName,
      });
      setSelectedClaim(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardShell
      pageTitle="Menunggu Pengambilan - Verifikasi Fisik (Lapis 2)"
      showBackButton
      backFallback="satpam-dashboard"
    >
      <div className="space-y-6">
        <div className="neo-card-highlight px-5 py-4 flex items-start sm:items-center gap-3">
          <IconInfo size={20} className="text-orange-500 shrink-0 mt-0.5 sm:mt-0" />
          <p className="text-sm text-zinc-900">
            <strong>Verifikasi Lapis 2 (Di Pos Satpam):</strong> Sebelum menyerahkan barang fisik,
            periksa <strong>KTM / ID Staf / KTP asli</strong> pengambil dan catat nomor identitasnya.
          </p>
        </div>

        <section className="neo-card overflow-hidden">
          <div className="p-5 border-b border-zinc-200/80 flex flex-wrap items-center justify-between gap-4">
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
                placeholder="Cari Kode Barang atau nama pengambil..."
                className="neo-input pl-10"
              />
            </div>
            <span className="px-3.5 py-1.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 text-xs font-semibold">
              {waitingClaims.length} Menunggu Pengambilan
            </span>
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
                    Loker
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Pemilik Terverifikasi
                  </th>
                  <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Status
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
                      Tidak ada barang yang sedang menunggu pengambilan fisik.
                    </td>
                  </tr>
                ) : (
                  paginated.map((c) => {
                    const item = reports.find((r) => r.id === c.reportItemId);
                    return (
                      <tr key={c.id} className="min-h-[56px] hover:bg-surface-muted transition-colors duration-150">
                        <td className="px-5 py-4">
                          <ItemCodeBadge code={c.itemCode} />
                        </td>
                        <td className="px-5 py-4 text-sm font-medium text-zinc-900">
                          {c.itemName}
                        </td>
                        <td className="px-5 py-4 font-mono text-[13px] font-semibold text-zinc-700">
                          {item?.lockerCode ?? '-'}
                        </td>
                        <td className="px-5 py-4 text-sm text-zinc-700">
                          <div>{c.claimantName}</div>
                          <div className="font-mono text-xs text-zinc-500">
                            {c.claimantIdentifier}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status="Menunggu Pengambilan" />
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => openHandoverModal(c)}
                            className="neo-btn-primary h-9 px-3.5 text-xs"
                          >
                            Proses Serah Terima →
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
            totalItems={waitingClaims.length}
            currentPage={currentPage}
            pageSize={pageSize}
            itemLabel="barang siap serah terima"
            onPageChange={setCurrentPage}
          />
        </section>
      </div>

      {/* Lapis 2 Physical Identity Verification Modal */}
      <NeoModal
        open={Boolean(selectedClaim)}
        onClose={() => setSelectedClaim(null)}
        title="Verifikasi Identitas Fisik & Serah Terima (Lapis 2)"
        maxWidthClass="max-w-[680px]"
        badge={
          selectedClaim && (
            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-full bg-surface-muted border-2 border-neo shadow-neo-1 text-zinc-900">
              {selectedClaim.itemCode}
            </span>
          )
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setSelectedClaim(null)}
              className="neo-btn-secondary h-10 px-4"
            >
              ← Kembali
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              form="lapis2-handover-form"
              className={
                handoverMode === 'reject'
                  ? 'neo-btn-danger-solid h-10 px-5'
                  : 'neo-btn-primary h-10 px-5'
              }
            >
              <IconCheckCircle size={16} />
              <span>
                {handoverMode === 'reject'
                  ? 'Tolak Penyerahan Barang'
                  : 'Konfirmasi Barang Telah Dikembalikan'}
              </span>
            </button>
          </>
        }
      >
        {selectedClaim && (
          <div className="space-y-5">
            <div className="bg-surface-muted border-2 border-neo rounded-xl p-4 flex items-center gap-4">
              {sanitizeImageSrc(targetItem?.photoUrl) && (
                <img
                  src={sanitizeImageSrc(targetItem?.photoUrl)}
                  alt={selectedClaim.itemName}
                  className="w-24 h-20 object-cover rounded-lg border-2 border-neo bg-white shrink-0"
                />
              )}
              <div>
                <div className="font-heading font-bold tracking-tight text-base text-zinc-900">
                  {selectedClaim.itemName}
                </div>
                <div className="text-[13px] text-zinc-600 mt-0.5">
                  Loker Penyimpanan:{' '}
                  <strong className="font-mono text-zinc-900">{targetItem?.lockerCode ?? '-'}</strong>
                </div>
                <div className="text-[13px] text-zinc-600">
                  Pemilik Terverifikasi:{' '}
                  <strong className="text-zinc-900">
                    {selectedClaim.claimantName} ({selectedClaim.claimantIdentifier})
                  </strong>
                </div>
              </div>
            </div>

            {/* Decision Switch: Sesuai (Serahkan) vs Tidak Sesuai (Tolak Penyerahan) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setHandoverMode('approve');
                  setErrorMsg(null);
                }}
                className={`p-3 rounded-xl border-2 border-neo text-left transition-colors duration-150 ${
                  handoverMode === 'approve'
                    ? 'bg-emerald-50 text-emerald-800 shadow-neo-1 font-bold'
                    : 'bg-white text-zinc-900 hover:bg-surface-muted'
                }`}
              >
                <div className="text-sm font-bold">Identitas Sesuai</div>
                <div className="text-xs opacity-80 mt-0.5">
                  Serahkan barang fisik kepada pemilik sah
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setHandoverMode('reject');
                  setErrorMsg(null);
                }}
                className={`p-3 rounded-xl border-2 border-neo text-left transition-colors duration-150 ${
                  handoverMode === 'reject'
                    ? 'bg-rose-50 text-rose-700 shadow-neo-1 font-bold'
                    : 'bg-white text-zinc-900 hover:bg-surface-muted'
                }`}
              >
                <div className="text-sm font-bold">Identitas Tidak Sesuai</div>
                <div className="text-xs opacity-80 mt-0.5">
                  Tolak penyerahan dan amankan barang di pos
                </div>
              </button>
            </div>

            {errorMsg && (
              <div className="bg-rose-50 border-2 border-neo shadow-neo-1 rounded-xl px-4 py-2.5 text-[13px] font-semibold text-rose-700">
                {errorMsg}
              </div>
            )}

            <form id="lapis2-handover-form" onSubmit={handleComplete} className="space-y-4">
              {handoverMode === 'approve' ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="id-type" className="block text-[13px] font-semibold text-zinc-900 mb-1.5">
                        Jenis Kartu Identitas Asli <span className="text-orange-500">*</span>
                      </label>
                      <select
                        id="id-type"
                        value={identityType}
                        onChange={(e) => setIdentityType(e.target.value as 'KTM' | 'ID Staf' | 'KTP')}
                        className="neo-input"
                      >
                        <option value="KTM">KTM (Kartu Tanda Mahasiswa)</option>
                        <option value="ID Staf">ID Staf / Dosen Unmul</option>
                        <option value="KTP">KTP (Kartu Tanda Penduduk)</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="id-number" className="block text-[13px] font-semibold text-zinc-900 mb-1.5">
                        Nomor Identitas (NIM / NIP / NIK) <span className="text-orange-500">*</span>
                      </label>
                      <input
                        id="id-number"
                        type="text"
                        required
                        maxLength={40}
                        value={identityNumber}
                        onChange={(e) => setIdentityNumber(e.target.value)}
                        className="neo-input font-mono font-semibold"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="recipient-name" className="block text-[13px] font-semibold text-zinc-900 mb-1.5">
                      Nama Penerima Sesuai Kartu Identitas <span className="text-orange-500">*</span>
                    </label>
                    <input
                      id="recipient-name"
                      type="text"
                      required
                      maxLength={100}
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      className="neo-input"
                    />
                  </div>

                  <label className="flex items-start gap-3 p-4 rounded-xl bg-orange-50 border-2 border-neo cursor-pointer">
                    <input
                      type="checkbox"
                      checked={physicalChecked}
                      onChange={(e) => setPhysicalChecked(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded border-2 border-neo accent-orange-500"
                    />
                    <span className="text-[13px] font-medium text-zinc-900 leading-relaxed flex items-center gap-2">
                      <IconUserCheck size={16} className="text-orange-500 shrink-0" />
                      Saya menyatakan telah memeriksa kartu identitas fisik ({identityType}) milik
                      pengambil dan mencocokkan fisik barang secara langsung di Pos Satpam Dalam.
                    </span>
                  </label>
                </>
              ) : (
                <div>
                  <label htmlFor="reject-pickup-reason" className="block text-[13px] font-semibold text-zinc-900 mb-1.5">
                    Alasan Penolakan Penyerahan Barang <span className="text-orange-500">*</span>
                  </label>
                  <textarea
                    id="reject-pickup-reason"
                    rows={3}
                    required
                    maxLength={500}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Contoh: Pengambil tidak dapat menunjukkan KTM/identitas asli atau NIM tidak sesuai dengan pemilik terverifikasi."
                    className="neo-textarea"
                  />
                  <p className="text-xs text-rose-700 font-medium mt-2">
                    Barang tetap tersimpan aman di loker Pos Satpam dan status klaim dicatat ditolak
                    pada Log Aktivitas.
                  </p>
                </div>
              )}
            </form>
          </div>
        )}
      </NeoModal>
    </DashboardShell>
  );
};
