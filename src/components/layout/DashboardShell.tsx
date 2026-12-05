import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useFindIt } from '../../store/findItStore';
import { useTheme } from '../../store/themeStore';
import type { ActivePage } from '../../types/findit';
import Magnet from '../motion/Magnet';
import { NeoButtonMotion } from '../motion/MotionPrimitives';
import { NEO_EASE, NEO_SPRING } from '../motion/motionTokens';
import { BrandLogo } from '../ui/BrandLogo';
import {
  IconArrowLeft,
  IconChevronLeft,
  IconChevronRight,
  IconClipboardCheck,
  IconEye,
  IconFileText,
  IconHistory,
  IconInbox,
  IconLayoutDashboard,
  IconLogout,
  IconMoreHorizontal,
  IconPackage,
  IconPlus,
  IconPlusCircle,
  IconSettings,
  IconShield,
  IconTag,
  IconUser,
  IconUserCheck,
  IconUsers,
  IconX,
} from '../ui/Icons';

interface NavItem {
  page: ActivePage;
  label: string;
  shortLabel?: string;
  icon: React.ReactNode;
  badgeCount?: number;
  isCenterAction?: boolean;
}

interface RailTooltipState {
  label: string;
  badgeCount?: number;
  top: number;
}

interface DashboardShellProps {
  pageTitle: string;
  backFallback?: ActivePage;
  showBackButton?: boolean;
  children: React.ReactNode;
}

const RAIL_COLLAPSED_WIDTH = 78;

export const DashboardShell: React.FC<DashboardShellProps> = ({
  pageTitle,
  backFallback,
  showBackButton = false,
  children,
}) => {
  const { currentUser, activePage, navigateTo, goBack, logout, reports, claims, getMatchedFoundItems } =
    useFindIt();
  const { isDark } = useTheme();
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [mobileAccountOpen, setMobileAccountOpen] = useState(false);
  const [railExpanded, setRailExpanded] = useState(false);
  const [railTooltip, setRailTooltip] = useState<RailTooltipState | null>(null);

  if (!currentUser) return null;

  const initials = currentUser.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  // Dynamic badge counters per role
  const myLostMatches = reports.filter(
    (r) =>
      r.isActive &&
      r.reporterId === currentUser.id &&
      r.kind === 'Barang Hilang' &&
      r.status !== 'Selesai' &&
      getMatchedFoundItems(r).length > 0
  ).length;

  const myNeedsActionClaims = claims.filter(
    (c) => c.claimantId === currentUser.id && c.status === 'Memerlukan Informasi Tambahan'
  ).length;

  const satpamIncomingCount = reports.filter(
    (r) => r.isActive && r.status === 'Menunggu Penyerahan Fisik'
  ).length;

  const satpamPendingClaims = claims.filter(
    (c) => c.status === 'Menunggu Pemeriksaan' || c.status === 'Memerlukan Informasi Tambahan'
  ).length;

  const satpamPickupCount = claims.filter((c) => c.status === 'Disetujui').length;

  const navItems: NavItem[] =
    currentUser.role === 'pelapor'
      ? [
          { page: 'pelapor-dashboard', label: 'Dashboard', icon: <IconLayoutDashboard size={20} /> },
          { page: 'pelapor-lapor', label: 'Laporkan Barang', icon: <IconPlusCircle size={20} /> },
          {
            page: 'pelapor-riwayat',
            label: 'Riwayat Laporan',
            icon: <IconHistory size={20} />,
            badgeCount: myLostMatches,
          },
          {
            page: 'pelapor-klaim',
            label: 'Klaim Barang',
            icon: <IconPackage size={20} />,
            badgeCount: myNeedsActionClaims,
          },
          { page: 'pelapor-profil', label: 'Profil', icon: <IconUser size={20} /> },
        ]
      : currentUser.role === 'satpam'
        ? [
            { page: 'satpam-dashboard', label: 'Dashboard', icon: <IconLayoutDashboard size={20} /> },
            {
              page: 'satpam-barang-masuk',
              label: 'Barang Masuk',
              icon: <IconInbox size={20} />,
              badgeCount: satpamIncomingCount,
            },
            { page: 'satpam-walkin', label: 'Input Walk-in', icon: <IconPlusCircle size={20} /> },
            { page: 'satpam-tersimpan', label: 'Barang Tersimpan', icon: <IconPackage size={20} /> },
            {
              page: 'satpam-klaim',
              label: 'Pengajuan Klaim',
              icon: <IconClipboardCheck size={20} />,
              badgeCount: satpamPendingClaims,
            },
            {
              page: 'satpam-pengambilan',
              label: 'Menunggu Pengambilan',
              icon: <IconUserCheck size={20} />,
              badgeCount: satpamPickupCount,
            },
            { page: 'satpam-riwayat', label: 'Riwayat Pengembalian', icon: <IconHistory size={20} /> },
            { page: 'satpam-profil', label: 'Profil', icon: <IconUser size={20} /> },
          ]
        : [
            { page: 'admin-dashboard', label: 'Dashboard', icon: <IconLayoutDashboard size={20} /> },
            { page: 'admin-pengguna', label: 'Manajemen Pengguna', icon: <IconUsers size={20} /> },
            { page: 'admin-laporan', label: 'Manajemen Laporan', icon: <IconFileText size={20} /> },
            { page: 'admin-monitoring', label: 'Monitoring Barang', icon: <IconEye size={20} /> },
            { page: 'admin-satpam', label: 'Manajemen Satpam', icon: <IconShield size={20} /> },
            { page: 'admin-kategori-lokasi', label: 'Kategori & Lokasi', icon: <IconTag size={20} /> },
            { page: 'admin-log', label: 'Log Aktivitas', icon: <IconHistory size={20} /> },
            { page: 'admin-pengaturan', label: 'Pengaturan Sistem', icon: <IconSettings size={20} /> },
          ];

  const rolePillStyle =
    currentUser.role === 'pelapor'
      ? 'bg-orange-50 text-orange-700 border-orange-200'
      : currentUser.role === 'satpam'
        ? 'bg-orange-500 text-white border-orange-600'
        : isDark
          ? 'bg-zinc-200 text-zinc-950 border-zinc-300'
          : 'bg-zinc-900 text-white border-zinc-900';

  const roleLabel =
    currentUser.role === 'pelapor'
      ? 'Pelapor'
      : currentUser.role === 'satpam'
        ? 'Satpam Dalam'
        : 'Admin IT';

  const defaultHome: ActivePage =
    currentUser.role === 'pelapor'
      ? 'pelapor-dashboard'
      : currentUser.role === 'satpam'
        ? 'satpam-dashboard'
        : 'admin-dashboard';

  const mobileTabs: NavItem[] =
    currentUser.role === 'pelapor'
      ? [
          {
            page: 'pelapor-dashboard',
            label: 'Dashboard',
            shortLabel: 'Beranda',
            icon: <IconLayoutDashboard size={19} />,
          },
          {
            page: 'pelapor-riwayat',
            label: 'Riwayat Laporan',
            shortLabel: 'Riwayat',
            icon: <IconHistory size={19} />,
            badgeCount: myLostMatches,
          },
          {
            page: 'pelapor-lapor',
            label: 'Laporkan Barang',
            shortLabel: 'Lapor',
            icon: <IconPlus size={20} />,
            isCenterAction: true,
          },
          {
            page: 'pelapor-klaim',
            label: 'Klaim Barang',
            shortLabel: 'Klaim',
            icon: <IconPackage size={19} />,
            badgeCount: myNeedsActionClaims,
          },
          {
            page: 'pelapor-profil',
            label: 'Profil',
            shortLabel: 'Profil',
            icon: <IconUser size={19} />,
          },
        ]
      : currentUser.role === 'satpam'
        ? [
            {
              page: 'satpam-dashboard',
              label: 'Dashboard',
              shortLabel: 'Beranda',
              icon: <IconLayoutDashboard size={19} />,
            },
            {
              page: 'satpam-barang-masuk',
              label: 'Barang Masuk',
              shortLabel: 'Masuk',
              icon: <IconInbox size={19} />,
              badgeCount: satpamIncomingCount,
            },
            {
              page: 'satpam-walkin',
              label: 'Input Walk-in',
              shortLabel: 'Walk-in',
              icon: <IconPlus size={20} />,
              isCenterAction: true,
            },
            {
              page: 'satpam-klaim',
              label: 'Pengajuan Klaim',
              shortLabel: 'Klaim',
              icon: <IconClipboardCheck size={19} />,
              badgeCount: satpamPendingClaims,
            },
          ]
        : [
            {
              page: 'admin-dashboard',
              label: 'Dashboard',
              shortLabel: 'Beranda',
              icon: <IconLayoutDashboard size={19} />,
            },
            {
              page: 'admin-pengguna',
              label: 'Manajemen Pengguna',
              shortLabel: 'Pengguna',
              icon: <IconUsers size={19} />,
            },
            {
              page: 'admin-laporan',
              label: 'Manajemen Laporan',
              shortLabel: 'Laporan',
              icon: <IconFileText size={19} />,
            },
            {
              page: 'admin-monitoring',
              label: 'Monitoring Barang',
              shortLabel: 'Monitor',
              icon: <IconEye size={19} />,
            },
          ];

  const mobileMoreItems: NavItem[] =
    currentUser.role === 'pelapor'
      ? []
      : navItems.filter((item) => !mobileTabs.some((tab) => tab.page === item.page));

  const mobileMoreBadgeCount = mobileMoreItems.reduce(
    (sum, item) => sum + (item.badgeCount ?? 0),
    0
  );
  const isMobileMoreActive = mobileMoreItems.some((item) => item.page === activePage);

  const showTooltip = (
    el: HTMLElement,
    label: string,
    badgeCount?: number
  ) => {
    if (railExpanded) return;
    const rect = el.getBoundingClientRect();
    setRailTooltip({
      label,
      badgeCount,
      top: rect.top + rect.height / 2,
    });
  };

  return (
    <div className="min-h-screen bg-canvas-grey text-zinc-900 overflow-x-clip">
      {/* Desktop & Tablet Fixed Icon Rail (78px collapsed default, 244px expanded) */}
      <aside
        onMouseLeave={() => setRailTooltip(null)}
        className={`hidden md:flex fixed left-0 top-0 h-screen bg-white border-r-2 border-neo flex-col justify-between z-40 transition-[width] duration-200 ease-out ${
          railExpanded ? 'md:w-[244px]' : 'md:w-[78px]'
        }`}
      >
        {/* Rail Expand / Collapse Toggle */}
        <button
          type="button"
          onClick={() => {
            setRailTooltip(null);
            setRailExpanded((prev) => !prev);
          }}
          aria-label={railExpanded ? 'Perkecil sidebar ke icon rail' : 'Perluas sidebar'}
          title={railExpanded ? 'Perkecil ke icon rail' : 'Perluas sidebar'}
          className="absolute top-[60px] -right-3.5 z-50 w-7 h-7 rounded-full bg-white hover:bg-zinc-100 border-2 border-neo shadow-neo-1 flex items-center justify-center text-zinc-900 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
        >
          {railExpanded ? <IconChevronLeft size={14} /> : <IconChevronRight size={14} />}
        </button>

        {/* Top Brand Slot */}
        <div
          className={`h-[72px] border-b-2 border-neo flex items-center shrink-0 ${
            railExpanded ? 'px-4 justify-start' : 'px-0 justify-center'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setRailTooltip(null);
              navigateTo(defaultHome);
            }}
            onMouseEnter={(e) => showTooltip(e.currentTarget, 'FindIT. - FT Unmul')}
            onFocus={(e) => showTooltip(e.currentTarget, 'FindIT. - FT Unmul')}
            onMouseLeave={() => setRailTooltip(null)}
            onBlur={() => setRailTooltip(null)}
            aria-label="Beranda FindIT"
            className="flex items-center gap-3 text-left rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
          >
            <motion.div
              whileHover={{ rotate: -6, scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              transition={NEO_SPRING}
              className="shrink-0"
            >
              <BrandLogo sizeClass="w-10 h-10" />
            </motion.div>
            {railExpanded && (
              <div className="min-w-0">
                <div className="font-bold text-base leading-none text-zinc-900 tracking-tight truncate">
                  FindIT.
                </div>
                <div className="text-[11px] font-semibold tracking-wider text-zinc-500 mt-1 truncate">
                  FT UNMUL
                </div>
              </div>
            )}
          </button>
        </div>

        {/* Navigation Rail Items */}
        <nav
          aria-label="Navigasi Dashboard"
          onScroll={() => setRailTooltip(null)}
          className={`flex-1 overflow-y-auto overflow-x-hidden py-3 flex flex-col gap-1.5 ${
            railExpanded ? 'px-3' : 'px-2 items-center'
          }`}
        >
          {navItems.map((item) => {
            const isActive = activePage === item.page;
            const hasBadge = typeof item.badgeCount === 'number' && item.badgeCount > 0;
            return (
              <motion.button
                key={item.page}
                type="button"
                whileHover={railExpanded ? { x: 2 } : { scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                transition={NEO_SPRING}
                onClick={() => {
                  setRailTooltip(null);
                  navigateTo(item.page);
                }}
                onMouseEnter={(e) => showTooltip(e.currentTarget, item.label, item.badgeCount)}
                onFocus={(e) => showTooltip(e.currentTarget, item.label, item.badgeCount)}
                onMouseLeave={() => setRailTooltip(null)}
                onBlur={() => setRailTooltip(null)}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
                className={`relative shrink-0 font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 ${
                  railExpanded
                    ? 'w-full h-10 px-3 rounded-lg flex items-center justify-between gap-2 text-sm'
                    : 'w-11 h-11 rounded-lg flex items-center justify-center'
                } ${
                  isActive
                    ? 'text-white font-bold'
                    : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="railActiveNav"
                    transition={NEO_SPRING}
                    className="absolute inset-0 bg-orange-500 border-2 border-neo shadow-neo-1 rounded-lg"
                  />
                )}

                {railExpanded ? (
                  <>
                    <span className="relative z-10 flex items-center gap-3 truncate">
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </span>
                    {hasBadge && (
                      <span
                        className={`relative z-10 px-2 py-0.5 rounded-full border border-neo text-[11px] font-mono font-bold leading-none ${
                          isActive ? 'bg-white text-orange-600' : 'bg-orange-50 text-orange-700'
                        }`}
                      >
                        {item.badgeCount}
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <span className="relative z-10 flex items-center justify-center">
                      {item.icon}
                    </span>
                    {hasBadge && (
                      <span
                        className={`absolute -top-1 -right-1 z-20 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-mono font-bold leading-none flex items-center justify-center border-2 border-neo ${
                          isActive
                            ? 'bg-white text-orange-600'
                            : 'bg-orange-500 text-white'
                        }`}
                      >
                        {item.badgeCount}
                      </span>
                    )}
                  </>
                )}
              </motion.button>
            );
          })}
        </nav>

        {/* Rail Bottom Utility Actions */}
        <div
          className={`border-t-2 border-neo flex flex-col gap-2 shrink-0 ${
            railExpanded ? 'p-3' : 'p-2.5 items-center'
          }`}
        >
          <NeoButtonMotion
            type="button"
            onClick={() => navigateTo('public')}
            onMouseEnter={(e) => showTooltip(e.currentTarget, 'Lihat Halaman Publik')}
            onFocus={(e) => showTooltip(e.currentTarget, 'Lihat Halaman Publik')}
            onMouseLeave={() => setRailTooltip(null)}
            onBlur={() => setRailTooltip(null)}
            aria-label="Lihat Halaman Publik"
            className={
              railExpanded
                ? 'neo-btn-secondary w-full h-10 px-3 text-xs'
                : 'neo-btn-secondary w-11 h-11 p-0'
            }
          >
            <IconEye size={16} />
            {railExpanded && <span>Lihat Halaman Publik</span>}
          </NeoButtonMotion>
          <NeoButtonMotion
            type="button"
            onClick={logout}
            onMouseEnter={(e) => showTooltip(e.currentTarget, 'Logout')}
            onFocus={(e) => showTooltip(e.currentTarget, 'Logout')}
            onMouseLeave={() => setRailTooltip(null)}
            onBlur={() => setRailTooltip(null)}
            aria-label="Logout"
            className={
              railExpanded
                ? 'neo-btn-danger w-full h-10 px-4 text-xs'
                : 'neo-btn-danger w-11 h-11 p-0'
            }
          >
            <IconLogout size={16} />
            {railExpanded && <span>Logout</span>}
          </NeoButtonMotion>
        </div>
      </aside>

      {/* Floating Tooltip for Collapsed Icon Rail */}
      <AnimatePresence>
        {!railExpanded && railTooltip && (
          <motion.div
            key={railTooltip.label}
            initial={{ opacity: 0, x: -6, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -4, scale: 0.96 }}
            transition={{ duration: 0.14, ease: NEO_EASE }}
            style={{ left: RAIL_COLLAPSED_WIDTH + 12, top: railTooltip.top }}
            className={`hidden md:flex fixed z-50 -translate-y-1/2 pointer-events-none px-3 py-1.5 rounded-lg text-white border-2 border-neo shadow-neo-2 items-center gap-2 whitespace-nowrap ${
              isDark ? 'bg-zinc-800' : 'bg-zinc-900'
            }`}
          >
            <span className="font-bold text-xs">{railTooltip.label}</span>
            {typeof railTooltip.badgeCount === 'number' && railTooltip.badgeCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-orange-500 text-white text-[10px] font-mono font-bold leading-none">
                {railTooltip.badgeCount}
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fixed Topbar */}
      <header
        className={`fixed top-0 left-0 right-0 h-16 md:h-[72px] bg-white border-b-2 border-neo px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 z-30 transition-[left] duration-200 ease-out ${
          railExpanded ? 'md:left-[244px]' : 'md:left-[78px]'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          {showBackButton ? (
            <Magnet padding={50} magnetStrength={3.2} maxOffset={7}>
              <NeoButtonMotion
                type="button"
                onClick={() => goBack(backFallback ?? defaultHome)}
                aria-label="Kembali"
                className="neo-btn-secondary w-9 h-9 sm:w-auto sm:h-9 sm:px-3.5 shrink-0"
              >
                <IconArrowLeft size={16} />
                <span className="hidden sm:inline">Kembali</span>
              </NeoButtonMotion>
            </Magnet>
          ) : (
            <button
              type="button"
              onClick={() => navigateTo(defaultHome)}
              aria-label="Beranda FindIT"
              className="md:hidden shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
            >
              <BrandLogo sizeClass="w-9 h-9" />
            </button>
          )}

          {!railExpanded && (
            <span className="hidden md:inline-flex items-center px-2.5 py-0.5 rounded-full bg-orange-50 border-2 border-neo shadow-neo-1 text-xs font-bold tracking-tight text-orange-700 shrink-0">
              FindIT.
            </span>
          )}

          <h1 className="font-bold text-base sm:text-xl tracking-tight text-zinc-900 truncate">
            {pageTitle}
          </h1>
        </div>

        <div className="flex items-center gap-3 shrink-0 relative">
          <span
            className={`hidden sm:inline-flex items-center h-7 px-3 rounded-full border-2 border-neo shadow-neo-1 text-xs font-bold ${rolePillStyle}`}
          >
            {roleLabel}
          </span>
          <div className="hidden md:flex items-center gap-2.5 pl-3 border-l-2 border-neo">
            <div className="w-9 h-9 rounded-full bg-orange-50 border-2 border-neo shadow-neo-1 flex items-center justify-center font-bold text-xs text-orange-700 shrink-0">
              {initials}
            </div>
            <div className="hidden lg:flex flex-col leading-tight">
              <span className="text-sm font-semibold text-zinc-900">{currentUser.fullName}</span>
              <span className="font-mono text-xs text-zinc-500">
                {currentUser.shift ?? currentUser.username}
              </span>
            </div>
          </div>

          {/* Mobile Compact Account Popover Trigger */}
          <button
            type="button"
            onClick={() => setMobileAccountOpen((v) => !v)}
            aria-label="Menu akun"
            aria-expanded={mobileAccountOpen}
            className="md:hidden flex items-center gap-1.5 h-9 pl-1 pr-2.5 rounded-full bg-surface-muted border-2 border-neo shadow-neo-1"
          >
            <span className="w-7 h-7 rounded-full bg-orange-50 border-2 border-neo flex items-center justify-center font-bold text-[11px] text-orange-700 shrink-0">
              {initials}
            </span>
            <span className="text-xs font-bold text-zinc-900 max-w-[78px] truncate">
              {roleLabel}
            </span>
          </button>

          <AnimatePresence>
            {mobileAccountOpen && (
              <>
                <div
                  className="md:hidden fixed inset-0 z-40"
                  onClick={() => setMobileAccountOpen(false)}
                />
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.96 }}
                  transition={{ duration: 0.15, ease: NEO_EASE }}
                  className="md:hidden absolute right-0 top-11 z-50 w-56 neo-modal p-3 space-y-2"
                >
                  <div className="px-2.5 py-2 rounded-lg bg-surface-muted border-2 border-neo">
                    <div className="text-xs font-bold text-zinc-900 truncate">
                      {currentUser.fullName}
                    </div>
                    <div className="font-mono text-[11px] text-zinc-500 truncate">
                      {currentUser.shift ?? currentUser.username}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileAccountOpen(false);
                      navigateTo('public');
                    }}
                    className="neo-btn-secondary w-full h-9 px-3 text-xs justify-start"
                  >
                    <IconEye size={15} />
                    <span>Lihat Halaman Publik</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileAccountOpen(false);
                      logout();
                    }}
                    className="neo-btn-danger w-full h-9 px-3 text-xs justify-start"
                  >
                    <IconLogout size={15} />
                    <span>Logout</span>
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Main Content Area */}
      <main
        className={`pt-16 md:pt-[72px] pb-[84px] md:pb-0 min-h-screen transition-[padding] duration-200 ease-out ${
          railExpanded ? 'md:pl-[244px]' : 'md:pl-[78px]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">{children}</div>
      </main>

      {/* Mobile "Lainnya" Bottom Sheet (Satpam & Admin) */}
      <AnimatePresence>
        {mobileMoreOpen && mobileMoreItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: NEO_EASE }}
            className="md:hidden fixed inset-0 z-50 neo-backdrop flex items-end"
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileMoreOpen(false);
            }}
          >
            <motion.div
              data-lenis-prevent
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.22, ease: NEO_EASE }}
              className="w-full bg-white border-t-2 border-neo rounded-t-xl shadow-neo-4 p-4 pb-[calc(16px+env(safe-area-inset-bottom))] space-y-3 max-h-[80vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-2.5 border-b-2 border-neo">
                <div>
                  <div className="font-bold text-sm text-zinc-900">Menu Lainnya</div>
                  <div className="text-xs text-zinc-500">
                    {currentUser.fullName} - {roleLabel}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMoreOpen(false)}
                  aria-label="Tutup menu lainnya"
                  className="w-8 h-8 rounded-lg border-2 border-neo shadow-neo-1 flex items-center justify-center text-zinc-900"
                >
                  <IconX size={16} />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {mobileMoreItems.map((item) => {
                  const isActive = activePage === item.page;
                  return (
                    <button
                      key={item.page}
                      type="button"
                      onClick={() => {
                        navigateTo(item.page);
                        setMobileMoreOpen(false);
                      }}
                      className={`w-full h-11 px-3.5 rounded-lg border-2 border-neo flex items-center justify-between gap-2 text-sm font-semibold transition-colors duration-150 ${
                        isActive
                          ? 'bg-orange-500 text-white shadow-neo-1'
                          : 'bg-surface-muted text-zinc-900 hover:bg-zinc-100'
                      }`}
                    >
                      <span className="flex items-center gap-3 truncate">
                        {item.icon}
                        <span className="truncate">{item.label}</span>
                      </span>
                      {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                        <span
                          className={`px-2 py-0.5 rounded-full border border-neo text-xs font-mono font-bold leading-none ${
                            isActive ? 'bg-white text-orange-600' : 'bg-orange-500 text-white'
                          }`}
                        >
                          {item.badgeCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="pt-2.5 border-t-2 border-neo grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigateTo('public');
                    setMobileMoreOpen(false);
                  }}
                  className="neo-btn-secondary h-10 px-3 text-xs"
                >
                  <IconEye size={15} />
                  <span>Halaman Publik</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreOpen(false);
                    logout();
                  }}
                  className="neo-btn-danger h-10 px-3 text-xs"
                >
                  <IconLogout size={15} />
                  <span>Logout</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile TikTok-style Bottom Navigation Bar (< 768px) */}
      <nav
        aria-label="Navigasi Mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t-2 border-neo pb-[env(safe-area-inset-bottom)]"
      >
        <div
          className={`grid items-center h-16 px-1 ${
            mobileMoreItems.length > 0 || mobileTabs.length === 5 ? 'grid-cols-5' : 'grid-cols-4'
          }`}
        >
          {mobileTabs.map((item) => {
            const isActive = activePage === item.page;
            const hasBadge = typeof item.badgeCount === 'number' && item.badgeCount > 0;

            if (item.isCenterAction) {
              return (
                <div key={item.page} className="flex flex-col items-center justify-center">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => {
                      setMobileMoreOpen(false);
                      navigateTo(item.page);
                    }}
                    aria-label={item.label}
                    className={`w-12 h-9 rounded-lg border-2 border-neo shadow-neo-2 flex items-center justify-center transition-colors duration-150 ${
                      isActive
                        ? 'bg-orange-600 text-white'
                        : 'bg-orange-500 text-white'
                    }`}
                  >
                    {item.icon}
                  </motion.button>
                  <span
                    className={`text-[10px] leading-none mt-1 ${
                      isActive ? 'font-semibold text-orange-600' : 'font-medium text-zinc-700'
                    }`}
                  >
                    {item.shortLabel ?? item.label}
                  </span>
                </div>
              );
            }

            return (
              <button
                key={item.page}
                type="button"
                onClick={() => {
                  setMobileMoreOpen(false);
                  navigateTo(item.page);
                }}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-0.5 h-full transition-colors duration-150 ${
                  isActive ? 'text-orange-600 font-semibold' : 'text-zinc-600 font-medium'
                }`}
              >
                <span className="relative flex items-center justify-center">
                  {item.icon}
                  {hasBadge && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-orange-500 text-white text-[9px] font-mono font-semibold leading-none flex items-center justify-center">
                      {item.badgeCount}
                    </span>
                  )}
                </span>
                <span className="text-[10px] leading-none truncate max-w-[64px]">
                  {item.shortLabel ?? item.label}
                </span>
              </button>
            );
          })}

          {mobileMoreItems.length > 0 && (
            <button
              type="button"
              onClick={() => setMobileMoreOpen((v) => !v)}
              aria-label="Menu lainnya"
              aria-expanded={mobileMoreOpen}
              className={`relative flex flex-col items-center justify-center gap-0.5 h-full transition-colors duration-150 ${
                isMobileMoreActive || mobileMoreOpen
                  ? 'text-orange-600 font-semibold'
                  : 'text-zinc-600 font-medium'
              }`}
            >
              <span className="relative flex items-center justify-center">
                <IconMoreHorizontal size={20} />
                {mobileMoreBadgeCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-orange-500 text-white text-[9px] font-mono font-semibold leading-none flex items-center justify-center">
                    {mobileMoreBadgeCount}
                  </span>
                )}
              </span>
              <span className="text-[10px] leading-none">Lainnya</span>
            </button>
          )}
        </div>
      </nav>
    </div>
  );
};
