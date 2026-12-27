import { describe, expect, it } from 'vitest';
import {
  PAGE_SIZE_TOLERANCE_PT,
  PDF_HEADER_SCAN_BYTES,
  STANDARD_PAGE_SIZES,
  cleanMetadataValue,
  formatPdfDate,
  matchStandardPageSize,
  parsePdfDate,
  pdfHeaderVersion,
  summarisePageSizes,
} from './pdf-metadata-viewer';

function ascii(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

function iso(value: unknown): string | null {
  const parsed = parsePdfDate(value);
  return parsed ? parsed.toISOString() : null;
}

describe('pdfHeaderVersion', () => {
  it('reads the version from a standard %PDF- header', () => {
    expect(pdfHeaderVersion(ascii('%PDF-1.4\n%âãÏÓ\n1 0 obj'))).toBe('1.4');
    expect(pdfHeaderVersion(ascii('%PDF-1.7\r\n'))).toBe('1.7');
    expect(pdfHeaderVersion(ascii('%PDF-2.0\n'))).toBe('2.0');
    expect(pdfHeaderVersion(ascii('%PDF-1.0'))).toBe('1.0');
    expect(pdfHeaderVersion(ascii('%PDF-1.3 %PDF-1.7'))).toBe('1.3');
  });

  it('finds a header that appears after leading junk inside the first 1024 bytes', () => {
    const junk = 'x'.repeat(PDF_HEADER_SCAN_BYTES - 100);
    expect(pdfHeaderVersion(ascii(`${junk}%PDF-1.5\n`))).toBe('1.5');
  });

  it('ignores headers that start beyond the first 1024 bytes', () => {
    const junk = 'x'.repeat(PDF_HEADER_SCAN_BYTES + 10);
    expect(pdfHeaderVersion(ascii(`${junk}%PDF-1.5\n`))).toBeNull();
  });

  it('returns null when the bytes contain no complete header', () => {
    expect(pdfHeaderVersion(new Uint8Array(0))).toBeNull();
    expect(pdfHeaderVersion(ascii('not a pdf at all'))).toBeNull();
    expect(pdfHeaderVersion(ascii('%PDF-'))).toBeNull();
    expect(pdfHeaderVersion(ascii('%PDF-1'))).toBeNull();
    expect(pdfHeaderVersion(ascii('PDF-1.7'))).toBeNull();
    expect(pdfHeaderVersion(ascii('%PDF-x.y'))).toBeNull();
  });
});

describe('matchStandardPageSize', () => {
  it('recognises A4, Letter and Legal in portrait and landscape', () => {
    expect(matchStandardPageSize(595.28, 841.89)).toBe('A4');
    expect(matchStandardPageSize(841.89, 595.28)).toBe('A4');
    expect(matchStandardPageSize(612, 792)).toBe('Letter');
    expect(matchStandardPageSize(792, 612)).toBe('Letter');
    expect(matchStandardPageSize(612, 1008)).toBe('Legal');
    expect(matchStandardPageSize(1008, 612)).toBe('Legal');
  });

  it('accepts sizes within the tolerance and rejects anything further away', () => {
    expect(PAGE_SIZE_TOLERANCE_PT).toBe(6);
    expect(matchStandardPageSize(596, 842)).toBe('A4');
    expect(matchStandardPageSize(590, 836)).toBe('A4');
    expect(matchStandardPageSize(595.28 - 6, 841.89 + 6)).toBe('A4');
    expect(matchStandardPageSize(595.28 - 6.5, 841.89)).toBeNull();
    expect(matchStandardPageSize(595.28, 841.89 + 6.5)).toBeNull();
  });

  it('does not confuse sizes that sit between standards', () => {
    expect(matchStandardPageSize(612, 800)).toBeNull();
    expect(matchStandardPageSize(600, 600)).toBeNull();
    expect(matchStandardPageSize(420, 595)).toBeNull();
  });

  it('returns null for invalid dimensions', () => {
    expect(matchStandardPageSize(0, 841.89)).toBeNull();
    expect(matchStandardPageSize(595.28, -841.89)).toBeNull();
    expect(matchStandardPageSize(Number.NaN, 841.89)).toBeNull();
    expect(matchStandardPageSize(595.28, Number.POSITIVE_INFINITY)).toBeNull();
  });

  it('lists the three standard presets in portrait orientation', () => {
    expect(STANDARD_PAGE_SIZES.map((size) => size.name)).toEqual(['A4', 'Letter', 'Legal']);
    for (const preset of STANDARD_PAGE_SIZES) {
      expect(preset.widthPt).toBeLessThan(preset.heightPt);
    }
    expect(STANDARD_PAGE_SIZES[0].millimetres).toBe('210 × 297 mm');
  });
});

describe('summarisePageSizes', () => {
  it('returns an empty list when there are no usable sizes', () => {
    expect(summarisePageSizes([])).toEqual([]);
    expect(summarisePageSizes([{ width: 0, height: 500 }])).toEqual([]);
    expect(summarisePageSizes([{ width: Number.NaN, height: 500 }])).toEqual([]);
  });

  it('labels standard sizes, counts them and computes shares', () => {
    const summary = summarisePageSizes([
      { width: 595.28, height: 841.89 },
      { width: 595.28, height: 841.89 },
      { width: 595.28, height: 841.89 },
      { width: 612, height: 792 },
    ]);
    expect(summary).toHaveLength(2);
    expect(summary[0]).toEqual({
      widthPt: 595.3,
      heightPt: 841.9,
      label: 'A4',
      millimetres: '210 × 297 mm',
      points: '595.3 × 841.9 pt',
      orientation: 'portrait',
      count: 3,
      share: 0.75,
    });
    expect(summary[1].label).toBe('Letter');
    expect(summary[1].count).toBe(1);
    expect(summary[1].share).toBe(0.25);
    expect(summary[1].points).toBe('612 × 792 pt');
  });

  it('uses millimetres as the label and keeps point dimensions for non-standard sizes', () => {
    const [entry] = summarisePageSizes([{ width: 500, height: 700 }]);
    expect(entry.label).toBe('176 × 247 mm');
    expect(entry.millimetres).toBe('176 × 247 mm');
    expect(entry.points).toBe('500 × 700 pt');
    expect(entry.orientation).toBe('portrait');
    expect(entry.count).toBe(1);
    expect(entry.share).toBe(1);
  });

  it('keeps portrait and landscape versions of the same paper as separate rows', () => {
    const summary = summarisePageSizes([
      { width: 595.28, height: 841.89 },
      { width: 841.89, height: 595.28 },
      { width: 841.89, height: 595.28 },
    ]);
    expect(summary).toHaveLength(2);
    expect(summary[0].label).toBe('A4');
    expect(summary[0].orientation).toBe('landscape');
    expect(summary[0].count).toBe(2);
    expect(summary[1].orientation).toBe('portrait');
    expect(summary[1].count).toBe(1);
  });

  it('groups sizes that round to the same tenth of a point', () => {
    const [entry, ...rest] = summarisePageSizes([
      { width: 595.28, height: 841.89 },
      { width: 595.27, height: 841.88 },
      { width: 595.31, height: 841.94 },
    ]);
    expect(rest).toEqual([]);
    expect(entry.count).toBe(3);
    expect(entry.widthPt).toBe(595.3);
    expect(entry.heightPt).toBe(841.9);
  });

  it('sorts by count, then area, then width, and skips invalid sizes', () => {
    const summary = summarisePageSizes([
      { width: 300, height: 400 },
      { width: 612, height: 1008 },
      { width: 612, height: 1008 },
      { width: 300, height: 400 },
      { width: 500, height: 500 },
      { width: -1, height: 500 },
    ]);
    expect(summary.map((entry) => [entry.widthPt, entry.heightPt, entry.count])).toEqual([
      [612, 1008, 2],
      [300, 400, 2],
      [500, 500, 1],
    ]);
    const totalShare = summary.reduce((sum, entry) => sum + entry.share, 0);
    expect(totalShare).toBeCloseTo(1, 10);
  });

  it('handles square pages', () => {
    const [entry] = summarisePageSizes([{ width: 500, height: 500 }]);
    expect(entry.orientation).toBe('square');
  });
});

describe('parsePdfDate', () => {
  it('parses the full D:YYYYMMDDHHmmSS form in UTC', () => {
    expect(iso('D:20240115103000Z')).toBe('2024-01-15T10:30:00.000Z');
    expect(iso('D:20240115103000')).toBe('2024-01-15T10:30:00.000Z');
    expect(iso('D:202401151030')).toBe('2024-01-15T10:30:00.000Z');
    expect(iso('20240115103000Z')).toBe('2024-01-15T10:30:00.000Z');
  });

  it('applies positive and negative timezone offsets', () => {
    expect(iso("D:20240115103000+05'30'")).toBe('2024-01-15T05:00:00.000Z');
    expect(iso("D:20240115103000-08'00'")).toBe('2024-01-15T18:30:00.000Z');
    expect(iso('D:20240115103000+0530')).toBe('2024-01-15T05:00:00.000Z');
    expect(iso("D:20240101001500+05'30'")).toBe('2023-12-31T18:45:00.000Z');
    expect(iso("D:20241231235959-02'00'")).toBe('2025-01-01T01:59:59.000Z');
    expect(iso("D:20240115103000Z00'00'")).toBe('2024-01-15T10:30:00.000Z');
    expect(iso("D:20240115103000+00'45'")).toBe('2024-01-15T09:45:00.000Z');
  });

  it('fills in defaults for omitted date and time parts', () => {
    expect(iso('D:20240115')).toBe('2024-01-15T00:00:00.000Z');
    expect(iso('D:202401')).toBe('2024-01-01T00:00:00.000Z');
    expect(iso('D:2024')).toBe('2024-01-01T00:00:00.000Z');
    expect(iso('D:2024011512')).toBe('2024-01-15T12:00:00.000Z');
  });

  it('validates calendar days including leap years', () => {
    expect(iso('D:20240229120000Z')).toBe('2024-02-29T12:00:00.000Z');
    expect(iso('D:20230229120000Z')).toBeNull();
    expect(iso('D:20240230000000Z')).toBeNull();
    expect(iso('D:20240431235959Z')).toBeNull();
    expect(iso('D:20241231235959Z')).toBe('2024-12-31T23:59:59.000Z');
    expect(iso('D:21000229000000Z')).toBeNull();
    expect(iso('D:20000229000000Z')).toBe('2000-02-29T00:00:00.000Z');
  });

  it('rejects out-of-range fields', () => {
    expect(iso('D:20240015103000Z')).toBeNull();
    expect(iso('D:20241315103000Z')).toBeNull();
    expect(iso('D:20240100103000Z')).toBeNull();
    expect(iso('D:20240132103000Z')).toBeNull();
    expect(iso('D:20240115243000Z')).toBeNull();
    expect(iso('D:20240115106000Z')).toBeNull();
    expect(iso('D:20240115103060Z')).toBeNull();
    expect(iso("D:20240115103000+24'00'")).toBeNull();
    expect(iso("D:20240115103000-05'60'")).toBeNull();
  });

  it('rejects malformed or non-date input', () => {
    for (const bad of [
      '',
      '   ',
      'not a date',
      'D:',
      'D:2024-01-15',
      'D:202401151',
      'D:20240115103000+05:30',
      'D:20240115103000Z trailing',
      'D:20240115103000+05\'3',
      'year 2024',
      'D:202413',
    ]) {
      expect(iso(bad)).toBeNull();
    }
    expect(iso(null)).toBeNull();
    expect(iso(undefined)).toBeNull();
    expect(iso(1700000000000)).toBeNull();
    expect(iso({})).toBeNull();
  });

  it('trims surrounding whitespace', () => {
    expect(iso('  D:20240115103000Z\n')).toBe('2024-01-15T10:30:00.000Z');
  });

  it('accepts valid Date instances as copies and rejects invalid ones', () => {
    const original = new Date('2024-05-06T07:08:09.000Z');
    const parsed = parsePdfDate(original);
    expect(parsed).not.toBeNull();
    expect(parsed).not.toBe(original);
    expect(parsed?.getTime()).toBe(original.getTime());
    expect(parsePdfDate(new Date('not a date'))).toBeNull();
  });
});

describe('formatPdfDate', () => {
  it('formats an instant as a readable UTC timestamp', () => {
    expect(formatPdfDate(new Date('2024-01-15T05:00:00.000Z'))).toBe('15 Jan 2024, 05:00 UTC');
    expect(formatPdfDate(new Date('2023-12-31T23:59:00.000Z'))).toBe('31 Dec 2023, 23:59 UTC');
    expect(formatPdfDate(new Date('2024-07-04T09:05:00.000Z'))).toBe('4 Jul 2024, 09:05 UTC');
  });

  it('includes seconds only when they are not zero', () => {
    expect(formatPdfDate(new Date('2024-01-15T05:00:09.000Z'))).toBe('15 Jan 2024, 05:00:09 UTC');
    expect(formatPdfDate(new Date('2024-01-15T05:00:00.000Z'))).toBe('15 Jan 2024, 05:00 UTC');
  });

  it('round-trips a parsed PDF date', () => {
    expect(formatPdfDate(parsePdfDate("D:20240115103000+05'30'"))).toBe('15 Jan 2024, 05:00 UTC');
  });

  it('returns null for missing or invalid dates', () => {
    expect(formatPdfDate(null)).toBeNull();
    expect(formatPdfDate(undefined)).toBeNull();
    expect(formatPdfDate(new Date('not a date'))).toBeNull();
  });
});

describe('cleanMetadataValue', () => {
  it('trims text and collapses whitespace and control characters', () => {
    expect(cleanMetadataValue('  Annual\n Report\t2024  ')).toBe('Annual Report 2024');
    expect(cleanMetadataValue('Line one\r\nLine two')).toBe('Line one Line two');
    expect(cleanMetadataValue('a\u0000\u0007b')).toBe('a b');
  });

  it('keeps non-ASCII text intact', () => {
    expect(cleanMetadataValue('Café — résumé 日本語')).toBe('Café — résumé 日本語');
  });

  it('returns null for empty or non-string values', () => {
    expect(cleanMetadataValue('')).toBeNull();
    expect(cleanMetadataValue('   \n\t ')).toBeNull();
    expect(cleanMetadataValue('\u0000\u0001')).toBeNull();
    expect(cleanMetadataValue(undefined)).toBeNull();
    expect(cleanMetadataValue(null)).toBeNull();
  });
});
