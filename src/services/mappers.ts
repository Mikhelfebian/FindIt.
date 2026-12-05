import type {
  AuditActorRole,
  AuditLogEntry,
  CategoryMaster,
  ClaimRecord,
  ClaimStatus,
  ItemStatus,
  LocationMaster,
  PublicReportSummary,
  ReportItem,
  ReportKind,
  SystemSettings,
  TimelineEntry,
  UserAccount,
  UserRole,
} from '../types/findit';
import {
  formatDateInputToDisplay,
  formatIsoToDisplayDate,
  formatIsoToDisplayTimestamp,
  formatTimeInputToDisplay,
  getIsoDateInWita,
} from '../utils/date';
import { emailToUsername, usernameToEmail } from './authService';

export interface ProfileRow {
  id: string;
  username: string;
  full_name: string;
  role: UserRole;
  sub_role_label: string;
  department: string | null;
  whatsapp: string;
  status: 'Aktif' | 'Nonaktif';
  shift: string | null;
  access_level: string | null;
  created_at: string;
}

export interface TimelineRow {
  id: string;
  report_id: string;
  title: string;
  description: string;
  created_at: string;
}

export interface ReportRow {
  id: string;
  report_number: string;
  item_code: string | null;
  kind: ReportKind;
  name: string;
  category_name: string;
  area: string;
  specific_location: string;
  occurred_on: string;
  occurred_time: string;
  special_traits: string;
  photo_path: string | null;
  reporter_id: string;
  reporter_name: string;
  reporter_identifier: string;
  is_walk_in: boolean;
  walk_in_source: string | null;
  locker_code: string | null;
  received_by_satpam_name: string | null;
  satpam_note?: string | null;
  status: ItemStatus;
  is_active: boolean;
  is_spam_suspect: boolean;
  deactivation_reason: string | null;
  created_at: string;
  report_timeline_entries?: TimelineRow[] | null;
}

export interface ClaimRow {
  id: string;
  claim_number: string;
  report_item_id: string;
  lost_report_id: string | null;
  claimant_id: string;
  claimant_name: string;
  claimant_identifier: string;
  claimant_whatsapp: string;
  item_name: string | null;
  item_code: string | null;
  initial_proof: string;
  proof_photo_path: string | null;
  satpam_note: string | null;
  additional_info: string | null;
  additional_photo_path: string | null;
  rejection_reason: string | null;
  status: ClaimStatus;
  verified_online_by_name: string | null;
  handover_identity_type: 'KTM' | 'ID Staf' | 'KTP' | null;
  handover_identity_last4: string | null;
  handover_recipient_name: string | null;
  handover_by_name: string | null;
  handover_at: string | null;
  created_at: string;
}

export interface CategoryRow {
  id: string;
  name: string;
  description: string;
  status: 'Aktif' | 'Nonaktif';
}

export interface LocationRow {
  id: string;
  area: string;
  specific_name: string;
  status: 'Aktif' | 'Nonaktif';
}

export interface AuditLogRow {
  id: string;
  actor_name: string;
  actor_role: AuditActorRole;
  action: string;
  reason_or_note: string;
  iso_date: string;
  created_at: string;
}

export interface SystemSettingsRow {
  system_name: string;
  service_post_name: string;
  operating_hours: string;
  max_photo_size_mb: number;
  allowed_formats: string;
  hide_public_sensitive_data: boolean;
  public_security_notice: string;
}

export interface PublicReportRow {
  id: string;
  name: string;
  kind: ReportKind;
  status: ItemStatus;
  created_at: string;
}

export type EvidenceUrlMap = Record<string, string | undefined>;

export function mapProfileRow(row: ProfileRow): UserAccount {
  return {
    id: row.id,
    username: row.username,
    email: usernameToEmail(row.username),
    fullName: row.full_name,
    role: row.role,
    subRoleLabel: row.sub_role_label,
    department: row.department ?? undefined,
    whatsapp: row.whatsapp,
    status: row.status,
    shift: row.shift ?? undefined,
    accessLevel: row.access_level ?? undefined,
    createdAt: formatIsoToDisplayDate(row.created_at),
  };
}

export function mapProfileRowToRow(user: UserAccount): Omit<ProfileRow, 'created_at'> {
  return {
    id: user.id,
    username: user.username || emailToUsername(user.email),
    full_name: user.fullName,
    role: user.role,
    sub_role_label: user.subRoleLabel,
    department: user.department ?? null,
    whatsapp: user.whatsapp,
    status: user.status,
    shift: user.shift ?? null,
    access_level: user.accessLevel ?? null,
  };
}

function mapTimeline(row: TimelineRow): TimelineEntry {
  return {
    title: row.title,
    timestamp: formatIsoToDisplayTimestamp(row.created_at),
    description: row.description,
  };
}

export function mapReportRow(row: ReportRow, evidenceUrls: EvidenceUrlMap = {}): ReportItem {
  const timelineRows = [...(row.report_timeline_entries ?? [])].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  return {
    id: row.report_number,
    dbId: row.id,
    itemCode: row.item_code ?? undefined,
    kind: row.kind,
    name: row.name,
    category: row.category_name,
    area: row.area,
    specificLocation: row.specific_location,
    dateOccurred: formatDateInputToDisplay(row.occurred_on),
    timeOccurred: formatTimeInputToDisplay(row.occurred_time),
    createdAt: formatIsoToDisplayDate(row.created_at),
    specialTraits: row.special_traits,
    photoUrl: row.photo_path ? evidenceUrls[row.photo_path] : undefined,
    photoPath: row.photo_path ?? undefined,
    reporterId: row.reporter_id,
    reporterName: row.reporter_name,
    reporterIdentifier: row.reporter_identifier,
    isWalkIn: row.is_walk_in,
    walkInSource: row.walk_in_source ?? undefined,
    lockerCode: row.locker_code ?? undefined,
    receivedBySatpam: row.received_by_satpam_name ?? undefined,
    satpamNote: row.satpam_note ?? undefined,
    status: row.status,
    isActive: row.is_active,
    isSpamSuspect: row.is_spam_suspect,
    deactivationReason: row.deactivation_reason ?? undefined,
    timeline: timelineRows.map(mapTimeline),
  };
}

export function mapClaimRow(
  row: ClaimRow,
  reportIdsByUuid: Record<string, string>,
  evidenceUrls: EvidenceUrlMap = {}
): ClaimRecord {
  return {
    id: row.claim_number,
    dbId: row.id,
    reportItemId: reportIdsByUuid[row.report_item_id] ?? row.report_item_id,
    itemCode: row.item_code ?? '-',
    itemName: row.item_name ?? '-',
    lostReportId: row.lost_report_id ? reportIdsByUuid[row.lost_report_id] : undefined,
    claimantId: row.claimant_id,
    claimantName: row.claimant_name,
    claimantIdentifier: row.claimant_identifier,
    claimantWhatsapp: row.claimant_whatsapp,
    claimDate: formatIsoToDisplayDate(row.created_at),
    initialProof: row.initial_proof,
    proofPhotoUrl: row.proof_photo_path ? evidenceUrls[row.proof_photo_path] : undefined,
    proofPhotoPath: row.proof_photo_path ?? undefined,
    satpamNote: row.satpam_note ?? undefined,
    additionalInfo: row.additional_info ?? undefined,
    additionalPhotoUrl: row.additional_photo_path
      ? evidenceUrls[row.additional_photo_path]
      : undefined,
    additionalPhotoPath: row.additional_photo_path ?? undefined,
    rejectionReason: row.rejection_reason ?? undefined,
    status: row.status,
    verifiedOnlineBy: row.verified_online_by_name ?? undefined,
    handoverIdentityType: row.handover_identity_type ?? undefined,
    handoverIdentityLast4: row.handover_identity_last4 ?? undefined,
    handoverRecipientName: row.handover_recipient_name ?? undefined,
    handoverBy: row.handover_by_name ?? undefined,
    handoverAt: row.handover_at
      ? formatIsoToDisplayTimestamp(row.handover_at)
      : undefined,
  };
}

export function mapCategoryRow(row: CategoryRow): CategoryMaster {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    status: row.status,
  };
}

export function mapLocationRow(row: LocationRow): LocationMaster {
  return {
    id: row.id,
    area: row.area,
    specificName: row.specific_name,
    status: row.status,
  };
}

export function mapAuditLogRow(row: AuditLogRow): AuditLogEntry {
  return {
    id: row.id,
    timestamp: formatIsoToDisplayTimestamp(row.created_at),
    isoDate: row.iso_date ?? getIsoDateInWita(row.created_at),
    actorName: row.actor_name,
    actorRole: row.actor_role,
    action: row.action,
    reasonOrNote: row.reason_or_note,
  };
}

export function mapSettingsRow(row: SystemSettingsRow | null): SystemSettings | null {
  if (!row) return null;
  return {
    systemName: row.system_name,
    servicePostName: row.service_post_name,
    operatingHours: row.operating_hours,
    maxPhotoSizeMb: row.max_photo_size_mb,
    allowedFormats: row.allowed_formats,
    hidePublicSensitiveData: row.hide_public_sensitive_data,
    publicSecurityNotice: row.public_security_notice,
  };
}

export function mapPublicReportRow(row: PublicReportRow): PublicReportSummary {
  return {
    id: row.id,
    name: row.name,
    kind: row.kind,
    status: row.status,
    createdAt: formatIsoToDisplayDate(row.created_at),
  };
}
