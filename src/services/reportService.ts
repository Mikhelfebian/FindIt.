import type { ReportItem, ReportKind } from '../types/findit';
import {
  formatDateInputToDisplay,
  formatTimeInputToDisplay,
  getCurrentTimeLabels,
} from '../utils/date';
import { sanitizeImageSrc } from '../utils/security';

export interface CreateReportPayload {
  kind: ReportKind;
  name: string;
  category: string;
  area: string;
  specificLocation: string;
  dateOccurred: string;
  timeOccurred: string;
  specialTraits: string;
  photoUrl?: string;
}

export interface CreateWalkInPayload {
  name: string;
  category: string;
  area: string;
  specificLocation: string;
  dateOccurred: string;
  timeOccurred: string;
  walkInSource: string;
  lockerCode: string;
  specialTraits: string;
  photoUrl?: string;
}

export function getMatchedFoundReports(
  lostReport: ReportItem,
  reports: ReportItem[]
): ReportItem[] {
  if (lostReport.kind !== 'Barang Hilang') return [];
  const tokens = lostReport.name
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length >= 3);

  return reports.filter((item) => {
    if (!item.isActive || item.kind !== 'Barang Ditemukan') return false;
    if (item.status !== 'Diterima Satpam' && item.status !== 'Dalam Proses Klaim') return false;
    const sameCategory = item.category === lostReport.category;
    const itemLower = item.name.toLowerCase();
    const keywordOverlap = tokens.some((tok) => itemLower.includes(tok));
    return sameCategory || keywordOverlap;
  });
}

export function generateNextItemCode(reports: ReportItem[]): string {
  const nums = reports
    .map((r) => r.itemCode)
    .filter((c): c is string => Boolean(c))
    .map((c) => Number(c.split('-').pop() ?? 0))
    .filter((n) => !Number.isNaN(n));
  const maxNum = nums.length > 0 ? Math.max(...nums) : 15;
  return `FIT-2026-${String(maxNum + 1).padStart(3, '0')}`;
}

export function generateNextReportId(reports: ReportItem[]): string {
  const nums = reports
    .map((r) => Number(r.id.replace('LPR-', '')))
    .filter((n) => !Number.isNaN(n));
  const maxNum = nums.length > 0 ? Math.max(...nums) : 108;
  return `LPR-${String(maxNum + 1).padStart(3, '0')}`;
}

export function buildNewReportRecord(
  input: CreateReportPayload,
  reports: ReportItem[],
  actor: { id: string; fullName: string; username: string }
): ReportItem {
  const { displayDate, displayTime } = getCurrentTimeLabels();
  const id = generateNextReportId(reports);
  const cleanName = input.name.trim();

  const tokens = cleanName
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length >= 3);
  const hasMatch =
    input.kind === 'Barang Hilang' &&
    reports.some(
      (r) =>
        r.isActive &&
        r.kind === 'Barang Ditemukan' &&
        r.status === 'Diterima Satpam' &&
        (r.category === input.category || tokens.some((t) => r.name.toLowerCase().includes(t)))
    );

  return {
    id,
    kind: input.kind,
    name: cleanName,
    category: input.category.trim(),
    area: input.area.trim(),
    specificLocation: input.specificLocation.trim(),
    dateOccurred: formatDateInputToDisplay(input.dateOccurred) || displayDate,
    timeOccurred: formatTimeInputToDisplay(input.timeOccurred) || displayTime,
    createdAt: displayDate,
    specialTraits: input.specialTraits.trim(),
    photoUrl: sanitizeImageSrc(input.photoUrl),
    reporterId: actor.id,
    reporterName: actor.fullName,
    reporterIdentifier: actor.username,
    status:
      input.kind === 'Barang Ditemukan'
        ? 'Menunggu Penyerahan Fisik'
        : hasMatch
          ? 'Ada Kecocokan'
          : 'Belum Ditemukan',
    isActive: true,
    timeline: [
      {
        title: input.kind === 'Barang Ditemukan' ? 'Laporan Temuan Masuk' : 'Laporan Kehilangan Dibuat',
        timestamp: `${displayDate}, ${displayTime}`,
        description:
          input.kind === 'Barang Ditemukan'
            ? 'Menunggu penyerahan fisik ke Pos Satpam Dalam.'
            : hasMatch
              ? 'Sistem menemukan potensi kecocokan dengan barang di Pos Satpam.'
              : 'Laporan aktif dalam pencarian.',
      },
    ],
  };
}

export function buildWalkInReportRecord(
  input: CreateWalkInPayload,
  reports: ReportItem[],
  satpamActor: { id: string; fullName: string }
): ReportItem {
  const { displayDate, displayTime } = getCurrentTimeLabels();
  const id = generateNextReportId(reports);
  const itemCode = generateNextItemCode(reports);
  const cleanSource = input.walkInSource.trim();
  const cleanLocker = input.lockerCode.trim();

  return {
    id,
    itemCode,
    kind: 'Barang Ditemukan',
    name: input.name.trim(),
    category: input.category.trim(),
    area: input.area.trim(),
    specificLocation: input.specificLocation.trim(),
    dateOccurred: formatDateInputToDisplay(input.dateOccurred) || displayDate,
    timeOccurred: formatTimeInputToDisplay(input.timeOccurred) || displayTime,
    createdAt: displayDate,
    specialTraits: input.specialTraits.trim(),
    photoUrl: sanitizeImageSrc(input.photoUrl),
    reporterId: satpamActor.id,
    reporterName: `Walk-in: ${cleanSource}`,
    reporterIdentifier: 'Walk-in Pos Dalam',
    isWalkIn: true,
    walkInSource: cleanSource,
    lockerCode: cleanLocker,
    receivedBySatpam: satpamActor.fullName,
    status: 'Diterima Satpam',
    isActive: true,
    timeline: [
      {
        title: 'Diterima Pos Satpam (Walk-in)',
        timestamp: `${displayDate}, ${displayTime}`,
        description: `Dicatat langsung oleh ${satpamActor.fullName} dari ${cleanSource}, disimpan di ${cleanLocker}.`,
      },
    ],
  };
}

export const reportService = {
  createReport(
    input: CreateReportPayload,
    reports: ReportItem[],
    actor: { id: string; fullName: string; username: string }
  ) {
    return Promise.resolve(buildNewReportRecord(input, reports, actor));
  },
  createWalkIn(
    input: CreateWalkInPayload,
    reports: ReportItem[],
    satpamActor: { id: string; fullName: string }
  ) {
    return Promise.resolve(buildWalkInReportRecord(input, reports, satpamActor));
  },
};
