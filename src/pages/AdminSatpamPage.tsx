import React, { useMemo, useState } from 'react';
import { DashboardShell } from '../components/layout/DashboardShell';
import { IconAlertTriangle } from '../components/ui/Icons';
import { NeoModal } from '../components/ui/NeoModal';
import { PaginationFooter } from '../components/ui/PaginationFooter';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useFindIt } from '../store/findItStore';
import type { AccountStatus, UserAccount } from '../types/findit';

export const AdminSatpamPage: React.FC = () => {
  const { users, upsertSatpamAccount, deactivateSatpamAccount } = useFindIt();
  const [currentPage, setCurrentPage] = useState(1);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [accessLevel, setAccessLevel] = useState('Operasional Pos Satpam Penuh');
  const [status, setStatus] = useState<AccountStatus>('Aktif');

  const [deactivateTarget, setDeactivateTarget] = useState<UserAccount | null>(null);
  const [deactivateReason, setDeactivateReason] = useState('');
  const [deactivateError, setDeactivateError] = useState<string | null>(null);

  const satpamList = useMemo(() => users.filter((u) => u.role === 'satpam'), [users]);
  const pageSize = 6;
  const paginated = satpamList.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const openAdd = () => {
    setEditingUser(null);
    setFullName('');
    setUsername('');
    setPassword('');
    setAccessLevel('Operasional Pos Satpam Penuh');
    setStatus('Aktif');
    setEditModalOpen(true);
  };

  const openEdit = (u: UserAccount) => {
    setEditingUser(u);
    setFullName(u.fullName);
    setUsername(u.username);
    setPassword('');
    setAccessLevel(u.accessLevel ?? 'Operasional Pos Satpam Penuh');
    setStatus(u.status);
    setEditModalOpen(true);
  };

  const handleSaveSatpam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !username.trim()) return;
    await upsertSatpamAccount({
      id: editingUser?.id,
      fullName,
      username,
      password: password || undefined,
      accessLevel,
      status,
    });
    setEditModalOpen(false);
  };

  const openDeactivate = (u: UserAccount) => {
    setDeactivateTarget(u);
    setDeactivateReason('');
    setDeactivateError(null);
  };

  const handleConfirmDeactivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deactivateTarget) return;
    if (!deactivateReason.trim()) {
      setDeactivateError('Alasan penonaktifan akun petugas satpam wajib diisi.');
      return;
    }
    await deactivateSatpamAccount(deactivateTarget.id, deactivateReason);
    setDeactivateTarget(null);
  };

  return (
    <DashboardShell
      pageTitle="Manajemen Petugas Satpam"
      showBackButton
      backFallback="admin-dashboard"
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-heading font-semibold tracking-tight text-lg text-zinc-900">
              Daftar Akun Petugas Satpam
            </h2>
            <p className="text-sm text-zinc-600 mt-0.5">
              Kelola akun petugas keamanan pos jaga Fakultas Teknik UNMUL.
            </p>
          </div>
          <button
            type="button"
            onClick={openAdd}
            className="neo-btn-primary h-10 px-5 shrink-0"
          >
            + Tambah Akun Satpam
          </button>
        </div>

        <section className="neo-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-muted border-b border-zinc-200/80 h-11">
                  <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Nama Petugas
                  </th>
                  <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Username
                  </th>
                  <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Hak Akses
                  </th>
                  <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Status
                  </th>
                  <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 text-right">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200/80">
                {paginated.map((s) => (
                  <tr key={s.id} className="min-h-[60px] hover:bg-surface-muted transition-colors duration-150">
                    <td className="px-6 py-3.5 text-sm font-medium text-zinc-900">
                      {s.fullName}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-[13px] font-semibold text-zinc-600">
                      {s.username}
                    </td>
                    <td className="px-6 py-3.5 text-sm text-zinc-900">
                      {s.accessLevel ?? 'Operasional Pos Satpam Penuh'}
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusBadge status={s.status} />
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          className="neo-btn-secondary h-9 px-3.5 text-xs"
                        >
                          Ubah
                        </button>
                        {s.status === 'Aktif' && (
                          <button
                            type="button"
                            onClick={() => openDeactivate(s)}
                            className="neo-btn-danger h-9 px-3.5 text-xs"
                          >
                            Nonaktifkan
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <PaginationFooter
            totalItems={satpamList.length}
            currentPage={currentPage}
            pageSize={pageSize}
            itemLabel="akun petugas satpam"
            onPageChange={setCurrentPage}
          />
        </section>
      </div>

      {/* Add / Edit Satpam Modal (560px) */}
      <NeoModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title={editingUser ? 'Ubah Akun Petugas Satpam' : 'Tambah Akun Petugas Satpam'}
        maxWidthClass="max-w-[560px]"
        footer={
          <div className="flex items-center justify-end gap-3 w-full">
            <button
              type="button"
              onClick={() => setEditModalOpen(false)}
              className="neo-btn-secondary h-10 px-5"
            >
              Batalkan
            </button>
            <button
              type="submit"
              form="satpam-upsert-form"
              className="neo-btn-primary h-10 px-5"
            >
              Simpan Akun Satpam
            </button>
          </div>
        }
      >
        <form id="satpam-upsert-form" onSubmit={handleSaveSatpam} className="flex flex-col gap-4">
          <div>
            <label htmlFor="nama-petugas" className="block text-[13px] font-semibold text-zinc-900 mb-1.5">
              Nama Lengkap Petugas *
            </label>
            <input
              id="nama-petugas"
              type="text"
              required
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Contoh: Rahmat Hidayat"
              className="neo-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="username-petugas" className="block text-[13px] font-semibold text-zinc-900 mb-1.5">
                Username Login *
              </label>
              <input
                id="username-petugas"
                type="text"
                required
                maxLength={64}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="neo-input font-mono font-semibold"
              />
            </div>

            <div>
              <label htmlFor="password-petugas" className="block text-[13px] font-semibold text-zinc-900 mb-1.5">
                {editingUser ? 'Password Baru (Opsional)' : 'Password *'}
              </label>
              <input
                id="password-petugas"
                type="password"
                required={!editingUser}
                minLength={8}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={editingUser ? 'Kosongkan jika tetap' : 'Minimal 8 karakter'}
                className="neo-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="hak-akses" className="block text-[13px] font-semibold text-zinc-900 mb-1.5">
                Hak Akses *
              </label>
              <select
                id="hak-akses"
                value={accessLevel}
                onChange={(e) => setAccessLevel(e.target.value)}
                className="neo-input"
              >
                <option value="Operasional Pos Satpam Penuh">Operasional Pos Satpam Penuh</option>
                <option value="Operasional Pos Satpam Terbatas">
                  Operasional Pos Satpam Terbatas
                </option>
              </select>
            </div>

            <div>
              <label htmlFor="status-petugas" className="block text-[13px] font-semibold text-zinc-900 mb-1.5">
                Status Akun *
              </label>
              <select
                id="status-petugas"
                value={status}
                onChange={(e) => setStatus(e.target.value as AccountStatus)}
                className="neo-input"
              >
                <option value="Aktif">Aktif</option>
                <option value="Nonaktif">Nonaktif</option>
              </select>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-orange-50 border border-orange-200">
            <p className="text-xs text-zinc-800">
              Catatan: Penonaktifan akun petugas satpam di tabel memerlukan alasan wajib yang dicatat
              di Log Aktivitas.
            </p>
          </div>
        </form>
      </NeoModal>

      {/* Deactivate Satpam Modal with Mandatory Reason */}
      <NeoModal
        open={Boolean(deactivateTarget)}
        onClose={() => setDeactivateTarget(null)}
        title="Nonaktifkan Akun Petugas Satpam"
        maxWidthClass="max-w-[540px]"
        footer={
          <div className="flex items-center justify-end gap-3 w-full">
            <button
              type="button"
              onClick={() => setDeactivateTarget(null)}
              className="neo-btn-secondary h-10 px-5"
            >
              Batalkan
            </button>
            <button
              type="submit"
              form="deactivate-satpam-form"
              className="neo-btn-danger-solid h-10 px-5"
            >
              Nonaktifkan Akun
            </button>
          </div>
        }
      >
        {deactivateTarget && (
          <form id="deactivate-satpam-form" onSubmit={handleConfirmDeactivate} className="space-y-4">
            <div className="bg-surface-muted border border-zinc-200/80 rounded-xl p-3.5 text-sm font-medium text-zinc-900">
              Petugas: {deactivateTarget.fullName} ({deactivateTarget.username})
            </div>

            {deactivateError && (
              <div className="bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold text-rose-700">
                {deactivateError}
              </div>
            )}

            <div>
              <label htmlFor="sat-deact-reason" className="block text-[13px] font-semibold text-zinc-900 mb-1.5">
                Alasan Penonaktifan Akun <span className="text-orange-500">*</span>
              </label>
              <textarea
                id="sat-deact-reason"
                rows={3}
                required
                maxLength={500}
                value={deactivateReason}
                onChange={(e) => setDeactivateReason(e.target.value)}
                placeholder="Contoh: Petugas pindah tugas shift luar kampus."
                className="neo-textarea"
              />
            </div>

            <div className="bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5 flex items-start gap-2.5">
              <IconAlertTriangle size={16} className="text-rose-600 shrink-0 mt-0.5" />
              <p className="text-xs font-medium text-rose-700">
                Wajib diisi. Penonaktifan akun beserta alasan akan dicatat permanen ke Log Aktivitas.
              </p>
            </div>
          </form>
        )}
      </NeoModal>
    </DashboardShell>
  );
};
