import React, { useMemo, useState } from 'react';
import { DashboardShell } from '../components/layout/DashboardShell';
import { IconSearch } from '../components/ui/Icons';
import { ItemCodeBadge } from '../components/ui/ItemCodeBadge';
import { NeoModal } from '../components/ui/NeoModal';
import { PaginationFooter } from '../components/ui/PaginationFooter';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useFindIt } from '../store/findItStore';
import type { ClaimRecord } from '../types/findit';

export const SatpamReturnHistoryPage: React.FC = () => {
  const { claims } = useFindIt();
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedClaim, setSelectedClaim] = useState<ClaimRecord | null>(null);

  const returnedClaims = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return claims.filter((c) => {
      if (c.status !== 'Sudah Dikembalikan') return false;
      return (
        q === '' ||
        c.itemCode.toLowerCase().includes(q) ||
        c.itemName.toLowerCase().includes(q) ||
        (c.handoverRecipientName ?? c.claimantName).toLowerCase().includes(q)
      );
    });
  }, [claims, searchQuery]);

  const pageSize = 6;
  const paginated = returnedClaims.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <DashboardShell pageTitle="Riwayat Pengembalian Barang" showBackButton backFallback="satpam-dashboard">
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
              placeholder="Cari Kode Barang, nama barang, atau penerima..."
              className="neo-input pl-10"
            />
          </div>
          <span className="px-3.5 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
            Total: {returnedClaims.length} Barang Dikembalikan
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
                  Penerima &amp; Identitas
                </th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Petugas Serah Terima
                </th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Waktu Selesai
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
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-zinc-500">
                    Belum ada riwayat pengembalian barang.
                  </td>
                </tr>
              ) : (
                paginated.map((c) => (
                  <tr key={c.id} className="min-h-[56px] hover:bg-surface-muted transition-colors duration-150">
                    <td className="px-5 py-4">
                      <ItemCodeBadge code={c.itemCode} />
                    </td>
                    <td className="px-5 py-4 text-sm font-medium text-zinc-900">{c.itemName}</td>
                    <td className="px-5 py-4 text-sm text-zinc-700">
                      <div>{c.handoverRecipientName ?? c.claimantName}</div>
                      <div className="font-mono text-xs text-zinc-500">
                        {c.handoverIdentityType ?? 'KTM'} •••• {c.handoverIdentityLast4 ?? '----'}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm text-zinc-700">
                      {c.handoverBy ?? 'Budi Raharjo'}
                    </td>
                    <td className="px-5 py-4 text-[13px] font-mono text-zinc-600 whitespace-nowrap">
                      {c.handoverAt ?? c.claimDate}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status="Sudah Dikembalikan" />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedClaim(c)}
                        className="neo-btn-secondary h-9 px-3.5 text-xs"
                      >
                        Detail
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <PaginationFooter
          totalItems={returnedClaims.length}
          currentPage={currentPage}
          pageSize={pageSize}
          itemLabel="riwayat pengembalian"
          onPageChange={setCurrentPage}
        />
      </section>

      <NeoModal
        open={Boolean(selectedClaim)}
        onClose={() => setSelectedClaim(null)}
        title="Bukti Berita Acara Serah Terima"
        maxWidthClass="max-w-[600px]"
        badge={selectedClaim && <StatusBadge status="Sudah Dikembalikan" />}
        footer={
          <button
            type="button"
            onClick={() => setSelectedClaim(null)}
            className="neo-btn-secondary h-10 px-5 ml-auto"
          >
            ← Kembali
          </button>
        }
      >
        {selectedClaim && (
          <div className="space-y-4 text-sm">
            <div className="bg-surface-muted border border-zinc-200/80 rounded-xl p-4 space-y-1.5">
              <div className="font-mono text-xs font-semibold text-zinc-600">
                Kode Barang: {selectedClaim.itemCode} • ID Klaim: #{selectedClaim.id}
              </div>
              <div className="font-heading font-semibold tracking-tight text-lg text-zinc-900">
                {selectedClaim.itemName}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white border border-zinc-200/80 rounded-xl p-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Penerima</div>
                <div className="font-semibold text-zinc-900 mt-0.5">
                  {selectedClaim.handoverRecipientName ?? selectedClaim.claimantName}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Identitas Terverifikasi
                </div>
                <div className="font-mono font-semibold text-zinc-900 mt-0.5">
                  {selectedClaim.handoverIdentityType ?? 'KTM'} •{' '}
                  •••• {selectedClaim.handoverIdentityLast4 ?? '----'}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Petugas Pos</div>
                <div className="font-semibold text-zinc-900 mt-0.5">
                  {selectedClaim.handoverBy ?? 'Budi Raharjo'}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Waktu Serah Terima</div>
                <div className="font-mono text-zinc-900 mt-0.5">
                  {selectedClaim.handoverAt ?? selectedClaim.claimDate}
                </div>
              </div>
            </div>
          </div>
        )}
      </NeoModal>
    </DashboardShell>
  );
};
