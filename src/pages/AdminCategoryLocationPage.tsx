import React, { useState } from 'react';
import { DashboardShell } from '../components/layout/DashboardShell';
import { NeoModal } from '../components/ui/NeoModal';
import { PaginationFooter } from '../components/ui/PaginationFooter';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useFindIt } from '../store/findItStore';
import type { AccountStatus, CategoryMaster, LocationMaster } from '../types/findit';

export const AdminCategoryLocationPage: React.FC = () => {
  const {
    categories,
    locations,
    upsertCategory,
    toggleCategoryStatus,
    upsertLocation,
    toggleLocationStatus,
  } = useFindIt();

  const [activeTab, setActiveTab] = useState<'kategori' | 'lokasi'>('lokasi');
  const [currentPage, setCurrentPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<CategoryMaster | null>(null);
  const [editingLoc, setEditingLoc] = useState<LocationMaster | null>(null);

  // Form fields
  const [area, setArea] = useState('Ruang Kelas');
  const [specificName, setSpecificName] = useState('');
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [status, setStatus] = useState<AccountStatus>('Aktif');

  const openAddModal = () => {
    setEditingCat(null);
    setEditingLoc(null);
    setArea('Ruang Kelas');
    setSpecificName('');
    setCatName('');
    setCatDesc('');
    setStatus('Aktif');
    setModalOpen(true);
  };

  const openEditLocation = (loc: LocationMaster) => {
    setEditingCat(null);
    setEditingLoc(loc);
    setArea(loc.area);
    setSpecificName(loc.specificName);
    setStatus(loc.status);
    setModalOpen(true);
  };

  const openEditCategory = (cat: CategoryMaster) => {
    setEditingLoc(null);
    setEditingCat(cat);
    setCatName(cat.name);
    setCatDesc(cat.description);
    setStatus(cat.status);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === 'lokasi') {
      if (!specificName.trim()) return;
      await upsertLocation({ id: editingLoc?.id, area, specificName, status });
    } else {
      if (!catName.trim()) return;
      await upsertCategory({ id: editingCat?.id, name: catName, description: catDesc, status });
    }
    setModalOpen(false);
  };

  const listLength = activeTab === 'lokasi' ? locations.length : categories.length;
  const pageSize = 6;
  const paginatedLocations = locations.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const paginatedCategories = categories.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <DashboardShell
      pageTitle="Manajemen Kategori & Master Lokasi"
      showBackButton
      backFallback="admin-dashboard"
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 sm:gap-4">
          <div className="w-full sm:w-auto bg-zinc-100 border border-zinc-200/80 rounded-lg p-1 grid grid-cols-2 sm:flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab('kategori');
                setCurrentPage(1);
              }}
              className={`px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-[13px] font-medium transition-colors duration-150 text-center truncate ${
                activeTab === 'kategori'
                  ? 'bg-orange-500 text-white border border-orange-600 shadow-sm font-semibold'
                  : 'text-zinc-600 hover:text-zinc-900 border border-transparent'
              }`}
            >
              Kategori Barang
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('lokasi');
                setCurrentPage(1);
              }}
              className={`px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-[13px] font-medium transition-colors duration-150 text-center truncate ${
                activeTab === 'lokasi'
                  ? 'bg-orange-500 text-white border border-orange-600 shadow-sm font-semibold'
                  : 'text-zinc-600 hover:text-zinc-900 border border-transparent'
              }`}
            >
              Master Lokasi Spesifik
            </button>
          </div>

          <button type="button" onClick={openAddModal} className="neo-btn-primary h-10 px-4 w-full sm:w-auto">
            + Tambah {activeTab === 'lokasi' ? 'Lokasi' : 'Kategori'}
          </button>
        </div>

        <section className="neo-card overflow-hidden">
          <div className="overflow-x-auto">
            {activeTab === 'lokasi' ? (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-muted border-b border-zinc-200/80 h-11">
                    <th className="px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      Area Utama
                    </th>
                    <th className="px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      Nama Lokasi Spesifik
                    </th>
                    <th className="px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      Status
                    </th>
                    <th className="px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-zinc-500 text-right">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/80">
                  {paginatedLocations.map((loc) => (
                    <tr key={loc.id} className="h-[56px] hover:bg-surface-muted transition-colors duration-150">
                      <td className="px-6 py-4 text-sm font-medium text-zinc-900">
                        {loc.area}
                      </td>
                      <td className="px-6 py-4 text-sm text-zinc-900">{loc.specificName}</td>
                      <td className="px-6 py-4">
                        <StatusBadge status={loc.status} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditLocation(loc)}
                            className="neo-btn-secondary h-9 px-3 text-xs"
                          >
                            Ubah
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleLocationStatus(loc.id)}
                            className={`h-9 px-3 text-xs ${
                              loc.status === 'Aktif' ? 'neo-btn-danger' : 'neo-btn-primary'
                            }`}
                          >
                            {loc.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-muted border-b border-zinc-200/80 h-11">
                    <th className="px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      Nama Kategori
                    </th>
                    <th className="px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      Deskripsi Contoh
                    </th>
                    <th className="px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      Status
                    </th>
                    <th className="px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-zinc-500 text-right">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/80">
                  {paginatedCategories.map((cat) => (
                    <tr key={cat.id} className="h-[56px] hover:bg-surface-muted transition-colors duration-150">
                      <td className="px-6 py-4 text-sm font-medium text-zinc-900">
                        {cat.name}
                      </td>
                      <td className="px-6 py-4 text-sm text-zinc-600">{cat.description}</td>
                      <td className="px-6 py-4">
                        <StatusBadge status={cat.status} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditCategory(cat)}
                            className="neo-btn-secondary h-9 px-3 text-xs"
                          >
                            Ubah
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCategoryStatus(cat.id)}
                            className={`h-9 px-3 text-xs ${
                              cat.status === 'Aktif' ? 'neo-btn-danger' : 'neo-btn-primary'
                            }`}
                          >
                            {cat.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <PaginationFooter
            totalItems={listLength}
            currentPage={currentPage}
            pageSize={pageSize}
            itemLabel={activeTab === 'lokasi' ? 'data lokasi' : 'kategori barang'}
            onPageChange={setCurrentPage}
          />
        </section>
      </div>

      {/* Add / Edit Master Data Modal (520px) */}
      <NeoModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          activeTab === 'lokasi'
            ? editingLoc
              ? 'Ubah Master Lokasi Spesifik'
              : 'Tambah Master Lokasi Spesifik'
            : editingCat
              ? 'Ubah Kategori Barang'
              : 'Tambah Kategori Barang'
        }
        maxWidthClass="max-w-[520px]"
        footer={
          <div className="flex items-center justify-end gap-3 w-full">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="neo-btn-secondary h-10 px-4"
            >
              Batalkan
            </button>
            <button type="submit" form="master-data-form" className="neo-btn-primary h-10 px-5">
              Simpan Data
            </button>
          </div>
        }
      >
        <form id="master-data-form" onSubmit={handleSave} className="flex flex-col gap-5">
          {activeTab === 'lokasi' ? (
            <>
              <div className="flex flex-col gap-2">
                <label htmlFor="area-utama" className="text-[13px] font-semibold text-zinc-900">
                  Area Utama <span className="text-orange-500">*</span>
                </label>
                <select
                  id="area-utama"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="neo-input"
                >
                  <option value="Ruang Kelas">Ruang Kelas</option>
                  <option value="Lab">Lab</option>
                  <option value="Parkiran">Parkiran</option>
                  <option value="Lobby">Lobby</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="nama-lokasi" className="text-[13px] font-semibold text-zinc-900">
                  Nama Lokasi Spesifik <span className="text-orange-500">*</span>
                </label>
                <input
                  id="nama-lokasi"
                  type="text"
                  required
                  maxLength={120}
                  value={specificName}
                  onChange={(e) => setSpecificName(e.target.value)}
                  placeholder="Contoh: Gedung D - Ruang Kelas Besar 3"
                  className="neo-input"
                />
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-col gap-2">
                <label htmlFor="nama-kategori" className="text-[13px] font-semibold text-zinc-900">
                  Nama Kategori Barang <span className="text-orange-500">*</span>
                </label>
                <input
                  id="nama-kategori"
                  type="text"
                  required
                  maxLength={80}
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Contoh: Alat Praktikum"
                  className="neo-input"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="desc-kategori" className="text-[13px] font-semibold text-zinc-900">
                  Deskripsi Contoh Barang
                </label>
                <input
                  id="desc-kategori"
                  type="text"
                  maxLength={240}
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="Contoh: Multimeter, jangka sorong, penggaris skala"
                  className="neo-input"
                />
              </div>
            </>
          )}

          <div className="flex flex-col gap-2">
            <label htmlFor="status-master" className="text-[13px] font-semibold text-zinc-900">
              Status
            </label>
            <select
              id="status-master"
              value={status}
              onChange={(e) => setStatus(e.target.value as AccountStatus)}
              className="neo-input"
            >
              <option value="Aktif">Aktif</option>
              <option value="Nonaktif">Nonaktif</option>
            </select>
          </div>
        </form>
      </NeoModal>
    </DashboardShell>
  );
};
