import React, { useState } from 'react';
import { DashboardShell } from '../components/layout/DashboardShell';
import { IconEye, IconEyeOff, IconInfo, IconLock, IconPhone } from '../components/ui/Icons';
import { useFindIt } from '../store/findItStore';

export const PelaporProfilePage: React.FC = () => {
  const { currentUser, updateOwnProfile, showToast } = useFindIt();

  const [fullName, setFullName] = useState(currentUser?.fullName ?? '');
  const [whatsapp, setWhatsapp] = useState(currentUser?.whatsapp ?? '');
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  if (!currentUser) return null;

  const initials = currentUser.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const handleReset = () => {
    setFullName(currentUser.fullName);
    setWhatsapp(currentUser.whatsapp);
    setCurrentPwd('');
    setNewPwd('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    if (!fullName.trim() || !whatsapp.trim()) {
      showToast('Nama lengkap dan nomor WhatsApp aktif wajib diisi.', 'warning');
      return;
    }
    setIsSaving(true);
    try {
      const res = await updateOwnProfile({
        fullName,
        whatsapp,
        currentPassword: currentPwd || undefined,
        newPassword: newPwd || undefined,
      });
      if (res.ok) {
        setCurrentPwd('');
        setNewPwd('');
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <DashboardShell pageTitle="Profil Pelapor" showBackButton backFallback="pelapor-dashboard">
      <section className="max-w-3xl mx-auto neo-card p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-5 border-b border-zinc-200/80">
          <div className="w-16 h-16 shrink-0 rounded-full bg-orange-50 border border-orange-200 flex items-center justify-center font-semibold text-xl text-orange-700">
            {initials}
          </div>
          <div className="flex flex-col gap-2">
            <h2 className="font-semibold text-xl tracking-tight text-zinc-900 leading-tight">
              {currentUser.fullName}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-xs font-medium text-orange-700">
                {currentUser.subRoleLabel}
              </span>
              <span className="px-3 py-1 rounded-full bg-zinc-100 border border-zinc-200/80 text-xs font-medium text-zinc-700">
                {currentUser.department ?? 'Fakultas Teknik Unmul'}
              </span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="pt-6 flex flex-col gap-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="profile-nim" className="text-xs font-semibold text-zinc-900">
                NIM / NIP
              </label>
              <div className="relative">
                <input
                  id="profile-nim"
                  type="text"
                  disabled
                  readOnly
                  value={currentUser.username}
                  className="neo-input-disabled pr-10 font-mono font-medium"
                />
                <IconLock
                  size={16}
                  className="text-zinc-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="profile-role" className="text-xs font-semibold text-zinc-900">
                Peran Akun
              </label>
              <input
                id="profile-role"
                type="text"
                disabled
                readOnly
                value={`Pelapor (${currentUser.subRoleLabel})`}
                className="neo-input-disabled font-medium"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="profile-name" className="text-xs font-semibold text-zinc-900">
              Nama Lengkap
            </label>
            <input
              id="profile-name"
              type="text"
              required
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="neo-input font-medium"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="profile-wa" className="text-xs font-semibold text-zinc-900">
              Nomor WhatsApp Aktif <span className="text-orange-500">*</span>
            </label>
            <div className="relative">
              <IconPhone
                size={16}
                className="text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                id="profile-wa"
                type="tel"
                required
                maxLength={24}
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="neo-input pl-10 font-mono font-medium"
              />
            </div>
            <div className="bg-orange-50 border border-orange-200 rounded-xl p-3.5 flex items-start gap-2.5">
              <IconInfo size={16} className="text-orange-600 shrink-0 mt-0.5" />
              <p className="text-xs text-zinc-700 leading-relaxed">
                Nomor WA aktif digunakan petugas Pos Satpam Dalam untuk koordinasi cepat jika
                diperlukan saat verifikasi atau interogasi pencocokan barang.
              </p>
            </div>
          </div>

          <div className="pt-5 border-t border-zinc-200/80">
            <h3 className="font-semibold text-base tracking-tight text-zinc-900 mb-4">
              Ubah Password (Opsional)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="pwd-current" className="text-xs font-semibold text-zinc-900">
                  Password Saat Ini
                </label>
                <div className="relative">
                  <input
                    id="pwd-current"
                    type={showCurrent ? 'text' : 'password'}
                    maxLength={128}
                    value={currentPwd}
                    onChange={(e) => setCurrentPwd(e.target.value)}
                    placeholder="Masukkan password saat ini"
                    className="neo-input pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((v) => !v)}
                    aria-label="Tampilkan password"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-900"
                  >
                    {showCurrent ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="pwd-new" className="text-xs font-semibold text-zinc-900">
                  Password Baru
                </label>
                <div className="relative">
                  <input
                    id="pwd-new"
                    type={showNew ? 'text' : 'password'}
                    maxLength={128}
                    value={newPwd}
                    onChange={(e) => setNewPwd(e.target.value)}
                    placeholder="Minimal 8 karakter"
                    className="neo-input pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    aria-label="Tampilkan password baru"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-900"
                  >
                    {showNew ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3">
            <button type="button" onClick={handleReset} className="neo-btn-secondary h-10 px-5">
              Batalkan
            </button>
            <button type="submit" disabled={isSaving} className="neo-btn-primary h-10 px-5">
              Simpan Perubahan
            </button>
          </div>
        </form>
      </section>
    </DashboardShell>
  );
};
