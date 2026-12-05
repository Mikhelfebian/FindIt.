import React, { useEffect } from 'react';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { PageTransition } from './components/motion/MotionPrimitives';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { ThemeToggle } from './components/ui/ThemeToggle';
import { ToastBanner } from './components/ui/ToastBanner';
import { AdminAuditLogPage } from './pages/AdminAuditLogPage';
import { AdminCategoryLocationPage } from './pages/AdminCategoryLocationPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminMonitoringPage } from './pages/AdminMonitoringPage';
import { AdminReportsPage } from './pages/AdminReportsPage';
import { AdminSatpamPage } from './pages/AdminSatpamPage';
import { AdminSettingsPage } from './pages/AdminSettingsPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PelaporClaimsPage } from './pages/PelaporClaimsPage';
import { PelaporDashboardPage } from './pages/PelaporDashboardPage';
import { PelaporHistoryPage } from './pages/PelaporHistoryPage';
import { PelaporProfilePage } from './pages/PelaporProfilePage';
import { PelaporReportFormPage } from './pages/PelaporReportFormPage';
import { PublicLandingPage } from './pages/PublicLandingPage';
import { SatpamClaimsPage } from './pages/SatpamClaimsPage';
import { SatpamDashboardPage } from './pages/SatpamDashboardPage';
import { SatpamIncomingPage } from './pages/SatpamIncomingPage';
import { SatpamPickupPage } from './pages/SatpamPickupPage';
import { SatpamProfilePage } from './pages/SatpamProfilePage';
import { SatpamReturnHistoryPage } from './pages/SatpamReturnHistoryPage';
import { SatpamStoredPage } from './pages/SatpamStoredPage';
import { SatpamWalkInPage } from './pages/SatpamWalkInPage';
import { FindItProvider } from './store/FindItContext';
import { useFindIt } from './store/findItStore';
import { LenisProvider } from './store/LenisContext';
import { useLenisScroll } from './store/lenisStore';
import { ThemeProvider } from './store/ThemeContext';

const AppRouter: React.FC = () => {
  const { activePage, currentUser, isBootstrapping } = useFindIt();
  const { scrollTo, refreshScroll } = useLenisScroll();

  useEffect(() => {
    scrollTo(0, { immediate: true });
    const timer = window.setTimeout(() => {
      refreshScroll();
    }, 280);
    return () => window.clearTimeout(timer);
  }, [activePage, scrollTo, refreshScroll]);

  const renderPage = () => {
    if (activePage === 'public') return <PublicLandingPage />;
    if (activePage === 'login') return <LoginPage />;
    if (activePage === 'not-found') return <NotFoundPage />;

    if (!currentUser) return <LoginPage />;

    switch (activePage) {
      case 'pelapor-dashboard':
        return <PelaporDashboardPage />;
      case 'pelapor-lapor':
        return <PelaporReportFormPage />;
      case 'pelapor-riwayat':
        return <PelaporHistoryPage />;
      case 'pelapor-klaim':
        return <PelaporClaimsPage />;
      case 'pelapor-profil':
        return <PelaporProfilePage />;

      case 'satpam-dashboard':
        return <SatpamDashboardPage />;
      case 'satpam-barang-masuk':
        return <SatpamIncomingPage />;
      case 'satpam-walkin':
        return <SatpamWalkInPage />;
      case 'satpam-tersimpan':
        return <SatpamStoredPage />;
      case 'satpam-klaim':
        return <SatpamClaimsPage />;
      case 'satpam-pengambilan':
        return <SatpamPickupPage />;
      case 'satpam-riwayat':
        return <SatpamReturnHistoryPage />;
      case 'satpam-profil':
        return <SatpamProfilePage />;

      case 'admin-dashboard':
        return <AdminDashboardPage />;
      case 'admin-pengguna':
        return <AdminUsersPage />;
      case 'admin-laporan':
        return <AdminReportsPage />;
      case 'admin-monitoring':
        return <AdminMonitoringPage />;
      case 'admin-satpam':
        return <AdminSatpamPage />;
      case 'admin-kategori-lokasi':
        return <AdminCategoryLocationPage />;
      case 'admin-log':
        return <AdminAuditLogPage />;
      case 'admin-pengaturan':
        return <AdminSettingsPage />;

      default:
        return <NotFoundPage />;
    }
  };

  const resolvedKey =
    activePage === 'public' || activePage === 'login' || activePage === 'not-found'
      ? activePage
      : currentUser
        ? activePage
        : 'login';

  const hasMobileBottomNav = resolvedKey !== 'login' && resolvedKey !== 'not-found';

  if (isBootstrapping) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center px-6">
        <div className="neo-card px-8 py-10 text-center space-y-4">
          <p className="font-display text-3xl font-extrabold tracking-tight text-zinc-900">
            FindIT<span className="text-indigo-600">.</span>
          </p>
          <div className="flex items-center justify-center gap-2 text-sm font-medium text-zinc-600">
            <span className="h-4 w-4 rounded-full border-2 border-zinc-300 border-t-indigo-600 animate-spin" />
            Memuat data sistem...
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <AnimatePresence mode="wait">
        <PageTransition key={resolvedKey}>{renderPage()}</PageTransition>
      </AnimatePresence>
      <ThemeToggle floating hasBottomNav={hasMobileBottomNav} />
      <ToastBanner />
    </>
  );
};

export function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <MotionConfig reducedMotion="user">
          <LenisProvider>
            <FindItProvider>
              <AppRouter />
            </FindItProvider>
          </LenisProvider>
        </MotionConfig>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
