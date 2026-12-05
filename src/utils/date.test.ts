import { describe, expect, it } from 'vitest';
import {
  buildMonthBuckets,
  formatDateInputToDisplay,
  formatDisplayDate,
  formatDisplayTime,
  formatTimeInputToDisplay,
  getCurrentTimeLabels,
  getCurrentWitaInputValues,
} from './date';

describe('date utils', () => {
  it('formats tanggal dan waktu tampilan Indonesia', () => {
    const sample = new Date(2026, 11, 5, 9, 7, 0);
    expect(formatDisplayDate(sample)).toBe('05 Des 2026');
    expect(formatDisplayTime(sample)).toBe('09:07 WITA');
    expect(getCurrentTimeLabels(sample)).toEqual({
      timestamp: '05 Des 2026, 09:07 WITA',
      isoDate: '2026-12-05',
      displayDate: '05 Des 2026',
      displayTime: '09:07 WITA',
    });
  });

  it('membangun bucket enam bulan terakhir termasuk bulan berjalan', () => {
    const buckets = buildMonthBuckets(new Date(2026, 11, 5), 6);
    expect(buckets.map((bucket) => bucket.label)).toEqual([
      'Jul 2026',
      'Agu 2026',
      'Sep 2026',
      'Okt 2026',
      'Nov 2026',
      'Des 2026',
    ]);
    expect(buckets[5].monthIndex).toBe(11);
    expect(buckets[5].year).toBe(2026);
  });

  it('memformat tanggal dan waktu input database tanpa menerima nilai tidak valid', () => {
    expect(formatDateInputToDisplay('2026-12-05')).toBe('05 Des 2026');
    expect(formatDateInputToDisplay('2026-02-30')).toBe('');
    expect(formatTimeInputToDisplay('14:15:00')).toBe('14:15 WITA');
    expect(formatTimeInputToDisplay('25:15')).toBe('');
  });

  it('menghasilkan nilai tanggal dan waktu input dalam zona WITA', () => {
    expect(getCurrentWitaInputValues(new Date('2026-12-05T01:07:00.000Z'))).toEqual({
      isoDate: '2026-12-05',
      isoTime: '09:07',
    });
  });

  it('menyeberangi batas tahun saat mundur bulan', () => {
    const buckets = buildMonthBuckets(new Date(2026, 0, 15), 3);
    expect(buckets.map((bucket) => bucket.label)).toEqual(['Nov 2025', 'Des 2025', 'Jan 2026']);
    expect(buckets[0].year).toBe(2025);
    expect(buckets[2].monthIndex).toBe(0);
  });
});
