import type { ActivePage, UserRole } from '../types/findit';

const PAGE_TO_PATH: Record<ActivePage, string> = {
  public: '/',
  login: '/login',
  'not-found': '/404',
  'pelapor-dashboard': '/pelapor/dashboard',
  'pelapor-lapor': '/pelapor/lapor',
  'pelapor-riwayat': '/pelapor/riwayat',
  'pelapor-klaim': '/pelapor/klaim',
  'pelapor-profil': '/pelapor/profil',
  'satpam-dashboard': '/satpam/dashboard',
  'satpam-barang-masuk': '/satpam/barang-masuk',
  'satpam-walkin': '/satpam/walkin',
  'satpam-tersimpan': '/satpam/tersimpan',
  'satpam-klaim': '/satpam/klaim',
  'satpam-pengambilan': '/satpam/pengambilan',
  'satpam-riwayat': '/satpam/riwayat',
  'satpam-profil': '/satpam/profil',
  'admin-dashboard': '/admin/dashboard',
  'admin-pengguna': '/admin/pengguna',
  'admin-laporan': '/admin/laporan',
  'admin-monitoring': '/admin/monitoring',
  'admin-satpam': '/admin/satpam',
  'admin-kategori-lokasi': '/admin/kategori-lokasi',
  'admin-log': '/admin/log',
  'admin-pengaturan': '/admin/pengaturan',
};

const PATH_TO_PAGE = new Map<string, ActivePage>(
  Object.entries(PAGE_TO_PATH).map(([page, path]) => [path, page as ActivePage])
);

export function pageToPath(page: ActivePage): string {
  return PAGE_TO_PATH[page] ?? '/';
}

export function pathToPage(pathname: string): ActivePage {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return PATH_TO_PAGE.get(normalized || '/') ?? 'not-found';
}

export function getHomePageForRole(role: UserRole): ActivePage {
  if (role === 'pelapor') return 'pelapor-dashboard';
  if (role === 'satpam') return 'satpam-dashboard';
  return 'admin-dashboard';
}

export function isPageAllowedForUser(page: ActivePage, role: UserRole | null): boolean {
  if (page === 'public' || page === 'login' || page === 'not-found') return true;
  if (!role) return false;
  if (page.startsWith('pelapor-')) return role === 'pelapor';
  if (page.startsWith('satpam-')) return role === 'satpam';
  if (page.startsWith('admin-')) return role === 'admin';
  return false;
}
