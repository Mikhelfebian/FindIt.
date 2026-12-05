import { describe, expect, it } from 'vitest';
import { getHomePageForRole, isPageAllowedForUser, pageToPath, pathToPage } from './routing';

describe('routing', () => {
  it('memetakan halaman ke path dan sebaliknya', () => {
    expect(pageToPath('public')).toBe('/');
    expect(pageToPath('pelapor-riwayat')).toBe('/pelapor/riwayat');
    expect(pageToPath('admin-pengaturan')).toBe('/admin/pengaturan');
    expect(pathToPage('/')).toBe('public');
    expect(pathToPage('/satpam/klaim')).toBe('satpam-klaim');
    expect(pathToPage('/pelapor/riwayat/')).toBe('pelapor-riwayat');
    expect(pathToPage('/tidak-ada')).toBe('not-found');
  });

  it('menentukan halaman beranda sesuai role', () => {
    expect(getHomePageForRole('pelapor')).toBe('pelapor-dashboard');
    expect(getHomePageForRole('satpam')).toBe('satpam-dashboard');
    expect(getHomePageForRole('admin')).toBe('admin-dashboard');
  });

  it('membatasi akses halaman internal berdasarkan role', () => {
    expect(isPageAllowedForUser('public', null)).toBe(true);
    expect(isPageAllowedForUser('not-found', null)).toBe(true);
    expect(isPageAllowedForUser('pelapor-dashboard', null)).toBe(false);
    expect(isPageAllowedForUser('pelapor-dashboard', 'pelapor')).toBe(true);
    expect(isPageAllowedForUser('satpam-klaim', 'pelapor')).toBe(false);
    expect(isPageAllowedForUser('satpam-klaim', 'satpam')).toBe(true);
    expect(isPageAllowedForUser('admin-log', 'satpam')).toBe(false);
    expect(isPageAllowedForUser('admin-log', 'admin')).toBe(true);
  });
});
