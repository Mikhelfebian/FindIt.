import React, { useState } from 'react';
import { DashboardShell } from '../components/layout/DashboardShell';
import { IconEye, IconEyeOff, IconLock, IconPhone } from '../components/ui/Icons';
import { useFindIt } from '../store/findItStore';

export const SatpamProfilePage: React.FC = () => {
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
    <DashboardShell pageTitle="Profil Petugas Satpam" showBackButton backFallback="satpam-dashboard">
      <section className="max-w-[720px] mx-auto neo-card p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-5 border-b border-zinc-200/80">
          <div className="w-16 h-16 shrink-0 rounded-full bg-orange-500 border border-orange-600 flex items-center justify-center font-heading font-semibold text-xl text-white">
            {initials}
          </div>
          <div className="flex flex-col gap-2">
            <h2 className="font-heading font-semibold tracking-tight text-xl text-zinc-900 leading-tight">
              {currentUser.fullName}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-orange-500 text-white border border-orange-600 text-xs font-semibold">
                {currentUser.subRoleLabel}
              </span>
              <span className="px-3 py-1 rounded-full bg-surface-muted border border-zinc-200/80 text-xs font-medium text-zinc-700">
                {currentUser.shift ?? 'Pos Satpam Dalam FT Unmul'}
              </span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="pt-5 flex flex-col gap-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="sat-user" className="text-[13px] font-semibold text-zinc-900">
                Username Petugas
              </label>
              <div className="relative">
                <input
                  id="sat-user"
                  type="text"
                  disabled
                  readOnly
                  value={currentUser.username}
                  className="neo-input-disabled pr-10 font-mono font-semibold"
                />
                <IconLock
                  size={16}
                  className="text-zinc-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="sat-access" className="text-[13px] font-semibold text-zinc-900">
                Hak Akses
              </label>
              <input
                id="sat-access"
                type="text"
                disabled
                readOnly
                value={currentUser.accessLevel ?? 'Operasional Pos Satpam Penuh'}
                className="neo-input-disabled font-medium"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="sat-name" className="text-[13px] font-semibold text-zinc-900">
              Nama Lengkap Petugas
            </label>
            <input
              id="sat-name"
              type="text"
              required
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="neo-input font-medium"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="sat-wa" className="text-[13px] font-semibold text-zinc-900">
              Nomor WhatsApp Pos / Petugas
            </label>
            <div className="relative">
              <IconPhone
                size={16}
                className="text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                id="sat-wa"
                type="tel"
                required
                maxLength={24}
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="neo-input pl-10 font-mono font-semibold"
              />
            </div>
          </div>

          <div className="pt-5 mt-1 border-t border-zinc-200/80">
            <h3 className="font-heading font-semibold tracking-tight text-lg text-zinc-900 mb-4">
              Ubah Password (Opsional)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="sat-pwd-cur" className="text-[13px] font-semibold text-zinc-900">
                  Password Saat Ini
                </label>
                <div className="relative">
                  <input
                    id="sat-pwd-cur"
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
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-900 transition-colors duration-150"
                  >
                    {showCurrent ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="sat-pwd-new" className="text-[13px] font-semibold text-zinc-900">
                  Password Baru
                </label>
                <div className="relative">
                  <input
                    id="sat-pwd-new"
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
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-900 transition-colors duration-150"
                  >
                    {showNew ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setFullName(currentUser.fullName);
                setWhatsapp(currentUser.whatsapp);
                setCurrentPwd('');
                setNewPwd('');
              }}
              className="neo-btn-secondary h-10 px-5"
            >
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
