import { describe, expect, it } from 'vitest';
import {
  FILE_SIZE_UNITS,
  TRANSFER_SPEEDS,
  convertFileSize,
  convertFileSizeAll,
  formatFileSizeNumber,
  formatTransferTime,
  getFileSizeUnit,
  isFileSizeUnit,
  transferSeconds,
} from './file-size-converter';

describe('FILE_SIZE_UNITS', () => {
  it('lists six decimal units followed by five binary units', () => {
    expect(FILE_SIZE_UNITS.map((u) => u.id)).toEqual([
      'b',
      'kb',
      'mb',
      'gb',
      'tb',
      'pb',
      'kib',
      'mib',
      'gib',
      'tib',
      'pib',
    ]);
    expect(FILE_SIZE_UNITS.map((u) => u.symbol)).toEqual([
      'B',
      'KB',
      'MB',
      'GB',
      'TB',
      'PB',
      'KiB',
      'MiB',
      'GiB',
      'TiB',
      'PiB',
    ]);
    expect(new Set(FILE_SIZE_UNITS.map((u) => u.id)).size).toBe(FILE_SIZE_UNITS.length);
    expect(new Set(FILE_SIZE_UNITS.map((u) => u.symbol)).size).toBe(FILE_SIZE_UNITS.length);
  });

  it('uses exact 1,000-based factors for decimal SI units', () => {
    expect(getFileSizeUnit('b')?.bytes).toBe(1);
    expect(getFileSizeUnit('kb')?.bytes).toBe(1_000);
    expect(getFileSizeUnit('mb')?.bytes).toBe(1_000_000);
    expect(getFileSizeUnit('gb')?.bytes).toBe(1_000_000_000);
    expect(getFileSizeUnit('tb')?.bytes).toBe(1_000_000_000_000);
    expect(getFileSizeUnit('pb')?.bytes).toBe(1_000_000_000_000_000);
    for (const unit of FILE_SIZE_UNITS.filter((u) => u.system === 'Decimal SI')) {
      expect(unit.step).toBe(1000);
    }
  });

  it('uses exact 1,024-based factors for binary IEC units', () => {
    expect(getFileSizeUnit('kib')?.bytes).toBe(1_024);
    expect(getFileSizeUnit('mib')?.bytes).toBe(1_048_576);
    expect(getFileSizeUnit('gib')?.bytes).toBe(1_073_741_824);
    expect(getFileSizeUnit('tib')?.bytes).toBe(1_099_511_627_776);
    expect(getFileSizeUnit('pib')?.bytes).toBe(1_125_899_906_842_624);
    for (const unit of FILE_SIZE_UNITS.filter((u) => u.system === 'Binary IEC')) {
      expect(unit.step).toBe(1024);
    }
  });

  it('guards unit ids at runtime', () => {
    expect(isFileSizeUnit('gib')).toBe(true);
    expect(isFileSizeUnit('b')).toBe(true);
    expect(isFileSizeUnit('GB')).toBe(false);
    expect(isFileSizeUnit('k')).toBe(false);
    expect(isFileSizeUnit('')).toBe(false);
    expect(getFileSizeUnit('megabyte')).toBeUndefined();
  });
});

describe('convertFileSize', () => {
  it('converts inside the decimal family by powers of 1,000', () => {
    expect(convertFileSize(1, 'kb', 'b')).toBe(1_000);
    expect(convertFileSize(1, 'mb', 'kb')).toBe(1_000);
    expect(convertFileSize(1, 'gb', 'mb')).toBe(1_000);
    expect(convertFileSize(1, 'tb', 'gb')).toBe(1_000);
    expect(convertFileSize(1, 'pb', 'tb')).toBe(1_000);
    expect(convertFileSize(2.5, 'gb', 'mb')).toBe(2_500);
    expect(convertFileSize(500, 'mb', 'gb')).toBe(0.5);
    expect(convertFileSize(1, 'pb', 'b')).toBe(1_000_000_000_000_000);
  });

  it('converts inside the binary family by powers of 1,024', () => {
    expect(convertFileSize(1, 'kib', 'b')).toBe(1_024);
    expect(convertFileSize(1, 'mib', 'kib')).toBe(1_024);
    expect(convertFileSize(1, 'gib', 'mib')).toBe(1_024);
    expect(convertFileSize(1, 'tib', 'gib')).toBe(1_024);
    expect(convertFileSize(1, 'pib', 'tib')).toBe(1_024);
    expect(convertFileSize(1, 'gib', 'b')).toBe(1_073_741_824);
    expect(convertFileSize(0.5, 'gib', 'mib')).toBe(512);
    expect(convertFileSize(1, 'pib', 'b')).toBe(1_125_899_906_842_624);
  });

  it('keeps decimal and binary units apart', () => {
    expect(convertFileSize(1, 'gb', 'gib')).toBeCloseTo(0.9313225746154785, 14);
    expect(convertFileSize(1, 'gib', 'gb')).toBeCloseTo(1.073741824, 12);
    expect(convertFileSize(1, 'kb', 'kib')).toBeCloseTo(0.9765625, 12);
    expect(convertFileSize(1, 'kib', 'kb')).toBeCloseTo(1.024, 12);
    expect(convertFileSize(1, 'tb', 'tib')).toBeCloseTo(0.9094947017729282, 14);
    expect(convertFileSize(1, 'pb', 'pib')).toBeCloseTo(0.8881784197001252, 14);
    expect(convertFileSize(1, 'gb', 'gib')!).toBeLessThan(1);
    expect(convertFileSize(1, 'gib', 'gb')!).toBeGreaterThan(1);
  });

  it('returns the value unchanged for identical units', () => {
    for (const unit of FILE_SIZE_UNITS) {
      expect(convertFileSize(12.5, unit.id, unit.id)).toBe(12.5);
      expect(convertFileSize(0, unit.id, unit.id)).toBe(0);
    }
  });

  it('round-trips across every ordered pair of units', () => {
    for (const from of FILE_SIZE_UNITS) {
      for (const to of FILE_SIZE_UNITS) {
        const forward = convertFileSize(1, from.id, to.id);
        expect(forward).not.toBeNull();
        const back = convertFileSize(forward!, to.id, from.id);
        expect(back).not.toBeNull();
        expect(back!).toBeCloseTo(1, 10);
      }
    }
  });

  it('handles zero, decimals and negative values', () => {
    expect(convertFileSize(0, 'gb', 'mib')).toBe(0);
    expect(convertFileSize(1.5, 'mb', 'b')).toBe(1_500_000);
    expect(convertFileSize(-1, 'gb', 'mib')).toBeCloseTo(-953.67431640625, 10);
    expect(convertFileSize(-1024, 'b', 'kib')).toBe(-1);
    expect(Object.is(convertFileSize(-0, 'gb', 'mb'), 0)).toBe(true);
  });

  it('rejects unknown, non-canonical or non-finite input', () => {
    expect(convertFileSize(1, 'gigabyte', 'mb')).toBeNull();
    expect(convertFileSize(1, 'gb', 'GIB')).toBeNull();
    expect(convertFileSize(1, 'GB', 'MiB')).toBeNull();
    expect(convertFileSize(1, '', 'b')).toBeNull();
    expect(convertFileSize(Number.NaN, 'gb', 'mb')).toBeNull();
    expect(convertFileSize(Number.POSITIVE_INFINITY, 'gb', 'mb')).toBeNull();
    expect(convertFileSize(1e308, 'pb', 'b')).toBeNull();
    expect(convertFileSize(1e308, 'pib', 'b')).toBeNull();
  });
});

describe('convertFileSizeAll', () => {
  it('returns one row per unit in display order', () => {
    const rows = convertFileSizeAll(1, 'gb');
    expect(rows).not.toBeNull();
    expect(rows!.map((row) => row.unit)).toEqual(FILE_SIZE_UNITS.map((unit) => unit.id));
    expect(rows!.map((row) => row.formatted)).toEqual([
      '1,000,000,000',
      '1,000,000',
      '1,000',
      '1',
      '0.001',
      '0.000001',
      '976,562.5',
      '953.67432',
      '0.93132257',
      '0.0009094947',
      '8.8817842e-7',
    ]);
  });

  it('tags each row with its decimal or binary system', () => {
    const rows = convertFileSizeAll(1, 'gib')!;
    const byUnit = Object.fromEntries(rows.map((row) => [row.unit, row]));
    expect(byUnit.b.system).toBe('Decimal SI');
    expect(byUnit.kb.system).toBe('Decimal SI');
    expect(byUnit.gb.system).toBe('Decimal SI');
    expect(byUnit.kib.system).toBe('Binary IEC');
    expect(byUnit.gib.system).toBe('Binary IEC');
    expect(byUnit.gb.formatted).toBe('1.0737418');
    expect(byUnit.mb.formatted).toBe('1,073.7418');
    expect(byUnit.mib.value).toBe(1024);
    expect(byUnit.mib.formatted).toBe('1,024');
    expect(byUnit.b.formatted).toBe('1,073,741,824');
  });

  it('produces the expected row for one petabyte', () => {
    const rows = convertFileSizeAll(1, 'pb')!;
    const byUnit = Object.fromEntries(rows.map((row) => [row.unit, row]));
    expect(byUnit.b.formatted).toBe('1,000,000,000,000,000');
    expect(byUnit.pib.formatted).toBe('0.88817842');
    expect(byUnit.tib.formatted).toBe('909.4947');
    expect(byUnit.gib.formatted).toBe('931,322.57');
  });

  it('agrees with convertFileSize for every row', () => {
    const rows = convertFileSizeAll(2.5, 'tib')!;
    for (const row of rows) {
      expect(row.value).toBeCloseTo(convertFileSize(2.5, 'tib', row.unit)!, 9);
      expect(row.formatted).toBe(formatFileSizeNumber(row.value));
    }
  });

  it('returns zero rows for zero input', () => {
    const rows = convertFileSizeAll(0, 'pib')!;
    expect(rows).toHaveLength(FILE_SIZE_UNITS.length);
    expect(rows.every((row) => row.value === 0 && row.formatted === '0')).toBe(true);
  });

  it('returns null for invalid input, unknown units or overflow', () => {
    expect(convertFileSizeAll(1, 'gigabytes')).toBeNull();
    expect(convertFileSizeAll(Number.NaN, 'gb')).toBeNull();
    expect(convertFileSizeAll(Number.NEGATIVE_INFINITY, 'gb')).toBeNull();
    expect(convertFileSizeAll(1e308, 'pb')).toBeNull();
    expect(convertFileSizeAll(1e308, 'pib')).toBeNull();
  });
});

describe('formatFileSizeNumber', () => {
  it('formats ordinary sizes with up to eight significant digits', () => {
    expect(formatFileSizeNumber(0)).toBe('0');
    expect(formatFileSizeNumber(-0)).toBe('0');
    expect(formatFileSizeNumber(953.67431640625)).toBe('953.67432');
    expect(formatFileSizeNumber(0.1 + 0.2)).toBe('0.3');
    expect(formatFileSizeNumber(1 / 3)).toBe('0.33333333');
    expect(formatFileSizeNumber(-953.67431640625)).toBe('-953.67432');
  });

  it('keeps every digit of safe integers such as byte counts', () => {
    expect(formatFileSizeNumber(1024)).toBe('1,024');
    expect(formatFileSizeNumber(1_000_000)).toBe('1,000,000');
    expect(formatFileSizeNumber(1_000_000_000)).toBe('1,000,000,000');
    expect(formatFileSizeNumber(1_000_000_000_000_000)).toBe('1,000,000,000,000,000');
    expect(formatFileSizeNumber(1_125_899_906_842_624)).toBe('1,125,899,906,842,624');
  });

  it('uses exponent notation for tiny and enormous values', () => {
    expect(formatFileSizeNumber(1e-7)).toBe('1e-7');
    expect(formatFileSizeNumber(8.8817842e-7)).toBe('8.8817842e-7');
    expect(formatFileSizeNumber(1e-6)).toBe('0.000001');
    expect(formatFileSizeNumber(1.23456789e21)).toBe('1.2345679e+21');
    expect(formatFileSizeNumber(2 ** 53)).toBe('9.0071993e+15');
  });

  it('never returns NaN or Infinity for non-finite input', () => {
    expect(formatFileSizeNumber(Number.NaN)).toBe('—');
    expect(formatFileSizeNumber(Number.POSITIVE_INFINITY)).toBe('—');
    expect(formatFileSizeNumber(Number.NEGATIVE_INFINITY)).toBe('—');
  });
});

describe('transferSeconds', () => {
  it('converts bytes to seconds using eight bits per byte and decimal megabits', () => {
    expect(transferSeconds(1_000_000, 8)).toBe(1); // 8,000,000 bits ÷ 8 Mbps
    expect(transferSeconds(1_000_000_000, 1000)).toBe(8); // 1 GB over 1 Gbps
    expect(transferSeconds(1_000_000_000, 25)).toBe(320); // 1 GB over 25 Mbps
    expect(transferSeconds(1_000_000_000, 100)).toBe(80);
    expect(transferSeconds(5_000_000_000, 5)).toBe(8000);
    expect(transferSeconds(125_000, 1)).toBeCloseTo(1, 12); // 1 Mbit ÷ 1 Mbps
  });

  it('uses 1,000,000 bits per megabit, not 1,048,576', () => {
    // 1 MiB at 1 Mbps is 8,388,608 bits ÷ 1,000,000 = 8.388608 s.
    expect(transferSeconds(1024 * 1024, 1)).toBeCloseTo(8.388608, 12);
    // 1 MB at 1 Mbps is exactly 8 s.
    expect(transferSeconds(1_000_000, 1)).toBe(8);
  });

  it('scales linearly with size and inversely with speed', () => {
    expect(transferSeconds(2_000_000, 50)).toBe(transferSeconds(1_000_000, 50)! * 2);
    expect(transferSeconds(1_000_000, 100)).toBe(transferSeconds(1_000_000, 50)! / 2);
  });

  it('returns zero for an empty file', () => {
    expect(transferSeconds(0, 100)).toBe(0);
  });

  it('returns null for negative sizes, non-positive speeds or non-finite input', () => {
    expect(transferSeconds(-1, 100)).toBeNull();
    expect(transferSeconds(1000, 0)).toBeNull();
    expect(transferSeconds(1000, -25)).toBeNull();
    expect(transferSeconds(Number.NaN, 100)).toBeNull();
    expect(transferSeconds(1000, Number.POSITIVE_INFINITY)).toBeNull();
    expect(transferSeconds(Number.POSITIVE_INFINITY, 100)).toBeNull();
    expect(transferSeconds(1e308, 1)).toBeNull();
  });
});

describe('formatTransferTime', () => {
  it('shows seconds with one decimal below one minute', () => {
    expect(formatTransferTime(3.2)).toBe('3.2 s');
    expect(formatTransferTime(0.06)).toBe('0.1 s');
    expect(formatTransferTime(8)).toBe('8.0 s');
    expect(formatTransferTime(45.25)).toBe('45.3 s');
    expect(formatTransferTime(59.9)).toBe('59.9 s');
  });

  it('shows zero and sub-tenth-of-a-second values without NaN', () => {
    expect(formatTransferTime(0)).toBe('0 s');
    expect(formatTransferTime(0.01)).toBe('< 0.1 s');
    expect(formatTransferTime(0.049)).toBe('< 0.1 s');
  });

  it('shows minutes and seconds below one hour', () => {
    expect(formatTransferTime(133)).toBe('2 min 13 s');
    expect(formatTransferTime(60)).toBe('1 min');
    expect(formatTransferTime(80)).toBe('1 min 20 s');
    expect(formatTransferTime(320)).toBe('5 min 20 s');
    expect(formatTransferTime(59.96)).toBe('1 min');
    expect(formatTransferTime(3599)).toBe('59 min 59 s');
    expect(formatTransferTime(3599.6)).toBe('1 h');
    expect(formatTransferTime(3599.99)).toBe('1 h');
  });

  it('shows hours and minutes below one day', () => {
    expect(formatTransferTime(6120)).toBe('1 h 42 min');
    expect(formatTransferTime(3600)).toBe('1 h');
    expect(formatTransferTime(8000)).toBe('2 h 13 min');
    expect(formatTransferTime(3660)).toBe('1 h 1 min');
  });

  it('shows days and hours for very long transfers', () => {
    expect(formatTransferTime(86400)).toBe('1 d');
    expect(formatTransferTime(90000)).toBe('1 d 1 h');
    expect(formatTransferTime(90061)).toBe('1 d 1 h');
    expect(formatTransferTime(1_600_000_000)).toBe('18,518 d 12 h');
  });

  it('returns a dash for negative or non-finite durations', () => {
    expect(formatTransferTime(-1)).toBe('—');
    expect(formatTransferTime(Number.NaN)).toBe('—');
    expect(formatTransferTime(Number.POSITIVE_INFINITY)).toBe('—');
  });
});

describe('TRANSFER_SPEEDS', () => {
  it('covers 5 Mbps through 1 Gbps with decimal megabit rates', () => {
    expect(TRANSFER_SPEEDS.map((s) => s.mbps)).toEqual([5, 25, 50, 100, 500, 1000]);
    expect(TRANSFER_SPEEDS.map((s) => s.label)).toEqual([
      '5 Mbps',
      '25 Mbps',
      '50 Mbps',
      '100 Mbps',
      '500 Mbps',
      '1 Gbps',
    ]);
    expect(new Set(TRANSFER_SPEEDS.map((s) => s.id)).size).toBe(TRANSFER_SPEEDS.length);
  });

  it('produces readable transfer times for a 1 GB file on every link', () => {
    const rowText = TRANSFER_SPEEDS.map((speed) =>
      formatTransferTime(transferSeconds(1_000_000_000, speed.mbps)!),
    );
    expect(rowText).toEqual(['26 min 40 s', '5 min 20 s', '2 min 40 s', '1 min 20 s', '16.0 s', '8.0 s']);
  });
});
