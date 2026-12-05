const MONTH_LABELS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

const pad = (value: number) => String(value).padStart(2, '0');

export function formatDisplayDate(date: Date): string {
  return `${pad(date.getDate())} ${MONTH_LABELS_ID[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatDisplayTime(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())} WITA`;
}

export function getCurrentTimeLabels(date = new Date()): {
  timestamp: string;
  isoDate: string;
  displayDate: string;
  displayTime: string;
} {
  const displayDate = formatDisplayDate(date);
  const displayTime = formatDisplayTime(date);
  return {
    timestamp: `${displayDate}, ${displayTime}`,
    isoDate: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    displayDate,
    displayTime,
  };
}

export function getCurrentWitaInputValues(date = new Date()): {
  isoDate: string;
  isoTime: string;
} {
  const parts = getWitaParts(date);
  return {
    isoDate: `${parts.year}-${pad(parts.monthIndex + 1)}-${pad(parts.day)}`,
    isoTime: `${parts.hour}:${parts.minute}`,
  };
}

export function formatDateInputToDisplay(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return '';

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return '';
  }

  return `${pad(day)} ${MONTH_LABELS_ID[month - 1]} ${year}`;
}

export function formatTimeInputToDisplay(value: string): string {
  const match = /^(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/.exec(value);
  if (!match) return '';

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  const second = Number(match[3] ?? 0);
  if (hour > 23 || minute > 59 || second > 59) return '';
  return `${pad(hour)}:${pad(minute)} WITA`;
}

export interface MonthBucket {
  key: string;
  label: string;
  year: number;
  monthIndex: number;
}

export function buildMonthBuckets(now = new Date(), count = 6): MonthBucket[] {
  const buckets: MonthBucket[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const label = `${MONTH_LABELS_ID[monthDate.getMonth()]} ${monthDate.getFullYear()}`;
    buckets.push({
      key: label,
      label,
      year: monthDate.getFullYear(),
      monthIndex: monthDate.getMonth(),
    });
  }
  return buckets;
}

export function getCurrentMonthBuckets(count = 6): MonthBucket[] {
  return buildMonthBuckets(new Date(), count);
}

const WITA_TIME_ZONE = 'Asia/Makassar';

function getWitaParts(date: Date) {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: WITA_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const parts = formatter.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '00';
  return {
    year: Number(get('year')),
    monthIndex: Number(get('month')) - 1,
    day: Number(get('day')),
    hour: get('hour'),
    minute: get('minute'),
  };
}

export function formatIsoToDisplayDate(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return '-';
  const parts = getWitaParts(date);
  return `${pad(parts.day)} ${MONTH_LABELS_ID[parts.monthIndex]} ${parts.year}`;
}

export function formatIsoToDisplayTimestamp(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return '-';
  const parts = getWitaParts(date);
  return `${pad(parts.day)} ${MONTH_LABELS_ID[parts.monthIndex]} ${parts.year}, ${parts.hour}:${parts.minute} WITA`;
}

export function getIsoDateInWita(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return '';
  const parts = getWitaParts(date);
  return `${parts.year}-${pad(parts.monthIndex + 1)}-${pad(parts.day)}`;
}
