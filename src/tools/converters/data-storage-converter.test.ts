import { describe, expect, it } from 'vitest';
import {
  DATA_STORAGE_BASE_UNIT,
  DATA_STORAGE_UNITS,
  convertDataStorage,
  convertDataStorageAll,
  formatDataStorage,
  getDataStorageUnit,
  isDataStorageUnit,
} from './data-storage-converter';

describe('DATA_STORAGE_UNITS', () => {
  it('lists all 12 data storage units in the documented order', () => {
    expect(DATA_STORAGE_UNITS.map((u) => u.id)).toEqual([
      'bit',
      'byte',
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
    expect(new Set(DATA_STORAGE_UNITS.map((u) => u.symbol)).size).toBe(12);
    expect(DATA_STORAGE_UNITS.every((u) => u.label.length > 0 && u.factor > 0)).toBe(true);
    expect(DATA_STORAGE_BASE_UNIT).toBe('byte');
  });

  it('uses 1,000-based decimal SI factors', () => {
    expect(getDataStorageUnit('kb')?.factor).toBe(1_000);
    expect(getDataStorageUnit('mb')?.factor).toBe(1_000_000);
    expect(getDataStorageUnit('gb')?.factor).toBe(1_000_000_000);
    expect(getDataStorageUnit('tb')?.factor).toBe(1_000_000_000_000);
    expect(getDataStorageUnit('pb')?.factor).toBe(1_000_000_000_000_000);
  });

  it('uses 1,024-based binary IEC factors', () => {
    expect(getDataStorageUnit('kib')?.factor).toBe(1_024);
    expect(getDataStorageUnit('mib')?.factor).toBe(1_048_576);
    expect(getDataStorageUnit('gib')?.factor).toBe(1_073_741_824);
    expect(getDataStorageUnit('tib')?.factor).toBe(1_099_511_627_776);
    expect(getDataStorageUnit('pib')?.factor).toBe(1_125_899_906_842_624);
  });

  it('labels the decimal and binary families apart', () => {
    expect(getDataStorageUnit('bit')?.group).toBe('Base units');
    expect(getDataStorageUnit('byte')?.group).toBe('Base units');
    expect(getDataStorageUnit('bit')?.factor).toBe(0.125);
    expect(getDataStorageUnit('byte')?.factor).toBe(1);

    const decimal = DATA_STORAGE_UNITS.filter((u) => u.group === 'Decimal (SI)');
    expect(decimal.map((u) => u.id)).toEqual(['kb', 'mb', 'gb', 'tb', 'pb']);
    expect(decimal.every((u) => u.label.includes('(decimal)'))).toBe(true);

    const binary = DATA_STORAGE_UNITS.filter((u) => u.group === 'Binary (IEC)');
    expect(binary.map((u) => u.id)).toEqual(['kib', 'mib', 'gib', 'tib', 'pib']);
    expect(binary.every((u) => u.label.includes('(binary)'))).toBe(true);
    for (const unit of binary) {
      expect(unit.label).not.toContain('(decimal)');
    }
  });

  it('guards unit ids at runtime', () => {
    expect(isDataStorageUnit('gib')).toBe(true);
    expect(isDataStorageUnit('bit')).toBe(true);
    expect(isDataStorageUnit('GB')).toBe(false);
    expect(isDataStorageUnit('kB')).toBe(false);
    expect(isDataStorageUnit('')).toBe(false);
    expect(getDataStorageUnit('megabyte')).toBeUndefined();
  });
});

describe('convertDataStorage', () => {
  it('converts the sample conversion 1 GB to MiB', () => {
    const result = convertDataStorage(1, 'gb', 'mib');
    expect(result).not.toBeNull();
    expect(result!).toBe(953.67431640625);
    expect(formatDataStorage(result!)).toBe('953.67432');
  });

  it('handles bits and bytes', () => {
    expect(convertDataStorage(1, 'byte', 'bit')).toBe(8);
    expect(convertDataStorage(1, 'bit', 'byte')).toBe(0.125);
    expect(convertDataStorage(8, 'bit', 'byte')).toBe(1);
    expect(convertDataStorage(1, 'kb', 'bit')).toBe(8000);
    expect(convertDataStorage(1, 'kib', 'bit')).toBe(8192);
    expect(convertDataStorage(1, 'byte', 'byte')).toBe(1);
  });

  it('steps decimal SI units by 1,000', () => {
    expect(convertDataStorage(1, 'kb', 'byte')).toBe(1000);
    expect(convertDataStorage(1, 'mb', 'kb')).toBe(1000);
    expect(convertDataStorage(1, 'gb', 'mb')).toBe(1000);
    expect(convertDataStorage(1, 'tb', 'gb')).toBe(1000);
    expect(convertDataStorage(1, 'pb', 'tb')).toBe(1000);
    expect(convertDataStorage(1, 'tb', 'byte')).toBe(1_000_000_000_000);
    expect(convertDataStorage(1, 'pb', 'byte')).toBe(1_000_000_000_000_000);
  });

  it('steps binary IEC units by 1,024', () => {
    expect(convertDataStorage(1, 'kib', 'byte')).toBe(1024);
    expect(convertDataStorage(1, 'mib', 'kib')).toBe(1024);
    expect(convertDataStorage(1, 'gib', 'mib')).toBe(1024);
    expect(convertDataStorage(1, 'tib', 'gib')).toBe(1024);
    expect(convertDataStorage(1, 'pib', 'tib')).toBe(1024);
    expect(convertDataStorage(1, 'gib', 'byte')).toBe(1_073_741_824);
    expect(convertDataStorage(1, 'pib', 'byte')).toBe(1_125_899_906_842_624);
  });

  it('keeps the decimal and binary families distinct', () => {
    expect(convertDataStorage(1, 'gb', 'mib')).toBeCloseTo(953.67431640625, 11);
    expect(convertDataStorage(1, 'gib', 'mb')).toBeCloseTo(1073.741824, 12);
    expect(convertDataStorage(1, 'gb', 'gib')).toBeCloseTo(1e9 / 1024 ** 3, 15);
    expect(convertDataStorage(1, 'tb', 'gib')).toBeCloseTo(931.3225746154785, 10);
    expect(convertDataStorage(1, 'tib', 'gb')).toBeCloseTo(1099.511627776, 9);
    expect(convertDataStorage(1, 'pb', 'pib')).toBeCloseTo(0.8881784197001252, 12);
    expect(convertDataStorage(1, 'pib', 'pb')).toBeCloseTo(1.125899906842624, 12);
    // 1 GB is never equal to 1 GiB.
    expect(convertDataStorage(1, 'gb', 'gib')).toBeLessThan(1);
    expect(convertDataStorage(1, 'gib', 'gb')).toBeGreaterThan(1);
  });

  it('returns the value unchanged for identical units', () => {
    for (const unit of DATA_STORAGE_UNITS) {
      expect(convertDataStorage(12.5, unit.id, unit.id)).toBe(12.5);
    }
  });

  it('round-trips across every pair of units', () => {
    for (const from of DATA_STORAGE_UNITS) {
      for (const to of DATA_STORAGE_UNITS) {
        const forward = convertDataStorage(1, from.id, to.id)!;
        const back = convertDataStorage(forward, to.id, from.id)!;
        expect(back).toBeCloseTo(1, 10);
      }
    }
  });

  it('handles zero and negative values mathematically', () => {
    expect(convertDataStorage(0, 'gb', 'mib')).toBe(0);
    expect(convertDataStorage(-1, 'gb', 'mib')).toBe(-953.67431640625);
    expect(convertDataStorage(-8, 'bit', 'byte')).toBe(-1);
    expect(Object.is(convertDataStorage(-0, 'gb', 'mb'), 0)).toBe(true);
  });

  it('returns null for unknown or non-canonical unit ids', () => {
    expect(convertDataStorage(1, 'gigabyte', 'mb')).toBeNull();
    expect(convertDataStorage(1, 'gb', 'GIB')).toBeNull();
    expect(convertDataStorage(1, '', 'byte')).toBeNull();
    expect(convertDataStorage(1, 'GB', 'MiB')).toBeNull();
    expect(convertDataStorage(1, 'k', 'byte')).toBeNull();
  });

  it('returns null for non-finite values and overflowing results', () => {
    expect(convertDataStorage(Number.NaN, 'gb', 'mb')).toBeNull();
    expect(convertDataStorage(Number.POSITIVE_INFINITY, 'gb', 'mb')).toBeNull();
    expect(convertDataStorage(Number.NEGATIVE_INFINITY, 'gb', 'mb')).toBeNull();
    expect(convertDataStorage(1e308, 'pb', 'byte')).toBeNull();
    expect(convertDataStorage(1e308, 'gib', 'bit')).toBeNull();
    // Still finite: 1e308 bits is 1.25e307 bytes.
    expect(convertDataStorage(1e308, 'bit', 'byte')).toBe(1.25e307);
  });
});

describe('convertDataStorageAll', () => {
  it('returns one row per supported unit in display order', () => {
    const rows = convertDataStorageAll(1, 'gb');
    expect(rows).not.toBeNull();
    expect(rows!.map((row) => row.unit)).toEqual(DATA_STORAGE_UNITS.map((unit) => unit.id));
    expect(rows!.map((row) => row.formatted)).toEqual([
      '8,000,000,000',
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

  it('carries the family label on every row', () => {
    const rows = convertDataStorageAll(1, 'gib')!;
    const byUnit = Object.fromEntries(rows.map((row) => [row.unit, row]));
    expect(byUnit.byte.group).toBe('Base units');
    expect(byUnit.gb.group).toBe('Decimal (SI)');
    expect(byUnit.gib.group).toBe('Binary (IEC)');
    expect(byUnit.gb.value).toBeCloseTo(1.073741824, 12);
    expect(byUnit.gb.formatted).toBe('1.0737418');
    expect(byUnit.mb.formatted).toBe('1,073.7418');
    expect(byUnit.mib.value).toBe(1024);
    expect(byUnit.mib.formatted).toBe('1,024');
  });

  it('produces the expected table for one petabyte', () => {
    const rows = convertDataStorageAll(1, 'pb')!;
    const byUnit = Object.fromEntries(rows.map((row) => [row.unit, row]));
    expect(byUnit.byte.formatted).toBe('1,000,000,000,000,000');
    expect(byUnit.pib.formatted).toBe('0.88817842');
    expect(byUnit.gib.formatted).toBe('931,322.57');
    expect(byUnit.bit.formatted).toBe('8,000,000,000,000,000');
  });

  it('agrees with convertDataStorage for every row', () => {
    const rows = convertDataStorageAll(2.5, 'tib')!;
    for (const row of rows) {
      expect(row.value).toBeCloseTo(convertDataStorage(2.5, 'tib', row.unit)!, 9);
      expect(row.formatted).toBe(formatDataStorage(row.value));
    }
  });

  it('returns zero rows for zero input', () => {
    const rows = convertDataStorageAll(0, 'pib')!;
    expect(rows).toHaveLength(12);
    expect(rows.every((row) => row.value === 0 && row.formatted === '0')).toBe(true);
  });

  it('returns null for invalid input, unknown units or overflow', () => {
    expect(convertDataStorageAll(1, 'gigabytes')).toBeNull();
    expect(convertDataStorageAll(Number.NaN, 'gb')).toBeNull();
    expect(convertDataStorageAll(Number.NEGATIVE_INFINITY, 'gb')).toBeNull();
    expect(convertDataStorageAll(1e308, 'pb')).toBeNull();
    expect(convertDataStorageAll(1e308, 'gib')).toBeNull();
  });
});

describe('formatDataStorage', () => {
  it('formats ordinary sizes with up to 8 significant digits', () => {
    expect(formatDataStorage(0)).toBe('0');
    expect(formatDataStorage(-0)).toBe('0');
    expect(formatDataStorage(953.67431640625)).toBe('953.67432');
    expect(formatDataStorage(0.1 + 0.2)).toBe('0.3');
    expect(formatDataStorage(1 / 3)).toBe('0.33333333');
    expect(formatDataStorage(1.125899906842624)).toBe('1.1258999');
    expect(formatDataStorage(-953.67431640625)).toBe('-953.67432');
  });

  it('keeps every digit of safe integers such as byte counts', () => {
    expect(formatDataStorage(1024)).toBe('1,024');
    expect(formatDataStorage(1_000_000_000)).toBe('1,000,000,000');
    expect(formatDataStorage(1_073_741_824)).toBe('1,073,741,824');
    expect(formatDataStorage(1_000_000_000_000_000)).toBe('1,000,000,000,000,000');
    expect(formatDataStorage(1_125_899_906_842_624)).toBe('1,125,899,906,842,624');
    expect(formatDataStorage(-8192)).toBe('-8,192');
  });

  it('uses scientific notation for very tiny and very huge values', () => {
    expect(formatDataStorage(1e-7)).toBe('1e-7');
    expect(formatDataStorage(1.5e-7)).toBe('1.5e-7');
    expect(formatDataStorage(8.8817842e-7)).toBe('8.8817842e-7');
    expect(formatDataStorage(1e-6)).toBe('0.000001');
    expect(formatDataStorage(1.23456789e21)).toBe('1.2345679e+21');
    expect(formatDataStorage(2 ** 53)).toBe('9.0071993e+15');
  });

  it('honours a custom significant-digit count', () => {
    expect(formatDataStorage(953.67431640625, 4)).toBe('953.7');
    expect(formatDataStorage(953.67431640625, 6)).toBe('953.674');
    expect(formatDataStorage(1.23456e-7, 3)).toBe('1.23e-7');
  });

  it('never returns NaN or Infinity for non-finite input', () => {
    expect(formatDataStorage(Number.NaN)).toBe('—');
    expect(formatDataStorage(Number.POSITIVE_INFINITY)).toBe('—');
    expect(formatDataStorage(Number.NEGATIVE_INFINITY)).toBe('—');
  });
});
