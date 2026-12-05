import React, { useMemo, useState } from 'react';
import { DashboardShell } from '../components/layout/DashboardShell';
import {
  IconArrowRight,
  IconCheckCircle,
  IconEyeOff,
  IconInfo,
  IconPackage,
  IconSearch,
  IconShieldCheck,
  IconSparkles,
} from '../components/ui/Icons';
import { PhotoDropzone } from '../components/ui/PhotoDropzone';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useFindIt } from '../store/findItStore';
import type { ReportItem, ReportKind } from '../types/findit';
import { getCurrentWitaInputValues } from '../utils/date';

export const PelaporReportFormPage: React.FC = () => {
  const {
    currentUser,
    categories,
    locations,
    settings,
    createReport,
    getMatchedFoundItems,
    submitClaim,
    navigateTo,
    goBack,
  } = useFindIt();

  const activeCategories = useMemo(
    () => categories.filter((c) => c.status === 'Aktif'),
    [categories]
  );
  const activeLocations = useMemo(
    () => locations.filter((l) => l.status === 'Aktif'),
    [locations]
  );

  const areaOptions = ['Ruang Kelas', 'Lab', 'Parkiran', 'Lobby', 'Lainnya'];

  const [kind, setKind] = useState<ReportKind>('Barang Ditemukan');
  const [name, setName] = useState('');
  const [category, setCategory] = useState(activeCategories[0]?.name ?? 'Elektronik & Gadget');
  const [area, setArea] = useState('Ruang Kelas');
  const [specificLocation, setSpecificLocation] = useState('');
  const [dateOccurred, setDateOccurred] = useState(() => getCurrentWitaInputValues().isoDate);
  const [timeOccurred, setTimeOccurred] = useState(() => getCurrentWitaInputValues().isoTime);
  const [specialTraits, setSpecialTraits] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Flowchart Hal. 4 -> Hal. 21: Post-submit state (Found info OR Lost Matching result)
  const [submittedReport, setSubmittedReport] = useState<ReportItem | null>(null);
  const [matchedFoundItems, setMatchedFoundItems] = useState<ReportItem[]>([]);
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [claimProof, setClaimProof] = useState('');
  const [claimPhoto, setClaimPhoto] = useState<string | undefined>(undefined);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [isSubmittingClaim, setIsSubmittingClaim] = useState(false);

  if (!currentUser) return null;

  const matchingMasterLocations = activeLocations.filter((l) => l.area === area);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError(null);
    if (!name.trim() || !specificLocation.trim() || !specialTraits.trim()) {
      setFormError('Mohon lengkapi Nama Barang, Lokasi Spesifik, dan Ciri-Ciri Khusus.');
      return;
    }
    if (kind === 'Barang Ditemukan' && !photoUrl) {
      setFormError('Foto barang WAJIB diunggah untuk laporan Barang Ditemukan.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createReport({
        kind,
        name,
        category,
        area,
        specificLocation,
        dateOccurred,
        timeOccurred,
        specialTraits,
        photoUrl,
      });
      const matches = created.kind === 'Barang Hilang' ? getMatchedFoundItems(created) : [];
      setSubmittedReport(created);
      setMatchedFoundItems(matches);
      setSelectedMatchId(matches[0]?.id ?? null);
      setClaimProof('');
      setClaimPhoto(undefined);
      setClaimError(null);
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Laporan gagal disimpan. Silakan coba lagi.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitMatchClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submittedReport || !selectedMatchId || isSubmittingClaim) return;
    setClaimError(null);
    if (!claimProof.trim()) {
      setClaimError('Ciri khusus pembuktian kepemilikan wajib diisi.');
      return;
    }
    setIsSubmittingClaim(true);
    try {
      await submitClaim({
        foundItemId: selectedMatchId,
        lostReportId: submittedReport.id,
        initialProof: claimProof,
        proofPhotoUrl: claimPhoto,
      });
      navigateTo('pelapor-dashboard');
    } catch {
      setClaimError('Klaim untuk barang ini sudah aktif atau tidak dapat diajukan ulang.');
    } finally {
      setIsSubmittingClaim(false);
    }
  };

  if (submittedReport) {
    return (
      <DashboardShell
        pageTitle={
          submittedReport.kind === 'Barang Hilang'
            ? 'Pencocokan Barang Otomatis'
            : 'Laporan Barang Ditemukan Tersimpan'
        }
        showBackButton
        backFallback="pelapor-dashboard"
      >
        <div className="max-w-3xl mx-auto neo-card p-6 sm:p-8 space-y-6">
          {submittedReport.kind === 'Barang Ditemukan' ? (
            <>
              <div className="flex items-start gap-4 pb-5 border-b-2 border-neo">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 border-2 border-neo shadow-neo-1 flex items-center justify-center text-emerald-700 shrink-0">
                  <IconCheckCircle size={22} />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold text-xl tracking-tight text-zinc-900">
                      Laporan Temuan Berhasil Disimpan
                    </h2>
                    <StatusBadge status={submittedReport.status} />
                  </div>
                  <p className="text-sm text-zinc-600">
                    ID Laporan: <span className="font-mono font-semibold text-zinc-900">#{submittedReport.id}</span> • {submittedReport.name}
                  </p>
                </div>
              </div>

              <div className="bg-orange-50 border-2 border-neo shadow-neo-1 rounded-xl p-5 flex items-start gap-3">
                <IconInfo size={20} className="text-orange-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold text-sm text-zinc-900">
                    Langkah Selanjutnya: Serahkan Fisik Barang ke Pos Satpam
                  </div>
                  <p className="text-sm text-zinc-700 leading-relaxed">
                    Silakan bawa dan serahkan fisik barang ke <strong>{settings.servicePostName}</strong>.
                    Petugas akan memeriksa kesesuaian fisik barang dan menerbitkan Kode Barang
                    sehingga tampil di Dashboard Publik.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigateTo('pelapor-riwayat')}
                  className="neo-btn-secondary h-10 px-5"
                >
                  Lihat Riwayat Laporan
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('pelapor-dashboard')}
                  className="neo-btn-primary h-10 px-5"
                >
                  <span>Kembali ke Dashboard Pelapor</span>
                  <IconArrowRight size={16} />
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-start justify-between gap-4 pb-5 border-b-2 border-neo flex-wrap">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold text-xl tracking-tight text-zinc-900">
                      Hasil Pencocokan Barang Otomatis
                    </h2>
                    <StatusBadge
                      status={matchedFoundItems.length > 0 ? 'Ada Kecocokan' : 'Belum Ditemukan'}
                    />
                  </div>
                  <p className="text-sm text-zinc-600">
                    Laporan Kehilangan <span className="font-mono font-semibold text-zinc-900">#{submittedReport.id}</span>: {submittedReport.name}
                  </p>
                </div>
              </div>

              {matchedFoundItems.length === 0 ? (
                <div className="bg-surface-muted border-2 border-neo rounded-xl p-5 space-y-2">
                  <div className="font-bold text-base text-zinc-900">
                    Belum Ada Barang Temuan yang Cocok Saat Ini
                  </div>
                  <p className="text-sm text-zinc-600 leading-relaxed">
                    Laporan kehilangan Anda tetap tersimpan aman dengan status{' '}
                    <strong className="text-zinc-900">Belum Ditemukan</strong>. Anda dapat memantau
                    pembaruan atau kecocokan baru kapan saja di menu Riwayat Laporan.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="bg-orange-50 border-2 border-neo shadow-neo-1 rounded-xl p-5 space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-lg bg-orange-500 border-2 border-neo shadow-neo-1 flex items-center justify-center text-white shrink-0">
                        <IconSparkles size={18} />
                      </div>
                      <div>
                        <h3 className="font-bold text-sm text-zinc-900">
                          Ditemukan {matchedFoundItems.length} Barang di Pos Satpam yang Mungkin Cocok
                        </h3>
                        <p className="text-xs text-zinc-600 mt-0.5">
                          Pilih barang yang diduga milik Anda lalu ajukan klaim dengan ciri khusus
                          untuk diverifikasi oleh Satpam.
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {matchedFoundItems.map((candidate) => {
                        const isSelected = selectedMatchId === candidate.id;
                        return (
                          <div
                            key={candidate.id}
                            className={`bg-white border-2 border-neo rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                              isSelected ? 'shadow-neo-2 ring-2 ring-orange-500/40' : ''
                            }`}
                          >
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-base text-zinc-900">
                                  {candidate.name}
                                </span>
                                <StatusBadge status={candidate.status} />
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-600">
                                <span>
                                  Kategori: <strong className="text-zinc-900">{candidate.category}</strong>
                                </span>
                                <span>•</span>
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-zinc-100 border-2 border-neo text-zinc-800 font-semibold">
                                  <IconEyeOff size={12} />
                                  Foto &amp; detail dirahasiakan
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedMatchId(candidate.id)}
                              className={
                                isSelected
                                  ? 'neo-btn-primary h-9 px-4 shrink-0'
                                  : 'neo-btn-secondary h-9 px-4 shrink-0'
                              }
                            >
                              {isSelected ? 'Dipilih untuk Diklaim' : 'Pilih Barang'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {selectedMatchId && (
                    <form onSubmit={handleSubmitMatchClaim} className="space-y-4">
                      {claimError && (
                        <div className="bg-rose-50 border-2 border-neo shadow-neo-1 rounded-lg px-4 py-2.5 text-sm font-semibold text-rose-700">
                          {claimError}
                        </div>
                      )}
                      <div>
                        <label
                          htmlFor="post-submit-claim-proof"
                          className="block text-xs font-semibold text-zinc-900 mb-1.5"
                        >
                          Ciri Khusus Pembuktian Kepemilikan <span className="text-orange-500">*</span>
                        </label>
                        <textarea
                          id="post-submit-claim-proof"
                          rows={3}
                          required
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
                      <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t-2 border-neo">
                        <button
                          type="button"
                          onClick={() => navigateTo('pelapor-dashboard')}
                          className="neo-btn-secondary h-10 px-5"
                        >
                          Lewati ke Dashboard
                        </button>
                        <button
                          type="submit"
                          disabled={isSubmittingClaim}
                          className="neo-btn-primary h-10 px-5"
                        >
                          <span>Ajukan Klaim Barang</span>
                          <IconArrowRight size={16} />
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {(matchedFoundItems.length === 0 || !selectedMatchId) && (
                <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => navigateTo('pelapor-riwayat')}
                    className="neo-btn-secondary h-10 px-5"
                  >
                    Lihat Riwayat Laporan
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('pelapor-dashboard')}
                    className="neo-btn-primary h-10 px-5"
                  >
                    <span>Kembali ke Dashboard Pelapor</span>
                    <IconArrowRight size={16} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell pageTitle="Laporkan Barang" showBackButton backFallback="pelapor-dashboard">
      <div className="max-w-3xl mx-auto neo-card p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200/80">
          <h2 className="font-semibold text-xl tracking-tight text-zinc-900">
            Formulir Pelaporan Barang
          </h2>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-100 border border-zinc-200/80 text-xs font-medium text-zinc-700">
            <IconShieldCheck size={16} className="text-orange-500" />
            <span>
              Pelapor: {currentUser.fullName} ({currentUser.username})
            </span>
          </div>
        </div>

        {formError && (
          <div className="mt-5 bg-rose-50 border border-rose-200 rounded-lg px-4 py-3 text-sm font-medium text-rose-700">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Segmented Toggle */}
          <div
            role="group"
            aria-label="Jenis Laporan"
            className="w-full bg-zinc-100 border border-zinc-200/80 rounded-lg p-1 grid grid-cols-2 gap-1"
          >
            <button
              type="button"
              onClick={() => {
                setKind('Barang Hilang');
                setFormError(null);
              }}
              className={`py-2.5 px-4 rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-colors duration-150 ${
                kind === 'Barang Hilang'
                  ? 'bg-orange-500 text-white border border-orange-600 shadow-sm font-semibold'
                  : 'text-zinc-600 hover:text-zinc-900 border border-transparent'
              }`}
            >
              <IconSearch size={16} />
              <span>Barang Hilang</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setKind('Barang Ditemukan');
                setFormError(null);
              }}
              className={`py-2.5 px-4 rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-colors duration-150 ${
                kind === 'Barang Ditemukan'
                  ? 'bg-orange-500 text-white border border-orange-600 shadow-sm font-semibold'
                  : 'text-zinc-600 hover:text-zinc-900 border border-transparent'
              }`}
            >
              <IconPackage size={16} />
              <span>Barang Ditemukan</span>
            </button>
          </div>

          {/* 2-Column Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="nama-barang" className="block text-xs font-semibold text-zinc-900 mb-2">
                Nama Barang <span className="text-orange-500">*</span>
              </label>
              <input
                id="nama-barang"
                type="text"
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Flashdisk Sandisk 32GB Merah"
                className="neo-input"
              />
            </div>

            <div>
              <label htmlFor="kategori-barang" className="block text-xs font-semibold text-zinc-900 mb-2">
                Kategori Barang <span className="text-orange-500">*</span>
              </label>
              <select
                id="kategori-barang"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="neo-input"
              >
                {activeCategories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="tempat-kejadian" className="block text-xs font-semibold text-zinc-900 mb-2">
                Tempat Kejadian <span className="text-orange-500">*</span>
              </label>
              <select
                id="tempat-kejadian"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="neo-input"
              >
                {areaOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="lokasi-spesifik" className="block text-xs font-semibold text-zinc-900 mb-2">
                Lokasi Spesifik <span className="text-orange-500">*</span>
              </label>
              <input
                id="lokasi-spesifik"
                type="text"
                maxLength={140}
                list="master-locations-list"
                value={specificLocation}
                onChange={(e) => setSpecificLocation(e.target.value)}
                placeholder="Contoh: Gedung D Ruang Kelas Besar 2, Baris Tengah"
                className="neo-input"
              />
              <datalist id="master-locations-list">
                {matchingMasterLocations.map((loc) => (
                  <option key={loc.id} value={loc.specificName} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="tanggal-kejadian" className="block text-xs font-semibold text-zinc-900 mb-2">
                Tanggal Kejadian <span className="text-orange-500">*</span>
              </label>
              <input
                id="tanggal-kejadian"
                type="date"
                required
                value={dateOccurred}
                onChange={(e) => setDateOccurred(e.target.value)}
                className="neo-input"
              />
            </div>

            <div>
              <label htmlFor="jam-kejadian" className="block text-xs font-semibold text-zinc-900 mb-2">
                Jam Kejadian <span className="text-orange-500">*</span>
              </label>
              <input
                id="jam-kejadian"
                type="time"
                required
                value={timeOccurred}
                onChange={(e) => setTimeOccurred(e.target.value)}
                placeholder="Contoh: 10:30 WITA"
                className="neo-input"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="ciri-khusus" className="block text-xs font-semibold text-zinc-900 mb-2">
                Ciri-Ciri Khusus <span className="text-orange-500">*</span>
              </label>
              <textarea
                id="ciri-khusus"
                rows={3}
                maxLength={600}
                value={specialTraits}
                onChange={(e) => setSpecialTraits(e.target.value)}
                placeholder="Tuliskan warna, merek, stiker, goresan, atau tanda unik yang hanya diketahui pemilik. Data ini dirahasiakan dari publik."
                className="neo-textarea resize-y"
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label className="text-xs font-semibold text-zinc-900">
                  Unggah Foto Barang {kind === 'Barang Ditemukan' && <span className="text-orange-500">*</span>}
                </label>
                <span className="px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 text-xs font-medium">
                  WAJIB untuk Barang Ditemukan • Opsional untuk Barang Hilang
                </span>
              </div>
              <PhotoDropzone
                value={photoUrl}
                onChange={setPhotoUrl}
                maxMb={settings.maxPhotoSizeMb}
                helperBadge={`MAKS. ${settings.maxPhotoSizeMb}MB (${settings.allowedFormats})`}
              />
            </div>
          </div>

          {kind === 'Barang Ditemukan' && (
            <div className="bg-orange-50 border border-orange-200 rounded-xl px-4 py-3.5 flex items-start gap-3">
              <IconInfo size={16} className="text-orange-700 shrink-0 mt-0.5" />
              <p className="text-sm font-medium text-orange-700 leading-relaxed max-w-prose">
                Perhatian: Setelah mengirim laporan Barang Ditemukan, Anda wajib menyerahkan fisik
                barang ke {settings.servicePostName} agar petugas dapat menerbitkan Kode Barang.
              </p>
            </div>
          )}

          <div className="pt-5 border-t border-zinc-200/80 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => goBack('pelapor-dashboard')}
              className="neo-btn-secondary h-10 px-5"
            >
              Batalkan
            </button>
            <button type="submit" disabled={isSubmitting} className="neo-btn-primary h-10 px-6">
              <span>Kirim Laporan</span>
              <IconArrowRight size={16} />
            </button>
          </div>
        </form>
      </div>
    </DashboardShell>
  );
};
