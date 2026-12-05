import React, { useMemo, useState } from 'react';
import { DashboardShell } from '../components/layout/DashboardShell';
import { IconArrowRight, IconInfo, IconShieldCheck } from '../components/ui/Icons';
import { PhotoDropzone } from '../components/ui/PhotoDropzone';
import { useFindIt } from '../store/findItStore';
import { getCurrentWitaInputValues } from '../utils/date';

export const SatpamWalkInPage: React.FC = () => {
  const { currentUser, categories, locations, settings, createWalkInItem, navigateTo, goBack } =
    useFindIt();

  const activeCategories = useMemo(
    () => categories.filter((c) => c.status === 'Aktif'),
    [categories]
  );
  const activeLocations = useMemo(
    () => locations.filter((l) => l.status === 'Aktif'),
    [locations]
  );
  const areas = ['Ruang Kelas', 'Lab', 'Parkiran', 'Lobby', 'Lainnya'];

  const [name, setName] = useState('');
  const [category, setCategory] = useState(activeCategories[0]?.name ?? 'Perlengkapan Pribadi');
  const [area, setArea] = useState('Lobby');
  const [specificLocation, setSpecificLocation] = useState('');
  const [dateOccurred, setDateOccurred] = useState(() => getCurrentWitaInputValues().isoDate);
  const [timeOccurred, setTimeOccurred] = useState(() => getCurrentWitaInputValues().isoTime);
  const [walkInSource, setWalkInSource] = useState('Petugas Kebersihan / Pantry');
  const [lockerCode, setLockerCode] = useState('Loker B-02');
  const [specialTraits, setSpecialTraits] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!currentUser) return null;

  const matchingLocations = activeLocations.filter((l) => l.area === area);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);
    if (!name.trim() || !specificLocation.trim() || !walkInSource.trim() || !lockerCode.trim() || !specialTraits.trim()) {
      setErrorMsg('Mohon lengkapi seluruh kolom wajib bertanda bintang (*).');
      return;
    }
    if (!photoUrl) {
      setErrorMsg('Foto barang wajib diunggah untuk dokumentasi internal Pos Satpam.');
      return;
    }

    setIsSubmitting(true);
    try {
      await createWalkInItem({
        name,
        category,
        area,
        specificLocation,
        dateOccurred,
        timeOccurred,
        walkInSource,
        lockerCode,
        specialTraits,
        photoUrl,
      });
      navigateTo('satpam-tersimpan');
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Barang walk-in gagal disimpan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardShell pageTitle="Input Temuan Walk-in" showBackButton backFallback="satpam-dashboard">
      <div className="max-w-3xl mx-auto neo-card p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200/80">
          <div>
            <h2 className="font-semibold text-xl tracking-tight text-zinc-900">
              Pencatatan Barang Temuan Walk-in
            </h2>
            <p className="text-xs text-zinc-600 mt-1 max-w-prose">
              Khusus barang temuan titipan petugas kebersihan, pantry, atau tamu tanpa akun FindIT.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-50 border border-orange-200 text-xs font-medium text-orange-700 shrink-0">
            <IconShieldCheck size={16} className="text-orange-600" />
            <span>Pencatat: {currentUser.fullName}</span>
          </div>
        </div>

        {errorMsg && (
          <div className="mt-5 bg-rose-50 border border-rose-200 rounded-lg px-4 py-3 text-sm font-medium text-rose-700">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="wi-name" className="block text-xs font-semibold text-zinc-900 mb-2">
                Nama Barang <span className="text-orange-500">*</span>
              </label>
              <input
                id="wi-name"
                type="text"
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Jaket Almamater Unmul Ukuran L"
                className="neo-input"
              />
            </div>

            <div>
              <label htmlFor="wi-cat" className="block text-xs font-semibold text-zinc-900 mb-2">
                Kategori Barang <span className="text-orange-500">*</span>
              </label>
              <select
                id="wi-cat"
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
              <label htmlFor="wi-source" className="block text-xs font-semibold text-zinc-900 mb-2">
                Penyerah / Asal Titipan Walk-in <span className="text-orange-500">*</span>
              </label>
              <input
                id="wi-source"
                type="text"
                maxLength={120}
                value={walkInSource}
                onChange={(e) => setWalkInSource(e.target.value)}
                placeholder="Contoh: Petugas Kebersihan Gd. Dekanat / Tamu"
                className="neo-input"
              />
            </div>

            <div>
              <label htmlFor="wi-locker" className="block text-xs font-semibold text-zinc-900 mb-2">
                Loker Penyimpanan Pos <span className="text-orange-500">*</span>
              </label>
              <input
                id="wi-locker"
                type="text"
                maxLength={40}
                value={lockerCode}
                onChange={(e) => setLockerCode(e.target.value)}
                placeholder="Contoh: Loker B-02"
                className="neo-input font-mono font-medium"
              />
            </div>

            <div>
              <label htmlFor="wi-area" className="block text-xs font-semibold text-zinc-900 mb-2">
                Area Penemuan <span className="text-orange-500">*</span>
              </label>
              <select
                id="wi-area"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="neo-input"
              >
                {areas.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="wi-loc" className="block text-xs font-semibold text-zinc-900 mb-2">
                Lokasi Spesifik <span className="text-orange-500">*</span>
              </label>
              <input
                id="wi-loc"
                type="text"
                maxLength={140}
                list="walkin-loc-list"
                value={specificLocation}
                onChange={(e) => setSpecificLocation(e.target.value)}
                placeholder="Contoh: Lobby Utama Gedung Dekanat FT"
                className="neo-input"
              />
              <datalist id="walkin-loc-list">
                {matchingLocations.map((l) => (
                  <option key={l.id} value={l.specificName} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="wi-date" className="block text-xs font-semibold text-zinc-900 mb-2">
                Tanggal Ditemukan <span className="text-orange-500">*</span>
              </label>
              <input
                id="wi-date"
                type="date"
                required
                value={dateOccurred}
                onChange={(e) => setDateOccurred(e.target.value)}
                className="neo-input"
              />
            </div>

            <div>
              <label htmlFor="wi-time" className="block text-xs font-semibold text-zinc-900 mb-2">
                Jam Diterima di Pos <span className="text-orange-500">*</span>
              </label>
              <input
                id="wi-time"
                type="time"
                required
                value={timeOccurred}
                onChange={(e) => setTimeOccurred(e.target.value)}
                className="neo-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="wi-traits" className="block text-xs font-semibold text-zinc-900 mb-2">
              Ciri-Ciri Khusus (Untuk Verifikasi Klaim) <span className="text-orange-500">*</span>
            </label>
            <textarea
              id="wi-traits"
              rows={3}
              maxLength={600}
              value={specialTraits}
              onChange={(e) => setSpecialTraits(e.target.value)}
              placeholder="Catat warna, merek, isi di dalam barang, atau tanda unik yang dirahasiakan dari publik..."
              className="neo-textarea"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-900 mb-2">
              Foto Dokumentasi Barang <span className="text-orange-500">*</span>
            </label>
            <PhotoDropzone
              value={photoUrl}
              onChange={setPhotoUrl}
              maxMb={settings.maxPhotoSizeMb}
              helperBadge={`WAJIB • MAKS. ${settings.maxPhotoSizeMb}MB (${settings.allowedFormats})`}
            />
          </div>

          <div className="bg-orange-50 border border-orange-200 rounded-xl px-4 py-3.5 flex items-start gap-3">
            <IconInfo size={16} className="text-orange-700 shrink-0 mt-0.5" />
            <p className="text-sm font-medium text-orange-700 leading-relaxed max-w-prose">
              Barang temuan Walk-in langsung berstatus <strong>Diterima Satpam</strong> dengan Kode
              Barang resmi dan otomatis tampil di Dashboard Publik (hanya Nama Barang &amp; Status).
            </p>
          </div>

          <div className="pt-5 border-t border-zinc-200/80 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => goBack('satpam-dashboard')}
              className="neo-btn-secondary h-10 px-5"
            >
              Batalkan
            </button>
            <button type="submit" disabled={isSubmitting} className="neo-btn-primary h-10 px-6">
              <span>Simpan &amp; Terbitkan Kode Barang</span>
              <IconArrowRight size={16} />
            </button>
          </div>
        </form>
      </div>
    </DashboardShell>
  );
};
