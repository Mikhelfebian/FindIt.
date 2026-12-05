import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_SYSTEM_SETTINGS,
  EMPTY_AUDIT_LOGS,
  EMPTY_CATEGORIES,
  EMPTY_CLAIMS,
  EMPTY_LOCATIONS,
  EMPTY_REPORTS,
  EMPTY_USERS,
} from '../data/defaults';
import { adminService } from '../services/adminService';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  getMatchedFoundReports,
  type CreateReportPayload,
  type CreateWalkInPayload,
} from '../services/reportService';
import {
  changeUserStatusRecord,
  completePickupRecord,
  confirmHandoverRecord,
  createManagedAccountRecord,
  createReportRecord,
  createWalkInRecord,
  deactivateReportRecord,
  decideClaimRecord,
  fetchClaimMatches,
  fetchPublicData,
  fetchSessionUser,
  fetchWorkspace,
  recordAudit,
  rejectPickupRecord,
  requestIncomingInfoRecord,
  saveSatpamRecord,
  signInUser,
  signOutUser,
  submitAdditionalClaimInfoRecord,
  submitClaimRecord,
  toggleCategoryStatusRecord,
  toggleLocationStatusRecord,
  updateIncomingInfoRecord,
  updateOwnProfileRecord,
  updateSettingsRecord,
  upsertCategoryRecord,
  upsertLocationRecord,
  type WorkspaceData,
} from '../services/supabaseRepository';
import type {
  AccountStatus,
  ActivePage,
  AuditLogEntry,
  CategoryMaster,
  ClaimRecord,
  LocationMaster,
  PublicReportSummary,
  ReportItem,
  SystemSettings,
  UserAccount,
} from '../types/findit';
import { getHomePageForRole, isPageAllowedForUser, pageToPath, pathToPage } from '../utils/routing';
import { FindItContext, type FindItContextValue, type ToastState } from './findItStore';

function resolveInitialPage(user: UserAccount | null): ActivePage {
  const fromUrl = pathToPage(window.location.pathname);

  if (fromUrl === 'not-found') return 'not-found';
  if (fromUrl === 'public') return 'public';
  if (fromUrl === 'login') {
    return user ? getHomePageForRole(user.role) : 'login';
  }
  if (!user) return 'login';
  if (!isPageAllowedForUser(fromUrl, user.role)) {
    return getHomePageForRole(user.role);
  }
  return fromUrl;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

const FindItProviderCore: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [users, setUsers] = useState<UserAccount[]>(EMPTY_USERS);
  const [reports, setReports] = useState<ReportItem[]>(EMPTY_REPORTS);
  const [publicReports, setPublicReports] = useState<PublicReportSummary[]>([]);
  const [claims, setClaims] = useState<ClaimRecord[]>(EMPTY_CLAIMS);
  const [categories, setCategories] = useState<CategoryMaster[]>(EMPTY_CATEGORIES);
  const [locations, setLocations] = useState<LocationMaster[]>(EMPTY_LOCATIONS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(EMPTY_AUDIT_LOGS);
  const [settings, setSettings] = useState<SystemSettings>(DEFAULT_SYSTEM_SETTINGS);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [activePage, setActivePage] = useState<ActivePage>(() =>
    resolveInitialPage(null)
  );
  const [previousPage, setPreviousPage] = useState<ActivePage | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [matchesByReportId, setMatchesByReportId] = useState<Record<string, ReportItem[]>>(
    {}
  );

  const matchesRef = useRef<Record<string, ReportItem[]>>({});
  const reportsRef = useRef<ReportItem[]>([]);
  const currentUserRef = useRef<UserAccount | null>(null);

  useEffect(() => {
    reportsRef.current = reports;
  }, [reports]);

  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  const showToast = useCallback((message: string, variant: ToastState['variant'] = 'success') => {
    setToast({ message, variant });
  }, []);

  const clearToast = useCallback(() => setToast(null), []);

  const setMatchCache = useCallback((next: Record<string, ReportItem[]>) => {
    matchesRef.current = next;
    setMatchesByReportId(next);
  }, []);

  const applyWorkspace = useCallback((workspace: WorkspaceData) => {
    setUsers(workspace.users);
    setReports(workspace.reports);
    setClaims(workspace.claims);
    setCategories(workspace.categories);
    setLocations(workspace.locations);
    setAuditLogs(workspace.auditLogs);
    setSettings(workspace.settings);
    setCurrentUser(workspace.user);
  }, []);

  const clearWorkspace = useCallback(() => {
    setUsers(EMPTY_USERS);
    setReports(EMPTY_REPORTS);
    setClaims(EMPTY_CLAIMS);
    setCategories(EMPTY_CATEGORIES);
    setLocations(EMPTY_LOCATIONS);
    setAuditLogs(EMPTY_AUDIT_LOGS);
    setSettings(DEFAULT_SYSTEM_SETTINGS);
    setCurrentUser(null);
    setMatchCache({});
  }, [setMatchCache]);

  const refreshPublicData = useCallback(
    async (applySettings: boolean) => {
      try {
        const data = await fetchPublicData();
        setPublicReports(data.items);
        if (applySettings) setSettings(data.settings);
      } catch {
        // Public data can fail independently without blocking the session.
      }
    },
    []
  );

  const reloadWorkspace = useCallback(
    async (user: UserAccount) => {
      const workspace = await fetchWorkspace(user);
      applyWorkspace(workspace);
      try {
        const matches = await fetchClaimMatches(workspace.reports, workspace.user);
        setMatchCache(matches.matchesByReportId);
      } catch {
        setMatchCache({});
      }
      void refreshPublicData(false);
      return workspace;
    },
    [applyWorkspace, refreshPublicData, setMatchCache]
  );

  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      try {
        await refreshPublicData(true);
        const sessionUser = await fetchSessionUser();

        if (cancelled) return;

        if (sessionUser) {
          const workspace = await fetchWorkspace(sessionUser);
          if (cancelled) return;
          applyWorkspace(workspace);
          try {
            const matches = await fetchClaimMatches(workspace.reports, workspace.user);
            if (!cancelled) setMatchCache(matches.matchesByReportId);
          } catch {
            if (!cancelled) setMatchCache({});
          }
          setActivePage(resolveInitialPage(workspace.user));
        } else {
          setActivePage(resolveInitialPage(null));
        }
      } catch (error) {
        if (cancelled) return;
        setActivePage(resolveInitialPage(null));
        showToast(
          getErrorMessage(error, 'Gagal memuat data dari server. Periksa koneksi Anda.'),
          'danger'
        );
      } finally {
        if (!cancelled) setIsBootstrapping(false);
      }
    };

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [applyWorkspace, refreshPublicData, setMatchCache, showToast]);

  const syncUrl = useCallback((page: ActivePage, replace = false) => {
    if (page === 'not-found') return;
    const nextPath = pageToPath(page);
    if (window.location.pathname !== nextPath) {
      if (replace) {
        window.history.replaceState({ page }, '', nextPath);
      } else {
        window.history.pushState({ page }, '', nextPath);
      }
    }
  }, []);

  useEffect(() => {
    const expectedPath =
      activePage === 'not-found' ? window.location.pathname : pageToPath(activePage);
    if (activePage !== 'not-found' && window.location.pathname !== expectedPath) {
      window.history.replaceState({ page: activePage }, '', expectedPath);
    }
  }, [activePage]);

  useEffect(() => {
    const onPopState = () => {
      const requested = pathToPage(window.location.pathname);
      if (requested === 'not-found') {
        setActivePage('not-found');
        return;
      }
      if (!currentUser) {
        setActivePage(requested === 'public' ? 'public' : 'login');
        return;
      }
      if (!isPageAllowedForUser(requested, currentUser.role)) {
        setActivePage(getHomePageForRole(currentUser.role));
        return;
      }
      setActivePage(requested);
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [currentUser]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const navigateTo = useCallback(
    (page: ActivePage) => {
      const role = currentUser?.role ?? null;
      const target =
        page === 'not-found' || isPageAllowedForUser(page, role)
          ? page
          : role
            ? getHomePageForRole(role)
            : 'login';

      setActivePage((prev) => {
        if (prev !== target) setPreviousPage(prev);
        return target;
      });
      syncUrl(target);
    },
    [currentUser, syncUrl]
  );

  const goBack = useCallback(
    (fallback: ActivePage) => {
      const candidate = previousPage && previousPage !== activePage ? previousPage : fallback;
      const role = currentUser?.role ?? null;
      const target = isPageAllowedForUser(candidate, role) ? candidate : fallback;
      setPreviousPage(null);
      setActivePage(target);
      syncUrl(target);
    },
    [previousPage, activePage, currentUser, syncUrl]
  );

  const login = async (
    username: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!isSupabaseConfigured) {
      const error = 'Koneksi Supabase belum dikonfigurasi. Hubungi Admin FindIT.';
      showToast(error, 'danger');
      return { ok: false, error };
    }

    try {
      const user = await signInUser(username, password);
      const workspace = await fetchWorkspace(user);
      applyWorkspace(workspace);
      try {
        const matches = await fetchClaimMatches(workspace.reports, workspace.user);
        setMatchCache(matches.matchesByReportId);
      } catch {
        setMatchCache({});
      }
      void refreshPublicData(false);
      setPreviousPage(null);
      const home = getHomePageForRole(user.role);
      setActivePage(home);
      syncUrl(home);
      showToast(`Selamat datang, ${user.fullName}!`);
      return { ok: true };
    } catch (error) {
      const message = getErrorMessage(error, 'Username atau password salah.');
      showToast(message, 'danger');
      return { ok: false, error: message };
    }
  };

  const logout = async () => {
    try {
      await signOutUser();
    } catch {
      // Local session is cleared regardless of network state.
    }
    clearWorkspace();
    setPreviousPage(null);
    setActivePage('public');
    syncUrl('public');
    await refreshPublicData(true);
    showToast('Anda telah keluar dari sistem.');
  };

  const getMatchedFoundItems = useCallback(
    (lostReport: ReportItem): ReportItem[] => {
      const cached = matchesByReportId[lostReport.id] ?? matchesRef.current[lostReport.id];
      if (cached) return cached;
      if (currentUserRef.current && currentUserRef.current.role !== 'pelapor') {
        return getMatchedFoundReports(lostReport, reportsRef.current);
      }
      return [];
    },
    [matchesByReportId]
  );

  const reloadAfterMutation = async (user: UserAccount, successMessage: string) => {
    showToast(successMessage);
    try {
      await reloadWorkspace(user);
    } catch (error) {
      showToast(
        getErrorMessage(error, 'Perubahan tersimpan, tetapi data gagal dimuat ulang.'),
        'warning'
      );
    }
  };

  const createReport = async (input: CreateReportPayload): Promise<ReportItem> => {
    const user = currentUserRef.current;
    if (!user) throw new Error('Harus login');

    try {
      const { report, matches } = await createReportRecord(input, user);
      if (report.kind === 'Barang Hilang') {
        setMatchCache({ ...matchesRef.current, [report.id]: matches });
      }
      showToast(
        input.kind === 'Barang Ditemukan'
          ? 'Laporan temuan terkirim! Silakan serahkan fisik barang ke Pos Satpam Dalam.'
          : 'Laporan kehilangan berhasil dikirim.'
      );
      try {
        await reloadWorkspace(user);
      } catch {
        showToast('Laporan tersimpan, tetapi daftar laporan gagal dimuat ulang.', 'warning');
      }
      return report;
    } catch (error) {
      const message = getErrorMessage(error, 'Gagal menyimpan laporan.');
      showToast(message, 'danger');
      throw new Error(message);
    }
  };

  const submitClaim = async (payload: {
    foundItemId: string;
    lostReportId?: string;
    initialProof: string;
    proofPhotoUrl?: string;
  }): Promise<ClaimRecord> => {
    const user = currentUserRef.current;
    if (!user) throw new Error('Harus login');

    const allMatchedItems = Object.values(matchesRef.current).flat();
    const foundItem =
      reportsRef.current.find((item) => item.id === payload.foundItemId) ??
      allMatchedItems.find((item) => item.id === payload.foundItemId);

    if (!foundItem) {
      showToast('Barang tidak ditemukan.', 'warning');
      throw new Error('Barang tidak ditemukan');
    }
    if (
      foundItem.kind !== 'Barang Ditemukan' ||
      (foundItem.status !== 'Diterima Satpam' && foundItem.status !== 'Dalam Proses Klaim')
    ) {
      showToast(
        'Barang ini sudah dalam proses pengambilan, telah dikembalikan, atau belum diterima Pos Satpam.',
        'warning'
      );
      throw new Error('Barang tidak dapat diklaim');
    }

    const lostReport = payload.lostReportId
      ? reportsRef.current.find((item) => item.id === payload.lostReportId)
      : undefined;

    try {
      const newClaim = await submitClaimRecord({
        foundItem,
        lostReportDbId: lostReport?.dbId,
        initialProof: payload.initialProof,
        proofPhotoUrl: payload.proofPhotoUrl,
        user,
      });
      showToast(`Pengajuan klaim #${newClaim.id} berhasil dikirim ke Pos Satpam.`);
      try {
        await reloadWorkspace(user);
      } catch {
        showToast('Klaim tersimpan, tetapi data gagal dimuat ulang.', 'warning');
      }
      return newClaim;
    } catch (error) {
      const message = getErrorMessage(error, 'Gagal mengirim klaim.');
      showToast(message, 'danger');
      throw new Error(message);
    }
  };

  const submitAdditionalClaimInfo = async (payload: {
    claimId: string;
    additionalInfo: string;
    additionalPhotoUrl?: string;
  }): Promise<void> => {
    const user = currentUserRef.current;
    if (!user) return;
    const targetClaim = claims.find(
      (claim) =>
        claim.id === payload.claimId &&
        claim.claimantId === user.id &&
        claim.status === 'Memerlukan Informasi Tambahan'
    );
    if (!targetClaim?.dbId) {
      showToast('Klaim tidak ditemukan atau sudah diproses.', 'warning');
      return;
    }

    try {
      await submitAdditionalClaimInfoRecord({
        claimDbId: targetClaim.dbId,
        additionalInfo: payload.additionalInfo,
        additionalPhotoUrl: payload.additionalPhotoUrl,
        user,
      });
      await reloadAfterMutation(
        user,
        'Informasi tambahan berhasil dikirim ke petugas Satpam.'
      );
    } catch (error) {
      showToast(getErrorMessage(error, 'Gagal mengirim informasi tambahan.'), 'danger');
    }
  };

  const updateOwnProfile = async (payload: {
    fullName: string;
    whatsapp: string;
    currentPassword?: string;
    newPassword?: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    const user = currentUserRef.current;
    if (!user) return { ok: false, error: 'Sesi pengguna tidak ditemukan.' };

    try {
      await updateOwnProfileRecord({ ...payload, user });
      await reloadWorkspace(user);
      showToast('Perubahan profil berhasil disimpan.');
      return { ok: true };
    } catch (error) {
      const message = getErrorMessage(error, 'Gagal memperbarui profil.');
      showToast(message, 'warning');
      return { ok: false, error: message };
    }
  };

  const confirmPhysicalHandover = async (payload: {
    reportId: string;
    lockerCode: string;
    verifiedTraitsNote?: string;
  }): Promise<string> => {
    const user = currentUserRef.current;
    if (!user || user.role !== 'satpam') return '';
    const cleanLocker = payload.lockerCode.trim();
    if (!cleanLocker) {
      showToast('Lokasi loker penyimpanan wajib diisi.', 'warning');
      return '';
    }

    const target = reports.find((report) => report.id === payload.reportId);
    if (
      !target?.dbId ||
      !target.isActive ||
      target.kind !== 'Barang Ditemukan' ||
      target.status !== 'Menunggu Penyerahan Fisik'
    ) {
      showToast('Laporan temuan tidak valid atau sudah diproses.', 'warning');
      return '';
    }

    try {
      const itemCode = await confirmHandoverRecord({
        reportDbId: target.dbId,
        lockerCode: cleanLocker,
        verifiedTraitsNote: payload.verifiedTraitsNote,
      });
      await reloadAfterMutation(
        user,
        `Barang resmi diterima dengan kode ${itemCode} dan tayang di Dashboard Publik.`
      );
      return itemCode;
    } catch (error) {
      showToast(getErrorMessage(error, 'Gagal mengonfirmasi penerimaan barang.'), 'danger');
      return '';
    }
  };

  const requestIncomingInfoUpdate = async (payload: {
    reportId: string;
    note: string;
  }): Promise<void> => {
    const user = currentUserRef.current;
    if (!user || user.role !== 'satpam') return;
    const cleanNote = payload.note.trim();
    if (!cleanNote) {
      showToast('Catatan perbaikan wajib diisi.', 'warning');
      return;
    }

    const target = reports.find((report) => report.id === payload.reportId);
    if (!target?.dbId) {
      showToast('Laporan temuan tidak valid.', 'warning');
      return;
    }

    try {
      await requestIncomingInfoRecord({ reportDbId: target.dbId, note: cleanNote });
      await reloadAfterMutation(
        user,
        `Penerimaan belum dikonfirmasi. Permintaan perbaikan dikirim ke ${target.reporterName}.`
      );
    } catch (error) {
      showToast(getErrorMessage(error, 'Gagal meminta perbaikan informasi.'), 'danger');
    }
  };

  const updateIncomingReportInfo = async (payload: {
    reportId: string;
    specificLocation: string;
    specialTraits: string;
    photoUrl?: string;
  }): Promise<void> => {
    const user = currentUserRef.current;
    if (!user) return;
    const cleanLocation = payload.specificLocation.trim();
    const cleanTraits = payload.specialTraits.trim();
    if (!cleanLocation || !cleanTraits) {
      showToast('Lokasi spesifik dan ciri khusus wajib diisi.', 'warning');
      return;
    }

    const target = reports.find((report) => report.id === payload.reportId);
    if (
      !target?.dbId ||
      target.reporterId !== user.id ||
      target.kind !== 'Barang Ditemukan' ||
      target.status !== 'Menunggu Penyerahan Fisik'
    ) {
      showToast('Laporan temuan tidak valid atau sudah diproses.', 'warning');
      return;
    }
    if (!payload.photoUrl && !target.photoPath) {
      showToast('Foto barang wajib diunggah.', 'warning');
      return;
    }

    try {
      await updateIncomingInfoRecord({
        reportDbId: target.dbId,
        specificLocation: cleanLocation,
        specialTraits: cleanTraits,
        photoUrl: payload.photoUrl,
        userId: user.id,
      });
      await reloadAfterMutation(
        user,
        'Informasi laporan berhasil diperbarui dan siap dicek ulang oleh Satpam.'
      );
    } catch (error) {
      showToast(getErrorMessage(error, 'Gagal memperbarui informasi laporan.'), 'danger');
    }
  };

  const createWalkInItem = async (input: CreateWalkInPayload): Promise<ReportItem> => {
    const user = currentUserRef.current;
    if (!user || user.role !== 'satpam') {
      throw new Error('Akses ditolak: hanya petugas Satpam.');
    }

    try {
      const newItem = await createWalkInRecord(input, user);
      showToast(
        `Temuan Walk-in berhasil dicatat (${newItem.itemCode ?? newItem.id}) dan tayang di Dashboard Publik.`
      );
      try {
        await reloadWorkspace(user);
      } catch {
        showToast('Barang tersimpan, tetapi data gagal dimuat ulang.', 'warning');
      }
      return newItem;
    } catch (error) {
      const message = getErrorMessage(error, 'Gagal menyimpan barang walk-in.');
      showToast(message, 'danger');
      throw new Error(message);
    }
  };

  const decideClaimOnline = async (payload: {
    claimId: string;
    decision: 'approve' | 'request_info' | 'reject';
    noteOrReason: string;
  }): Promise<void> => {
    const user = currentUserRef.current;
    if (!user || user.role !== 'satpam') return;
    const targetClaim = claims.find((claim) => claim.id === payload.claimId);
    if (!targetClaim?.dbId) {
      showToast('Klaim tidak ditemukan atau sudah diproses.', 'warning');
      return;
    }

    try {
      await decideClaimRecord({
        claimDbId: targetClaim.dbId,
        decision: payload.decision,
        noteOrReason: payload.noteOrReason,
      });

      if (payload.decision === 'approve') {
        await reloadAfterMutation(
          user,
          `Klaim #${targetClaim.id} disetujui dan dipindahkan ke Menunggu Pengambilan.`
        );
      } else if (payload.decision === 'request_info') {
        await reloadAfterMutation(
          user,
          `Permintaan info tambahan terkirim ke ${targetClaim.claimantName}.`
        );
      } else {
        await reloadAfterMutation(
          user,
          `Klaim #${targetClaim.id} ditolak dan dicatat ke Log Aktivitas.`
        );
      }
    } catch (error) {
      showToast(getErrorMessage(error, 'Gagal memproses keputusan klaim.'), 'danger');
    }
  };

  const completePhysicalPickup = async (payload: {
    claimId: string;
    identityType: 'KTM' | 'ID Staf' | 'KTP';
    identityNumber: string;
    recipientName: string;
  }): Promise<void> => {
    const user = currentUserRef.current;
    if (!user || user.role !== 'satpam') return;
    const claim = claims.find((item) => item.id === payload.claimId);
    if (!claim?.dbId) {
      showToast('Klaim tidak ditemukan atau sudah diproses.', 'warning');
      return;
    }

    try {
      await completePickupRecord({
        claimDbId: claim.dbId,
        identityType: payload.identityType,
        identityNumber: payload.identityNumber,
        recipientName: payload.recipientName,
      });
      await reloadAfterMutation(
        user,
        `Serah terima ${claim.itemCode} selesai dan masuk Riwayat Pengembalian.`
      );
    } catch (error) {
      showToast(getErrorMessage(error, 'Gagal menyelesaikan serah terima.'), 'danger');
    }
  };

  const rejectPhysicalPickup = async (payload: {
    claimId: string;
    reason: string;
  }): Promise<void> => {
    const user = currentUserRef.current;
    if (!user || user.role !== 'satpam') return;
    const claim = claims.find((item) => item.id === payload.claimId);
    if (!claim?.dbId) {
      showToast('Klaim tidak ditemukan atau sudah diproses.', 'warning');
      return;
    }

    try {
      await rejectPickupRecord({
        claimDbId: claim.dbId,
        reason: payload.reason,
      });
      await reloadAfterMutation(
        user,
        `Penyerahan ${claim.itemCode} ditolak. Barang tetap aman tersimpan di Pos Satpam.`
      );
    } catch (error) {
      showToast(getErrorMessage(error, 'Gagal menolak serah terima.'), 'danger');
    }
  };

  const changeUserStatus = async (
    userId: string,
    newStatus: AccountStatus,
    reason: string
  ): Promise<void> => {
    const user = currentUserRef.current;
    if (!user || user.role !== 'admin') return;
    const cleanReason = reason.trim();
    if (!cleanReason) {
      showToast('Alasan perubahan status wajib diisi.', 'warning');
      return;
    }
    const target = users.find((item) => item.id === userId);
    if (!target) return;

    try {
      await changeUserStatusRecord({ userId, status: newStatus, reason: cleanReason });
      await reloadAfterMutation(
        user,
        `Status akun ${target.fullName} diubah menjadi ${newStatus}.`
      );
    } catch (error) {
      showToast(getErrorMessage(error, 'Gagal mengubah status akun.'), 'danger');
    }
  };

  const createManagedAccount = async (payload: {
    fullName: string;
    username: string;
    password: string;
    whatsapp: string;
    role: 'pelapor' | 'admin';
  }): Promise<boolean> => {
    const user = currentUserRef.current;
    if (!user || user.role !== 'admin') return false;
    const cleanName = payload.fullName.trim();
    const cleanUsername = payload.username.trim();
    const cleanWhatsapp = payload.whatsapp.trim();

    if (cleanName.length < 2 || cleanName.length > 120) {
      showToast('Nama lengkap harus berisi 2-120 karakter.', 'warning');
      return false;
    }
    if (!/^[a-zA-Z0-9._-]{3,60}$/.test(cleanUsername)) {
      showToast('Username harus 3-60 karakter dan hanya berisi huruf, angka, titik, _ atau -.', 'warning');
      return false;
    }
    if (payload.password.length < 8 || payload.password.length > 128) {
      showToast('Password harus berisi 8-128 karakter.', 'warning');
      return false;
    }
    if (cleanWhatsapp.length < 8 || cleanWhatsapp.length > 30) {
      showToast('Nomor WhatsApp harus berisi 8-30 karakter.', 'warning');
      return false;
    }
    if (
      users.some((item) => item.username.toLowerCase() === cleanUsername.toLowerCase())
    ) {
      showToast(`Username "${cleanUsername}" sudah digunakan oleh akun lain.`, 'warning');
      return false;
    }

    try {
      await createManagedAccountRecord({
        ...payload,
        fullName: cleanName,
        username: cleanUsername,
        whatsapp: cleanWhatsapp,
      });
      await reloadAfterMutation(
        user,
        `Akun ${payload.role === 'admin' ? 'Admin' : 'Pelapor'} ${cleanName} berhasil ditambahkan.`
      );
      return true;
    } catch (error) {
      showToast(getErrorMessage(error, 'Gagal membuat akun.'), 'danger');
      return false;
    }
  };

  const deactivateReport = async (reportId: string, reason: string): Promise<void> => {
    const user = currentUserRef.current;
    if (!user || user.role !== 'admin') return;
    const cleanReason = reason.trim();
    if (!cleanReason) {
      showToast('Alasan penonaktifan wajib diisi.', 'warning');
      return;
    }
    const target = reports.find((report) => report.id === reportId);
    if (!target?.dbId) return;

    try {
      await deactivateReportRecord({ reportDbId: target.dbId, reason: cleanReason });
      await reloadAfterMutation(
        user,
        `Laporan #${target.id} dinonaktifkan dan dicatat ke Log Aktivitas.`
      );
    } catch (error) {
      showToast(getErrorMessage(error, 'Gagal menonaktifkan laporan.'), 'danger');
    }
  };

  const upsertSatpamAccount = async (payload: {
    id?: string;
    fullName: string;
    username: string;
    password?: string;
    accessLevel: string;
    status: AccountStatus;
  }): Promise<void> => {
    const user = currentUserRef.current;
    if (!user || user.role !== 'admin') return;
    const cleanName = payload.fullName.trim();
    const cleanUsername = payload.username.trim();
    if (!cleanName || !cleanUsername) {
      showToast('Nama lengkap dan username wajib diisi.', 'warning');
      return;
    }
    const duplicateUsername = users.some(
      (item) =>
        item.id !== payload.id && item.username.toLowerCase() === cleanUsername.toLowerCase()
    );
    if (duplicateUsername) {
      showToast(`Username "${cleanUsername}" sudah digunakan oleh akun lain.`, 'warning');
      return;
    }

    try {
      await saveSatpamRecord({ ...payload, fullName: cleanName, username: cleanUsername });
      await reloadAfterMutation(
        user,
        payload.id
          ? `Data petugas ${cleanName} berhasil diperbarui.`
          : `Akun Satpam ${cleanName} berhasil ditambahkan.`
      );
    } catch (error) {
      showToast(getErrorMessage(error, 'Gagal menyimpan akun Satpam.'), 'danger');
    }
  };

  const deactivateSatpamAccount = async (userId: string, reason: string): Promise<void> => {
    const user = currentUserRef.current;
    if (!user || user.role !== 'admin') return;
    const cleanReason = reason.trim();
    if (!cleanReason) {
      showToast('Alasan penonaktifan wajib diisi.', 'warning');
      return;
    }
    const target = users.find((item) => item.id === userId && item.role === 'satpam');
    if (!target) return;

    try {
      await changeUserStatusRecord({ userId, status: 'Nonaktif', reason: cleanReason });
      await reloadAfterMutation(user, `Akun Satpam ${target.fullName} dinonaktifkan.`);
    } catch (error) {
      showToast(getErrorMessage(error, 'Gagal menonaktifkan akun Satpam.'), 'danger');
    }
  };

  const upsertCategory = async (payload: {
    id?: string;
    name: string;
    description: string;
    status: AccountStatus;
  }): Promise<void> => {
    const user = currentUserRef.current;
    if (!user || user.role !== 'admin') return;
    const cleanName = payload.name.trim();
    if (!cleanName) {
      showToast('Nama kategori wajib diisi.', 'warning');
      return;
    }

    try {
      await upsertCategoryRecord({ ...payload, name: cleanName });
      await recordAudit({
        actor: user,
        actorRole: 'Admin',
        action: `${payload.id ? 'Ubah' : 'Tambah'} Kategori ${cleanName}`,
        reasonOrNote: `${payload.id ? 'Perubahan' : 'Penambahan'} master kategori barang.`,
      });
      await reloadAfterMutation(
        user,
        payload.id
          ? 'Kategori barang berhasil diperbarui.'
          : 'Kategori barang baru berhasil ditambahkan.'
      );
    } catch (error) {
      showToast(getErrorMessage(error, 'Gagal menyimpan kategori.'), 'danger');
    }
  };

  const toggleCategoryStatus = async (id: string): Promise<void> => {
    const user = currentUserRef.current;
    if (!user || user.role !== 'admin') return;
    const category = categories.find((item) => item.id === id);
    if (!category) return;
    const nextStatus: AccountStatus = category.status === 'Aktif' ? 'Nonaktif' : 'Aktif';

    try {
      await toggleCategoryStatusRecord(id, nextStatus);
      await recordAudit({
        actor: user,
        actorRole: 'Admin',
        action: `${nextStatus === 'Aktif' ? 'Aktifkan' : 'Nonaktifkan'} Kategori ${category.name}`,
        reasonOrNote: 'Perubahan status master kategori.',
      });
      await reloadAfterMutation(user, `Kategori ${category.name} diubah menjadi ${nextStatus}.`);
    } catch (error) {
      showToast(getErrorMessage(error, 'Gagal mengubah status kategori.'), 'danger');
    }
  };

  const upsertLocation = async (payload: {
    id?: string;
    area: string;
    specificName: string;
    status: AccountStatus;
  }): Promise<void> => {
    const user = currentUserRef.current;
    if (!user || user.role !== 'admin') return;
    const cleanName = payload.specificName.trim();
    if (!cleanName) {
      showToast('Nama lokasi spesifik wajib diisi.', 'warning');
      return;
    }

    try {
      await upsertLocationRecord({ ...payload, specificName: cleanName });
      await recordAudit({
        actor: user,
        actorRole: 'Admin',
        action: `${payload.id ? 'Ubah' : 'Tambah'} Master Lokasi`,
        reasonOrNote: `${payload.area.trim()} - ${cleanName}`,
      });
      await reloadAfterMutation(
        user,
        payload.id
          ? 'Master lokasi berhasil diperbarui.'
          : 'Master lokasi spesifik berhasil ditambahkan.'
      );
    } catch (error) {
      showToast(getErrorMessage(error, 'Gagal menyimpan master lokasi.'), 'danger');
    }
  };

  const toggleLocationStatus = async (id: string): Promise<void> => {
    const user = currentUserRef.current;
    if (!user || user.role !== 'admin') return;
    const location = locations.find((item) => item.id === id);
    if (!location) return;
    const nextStatus: AccountStatus = location.status === 'Aktif' ? 'Nonaktif' : 'Aktif';

    try {
      await toggleLocationStatusRecord(id, nextStatus);
      await recordAudit({
        actor: user,
        actorRole: 'Admin',
        action: `${nextStatus === 'Aktif' ? 'Aktifkan' : 'Nonaktifkan'} Lokasi`,
        reasonOrNote: location.specificName,
      });
      await reloadAfterMutation(
        user,
        `Lokasi ${location.specificName} diubah menjadi ${nextStatus}.`
      );
    } catch (error) {
      showToast(getErrorMessage(error, 'Gagal mengubah status lokasi.'), 'danger');
    }
  };

  const updateSettings = async (next: SystemSettings): Promise<void> => {
    const user = currentUserRef.current;
    if (!user || user.role !== 'admin') return;

    try {
      const sanitized = adminService.sanitizeSettings(next);
      await updateSettingsRecord(sanitized, user);
      await reloadAfterMutation(user, 'Pengaturan sistem berhasil disimpan.');
    } catch (error) {
      showToast(getErrorMessage(error, 'Gagal menyimpan pengaturan sistem.'), 'danger');
    }
  };

  const resetDefaultSettings = async (): Promise<void> => {
    const user = currentUserRef.current;
    if (!user || user.role !== 'admin') return;

    try {
      await updateSettingsRecord(DEFAULT_SYSTEM_SETTINGS, user);
      await recordAudit({
        actor: user,
        actorRole: 'Admin',
        action: 'Reset Pengaturan Sistem',
        reasonOrNote: 'Mengembalikan pengaturan ke nilai default.',
      });
      await reloadAfterMutation(user, 'Pengaturan dikembalikan ke nilai default.');
    } catch (error) {
      showToast(getErrorMessage(error, 'Gagal mereset pengaturan sistem.'), 'danger');
    }
  };

  const value: FindItContextValue = {
    activePage,
    previousPage,
    isBootstrapping,
    navigateTo,
    goBack,
    currentUser,
    login,
    logout,
    users,
    reports,
    publicReports,
    claims,
    categories,
    locations,
    auditLogs,
    settings,
    toast,
    showToast,
    clearToast,
    getMatchedFoundItems,
    createReport,
    submitClaim,
    submitAdditionalClaimInfo,
    updateOwnProfile,
    confirmPhysicalHandover,
    requestIncomingInfoUpdate,
    updateIncomingReportInfo,
    createWalkInItem,
    decideClaimOnline,
    completePhysicalPickup,
    rejectPhysicalPickup,
    changeUserStatus,
    createManagedAccount,
    deactivateReport,
    upsertSatpamAccount,
    deactivateSatpamAccount,
    upsertCategory,
    toggleCategoryStatus,
    upsertLocation,
    toggleLocationStatus,
    updateSettings,
    resetDefaultSettings,
  };
  return <FindItContext.Provider value={value}>{children}</FindItContext.Provider>;
};

export const FindItProvider = FindItProviderCore;
