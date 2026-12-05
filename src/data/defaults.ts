import type {
  AuditLogEntry,
  CategoryMaster,
  ClaimRecord,
  LocationMaster,
  ReportItem,
  SystemSettings,
  UserAccount,
} from '../types/findit';
import {
  ALLOWED_PHOTO_FORMATS_LABEL,
  HIDE_PUBLIC_SENSITIVE_DATA,
  MAX_PHOTO_SIZE_MB,
} from '../utils/constants';

export const EMPTY_USERS: UserAccount[] = [];
export const EMPTY_REPORTS: ReportItem[] = [];
export const EMPTY_CLAIMS: ClaimRecord[] = [];
export const EMPTY_CATEGORIES: CategoryMaster[] = [];
export const EMPTY_LOCATIONS: LocationMaster[] = [];
export const EMPTY_AUDIT_LOGS: AuditLogEntry[] = [];

export const DEFAULT_SYSTEM_SETTINGS: SystemSettings = {
  systemName: 'FindIT - Lost and Found FT Unmul',
  servicePostName: 'Pos Satpam Dalam Fakultas Teknik Unmul',
  operatingHours: 'Senin - Jumat, 07:30 - 17:00 WITA',
  maxPhotoSizeMb: MAX_PHOTO_SIZE_MB,
  allowedFormats: ALLOWED_PHOTO_FORMATS_LABEL,
  hidePublicSensitiveData: HIDE_PUBLIC_SENSITIVE_DATA,
  publicSecurityNotice:
    'Demi mencegah klaim palsu, halaman publik HANYA menampilkan Nama Barang dan Status. Foto, lokasi spesifik, ciri khusus, dan data pelapor dirahasiakan untuk verifikasi di Pos Satpam Dalam.',
};
