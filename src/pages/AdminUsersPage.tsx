import React, { useMemo, useState } from 'react';
import { DashboardShell } from '../components/layout/DashboardShell';
import { IconInfo, IconSearch } from '../components/ui/Icons';
import { NeoModal } from '../components/ui/NeoModal';
import { PaginationFooter } from '../components/ui/PaginationFooter';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useFindIt } from '../store/findItStore';
import type { AccountStatus, UserAccount } from '../types/findit';

export const AdminUsersPage: React.FC = () => {
  const { users, changeUserStatus, createManagedAccount } = useFindIt();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | AccountStatus>('Semua');
  const [currentPage, setCurrentPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [accountRole, setAccountRole] = useState<'pelapor' | 'admin'>('pelapor');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [whatsapp, setWhatsapp] = useState('');

  const [detailUser, setDetailUser] = useState<UserAccount | null>(null);
  const [statusTarget, setStatusTarget] = useState<UserAccount | null>(null);
  const [nextStatus, setNextStatus] = useState<AccountStatus>('Nonaktif');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const managedUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (u.role === 'satpam') return false;
      const matchesStatus = statusFilter === 'Semua' || u.status === statusFilter;
      const matchesQuery =
        q === '' ||
        u.username.toLowerCase().includes(q) ||
        u.fullName.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [users, searchQuery, statusFilter]);

  const pageSize = 6;
  const paginated = managedUsers.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    try {
      const created = await createManagedAccount({
        fullName,
        username,
        password,
        whatsapp,
        role: accountRole,
      });
      if (!created) return;
      setCreateOpen(false);
      setFullName('');
      setUsername('');
      setPassword('');
      setWhatsapp('');
      setAccountRole('pelapor');
    } finally {
      setIsCreating(false);
    }
  };

  const openStatusModal = (user: UserAccount) => {
    setStatusTarget(user);
    setNextStatus(user.status === 'Aktif' ? 'Nonaktif' : 'Aktif');
    setReason('');
    setFormError(null);
  };

  const handleSaveStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusTarget) return;
    if (!reason.trim()) {
      setFormError('Alasan perubahan status wajib diisi.');
      return;
    }
    await changeUserStatus(statusTarget.id, nextStatus, reason);
    setStatusTarget(null);
  };

  return (
    <DashboardShell
      pageTitle="Manajemen Akun Pengguna"
      showBackButton
      backFallback="admin-dashboard"
    >
      <section className="neo-card overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-zinc-200/80 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <div className="relative w-full md:w-[380px]">
              <IconSearch
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
              />
              <input
                type="text"
                maxLength={100}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari username atau nama..."
                className="neo-input pl-10"
              />
            </div>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="neo-btn-primary h-10 px-4 whitespace-nowrap"
            >
              + Tambah Akun
            </button>
          </div>

          <div className="w-full md:w-auto grid grid-cols-3 md:flex items-center gap-1 bg-zinc-100 p-1 rounded-lg border border-zinc-200/80">
            {(['Semua', 'Aktif', 'Nonaktif'] as const).map((tab) => {
              const active = statusFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab);
                    setCurrentPage(1);
                  }}
                  className={`px-2.5 sm:px-4 py-1.5 rounded-lg text-xs sm:text-[13px] font-medium transition-colors duration-150 text-center truncate ${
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
                <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Username
                </th>
                <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Nama Lengkap
                </th>
                <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Peran
                </th>
                <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  No. WhatsApp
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
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-zinc-500">
                    Tidak ada akun yang cocok.
                  </td>
                </tr>
              ) : (
                paginated.map((u) => (
                  <tr key={u.id} className="min-h-[56px] hover:bg-surface-muted transition-colors duration-150">
                    <td className="px-6 py-4 font-mono text-[13px] font-semibold text-zinc-900">
                      {u.username}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-zinc-900">
                      {u.fullName}
                    </td>
                    <td className="px-6 py-4 text-sm text-zinc-600">
                      {u.role === 'admin' ? 'Admin IT' : u.subRoleLabel}
                    </td>
                    <td className="px-6 py-4 font-mono text-[13px] text-zinc-600">{u.whatsapp}</td>
                    <td className="px-6 py-4">
                      <StatusBadge status={u.status} />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setDetailUser(u)}
                          className="neo-btn-secondary h-9 px-3.5 text-xs"
                        >
                          Detail
                        </button>
                        <button
                          type="button"
                          onClick={() => openStatusModal(u)}
                          className="neo-btn-primary h-9 px-3.5 text-xs"
                        >
                          Ubah Status
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <PaginationFooter
          totalItems={managedUsers.length}
          currentPage={currentPage}
          pageSize={pageSize}
          itemLabel="akun terdaftar"
          onPageChange={setCurrentPage}
        />
      </section>

      <NeoModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tambah Akun"
        maxWidthClass="max-w-[560px]"
        footer={
          <div className="flex items-center justify-end gap-3 w-full">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="neo-btn-secondary h-10 px-5"
            >
              Batal
            </button>
            <button
              type="submit"
              form="create-managed-account-form"
              disabled={isCreating}
              className="neo-btn-primary h-10 px-5 disabled:opacity-60"
            >
              {isCreating ? 'Membuat...' : 'Buat Akun'}
            </button>
          </div>
        }
      >
        <form id="create-managed-account-form" onSubmit={handleCreateAccount} className="space-y-4">
          <div>
            <label htmlFor="account-role" className="block text-[13px] font-semibold text-zinc-900 mb-1.5">
              Jenis Akun
            </label>
            <select
              id="account-role"
              value={accountRole}
              onChange={(e) => setAccountRole(e.target.value as 'pelapor' | 'admin')}
              className="neo-input"
            >
              <option value="pelapor">Pelapor (Mahasiswa)</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div>
            <label htmlFor="account-full-name" className="block text-[13px] font-semibold text-zinc-900 mb-1.5">
              Nama Lengkap
            </label>
            <input
              id="account-full-name"
              required
              minLength={2}
              maxLength={120}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="neo-input"
              autoComplete="name"
            />
          </div>
          <div>
            <label htmlFor="account-username" className="block text-[13px] font-semibold text-zinc-900 mb-1.5">
              Username / NIM / NIP
            </label>
            <input
              id="account-username"
              required
              minLength={3}
              maxLength={60}
              pattern="[A-Za-z0-9._-]+"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="neo-input"
              autoComplete="username"
            />
          </div>
          <div>
            <label htmlFor="account-whatsapp" className="block text-[13px] font-semibold text-zinc-900 mb-1.5">
              Nomor WhatsApp
            </label>
            <input
              id="account-whatsapp"
              required
              minLength={8}
              maxLength={30}
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              className="neo-input"
              autoComplete="tel"
            />
          </div>
          <div>
            <label htmlFor="account-password" className="block text-[13px] font-semibold text-zinc-900 mb-1.5">
              Password Awal
            </label>
            <input
              id="account-password"
              required
              type="password"
              minLength={8}
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="neo-input"
              autoComplete="new-password"
            />
            <p className="text-xs text-zinc-500 mt-1.5">Minimal 8 karakter. Sampaikan password ini kepada pemilik akun.</p>
          </div>
          <div className="bg-orange-50 border border-orange-200 rounded-xl px-3.5 py-2.5 text-xs text-zinc-800">
            Akun Satpam tetap ditambahkan dari menu Manajemen Satpam.
          </div>
        </form>
      </NeoModal>

      {/* Detail Modal */}
      <NeoModal
        open={Boolean(detailUser)}
        onClose={() => setDetailUser(null)}
        title="Detail Akun Pengguna"
        maxWidthClass="max-w-[520px]"
        badge={detailUser && <StatusBadge status={detailUser.status} />}
        footer={
          <button
            type="button"
            onClick={() => setDetailUser(null)}
            className="neo-btn-secondary h-10 px-5 ml-auto"
          >
            ← Kembali
          </button>
        }
      >
        {detailUser && (
          <div className="space-y-3 text-sm">
            <div className="bg-surface-muted border border-zinc-200/80 rounded-xl p-4 space-y-1.5">
              <div className="font-heading font-semibold tracking-tight text-lg text-zinc-900">
                {detailUser.fullName}
              </div>
              <div className="font-mono text-[13px] text-zinc-600">
                Username: {detailUser.username}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 border border-zinc-200/80 rounded-xl">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Peran</div>
                <div className="font-medium text-zinc-900 mt-0.5">
                  {detailUser.role === 'admin' ? 'Admin IT' : detailUser.subRoleLabel}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">WhatsApp</div>
                <div className="font-mono text-zinc-900 mt-0.5">{detailUser.whatsapp}</div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Unit / Prodi</div>
                <div className="text-zinc-900 mt-0.5">{detailUser.department ?? 'FT Unmul'}</div>
              </div>
            </div>
          </div>
        )}
      </NeoModal>

      {/* Change Status Modal (540px) */}
      <NeoModal
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        title="Ubah Status Akun Pengguna"
        maxWidthClass="max-w-[540px]"
        footer={
          <div className="flex items-center justify-end gap-3 w-full">
            <button
              type="button"
              onClick={() => setStatusTarget(null)}
              className="neo-btn-secondary h-10 px-5"
            >
              Batalkan
            </button>
            <button
              type="submit"
              form="change-user-status-form"
              className="neo-btn-primary h-10 px-5"
            >
              Simpan Perubahan Status
            </button>
          </div>
        }
      >
        {statusTarget && (
          <form id="change-user-status-form" onSubmit={handleSaveStatus} className="space-y-5">
            <div className="bg-surface-muted border border-zinc-200/80 rounded-xl p-3.5 text-sm font-medium text-zinc-900">
              {statusTarget.fullName} • NIM/NIP: {statusTarget.username} • Status Saat Ini:{' '}
              <span
                className={
                  statusTarget.status === 'Aktif'
                    ? 'text-emerald-700 font-semibold'
                    : 'text-rose-700 font-semibold'
                }
              >
                {statusTarget.status}
              </span>
            </div>

            {formError && (
              <div className="bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold text-rose-700">
                {formError}
              </div>
            )}

            <div className="flex flex-col gap-2">
              <label htmlFor="status-baru" className="text-[13px] font-semibold text-zinc-900">
                Status Baru <span className="text-orange-500">*</span>
              </label>
              <select
                id="status-baru"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as AccountStatus)}
                className="neo-input"
              >
                <option value="Aktif">Aktif</option>
                <option value="Nonaktif">Nonaktif</option>
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="alasan-status" className="text-[13px] font-semibold text-zinc-900">
                Alasan Perubahan Status <span className="text-orange-500">*</span>
              </label>
              <textarea
                id="alasan-status"
                rows={3}
                required
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Contoh: Akun melakukan spam laporan kehilangan palsu berulang."
                className="neo-textarea"
              />
            </div>

            <div className="bg-orange-50 border border-orange-200 rounded-xl px-3.5 py-2.5 flex items-start gap-2.5">
              <IconInfo size={16} className="text-orange-500 shrink-0 mt-0.5" />
              <p className="text-xs text-zinc-800">
                Wajib diisi. Perubahan status beserta alasan akan dicatat otomatis ke Log Aktivitas.
              </p>
            </div>
          </form>
        )}
      </NeoModal>
    </DashboardShell>
  );
};
