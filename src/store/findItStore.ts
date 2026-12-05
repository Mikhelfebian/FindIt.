import { createContext, useContext } from 'react';
import type { SessionUser } from '../services/authService';
import type { CreateReportPayload, CreateWalkInPayload } from '../services/reportService';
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

export interface ToastState {
  message: string;
  variant: 'success' | 'warning' | 'danger';
}

export interface FindItContextValue {
  activePage: ActivePage;
  previousPage: ActivePage | null;
  isBootstrapping: boolean;
  navigateTo: (page: ActivePage) => void;
  goBack: (fallback: ActivePage) => void;
  currentUser: SessionUser | null;
  login: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  users: UserAccount[];
  reports: ReportItem[];
  publicReports: PublicReportSummary[];
  claims: ClaimRecord[];
  categories: CategoryMaster[];
  locations: LocationMaster[];
  auditLogs: AuditLogEntry[];
  settings: SystemSettings;
  toast: ToastState | null;
  showToast: (message: string, variant?: ToastState['variant']) => void;
  clearToast: () => void;
  getMatchedFoundItems: (lostReport: ReportItem) => ReportItem[];
  createReport: (input: CreateReportPayload) => Promise<ReportItem>;
  submitClaim: (payload: {
    foundItemId: string;
    lostReportId?: string;
    initialProof: string;
    proofPhotoUrl?: string;
  }) => Promise<ClaimRecord>;
  submitAdditionalClaimInfo: (payload: {
    claimId: string;
    additionalInfo: string;
    additionalPhotoUrl?: string;
  }) => Promise<void>;
  updateOwnProfile: (payload: {
    fullName: string;
    whatsapp: string;
    currentPassword?: string;
    newPassword?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  confirmPhysicalHandover: (payload: {
    reportId: string;
    lockerCode: string;
    verifiedTraitsNote?: string;
  }) => Promise<string>;
  requestIncomingInfoUpdate: (payload: { reportId: string; note: string }) => Promise<void>;
  updateIncomingReportInfo: (payload: {
    reportId: string;
    specificLocation: string;
    specialTraits: string;
    photoUrl?: string;
  }) => Promise<void>;
  createWalkInItem: (input: CreateWalkInPayload) => Promise<ReportItem>;
  decideClaimOnline: (payload: {
    claimId: string;
    decision: 'approve' | 'request_info' | 'reject';
    noteOrReason: string;
  }) => Promise<void>;
  completePhysicalPickup: (payload: {
    claimId: string;
    identityType: 'KTM' | 'ID Staf' | 'KTP';
    identityNumber: string;
    recipientName: string;
  }) => Promise<void>;
  rejectPhysicalPickup: (payload: { claimId: string; reason: string }) => Promise<void>;
  changeUserStatus: (
    userId: string,
    newStatus: AccountStatus,
    reason: string
  ) => Promise<void>;
  createManagedAccount: (payload: {
    fullName: string;
    username: string;
    password: string;
    whatsapp: string;
    role: 'pelapor' | 'admin';
  }) => Promise<boolean>;
  deactivateReport: (reportId: string, reason: string) => Promise<void>;
  upsertSatpamAccount: (payload: {
    id?: string;
    fullName: string;
    username: string;
    password?: string;
    accessLevel: string;
    status: AccountStatus;
  }) => Promise<void>;
  deactivateSatpamAccount: (userId: string, reason: string) => Promise<void>;
  upsertCategory: (payload: {
    id?: string;
    name: string;
    description: string;
    status: AccountStatus;
  }) => Promise<void>;
  toggleCategoryStatus: (id: string) => Promise<void>;
  upsertLocation: (payload: {
    id?: string;
    area: string;
    specificName: string;
    status: AccountStatus;
  }) => Promise<void>;
  toggleLocationStatus: (id: string) => Promise<void>;
  updateSettings: (next: SystemSettings) => Promise<void>;
  resetDefaultSettings: () => Promise<void>;
}

export const FindItContext = createContext<FindItContextValue | null>(null);

export function useFindIt(): FindItContextValue {
  const ctx = useContext(FindItContext);
  if (!ctx) throw new Error('useFindIt must be used inside FindItProvider');
  return ctx;
}
