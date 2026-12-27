import { describe, expect, it } from 'vitest';
import {
  MACH_NOTE,
  MACH_SEA_LEVEL_MPS,
  SPEED_BASE_UNIT,
  SPEED_UNITS,
  convertSpeed,
  convertSpeedAll,
  formatSpeed,
  getSpeedUnit,
  isSpeedUnit,
} from './speed-converter';

describe('SPEED_UNITS', () => {
  it('lists all 6 speed units in the documented order', () => {
    expect(SPEED_UNITS.map((u) => u.id)).toEqual(['mps', 'kmh', 'mph', 'kn', 'fps', 'mach']);
    expect(new Set(SPEED_UNITS.map((u) => u.symbol)).size).toBe(6);
    expect(SPEED_UNITS.every((u) => u.label.length > 0 && u.factor > 0)).toBe(true);
    expect(SPEED_BASE_UNIT).toBe('mps');
  });

  it('uses metres per second as the base with exact definition factors', () => {
    expect(getSpeedUnit('mps')?.factor).toBe(1);
    expect(getSpeedUnit('kmh')?.factor).toBeCloseTo(1 / 3.6, 15);
    expect(getSpeedUnit('mph')?.factor).toBe(0.44704);
    expect(getSpeedUnit('kn')?.factor).toBeCloseTo(1852 / 3600, 15);
    expect(getSpeedUnit('fps')?.factor).toBe(0.3048);
  });

  it('labels Mach as an approximation at sea level', () => {
    const mach = getSpeedUnit('mach')!;
    expect(mach.label).toBe('Mach (approximate)');
    expect(mach.factor).toBe(340.29);
    expect(mach.factor).toBe(MACH_SEA_LEVEL_MPS);
    expect(mach.note).toBe(MACH_NOTE);
    expect(mach.note?.toLowerCase()).toContain('approximate');
    expect(mach.note).toContain('340.29 m/s');
    // Only Mach carries a caveat.
    expect(SPEED_UNITS.filter((u) => u.note).map((u) => u.id)).toEqual(['mach']);
  });

  it('guards unit ids at runtime', () => {
    expect(isSpeedUnit('kmh')).toBe(true);
    expect(isSpeedUnit('mach')).toBe(true);
    expect(isSpeedUnit('KMH')).toBe(false);
    expect(isSpeedUnit('kph')).toBe(false);
    expect(isSpeedUnit('')).toBe(false);
    expect(getSpeedUnit('furlong')).toBeUndefined();
  });
});

describe('convertSpeed', () => {
  it('converts the sample conversion 100 km/h to mph', () => {
    const result = convertSpeed(100, 'kmh', 'mph');
    expect(result).not.toBeNull();
    expect(result!).toBeCloseTo(62.13711922373339, 10);
    expect(formatSpeed(result!)).toBe('62.137119');
  });

  it('handles the exact metric and imperial definitions', () => {
    expect(convertSpeed(1, 'mps', 'kmh')).toBeCloseTo(3.6, 12);
    expect(formatSpeed(convertSpeed(1, 'mps', 'kmh')!)).toBe('3.6');
    expect(convertSpeed(36, 'kmh', 'mps')).toBe(10);
    expect(convertSpeed(100, 'kmh', 'mps')).toBeCloseTo(27.77777777777778, 12);
    expect(convertSpeed(1, 'mph', 'mps')).toBe(0.44704);
    expect(convertSpeed(60, 'mph', 'kmh')).toBeCloseTo(96.56064, 12);
    expect(formatSpeed(convertSpeed(60, 'mph', 'kmh')!)).toBe('96.56064');
    expect(convertSpeed(1, 'mps', 'mph')).toBeCloseTo(1 / 0.44704, 12);
    expect(convertSpeed(1, 'fps', 'mps')).toBe(0.3048);
    expect(convertSpeed(1, 'fps', 'kmh')).toBeCloseTo(1.09728, 12);
    expect(convertSpeed(1, 'mps', 'fps')).toBeCloseTo(1 / 0.3048, 12);
  });

  it('treats one knot as one nautical mile (1,852 m) per hour', () => {
    expect(convertSpeed(1, 'kn', 'kmh')).toBeCloseTo(1.852, 12);
    expect(convertSpeed(1, 'kn', 'mps')).toBeCloseTo(1852 / 3600, 15);
    expect(convertSpeed(1, 'kn', 'mph')).toBeCloseTo(1.1507794480235427, 12);
    expect(convertSpeed(1, 'mps', 'kn')).toBeCloseTo(3600 / 1852, 12);
    expect(convertSpeed(1, 'mps', 'kn')).toBeCloseTo(1.9438444924406046, 12);
    expect(convertSpeed(10, 'kn', 'mps')).toBeCloseTo(5.144444444444445, 12);
  });

  it('converts Mach using 340.29 m/s at sea level', () => {
    expect(convertSpeed(1, 'mach', 'mps')).toBe(340.29);
    expect(convertSpeed(1, 'mach', 'kmh')).toBeCloseTo(1225.044, 9);
    expect(convertSpeed(2, 'mach', 'mph')).toBeCloseTo(1522.4141016463852, 9);
    expect(convertSpeed(340.29, 'mps', 'mach')).toBe(1);
    expect(convertSpeed(1, 'mach', 'mach')).toBe(1);
  });

  it('returns the value unchanged for identical units', () => {
    for (const unit of SPEED_UNITS) {
      expect(convertSpeed(88.5, unit.id, unit.id)).toBe(88.5);
    }
  });

  it('round-trips across every pair of units', () => {
    for (const from of SPEED_UNITS) {
      for (const to of SPEED_UNITS) {
        const forward = convertSpeed(120, from.id, to.id)!;
        const back = convertSpeed(forward, to.id, from.id)!;
        expect(back).toBeCloseTo(120, 9);
      }
    }
  });

  it('handles zero and negative values as mathematically valid', () => {
    expect(convertSpeed(0, 'kmh', 'mph')).toBe(0);
    expect(convertSpeed(-100, 'kmh', 'mph')).toBeCloseTo(-62.13711922373339, 10);
    expect(convertSpeed(-1, 'mps', 'kmh')).toBeCloseTo(-3.6, 12);
    expect(convertSpeed(-1, 'mps', 'kmh')!).toBeLessThan(-3.59);
    expect(Object.is(convertSpeed(-0, 'kmh', 'mph'), 0)).toBe(true);
  });

  it('returns null for unknown units', () => {
    expect(convertSpeed(10, 'kph', 'mph')).toBeNull();
    expect(convertSpeed(10, 'kmh', 'MPH')).toBeNull();
    expect(convertSpeed(10, '', 'mps')).toBeNull();
    expect(convertSpeed(10, 'mps', 'knots')).toBeNull();
    expect(convertSpeed(10, 'mph ', 'kmh')).toBeNull();
  });

  it('returns null for non-finite values and overflowing results', () => {
    expect(convertSpeed(Number.NaN, 'kmh', 'mph')).toBeNull();
    expect(convertSpeed(Number.POSITIVE_INFINITY, 'kmh', 'mph')).toBeNull();
    expect(convertSpeed(Number.NEGATIVE_INFINITY, 'kmh', 'mph')).toBeNull();
    expect(convertSpeed(1e308, 'mach', 'kmh')).toBeNull();
    expect(convertSpeed(1e308, 'mps', 'kn')).toBeNull();
    expect(convertSpeed(1e308, 'kn', 'kmh')).toBeNull();
    // Still finite: 1e308 km/h is about 2.7778e307 m/s.
    const tiny = convertSpeed(1e308, 'kmh', 'mps');
    expect(tiny).not.toBeNull();
    expect(tiny!).toBeGreaterThan(2.7e307);
    expect(tiny!).toBeLessThan(2.8e307);
  });
});

describe('convertSpeedAll', () => {
  it('returns one row per supported unit in display order', () => {
    const rows = convertSpeedAll(100, 'kmh');
    expect(rows).not.toBeNull();
    expect(rows!.map((row) => row.unit)).toEqual(SPEED_UNITS.map((unit) => unit.id));
    expect(rows!.map((row) => row.formatted)).toEqual([
      '27.777778',
      '100',
      '62.137119',
      '53.99568',
      '91.134442',
      '0.081629721',
    ]);
  });

  it('includes the Mach caveat on the Mach row only', () => {
    const rows = convertSpeedAll(1, 'mach')!;
    const machRow = rows.find((row) => row.unit === 'mach')!;
    expect(machRow.note).toBe(MACH_NOTE);
    expect(machRow.value).toBe(1);
    expect(machRow.formatted).toBe('1');
    expect(rows.filter((row) => row.note).map((row) => row.unit)).toEqual(['mach']);
    const rowsNoNote = convertSpeedAll(1, 'mps')!;
    expect(rowsNoNote.find((row) => row.unit === 'mach')?.note).toBe(MACH_NOTE);
  });

  it('produces the expected table for 1 Mach', () => {
    const rows = convertSpeedAll(1, 'mach')!;
    const byUnit = Object.fromEntries(rows.map((row) => [row.unit, row]));
    expect(byUnit.mps.value).toBe(340.29);
    expect(byUnit.kmh.formatted).toBe('1,225.044');
    expect(byUnit.mph.formatted).toBe('761.20705');
    expect(byUnit.kn.formatted).toBe('661.47084');
    expect(byUnit.fps.formatted).toBe('1,116.437');
  });

  it('agrees with convertSpeed for every row', () => {
    const rows = convertSpeedAll(42.5, 'mph')!;
    expect(rows).toHaveLength(6);
    for (const row of rows) {
      expect(row.value).toBeCloseTo(convertSpeed(42.5, 'mph', row.unit)!, 12);
      expect(row.formatted).toBe(formatSpeed(row.value));
    }
  });

  it('returns zero rows for zero input', () => {
    const rows = convertSpeedAll(0, 'mach')!;
    expect(rows.every((row) => row.value === 0 && row.formatted === '0')).toBe(true);
  });

  it('returns null for invalid input, unknown units or overflow', () => {
    expect(convertSpeedAll(10, 'bogus')).toBeNull();
    expect(convertSpeedAll(Number.NaN, 'kmh')).toBeNull();
    expect(convertSpeedAll(Number.NEGATIVE_INFINITY, 'kmh')).toBeNull();
    expect(convertSpeedAll(1e308, 'mach')).toBeNull();
    expect(convertSpeedAll(1e308, 'mps')).toBeNull();
    // 1e308 km/h stays finite in every unit, so the table is still produced.
    expect(convertSpeedAll(1e308, 'kmh')).toHaveLength(6);
  });
});

describe('formatSpeed', () => {
  it('formats ordinary speeds with up to 8 significant digits', () => {
    expect(formatSpeed(0)).toBe('0');
    expect(formatSpeed(-0)).toBe('0');
    expect(formatSpeed(62.13711922373339)).toBe('62.137119');
    expect(formatSpeed(27.77777777777778)).toBe('27.777778');
    expect(formatSpeed(1.5)).toBe('1.5');
    expect(formatSpeed(0.1 + 0.2)).toBe('0.3');
    expect(formatSpeed(1 / 3)).toBe('0.33333333');
    expect(formatSpeed(-62.13711922373339)).toBe('-62.137119');
  });

  it('groups thousands and keeps safe integers exact', () => {
    expect(formatSpeed(3600)).toBe('3,600');
    expect(formatSpeed(1225.044)).toBe('1,225.044');
    expect(formatSpeed(123456789)).toBe('123,456,789');
    expect(formatSpeed(-2000)).toBe('-2,000');
  });

  it('uses scientific notation for tiny and huge magnitudes', () => {
    expect(formatSpeed(1e-7)).toBe('1e-7');
    expect(formatSpeed(1.5e-7)).toBe('1.5e-7');
    expect(formatSpeed(2.5e21)).toBe('2.5e+21');
    expect(formatSpeed(9.9999999e-7)).toBe('9.9999999e-7');
    expect(formatSpeed(1e-6)).toBe('0.000001');
  });

  it('honours a custom significant-digit count', () => {
    expect(formatSpeed(62.13711922373339, 4)).toBe('62.14');
    expect(formatSpeed(53.99568, 3)).toBe('54');
    expect(formatSpeed(53.99568, 5)).toBe('53.996');
    expect(formatSpeed(1.23456e-7, 3)).toBe('1.23e-7');
  });

  it('never returns NaN or Infinity for non-finite input', () => {
    expect(formatSpeed(Number.NaN)).toBe('—');
    expect(formatSpeed(Number.POSITIVE_INFINITY)).toBe('—');
    expect(formatSpeed(Number.NEGATIVE_INFINITY)).toBe('—');
  });
});
