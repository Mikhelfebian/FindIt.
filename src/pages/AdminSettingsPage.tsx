import React, { useState } from 'react';
import { DashboardShell } from '../components/layout/DashboardShell';
import { IconLock, IconShieldCheck, IconTag, IconUploadCloud } from '../components/ui/Icons';
import { DEFAULT_SYSTEM_SETTINGS } from '../data/defaults';
import { useFindIt } from '../store/findItStore';

export const AdminSettingsPage: React.FC = () => {
  const { settings, updateSettings, resetDefaultSettings } = useFindIt();

  const [systemName, setSystemName] = useState(settings.systemName);
  const [servicePostName, setServicePostName] = useState(settings.servicePostName);
  const [operatingHours, setOperatingHours] = useState(settings.operatingHours);
  const [publicSecurityNotice, setPublicSecurityNotice] = useState(settings.publicSecurityNotice);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    try {
      await updateSettings({
        ...settings,
        systemName,
        servicePostName,
        operatingHours,
        publicSecurityNotice,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    setSystemName(DEFAULT_SYSTEM_SETTINGS.systemName);
    setServicePostName(DEFAULT_SYSTEM_SETTINGS.servicePostName);
    setOperatingHours(DEFAULT_SYSTEM_SETTINGS.operatingHours);
    setPublicSecurityNotice(DEFAULT_SYSTEM_SETTINGS.publicSecurityNotice);
    await resetDefaultSettings();
  };

  return (
    <DashboardShell pageTitle="Pengaturan Sistem" showBackButton backFallback="admin-dashboard">
      <form
        onSubmit={handleSubmit}
        className="max-w-[820px] mx-auto neo-card p-6 sm:p-8 space-y-8"
      >
        {/* Section 1 */}
        <section className="space-y-5">
          <div className="pb-3 border-b border-zinc-200/80 flex items-center gap-2.5">
            <IconTag size={18} className="text-orange-500" />
            <h2 className="font-heading font-semibold tracking-tight text-lg text-zinc-900">
              1. Identitas &amp; Operasional Pos Satpam
            </h2>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="sys-name" className="block text-[13px] font-semibold text-zinc-900 mb-2">
                Nama Sistem
              </label>
              <input
                id="sys-name"
                type="text"
                maxLength={100}
                value={systemName}
                onChange={(e) => setSystemName(e.target.value)}
                className="neo-input"
              />
            </div>

            <div>
              <label htmlFor="sys-post" className="block text-[13px] font-semibold text-zinc-900 mb-2">
                Nama Pos Layanan
              </label>
              <input
                id="sys-post"
                type="text"
                maxLength={120}
                value={servicePostName}
                onChange={(e) => setServicePostName(e.target.value)}
                className="neo-input"
              />
            </div>

            <div>
              <label htmlFor="sys-hours" className="block text-[13px] font-semibold text-zinc-900 mb-2">
                Jam Operasional Pos
              </label>
              <input
                id="sys-hours"
                type="text"
                maxLength={80}
                value={operatingHours}
                onChange={(e) => setOperatingHours(e.target.value)}
                className="neo-input"
              />
            </div>
          </div>
        </section>

        {/* Section 2 */}
        <section className="space-y-5">
          <div className="pb-3 border-b border-zinc-200/80 flex items-center gap-2.5">
            <IconUploadCloud size={18} className="text-orange-500" />
            <h2 className="font-heading font-semibold tracking-tight text-lg text-zinc-900">
              2. Aturan Unggahan &amp; Penyimpanan
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="sys-max-mb" className="block text-[13px] font-semibold text-zinc-900 mb-2">
                Batas Ukuran Maksimal Foto
              </label>
              <div className="relative">
                <input
                  id="sys-max-mb"
                  type="text"
                  disabled
                  readOnly
                  value={`${settings.maxPhotoSizeMb} MB`}
                  className="neo-input-disabled pr-11 font-mono font-semibold"
                />
                <IconLock
                  size={16}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
                />
              </div>
              <p className="mt-1.5 text-xs text-zinc-500">
                Dikunci oleh kebijakan kapasitas server kampus.
              </p>
            </div>

            <div>
              <label htmlFor="sys-formats" className="block text-[13px] font-semibold text-zinc-900 mb-2">
                Format File Diizinkan
              </label>
              <div className="relative">
                <input
                  id="sys-formats"
                  type="text"
                  disabled
                  readOnly
                  value={settings.allowedFormats}
                  className="neo-input-disabled pr-11 font-mono font-semibold"
                />
                <IconLock
                  size={16}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
                />
              </div>
              <p className="mt-1.5 text-xs text-zinc-500">
                Dikunci oleh validator unggahan aplikasi.
              </p>
            </div>
          </div>
        </section>

        {/* Section 3 */}
        <section className="space-y-5">
          <div className="pb-3 border-b border-zinc-200/80 flex items-center gap-2.5">
            <IconShieldCheck size={18} className="text-orange-500" />
            <h2 className="font-heading font-semibold tracking-tight text-lg text-zinc-900">
              3. Informasi Keamanan &amp; Privasi Publik
            </h2>
          </div>

          <div className="p-4 rounded-xl bg-orange-50 border border-orange-200 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="font-heading font-semibold text-sm text-zinc-900">
                Sembunyikan Foto, Lokasi, dan Ciri Khusus di Dashboard Publik
              </div>
              <p className="text-xs text-zinc-600 leading-relaxed">
                Aturan privasi ini dikunci aktif (ON) untuk mencegah klaim palsu dan melindungi data
                pelapor sebelum verifikasi fisik di Pos Satpam.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0 pt-0.5">
              <span className="text-xs font-semibold text-orange-600">ON</span>
              <button
                type="button"
                aria-disabled="true"
                aria-pressed="true"
                className="w-11 h-6 rounded-full bg-orange-500 border border-orange-600 p-0.5 flex items-center justify-end cursor-not-allowed"
              >
                <span className="w-4 h-4 rounded-full bg-white shadow-xs block" />
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="sys-notice" className="block text-[13px] font-semibold text-zinc-900 mb-2">
              Teks Pemberitahuan Keamanan Halaman Publik
            </label>
            <textarea
              id="sys-notice"
              rows={4}
              maxLength={500}
              value={publicSecurityNotice}
              onChange={(e) => setPublicSecurityNotice(e.target.value)}
              className="neo-textarea"
            />
          </div>
        </section>

        {/* Footer */}
        <div className="pt-6 border-t border-zinc-200/80 flex flex-wrap items-center justify-end gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="neo-btn-secondary h-10 px-5"
            >
              Reset Default
            </button>
            <button type="submit" disabled={isSaving} className="neo-btn-primary h-10 px-6">
              {isSaving ? 'Menyimpan...' : 'Simpan Pengaturan'}
            </button>
          </div>
        </div>
      </form>
    </DashboardShell>
  );
};
