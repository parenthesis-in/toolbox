import { describe, expect, it } from 'vitest';
import {
  VOLUME_BASE_UNIT,
  VOLUME_UNITS,
  convertVolume,
  convertVolumeAll,
  formatVolume,
  getVolumeUnit,
  isVolumeUnit,
} from './volume-converter';

describe('VOLUME_UNITS', () => {
  it('lists all 14 volume units with unique ids, symbols and labels', () => {
    expect(VOLUME_UNITS).toHaveLength(14);
    expect(new Set(VOLUME_UNITS.map((u) => u.id)).size).toBe(14);
    expect(new Set(VOLUME_UNITS.map((u) => u.symbol)).size).toBe(14);
    expect(VOLUME_UNITS.every((u) => u.label.length > 0 && u.factor > 0)).toBe(true);
  });

  it('labels US customary units apart from the imperial gallon', () => {
    const us = VOLUME_UNITS.filter((u) => u.group === 'US customary');
    expect(us).toHaveLength(7);
    expect(us.every((u) => u.label.startsWith('US ') && u.symbol.startsWith('US '))).toBe(true);
    const imperial = getVolumeUnit('imp-gal');
    expect(imperial?.label).toBe('Imperial gallons');
    expect(imperial?.group).toBe('Imperial (UK)');
    expect(imperial?.factor).toBe(4.54609);
  });

  it('uses exact definition factors in litres', () => {
    expect(VOLUME_BASE_UNIT).toBe('l');
    expect(getVolumeUnit('ml')?.factor).toBe(0.001);
    expect(getVolumeUnit('l')?.factor).toBe(1);
    expect(getVolumeUnit('cm3')?.factor).toBe(0.001);
    expect(getVolumeUnit('m3')?.factor).toBe(1000);
    expect(getVolumeUnit('in3')?.factor).toBe(0.016387064);
    expect(getVolumeUnit('ft3')?.factor).toBe(28.316846592);
    expect(getVolumeUnit('us-tsp')?.factor).toBe(0.00492892159375);
    expect(getVolumeUnit('us-tbsp')?.factor).toBe(0.01478676478125);
    expect(getVolumeUnit('us-floz')?.factor).toBe(0.0295735295625);
    expect(getVolumeUnit('us-cup')?.factor).toBe(0.2365882365);
    expect(getVolumeUnit('us-pt')?.factor).toBe(0.473176473);
    expect(getVolumeUnit('us-qt')?.factor).toBe(0.946352946);
    expect(getVolumeUnit('us-gal')?.factor).toBe(3.785411784);
  });

  it('guards unit ids at runtime', () => {
    expect(isVolumeUnit('us-gal')).toBe(true);
    expect(isVolumeUnit('imp-gal')).toBe(true);
    expect(isVolumeUnit('US gal')).toBe(false);
    expect(isVolumeUnit('gallon')).toBe(false);
    expect(isVolumeUnit('')).toBe(false);
    expect(getVolumeUnit('litres')).toBeUndefined();
  });
});

describe('convertVolume', () => {
  it('converts the sample conversion 2 L to US gallons', () => {
    const result = convertVolume(2, 'l', 'us-gal');
    expect(result).not.toBeNull();
    expect(result!).toBeCloseTo(0.5283441047162968, 12);
    expect(formatVolume(result!)).toBe('0.5283441');
  });

  it('handles exact metric relationships', () => {
    expect(convertVolume(1, 'l', 'ml')).toBe(1000);
    expect(convertVolume(1, 'l', 'cm3')).toBe(1000);
    expect(convertVolume(1, 'm3', 'l')).toBe(1000);
    expect(convertVolume(1, 'm3', 'ml')).toBe(1_000_000);
    expect(convertVolume(500, 'ml', 'l')).toBe(0.5);
    expect(convertVolume(250, 'cm3', 'ml')).toBe(250);
  });

  it('handles cubic inch and cubic foot relationships exactly', () => {
    expect(convertVolume(1, 'ft3', 'in3')).toBe(1728);
    expect(convertVolume(1, 'ft3', 'l')).toBe(28.316846592);
    expect(convertVolume(1, 'in3', 'cm3')).toBe(16.387064);
    expect(convertVolume(1, 'm3', 'ft3')).toBeCloseTo(1_000 / 28.316846592, 12);
  });

  it('uses the exact US liquid gallon hierarchy', () => {
    expect(convertVolume(1, 'us-gal', 'us-qt')).toBe(4);
    expect(convertVolume(1, 'us-gal', 'us-pt')).toBe(8);
    expect(convertVolume(1, 'us-gal', 'us-cup')).toBe(16);
    expect(convertVolume(1, 'us-gal', 'us-floz')).toBe(128);
    expect(convertVolume(1, 'us-gal', 'us-tbsp')).toBe(256);
    expect(convertVolume(1, 'us-gal', 'us-tsp')).toBe(768);
    expect(convertVolume(1, 'us-tbsp', 'us-tsp')).toBe(3);
    expect(convertVolume(1, 'us-floz', 'us-tbsp')).toBe(2);
    expect(convertVolume(1, 'us-cup', 'us-floz')).toBe(8);
    expect(convertVolume(1, 'us-cup', 'ml')).toBeCloseTo(236.5882365, 10);
    expect(convertVolume(1, 'us-gal', 'l')).toBe(3.785411784);
    expect(convertVolume(1, 'us-gal', 'ml')).toBe(3785.411784);
  });

  it('keeps imperial gallons distinct from US gallons', () => {
    expect(convertVolume(1, 'imp-gal', 'l')).toBe(4.54609);
    expect(convertVolume(1, 'imp-gal', 'ml')).toBe(4546.09);
    const impToUs = convertVolume(1, 'imp-gal', 'us-gal')!;
    const usToImp = convertVolume(1, 'us-gal', 'imp-gal')!;
    expect(impToUs).toBeCloseTo(1.2009499255, 9);
    expect(usToImp).toBeCloseTo(0.8326741846, 9);
    expect(impToUs).toBeGreaterThan(1);
    expect(usToImp).toBeLessThan(1);
    expect(convertVolume(4, 'imp-gal', 'us-gal')!).toBeCloseTo(4 * impToUs, 12);
  });

  it('returns the value unchanged for identical units', () => {
    for (const unit of VOLUME_UNITS) {
      expect(convertVolume(7.25, unit.id, unit.id)).toBe(7.25);
    }
  });

  it('round-trips across every pair of units', () => {
    for (const from of VOLUME_UNITS) {
      for (const to of VOLUME_UNITS) {
        const forward = convertVolume(1, from.id, to.id)!;
        const back = convertVolume(forward, to.id, from.id)!;
        expect(back).toBeCloseTo(1, 10);
      }
    }
  });

  it('converts zero and negative values mathematically', () => {
    expect(convertVolume(0, 'l', 'us-gal')).toBe(0);
    expect(convertVolume(-2, 'l', 'us-gal')).toBeCloseTo(-0.5283441047162968, 12);
    expect(convertVolume(-1, 'ml', 'l')).toBe(-0.001);
    // Negative zero is normalised to a positive zero result.
    expect(Object.is(convertVolume(-0, 'l', 'ml'), 0)).toBe(true);
  });

  it('returns null for unknown or non-canonical unit ids', () => {
    expect(convertVolume(1, 'bogus', 'l')).toBeNull();
    expect(convertVolume(1, 'l', 'bogus')).toBeNull();
    expect(convertVolume(1, '', '')).toBeNull();
    expect(convertVolume(1, 'US gal', 'l')).toBeNull();
    expect(convertVolume(1, 'US-GAL', 'l')).toBeNull();
    expect(convertVolume(1, 'litre', 'ml')).toBeNull();
  });

  it('returns null for non-finite values and overflowing results', () => {
    expect(convertVolume(Number.NaN, 'l', 'ml')).toBeNull();
    expect(convertVolume(Number.POSITIVE_INFINITY, 'l', 'ml')).toBeNull();
    expect(convertVolume(Number.NEGATIVE_INFINITY, 'l', 'ml')).toBeNull();
    expect(convertVolume(1e308, 'm3', 'ml')).toBeNull();
    expect(convertVolume(1e308, 'l', 'us-tsp')).toBeNull();
    // Still finite: 1e308 mL is 1e305 L.
    expect(convertVolume(1e308, 'ml', 'l')).toBe(1e305);
  });
});

describe('convertVolumeAll', () => {
  it('returns one row per supported unit in display order', () => {
    const rows = convertVolumeAll(2, 'l');
    expect(rows).not.toBeNull();
    expect(rows!.map((row) => row.unit)).toEqual(VOLUME_UNITS.map((unit) => unit.id));
    expect(rows!.every((row) => row.label.length > 0 && row.symbol.length > 0 && row.group.length > 0)).toBe(true);
  });

  it('produces the expected table for 2 litres', () => {
    const rows = convertVolumeAll(2, 'l')!;
    const byUnit = Object.fromEntries(rows.map((row) => [row.unit, row]));
    expect(byUnit.ml.value).toBe(2000);
    expect(byUnit.ml.formatted).toBe('2,000');
    expect(byUnit.l.value).toBe(2);
    expect(byUnit.l.formatted).toBe('2');
    expect(byUnit.cm3.value).toBe(2000);
    expect(byUnit.m3.value).toBe(0.002);
    expect(byUnit['us-gal'].formatted).toBe('0.5283441');
    expect(byUnit['imp-gal'].formatted).toBe('0.4399385');
    expect(byUnit['us-floz'].formatted).toBe('67.628045');
  });

  it('produces the exact US gallon table', () => {
    const rows = convertVolumeAll(1, 'us-gal')!;
    const byUnit = Object.fromEntries(rows.map((row) => [row.unit, row]));
    expect(byUnit.l.value).toBe(3.785411784);
    expect(byUnit.l.formatted).toBe('3.7854118');
    expect(byUnit.ml.formatted).toBe('3,785.4118');
    expect(byUnit['us-floz'].value).toBe(128);
    expect(byUnit['us-floz'].formatted).toBe('128');
    expect(byUnit['us-cup'].value).toBe(16);
    expect(byUnit['us-tsp'].value).toBe(768);
    expect(byUnit['us-gal'].formatted).toBe('1');
  });

  it('agrees with convertVolume for every row', () => {
    const rows = convertVolumeAll(13.5, 'us-cup')!;
    for (const row of rows) {
      expect(row.value).toBeCloseTo(convertVolume(13.5, 'us-cup', row.unit)!, 12);
      expect(row.formatted).toBe(formatVolume(row.value));
    }
  });

  it('returns zero rows for zero input', () => {
    const rows = convertVolumeAll(0, 'm3')!;
    expect(rows).toHaveLength(14);
    expect(rows.every((row) => row.value === 0 && row.formatted === '0')).toBe(true);
  });

  it('returns null for invalid input, unknown units or overflow', () => {
    expect(convertVolumeAll(1, 'bogus')).toBeNull();
    expect(convertVolumeAll(1, '')).toBeNull();
    expect(convertVolumeAll(Number.NaN, 'l')).toBeNull();
    expect(convertVolumeAll(Number.POSITIVE_INFINITY, 'l')).toBeNull();
    expect(convertVolumeAll(1e308, 'm3')).toBeNull();
    expect(convertVolumeAll(1e308, 'l')).toBeNull();
  });

  it('returns fresh row objects on each call', () => {
    const first = convertVolumeAll(1, 'l')!;
    const second = convertVolumeAll(1, 'l')!;
    expect(first).not.toBe(second);
    expect(first[0]).not.toBe(second[0]);
    first[0].value = -999;
    expect(first[0].unit).toBe('ml');
    expect(second[0].value).toBe(1000);
  });
});

describe('formatVolume', () => {
  it('formats ordinary values with up to 8 significant digits and trimmed noise', () => {
    expect(formatVolume(0)).toBe('0');
    expect(formatVolume(-0)).toBe('0');
    expect(formatVolume(2)).toBe('2');
    expect(formatVolume(2000)).toBe('2,000');
    expect(formatVolume(0.5283441047162969)).toBe('0.5283441');
    expect(formatVolume(953.67431640625)).toBe('953.67432');
    expect(formatVolume(12.345678901)).toBe('12.345679');
    expect(formatVolume(1 / 3)).toBe('0.33333333');
    expect(formatVolume(0.1 + 0.2)).toBe('0.3');
    expect(formatVolume(0.999999999)).toBe('1');
    expect(formatVolume(0.0000015)).toBe('0.0000015');
    expect(formatVolume(-2.5)).toBe('-2.5');
    expect(formatVolume(-0.5283441047162969)).toBe('-0.5283441');
  });

  it('keeps every digit of safe integers, including petabyte byte counts', () => {
    expect(formatVolume(123456789)).toBe('123,456,789');
    expect(formatVolume(-2000)).toBe('-2,000');
    expect(formatVolume(1_000_000_000_000_000)).toBe('1,000,000,000,000,000');
    expect(formatVolume(1_125_899_906_842_624)).toBe('1,125,899,906,842,624');
  });

  it('switches to scientific notation for tiny and huge magnitudes', () => {
    expect(formatVolume(1e-6)).toBe('0.000001');
    expect(formatVolume(1e-7)).toBe('1e-7');
    expect(formatVolume(1.5e-7)).toBe('1.5e-7');
    expect(formatVolume(-2.5e-8)).toBe('-2.5e-8');
    expect(formatVolume(9.9999999e-7)).toBe('9.9999999e-7');
    expect(formatVolume(1.23456789e21)).toBe('1.2345679e+21');
    expect(formatVolume(1.5e21)).toBe('1.5e+21');
    expect(formatVolume(2 ** 53)).toBe('9.0071993e+15');
  });

  it('honours a custom significant-digit count', () => {
    expect(formatVolume(0.5283441047162969, 4)).toBe('0.5283');
    expect(formatVolume(3.14159265, 3)).toBe('3.14');
    expect(formatVolume(0.123456789, 3)).toBe('0.123');
    expect(formatVolume(1.23456e-7, 3)).toBe('1.23e-7');
    expect(formatVolume(3.785411784, 10)).toBe('3.785411784');
  });

  it('never returns NaN or Infinity for non-finite input', () => {
    expect(formatVolume(Number.NaN)).toBe('—');
    expect(formatVolume(Number.POSITIVE_INFINITY)).toBe('—');
    expect(formatVolume(Number.NEGATIVE_INFINITY)).toBe('—');
    expect(formatVolume(Number.NaN, 4)).toBe('—');
  });
});
