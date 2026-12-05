export type UserRole = 'pelapor' | 'satpam' | 'admin';

export type AccountStatus = 'Aktif' | 'Nonaktif';

export type ReportKind = 'Barang Hilang' | 'Barang Ditemukan';

export type ItemStatus =
  | 'Belum Ditemukan'
  | 'Ada Kecocokan'
  | 'Menunggu Penyerahan Fisik'
  | 'Diterima Satpam'
  | 'Dalam Proses Klaim'
  | 'Menunggu Pengambilan'
  | 'Sudah Dikembalikan'
  | 'Selesai'
  | 'Dinonaktifkan'
  | 'Ditutup';

export type ClaimStatus =
  | 'Menunggu Pemeriksaan'
  | 'Memerlukan Informasi Tambahan'
  | 'Disetujui'
  | 'Ditolak'
  | 'Sudah Dikembalikan';

export interface UserAccount {
  id: string;
  username: string; // NIM / NIP / Username petugas
  email?: string;
  fullName: string;
  role: UserRole;
  subRoleLabel: string; // e.g., 'Mahasiswa', 'Staf / Dosen', 'Satpam Dalam', 'Admin IT'
  department?: string;
  whatsapp: string;
  status: AccountStatus;
  shift?: string; // For Satpam
  accessLevel?: string; // For Satpam
  createdAt: string;
}

export interface TimelineEntry {
  title: string;
  timestamp: string;
  description: string;
}

export interface ReportItem {
  id: string; // e.g. 'LPR-101'
  dbId?: string; // Supabase UUID
  itemCode?: string; // e.g. 'FIT-2026-014' once received at Pos Satpam
  kind: ReportKind;
  name: string;
  category: string;
  area: string;
  specificLocation: string;
  dateOccurred: string; // e.g. '03 Des 2026'
  timeOccurred: string; // e.g. '14:15 WITA'
  createdAt: string;
  specialTraits: string; // Secret traits, hidden from public
  photoUrl?: string; // Hidden from public
  photoPath?: string; // Private Supabase Storage object path
  reporterId: string;
  reporterName: string;
  reporterIdentifier: string; // NIM/NIP or Walk-in source
  isWalkIn?: boolean;
  walkInSource?: string;
  lockerCode?: string;
  receivedBySatpam?: string;
  satpamNote?: string;
  status: ItemStatus;
  isActive: boolean; // false if deactivated by Admin
  isSpamSuspect?: boolean;
  deactivationReason?: string;
  timeline: TimelineEntry[];
}

export interface ClaimRecord {
  id: string; // e.g. 'KLM-024'
  dbId?: string; // Supabase UUID
  reportItemId: string; // Target found item ID
  itemCode: string;
  itemName: string;
  lostReportId?: string;
  claimantId: string;
  claimantName: string;
  claimantIdentifier: string; // NIM/NIP
  claimantWhatsapp: string;
  claimDate: string;
  initialProof: string;
  proofPhotoUrl?: string;
  proofPhotoPath?: string;
  satpamNote?: string;
  additionalInfo?: string;
  additionalPhotoUrl?: string;
  additionalPhotoPath?: string;
  rejectionReason?: string;
  status: ClaimStatus;
  verifiedOnlineBy?: string;
  handoverIdentityType?: 'KTM' | 'ID Staf' | 'KTP';
  handoverIdentityLast4?: string;
  handoverRecipientName?: string;
  handoverBy?: string;
  handoverAt?: string;
}

export interface CategoryMaster {
  id: string;
  name: string;
  description: string;
  status: AccountStatus;
}

export interface LocationMaster {
  id: string;
  area: string; // 'Ruang Kelas' | 'Lab' | 'Parkiran' | 'Lobby' | 'Lainnya'
  specificName: string;
  status: AccountStatus;
}

export type AuditActorRole = 'Pelapor' | 'Satpam' | 'Admin';

export interface AuditLogEntry {
  id: string;
  timestamp: string; // '04/12/2026 11:05'
  isoDate: string; // '2026-12-04'
  actorName: string;
  actorRole: AuditActorRole;
  action: string;
  reasonOrNote: string;
}

export interface PublicReportSummary {
  id: string;
  name: string;
  kind: ReportKind;
  status: ItemStatus;
  createdAt: string;
  photoUrl?: string;
}

export interface SystemSettings {
  systemName: string;
  servicePostName: string;
  operatingHours: string;
  maxPhotoSizeMb: number;
  allowedFormats: string;
  hidePublicSensitiveData: boolean;
  publicSecurityNotice: string;
}

export type ActivePage =
  | 'public'
  | 'login'
  | 'not-found'
  // Pelapor (Panels 3-7)
  | 'pelapor-dashboard'
  | 'pelapor-lapor'
  | 'pelapor-riwayat'
  | 'pelapor-klaim'
  | 'pelapor-profil'
  // Satpam (Panels 8-15)
  | 'satpam-dashboard'
  | 'satpam-barang-masuk'
  | 'satpam-walkin'
  | 'satpam-tersimpan'
  | 'satpam-klaim'
  | 'satpam-pengambilan'
  | 'satpam-riwayat'
  | 'satpam-profil'
  // Admin (Panels 16-23)
  | 'admin-dashboard'
  | 'admin-pengguna'
  | 'admin-laporan'
  | 'admin-monitoring'
  | 'admin-satpam'
  | 'admin-kategori-lokasi'
  | 'admin-log'
  | 'admin-pengaturan';
