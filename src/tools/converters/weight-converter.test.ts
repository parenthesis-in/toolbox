import { describe, expect, it } from 'vitest';
import {
  WEIGHT_UNITS,
  convertWeight,
  convertWeightAll,
  formatWeight,
  getWeightUnit,
  weightRelation,
  weightStatement,
  weightUnitName,
} from './weight-converter';

describe('WEIGHT_UNITS metadata', () => {
  it('lists eight units with unique ids and exact gram factors', () => {
    expect(WEIGHT_UNITS).toHaveLength(8);
    expect(new Set(WEIGHT_UNITS.map((unit) => unit.id)).size).toBe(8);
    const factors = Object.fromEntries(WEIGHT_UNITS.map((unit) => [unit.id, unit.factor]));
    expect(factors).toEqual({
      mg: 0.001,
      g: 1,
      kg: 1000,
      t: 1_000_000,
      oz: 28.349523125,
      lb: 453.59237,
      st: 6350.29318,
      ton: 907184.74,
    });
  });

  it('exposes labels and symbols and looks units up by id', () => {
    expect(getWeightUnit('oz')).toMatchObject({ label: 'ounce', plural: 'ounces', symbol: 'oz', system: 'imperial' });
    expect(getWeightUnit('st')).toMatchObject({ label: 'stone', plural: 'stone', symbol: 'st' });
    expect(getWeightUnit('ton')).toMatchObject({
      label: 'US short ton',
      plural: 'US short tons',
      symbol: 'ton',
      system: 'us',
    });
    expect(getWeightUnit('carat')).toBeUndefined();
  });
});

describe('convertWeight', () => {
  it('converts metric units', () => {
    expect(convertWeight(1, 'kg', 'g')).toBe(1000);
    expect(convertWeight(1, 'g', 'mg')).toBe(1000);
    expect(convertWeight(1, 't', 'kg')).toBe(1000);
    expect(convertWeight(1, 't', 'g')).toBe(1_000_000);
    expect(convertWeight(2.5, 'kg', 'g')).toBe(2500);
    expect(convertWeight(500, 'g', 'kg')).toBe(0.5);
    expect(convertWeight(0.25, 't', 'kg')).toBe(250);
  });

  it('uses the exact avoirdupois definitions for imperial units', () => {
    expect(convertWeight(1, 'oz', 'g')).toBe(28.349523125);
    expect(convertWeight(1, 'lb', 'g')).toBe(453.59237);
    expect(convertWeight(1, 'lb', 'oz')).toBeCloseTo(16, 12);
    expect(convertWeight(1, 'st', 'lb')).toBeCloseTo(14, 12);
    expect(convertWeight(1, 'st', 'kg')).toBeCloseTo(6.35029318, 12);
    expect(convertWeight(1, 'ton', 'lb')).toBeCloseTo(2000, 9);
    expect(convertWeight(1, 'ton', 'kg')).toBeCloseTo(907.18474, 12);
    expect(convertWeight(1, 'ton', 'g')).toBeCloseTo(907184.74, 9);
  });

  it('converts across metric and imperial systems', () => {
    expect(convertWeight(1, 'kg', 'lb')).toBeCloseTo(2.2046226218487757, 12);
    expect(convertWeight(1, 'kg', 'oz')).toBeCloseTo(35.27396194958041, 10);
    expect(convertWeight(70, 'kg', 'lb')).toBeCloseTo(154.3235835294143, 10);
    expect(convertWeight(1, 'lb', 'kg')).toBeCloseTo(0.45359237, 12);
    expect(convertWeight(1, 't', 'lb')).toBeCloseTo(2204.6226218487757, 10);
    expect(convertWeight(1, 't', 'st')).toBeCloseTo(157.47304441777, 10);
    expect(convertWeight(16, 'oz', 'lb')).toBeCloseTo(1, 12);
    expect(convertWeight(1, 'kg', 't')).toBeCloseTo(0.001, 12);
  });

  it('returns the value unchanged for identical units', () => {
    for (const unit of WEIGHT_UNITS) {
      expect(convertWeight(12.345, unit.id, unit.id)).toBeCloseTo(12.345, 12);
    }
  });

  it('handles zero, decimals and negative values', () => {
    expect(convertWeight(0, 'kg', 'lb')).toBe(0);
    expect(convertWeight(-2, 'kg', 'g')).toBe(-2000);
    expect(convertWeight(0.5, 'lb', 'oz')).toBeCloseTo(8, 12);
    expect(convertWeight(-1, 'st', 'lb')).toBeCloseTo(-14, 12);
    expect(convertWeight(2.25, 'kg', 'g')).toBe(2250);
  });

  it('returns NaN for unknown units or non-finite values', () => {
    expect(convertWeight(1, 'carat', 'g')).toBeNaN();
    expect(convertWeight(1, 'g', 'carat')).toBeNaN();
    expect(convertWeight(1, '', 'g')).toBeNaN();
    expect(convertWeight(NaN, 'kg', 'lb')).toBeNaN();
    expect(convertWeight(Infinity, 'kg', 'lb')).toBeNaN();
    expect(convertWeight(-Infinity, 'kg', 'lb')).toBeNaN();
  });

  it('round-trips every pair of units without drift', () => {
    for (const a of WEIGHT_UNITS) {
      for (const b of WEIGHT_UNITS) {
        for (const value of [123.456, 0.001, -42.5]) {
          const roundTrip = convertWeight(convertWeight(value, a.id, b.id), b.id, a.id);
          expect(roundTrip, `${value} ${a.id} → ${b.id} → ${a.id}`).toBeCloseTo(value, 9);
        }
      }
    }
  });
});

describe('convertWeightAll', () => {
  it('expresses 1 kilogram in every unit, in display order', () => {
    const rows = convertWeightAll(1, 'kg');
    expect(rows.map((row) => row.unit.id)).toEqual(['mg', 'g', 'kg', 't', 'oz', 'lb', 'st', 'ton']);
    expect(rows.map((row) => row.formatted)).toEqual([
      '1,000,000',
      '1,000',
      '1',
      '0.001',
      '35.273962',
      '2.2046226',
      '0.15747304',
      '0.0011023113',
    ]);
    expect(rows[1].value).toBe(1000);
    expect(rows[5].value).toBeCloseTo(2.2046226218487757, 12);
  });

  it('keeps raw values consistent with the formatted strings', () => {
    const rows = convertWeightAll(2.5, 'st');
    expect(rows).toHaveLength(WEIGHT_UNITS.length);
    for (const row of rows) {
      expect(row.formatted).toBe(formatWeight(row.value));
      expect(row.value).toBeCloseTo(convertWeight(2.5, 'st', row.unit.id), 12);
    }
    expect(rows.find((row) => row.unit.id === 'lb')?.formatted).toBe('35');
    expect(rows.find((row) => row.unit.id === 'kg')?.formatted).toBe('15.875733');
  });

  it('returns an empty list for an unknown source unit', () => {
    expect(convertWeightAll(1, 'carat')).toEqual([]);
    expect(convertWeightAll(1, '')).toEqual([]);
  });

  it('marks every row with an em dash when the value is not finite', () => {
    const rows = convertWeightAll(NaN, 'kg');
    expect(rows).toHaveLength(WEIGHT_UNITS.length);
    for (const row of rows) {
      expect(row.value).toBeNaN();
      expect(row.formatted).toBe('—');
    }
  });
});

describe('weightUnitName', () => {
  it('uses singular only for exactly one unit and plural otherwise', () => {
    const pound = getWeightUnit('lb')!;
    const stone = getWeightUnit('st')!;
    expect(weightUnitName(pound, 1)).toBe('pound');
    expect(weightUnitName(pound, -1)).toBe('pound');
    expect(weightUnitName(pound, 2)).toBe('pounds');
    expect(weightUnitName(pound, 0.5)).toBe('pounds');
    expect(weightUnitName(stone, 1)).toBe('stone');
    expect(weightUnitName(stone, 2)).toBe('stone');
    expect(weightUnitName(stone, 0)).toBe('stone');
  });
});

describe('weightStatement and weightRelation', () => {
  it('describes the fixed relationship between units', () => {
    expect(weightRelation('kg', 'lb')).toBe('1 kilogram = 2.2046226 pounds');
    expect(weightRelation('lb', 'kg')).toBe('1 pound = 0.45359237 kilograms');
    expect(weightRelation('st', 'lb')).toBe('1 stone = 14 pounds');
    expect(weightRelation('ton', 'kg')).toBe('1 US short ton = 907.18474 kilograms');
    expect(weightRelation('oz', 'g')).toBe('1 ounce = 28.349523 grams');
    expect(weightRelation('g', 'g')).toBe('1 gram = 1 gram');
  });

  it('describes the entered value with matching singular and plural names', () => {
    expect(weightStatement(70, 'kg', 'lb')).toBe('70 kilograms = 154.32358 pounds');
    expect(weightStatement(1, 'kg', 'lb')).toBe('1 kilogram = 2.2046226 pounds');
    expect(weightStatement(0, 'kg', 'g')).toBe('0 kilograms = 0 grams');
    expect(weightStatement(-1, 'kg', 'lb')).toBe('-1 kilogram = -2.2046226 pounds');
    expect(weightStatement(2.5, 'kg', 'g')).toBe('2.5 kilograms = 2,500 grams');
  });

  it('returns an empty string for invalid units or values', () => {
    expect(weightStatement(NaN, 'kg', 'lb')).toBe('');
    expect(weightStatement(5, 'carat', 'g')).toBe('');
    expect(weightStatement(5, 'kg', 'carat')).toBe('');
    expect(weightRelation('carat', 'g')).toBe('');
  });
});

describe('formatWeight', () => {
  it('trims floating-point noise and trailing zeros', () => {
    expect(formatWeight(0.1 + 0.2)).toBe('0.3');
    expect(formatWeight(convertWeight(1, 'st', 'lb'))).toBe('14');
    expect(formatWeight(convertWeight(1, 'lb', 'oz'))).toBe('16');
    expect(formatWeight(convertWeight(16, 'oz', 'lb'))).toBe('1');
    expect(formatWeight(2.5000000000000004)).toBe('2.5');
  });

  it('groups thousands and keeps up to 8 significant digits', () => {
    expect(formatWeight(1000)).toBe('1,000');
    expect(formatWeight(453.59237)).toBe('453.59237');
    expect(formatWeight(1 / 3)).toBe('0.33333333');
    expect(formatWeight(2 / 3)).toBe('0.66666667');
    expect(formatWeight(123456789)).toBe('123,456,790');
    expect(formatWeight(154.3235835294143)).toBe('154.32358');
    expect(formatWeight(-2.5)).toBe('-2.5');
  });

  it('uses exponent notation below 1e-9 and from 1e15 upwards', () => {
    expect(formatWeight(1e-12)).toBe('1e-12');
    expect(formatWeight(1.5e-12)).toBe('1.5e-12');
    expect(formatWeight(-1e-12)).toBe('-1e-12');
    expect(formatWeight(1e18)).toBe('1e+18');
    expect(formatWeight(1.23456789e21)).toBe('1.2345679e+21');
    expect(formatWeight(convertWeight(1, 'mg', 'ton'))).toBe('0.0000000011023113');
  });

  it('renders zero, negative zero and non-finite values safely', () => {
    expect(formatWeight(0)).toBe('0');
    expect(formatWeight(-0)).toBe('0');
    expect(formatWeight(NaN)).toBe('—');
    expect(formatWeight(Infinity)).toBe('—');
    expect(formatWeight(-Infinity)).toBe('—');
  });
});
