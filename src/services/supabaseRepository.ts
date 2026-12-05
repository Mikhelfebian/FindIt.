import { requireSupabase, supabase } from '../lib/supabase';
import { DEFAULT_SYSTEM_SETTINGS } from '../data/defaults';
import type {
  ClaimRecord,
  ItemStatus,
  PublicReportSummary,
  ReportItem,
  SystemSettings,
  UserAccount,
} from '../types/findit';
import { usernameToEmail } from './authService';
import {
  mapAuditLogRow,
  mapCategoryRow,
  mapClaimRow,
  mapLocationRow,
  mapProfileRow,
  mapPublicReportRow,
  mapReportRow,
  mapSettingsRow,
  type AuditLogRow,
  type CategoryRow,
  type ClaimRow,
  type LocationRow,
  type ProfileRow,
  type PublicReportRow,
  type ReportRow,
  type SystemSettingsRow,
} from './mappers';
import {
  createSignedEvidenceUrl,
  createSignedEvidenceUrls,
  uploadEvidenceIfNeeded,
} from './photoService';
import type { CreateReportPayload, CreateWalkInPayload } from './reportService';

export interface WorkspaceData {
  user: UserAccount;
  users: UserAccount[];
  reports: ReportItem[];
  claims: ClaimRecord[];
  categories: ReturnType<typeof mapCategoryRow>[];
  locations: ReturnType<typeof mapLocationRow>[];
  auditLogs: ReturnType<typeof mapAuditLogRow>[];
  settings: SystemSettings;
}

export interface PublicData {
  items: PublicReportSummary[];
  settings: SystemSettings;
}

export interface ClaimMatchResult {
  matchesByReportId: Record<string, ReportItem[]>;
}

function getClient() {
  return requireSupabase();
}

function throwIfError(error: { message: string } | null, fallback: string): void {
  if (error) {
    throw new Error(error.message || fallback);
  }
}

function mapAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Username atau password salah.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Akun belum dikonfirmasi. Hubungi Admin FindIT.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Terlalu banyak percobaan login. Coba lagi beberapa saat.';
  }
  if (lower.includes('network') || lower.includes('fetch')) {
    return 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.';
  }
  return message;
}

function normalizeRpcRow<T>(data: T | T[] | null): T | null {
  if (Array.isArray(data)) return data[0] ?? null;
  return data;
}

export async function signInUser(username: string, password: string): Promise<UserAccount> {
  const client = getClient();
  const { data, error } = await client.auth.signInWithPassword({
    email: usernameToEmail(username),
    password,
  });

  if (error) throw new Error(mapAuthError(error.message));

  const { data: profile, error: profileError } = await client
    .from('profiles')
    .select('*')
    .eq('id', data.user.id)
    .maybeSingle<ProfileRow>();

  if (profileError || !profile) {
    await client.auth.signOut();
    throw new Error('Profil akun tidak ditemukan. Hubungi Admin FindIT.');
  }

  if (profile.status !== 'Aktif') {
    await client.auth.signOut();
    throw new Error('Akun Anda sedang dinonaktifkan. Hubungi Admin FindIT.');
  }

  return mapProfileRow(profile);
}

export async function signOutUser(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function fetchSessionUser(): Promise<UserAccount | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const authUser = data.session?.user;
  if (!authUser) return null;

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle<ProfileRow>();

  if (error || !profile || profile.status !== 'Aktif') {
    await supabase.auth.signOut();
    return null;
  }

  return mapProfileRow(profile);
}

async function resolveEvidenceUrls(
  reportRows: ReportRow[],
  claimRows: ClaimRow[]
): Promise<Record<string, string | undefined>> {
  const paths: string[] = [];
  reportRows.forEach((row) => {
    if (row.photo_path) paths.push(row.photo_path);
  });
  claimRows.forEach((row) => {
    if (row.proof_photo_path) paths.push(row.proof_photo_path);
    if (row.additional_photo_path) paths.push(row.additional_photo_path);
  });
  return createSignedEvidenceUrls(paths);
}

export async function fetchWorkspace(user: UserAccount): Promise<WorkspaceData> {
  const client = getClient();
  const [reportsRes, claimsRes, profilesRes, categoriesRes, locationsRes, settingsRes, auditRes] =
    await Promise.all([
      client
        .from('reports')
        .select('*, report_timeline_entries(*)')
        .order('created_at', { ascending: false }),
      client.from('claims').select('*').order('created_at', { ascending: false }),
      client.from('profiles').select('*').order('created_at', { ascending: true }),
      client.from('categories').select('*').order('name', { ascending: true }),
      client.from('locations').select('*').order('area', { ascending: true }),
      client.from('system_settings').select('*').eq('id', 1).maybeSingle<SystemSettingsRow>(),
      client.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(500),
    ]);

  throwIfError(reportsRes.error, 'Gagal memuat laporan.');
  throwIfError(claimsRes.error, 'Gagal memuat klaim.');
  throwIfError(profilesRes.error, 'Gagal memuat akun pengguna.');
  throwIfError(categoriesRes.error, 'Gagal memuat kategori.');
  throwIfError(locationsRes.error, 'Gagal memuat lokasi.');
  throwIfError(settingsRes.error, 'Gagal memuat pengaturan sistem.');
  throwIfError(auditRes.error, 'Gagal memuat log audit.');

  const reportRows = (reportsRes.data ?? []) as unknown as ReportRow[];
  const claimRows = (claimsRes.data ?? []) as unknown as ClaimRow[];
  const evidenceUrls = await resolveEvidenceUrls(reportRows, claimRows);

  const reports = reportRows.map((row) => mapReportRow(row, evidenceUrls));
  const reportIdsByUuid = Object.fromEntries(
    reports.map((report) => [report.dbId, report.id]).filter((entry): entry is [string, string] =>
      Boolean(entry[0])
    )
  );

  return {
    user,
    users: ((profilesRes.data ?? []) as unknown as ProfileRow[]).map(mapProfileRow),
    reports,
    claims: claimRows.map((row) => mapClaimRow(row, reportIdsByUuid, evidenceUrls)),
    categories: ((categoriesRes.data ?? []) as unknown as CategoryRow[]).map(mapCategoryRow),
    locations: ((locationsRes.data ?? []) as unknown as LocationRow[]).map(mapLocationRow),
    auditLogs: ((auditRes.data ?? []) as unknown as AuditLogRow[]).map(mapAuditLogRow),
    settings: mapSettingsRow((settingsRes.data as SystemSettingsRow | null) ?? null) ?? {
      ...DEFAULT_SYSTEM_SETTINGS,
    },
  };
}

export async function fetchPublicData(): Promise<PublicData> {
  if (!supabase) {
    return { items: [], settings: { ...DEFAULT_SYSTEM_SETTINGS } };
  }

  const [itemsRes, settingsRes] = await Promise.all([
    supabase
      .from('public_dashboard_items')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(300),
    supabase.from('public_system_info').select('*').maybeSingle<SystemSettingsRow>(),
  ]);

  return {
    items: ((itemsRes.data ?? []) as unknown as PublicReportRow[]).map(mapPublicReportRow),
    settings: mapSettingsRow((settingsRes.data as SystemSettingsRow | null) ?? null) ?? {
      ...DEFAULT_SYSTEM_SETTINGS,
    },
  };
}

async function fetchMatchesForLostReport(
  lostReportDbId: string,
  _lostReportDisplayId: string
): Promise<ReportItem[]> {
  const client = getClient();
  const { data, error } = await client.rpc('get_pelapor_matched_found_items', {
    p_lost_report_id: lostReportDbId,
  });

  throwIfError(error, 'Gagal memuat potensi kecocokan.');

  const rows = (data ?? []) as Array<{
    id: string;
    item_code: string | null;
    name: string;
    category_name: string;
    area: string;
    status: ItemStatus;
    created_at: string;
  }>;

  return rows.map((row) => ({
    id: row.item_code ?? row.id,
    dbId: row.id,
    itemCode: row.item_code ?? undefined,
    kind: 'Barang Ditemukan' as const,
    name: row.name,
    category: row.category_name,
    area: row.area,
    specificLocation: '-',
    dateOccurred: '-',
    timeOccurred: '-',
    createdAt: '-',
    specialTraits: '-',
    reporterId: '',
    reporterName: '',
    reporterIdentifier: '',
    status: row.status,
    isActive: true,
    timeline: [],
  } as ReportItem));
}

export async function fetchClaimMatches(
  reports: ReportItem[],
  user: UserAccount
): Promise<ClaimMatchResult> {
  if (user.role !== 'pelapor') return { matchesByReportId: {} };

  const lostReports = reports.filter(
    (report) => report.kind === 'Barang Hilang' && report.isActive && report.dbId
  );

  const entries = await Promise.all(
    lostReports.map(async (report) => {
      try {
        const matches = await fetchMatchesForLostReport(report.dbId as string, report.id);
        return [report.id, matches] as const;
      } catch {
        return [report.id, []] as const;
      }
    })
  );

  return { matchesByReportId: Object.fromEntries(entries) };
}

export async function createReportRecord(
  input: CreateReportPayload,
  user: UserAccount
): Promise<{ report: ReportItem; matches: ReportItem[] }> {
  const client = getClient();
  const uploaded = await uploadEvidenceIfNeeded(user.id, input.photoUrl, 'report');

  const { data, error } = await client.rpc('rpc_create_report', {
    p_kind: input.kind,
    p_name: input.name,
    p_category_name: input.category,
    p_area: input.area,
    p_specific_location: input.specificLocation,
    p_occurred_on: input.dateOccurred,
    p_occurred_time: input.timeOccurred,
    p_special_traits: input.specialTraits,
    p_photo_path: uploaded?.path ?? null,
  });

  throwIfError(error, 'Gagal menyimpan laporan.');
  const row = normalizeRpcRow(data as unknown as ReportRow | ReportRow[] | null);
  if (!row) throw new Error('Laporan tersimpan tetapi respons server tidak valid.');

  let photoUrl = uploaded?.url;
  if (!photoUrl && row.photo_path) {
    photoUrl = await createSignedEvidenceUrl(row.photo_path);
  }

  const report = mapReportRow(row, row.photo_path && photoUrl ? { [row.photo_path]: photoUrl } : {});
  const matches =
    report.kind === 'Barang Hilang' && report.dbId
      ? await fetchMatchesForLostReport(report.dbId, report.id)
      : [];

  return { report, matches };
}

export async function createWalkInRecord(
  input: CreateWalkInPayload,
  user: UserAccount
): Promise<ReportItem> {
  const client = getClient();
  const uploaded = await uploadEvidenceIfNeeded(user.id, input.photoUrl, 'walkin');

  const { data, error } = await client.rpc('rpc_create_walkin', {
    p_name: input.name,
    p_category_name: input.category,
    p_area: input.area,
    p_specific_location: input.specificLocation,
    p_occurred_on: input.dateOccurred,
    p_occurred_time: input.timeOccurred,
    p_walk_in_source: input.walkInSource,
    p_locker_code: input.lockerCode,
    p_special_traits: input.specialTraits,
    p_photo_path: uploaded?.path ?? null,
  });

  throwIfError(error, 'Gagal menyimpan barang walk-in.');
  const row = normalizeRpcRow(data as unknown as ReportRow | ReportRow[] | null);
  if (!row) throw new Error('Barang walk-in tersimpan tetapi respons server tidak valid.');

  let photoUrl = uploaded?.url;
  if (!photoUrl && row.photo_path) {
    photoUrl = await createSignedEvidenceUrl(row.photo_path);
  }

  return mapReportRow(row, row.photo_path && photoUrl ? { [row.photo_path]: photoUrl } : {});
}

export async function submitClaimRecord(payload: {
  foundItem: ReportItem;
  lostReportDbId?: string;
  initialProof: string;
  proofPhotoUrl?: string;
  user: UserAccount;
}): Promise<ClaimRecord> {
  if (!payload.foundItem.dbId) {
    throw new Error('Barang yang diklaim tidak valid.');
  }

  const client = getClient();
  const uploaded = await uploadEvidenceIfNeeded(
    payload.user.id,
    payload.proofPhotoUrl,
    'claim-proof'
  );

  const { data, error } = await client.rpc('rpc_submit_claim', {
    p_report_item_id: payload.foundItem.dbId,
    p_lost_report_id: payload.lostReportDbId ?? null,
    p_initial_proof: payload.initialProof,
    p_proof_photo_path: uploaded?.path ?? null,
  });

  throwIfError(error, 'Gagal mengirim klaim.');
  const row = normalizeRpcRow(data as unknown as ClaimRow | ClaimRow[] | null);
  if (!row) throw new Error('Klaim tersimpan tetapi respons server tidak valid.');

  let proofUrl = uploaded?.url;
  if (!proofUrl && row.proof_photo_path) {
    proofUrl = await createSignedEvidenceUrl(row.proof_photo_path);
  }

  const evidence = row.proof_photo_path && proofUrl ? { [row.proof_photo_path]: proofUrl } : {};
  return mapClaimRow(
    { ...row, item_name: row.item_name ?? payload.foundItem.name },
    payload.foundItem.dbId ? { [payload.foundItem.dbId]: payload.foundItem.id } : {},
    evidence
  );
}

export async function submitAdditionalClaimInfoRecord(payload: {
  claimDbId: string;
  additionalInfo: string;
  additionalPhotoUrl?: string;
  user: UserAccount;
}): Promise<void> {
  const client = getClient();
  const uploaded = await uploadEvidenceIfNeeded(
    payload.user.id,
    payload.additionalPhotoUrl,
    'claim-info'
  );

  const { error } = await client.rpc('rpc_update_claim_additional_info', {
    p_claim_id: payload.claimDbId,
    p_additional_info: payload.additionalInfo,
    p_additional_photo_path: uploaded?.path ?? null,
  });

  throwIfError(error, 'Gagal mengirim informasi tambahan.');
}

export async function updateOwnProfileRecord(payload: {
  user: UserAccount;
  fullName: string;
  whatsapp: string;
  currentPassword?: string;
  newPassword?: string;
}): Promise<void> {
  const client = getClient();

  if (payload.newPassword) {
    if (!payload.currentPassword) {
      throw new Error('Password saat ini wajib diisi untuk mengubah password.');
    }

    const email = payload.user.email ?? usernameToEmail(payload.user.username);
    const { error: verifyError } = await client.auth.signInWithPassword({
      email,
      password: payload.currentPassword,
    });

    if (verifyError) {
      throw new Error('Password saat ini salah.');
    }

    const { error: passwordError } = await client.auth.updateUser({
      password: payload.newPassword,
    });

    if (passwordError) {
      throw new Error(mapAuthError(passwordError.message));
    }
  }

  const { error } = await client
    .from('profiles')
    .update({
      full_name: payload.fullName,
      whatsapp: payload.whatsapp,
    })
    .eq('id', payload.user.id);

  throwIfError(error, 'Gagal memperbarui profil.');
}

export async function confirmHandoverRecord(payload: {
  reportDbId: string;
  lockerCode: string;
  verifiedTraitsNote?: string;
}): Promise<string> {
  const client = getClient();
  const { data, error } = await client.rpc('rpc_confirm_handover', {
    p_report_id: payload.reportDbId,
    p_locker_code: payload.lockerCode,
    p_verified_traits_note: payload.verifiedTraitsNote ?? '',
  });

  throwIfError(error, 'Gagal mengonfirmasi penerimaan barang.');
  return String(data ?? '');
}

export async function requestIncomingInfoRecord(payload: {
  reportDbId: string;
  note: string;
}): Promise<void> {
  const { error } = await getClient().rpc('rpc_request_incoming_info', {
    p_report_id: payload.reportDbId,
    p_note: payload.note,
  });
  throwIfError(error, 'Gagal meminta perbaikan informasi.');
}

export async function updateIncomingInfoRecord(payload: {
  reportDbId: string;
  specificLocation: string;
  specialTraits: string;
  photoUrl?: string;
  userId: string;
}): Promise<void> {
  const uploaded = await uploadEvidenceIfNeeded(
    payload.userId,
    payload.photoUrl,
    'incoming-revision'
  );

  const { error } = await getClient().rpc('rpc_update_incoming_info', {
    p_report_id: payload.reportDbId,
    p_specific_location: payload.specificLocation,
    p_special_traits: payload.specialTraits,
    p_photo_path: uploaded?.path ?? null,
  });

  throwIfError(error, 'Gagal memperbarui informasi laporan.');
}

export async function decideClaimRecord(payload: {
  claimDbId: string;
  decision: 'approve' | 'request_info' | 'reject';
  noteOrReason: string;
}): Promise<void> {
  const { error } = await getClient().rpc('rpc_decide_claim', {
    p_claim_id: payload.claimDbId,
    p_decision: payload.decision,
    p_note: payload.noteOrReason,
  });
  throwIfError(error, 'Gagal memproses keputusan klaim.');
}

export async function completePickupRecord(payload: {
  claimDbId: string;
  identityType: 'KTM' | 'ID Staf' | 'KTP';
  identityNumber: string;
  recipientName: string;
}): Promise<void> {
  const { error } = await getClient().rpc('rpc_complete_pickup', {
    p_claim_id: payload.claimDbId,
    p_identity_type: payload.identityType,
    p_identity_number: payload.identityNumber,
    p_recipient_name: payload.recipientName,
  });
  throwIfError(error, 'Gagal menyelesaikan serah terima.');
}

export async function rejectPickupRecord(payload: {
  claimDbId: string;
  reason: string;
}): Promise<void> {
  const { error } = await getClient().rpc('rpc_reject_pickup', {
    p_claim_id: payload.claimDbId,
    p_reason: payload.reason,
  });
  throwIfError(error, 'Gagal menolak serah terima.');
}

export async function changeUserStatusRecord(payload: {
  userId: string;
  status: 'Aktif' | 'Nonaktif';
  reason: string;
}): Promise<void> {
  const { error } = await getClient().rpc('rpc_change_user_status', {
    p_user_id: payload.userId,
    p_status: payload.status,
    p_reason: payload.reason,
  });
  throwIfError(error, 'Gagal mengubah status akun.');
}

export async function createManagedAccountRecord(payload: {
  fullName: string;
  username: string;
  password: string;
  whatsapp: string;
  role: 'pelapor' | 'admin';
}): Promise<void> {
  const { error } = await getClient().rpc('rpc_admin_create_account', {
    p_full_name: payload.fullName,
    p_username: payload.username,
    p_password: payload.password,
    p_whatsapp: payload.whatsapp,
    p_role: payload.role,
  });
  throwIfError(error, 'Gagal membuat akun.');
}

export async function deactivateReportRecord(payload: {
  reportDbId: string;
  reason: string;
}): Promise<void> {
  const { error } = await getClient().rpc('rpc_deactivate_report', {
    p_report_id: payload.reportDbId,
    p_reason: payload.reason,
  });
  throwIfError(error, 'Gagal menonaktifkan laporan.');
}

export async function saveSatpamRecord(payload: {
  id?: string;
  fullName: string;
  username: string;
  password?: string;
  accessLevel: string;
  status: 'Aktif' | 'Nonaktif';
}): Promise<string> {
  const { data, error } = await getClient().rpc('rpc_admin_save_satpam', {
    p_id: payload.id ?? null,
    p_full_name: payload.fullName,
    p_username: payload.username,
    p_password: payload.password ?? '',
    p_access_level: payload.accessLevel,
    p_status: payload.status,
  });
  throwIfError(error, 'Gagal menyimpan akun Satpam.');
  return String(data ?? '');
}

export async function upsertCategoryRecord(payload: {
  id?: string;
  name: string;
  description: string;
  status: 'Aktif' | 'Nonaktif';
}): Promise<void> {
  const client = getClient();
  if (payload.id) {
    const { error } = await client
      .from('categories')
      .update({
        name: payload.name,
        description: payload.description,
        status: payload.status,
      })
      .eq('id', payload.id);
    throwIfError(error, 'Gagal memperbarui kategori.');
    return;
  }

  const { error } = await client.from('categories').insert({
    name: payload.name,
    description: payload.description,
    status: payload.status,
  });
  throwIfError(error, 'Gagal menambahkan kategori.');
}

export async function toggleCategoryStatusRecord(id: string, status: 'Aktif' | 'Nonaktif') {
  const { error } = await getClient().from('categories').update({ status }).eq('id', id);
  throwIfError(error, 'Gagal mengubah status kategori.');
}

export async function upsertLocationRecord(payload: {
  id?: string;
  area: string;
  specificName: string;
  status: 'Aktif' | 'Nonaktif';
}): Promise<void> {
  const client = getClient();
  if (payload.id) {
    const { error } = await client
      .from('locations')
      .update({
        area: payload.area,
        specific_name: payload.specificName,
        status: payload.status,
      })
      .eq('id', payload.id);
    throwIfError(error, 'Gagal memperbarui lokasi.');
    return;
  }

  const { error } = await client.from('locations').insert({
    area: payload.area,
    specific_name: payload.specificName,
    status: payload.status,
  });
  throwIfError(error, 'Gagal menambahkan lokasi.');
}

export async function toggleLocationStatusRecord(id: string, status: 'Aktif' | 'Nonaktif') {
  const { error } = await getClient().from('locations').update({ status }).eq('id', id);
  throwIfError(error, 'Gagal mengubah status lokasi.');
}

export async function recordAudit(payload: {
  actor: UserAccount;
  actorRole: 'Pelapor' | 'Satpam' | 'Admin';
  action: string;
  reasonOrNote: string;
}): Promise<void> {
  const { error } = await getClient().from('audit_logs').insert({
    actor_id: payload.actor.id,
    actor_name: payload.actor.fullName,
    actor_role: payload.actorRole,
    action: payload.action,
    reason_or_note: payload.reasonOrNote,
  });
  throwIfError(error, 'Aktivitas gagal dicatat pada log audit.');
}

export async function updateSettingsRecord(
  next: SystemSettings,
  actor: UserAccount
): Promise<void> {
  const client = getClient();
  const { error } = await client
    .from('system_settings')
    .update({
      system_name: next.systemName,
      service_post_name: next.servicePostName,
      operating_hours: next.operatingHours,
      public_security_notice: next.publicSecurityNotice,
    })
    .eq('id', 1);

  throwIfError(error, 'Gagal menyimpan pengaturan sistem.');

  const { error: auditError } = await client.from('audit_logs').insert({
    actor_id: actor.id,
    actor_name: actor.fullName,
    actor_role: 'Admin',
    action: 'Perbarui Pengaturan Sistem',
    reason_or_note: 'Pengaturan umum dan informasi publik diperbarui.',
  });

  if (auditError) {
    throw new Error('Pengaturan tersimpan, tetapi log audit gagal dicatat.');
  }
}
