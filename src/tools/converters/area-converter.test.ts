import { describe, expect, it } from 'vitest';
import {
  AREA_UNITS,
  areaRelation,
  areaStatement,
  areaUnitName,
  convertArea,
  convertAreaAll,
  formatArea,
  getAreaUnit,
} from './area-converter';

describe('AREA_UNITS metadata', () => {
  it('lists ten units with unique ids and exact square-metre factors', () => {
    expect(AREA_UNITS).toHaveLength(10);
    expect(new Set(AREA_UNITS.map((unit) => unit.id)).size).toBe(10);
    const factors = Object.fromEntries(AREA_UNITS.map((unit) => [unit.id, unit.factor]));
    expect(factors).toEqual({
      mm2: 0.000001,
      cm2: 0.0001,
      m2: 1,
      ha: 10_000,
      km2: 1_000_000,
      in2: 0.00064516,
      ft2: 0.09290304,
      yd2: 0.83612736,
      acre: 4046.8564224,
      mi2: 2_589_988.110336,
    });
  });

  it('exposes labels and symbols and looks units up by id', () => {
    expect(getAreaUnit('acre')).toMatchObject({ label: 'acre', plural: 'acres', symbol: 'ac' });
    expect(getAreaUnit('ft2')).toMatchObject({ label: 'square foot', plural: 'square feet', symbol: 'ft²' });
    expect(getAreaUnit('ha')).toMatchObject({ label: 'hectare', plural: 'hectares', symbol: 'ha' });
    expect(getAreaUnit('sqft')).toBeUndefined();
  });
});

describe('convertArea', () => {
  it('converts metric units', () => {
    expect(convertArea(1, 'm2', 'cm2')).toBeCloseTo(10_000, 9);
    expect(convertArea(1, 'm2', 'mm2')).toBeCloseTo(1_000_000, 9);
    expect(convertArea(1, 'ha', 'm2')).toBe(10_000);
    expect(convertArea(1, 'km2', 'm2')).toBe(1_000_000);
    expect(convertArea(1, 'km2', 'ha')).toBe(100);
    expect(convertArea(0.5, 'ha', 'm2')).toBe(5000);
    expect(convertArea(25_000, 'm2', 'ha')).toBe(2.5);
  });

  it('uses the exact definitions for imperial and US units', () => {
    expect(convertArea(1, 'ft2', 'm2')).toBe(0.09290304);
    expect(convertArea(1, 'ft2', 'in2')).toBeCloseTo(144, 12);
    expect(convertArea(1, 'yd2', 'ft2')).toBeCloseTo(9, 12);
    expect(convertArea(1, 'yd2', 'm2')).toBeCloseTo(0.83612736, 12);
    expect(convertArea(1, 'yd2', 'in2')).toBeCloseTo(1296, 10);
    expect(convertArea(1, 'acre', 'm2')).toBe(4046.8564224);
    expect(convertArea(1, 'acre', 'ft2')).toBeCloseTo(43_560, 9);
    expect(convertArea(1, 'acre', 'yd2')).toBeCloseTo(4840, 9);
    expect(convertArea(1, 'mi2', 'acre')).toBeCloseTo(640, 9);
    expect(convertArea(1, 'mi2', 'km2')).toBeCloseTo(2.589988110336, 12);
    expect(convertArea(1, 'mi2', 'ft2')).toBeCloseTo(27_878_400, 6);
  });

  it('converts across metric and imperial systems', () => {
    expect(convertArea(1, 'ha', 'acre')).toBeCloseTo(2.471053814671653, 12);
    expect(convertArea(1, 'acre', 'ha')).toBeCloseTo(0.40468564224, 12);
    expect(convertArea(1, 'km2', 'mi2')).toBeCloseTo(0.38610215854244584, 12);
    expect(convertArea(1, 'm2', 'ft2')).toBeCloseTo(10.763910416709722, 10);
    expect(convertArea(1, 'm2', 'in2')).toBeCloseTo(1550.0031000062002, 8);
    expect(convertArea(1000, 'ft2', 'm2')).toBeCloseTo(92.90304, 12);
    expect(convertArea(1, 'mi2', 'ha')).toBeCloseTo(258.9988110336, 10);
  });

  it('returns the value unchanged for identical units', () => {
    for (const unit of AREA_UNITS) {
      expect(convertArea(12.345, unit.id, unit.id)).toBeCloseTo(12.345, 12);
    }
  });

  it('handles zero, decimals and negative values', () => {
    expect(convertArea(0, 'ha', 'acre')).toBe(0);
    expect(convertArea(-2, 'ha', 'm2')).toBe(-20_000);
    expect(convertArea(-1, 'ft2', 'in2')).toBeCloseTo(-144, 12);
    expect(convertArea(0.25, 'acre', 'ft2')).toBeCloseTo(10_890, 9);
    expect(convertArea(2.5, 'km2', 'ha')).toBe(250);
  });

  it('returns NaN for unknown units or non-finite values', () => {
    expect(convertArea(1, 'sqft', 'm2')).toBeNaN();
    expect(convertArea(1, 'm2', 'sqft')).toBeNaN();
    expect(convertArea(1, '', 'm2')).toBeNaN();
    expect(convertArea(NaN, 'ha', 'acre')).toBeNaN();
    expect(convertArea(Infinity, 'ha', 'acre')).toBeNaN();
    expect(convertArea(-Infinity, 'ha', 'acre')).toBeNaN();
  });

  it('round-trips every pair of units without drift', () => {
    for (const a of AREA_UNITS) {
      for (const b of AREA_UNITS) {
        for (const value of [123.456, 0.001, -42.5]) {
          const roundTrip = convertArea(convertArea(value, a.id, b.id), b.id, a.id);
          expect(roundTrip, `${value} ${a.id} → ${b.id} → ${a.id}`).toBeCloseTo(value, 8);
        }
      }
    }
  });
});

describe('convertAreaAll', () => {
  it('expresses 1000 square feet in every unit, in display order', () => {
    const rows = convertAreaAll(1000, 'ft2');
    expect(rows.map((row) => row.unit.id)).toEqual([
      'mm2',
      'cm2',
      'm2',
      'ha',
      'km2',
      'in2',
      'ft2',
      'yd2',
      'acre',
      'mi2',
    ]);
    expect(rows.map((row) => row.formatted)).toEqual([
      '92,903,040',
      '929,030.4',
      '92.90304',
      '0.009290304',
      '0.00009290304',
      '144,000',
      '1,000',
      '111.11111',
      '0.022956841',
      '0.000035870064',
    ]);
    expect(rows[2].value).toBe(92.90304);
    expect(rows[4].value).toBeCloseTo(0.00009290304, 15);
  });

  it('keeps raw values consistent with the formatted strings', () => {
    const rows = convertAreaAll(2.5, 'ha');
    expect(rows).toHaveLength(AREA_UNITS.length);
    for (const row of rows) {
      expect(row.formatted).toBe(formatArea(row.value));
      expect(row.value).toBeCloseTo(convertArea(2.5, 'ha', row.unit.id), 9);
    }
    expect(rows.find((row) => row.unit.id === 'm2')?.formatted).toBe('25,000');
    expect(rows.find((row) => row.unit.id === 'acre')?.formatted).toBe('6.1776345');
  });

  it('returns an empty list for an unknown source unit', () => {
    expect(convertAreaAll(1, 'sqft')).toEqual([]);
    expect(convertAreaAll(1, '')).toEqual([]);
  });

  it('marks every row with an em dash when the value is not finite', () => {
    const rows = convertAreaAll(NaN, 'm2');
    expect(rows).toHaveLength(AREA_UNITS.length);
    for (const row of rows) {
      expect(row.value).toBeNaN();
      expect(row.formatted).toBe('—');
    }
  });
});

describe('areaUnitName', () => {
  it('uses singular only for exactly one unit and plural otherwise', () => {
    const sqFoot = getAreaUnit('ft2')!;
    const acre = getAreaUnit('acre')!;
    const sqMile = getAreaUnit('mi2')!;
    expect(areaUnitName(sqFoot, 1)).toBe('square foot');
    expect(areaUnitName(sqFoot, -1)).toBe('square foot');
    expect(areaUnitName(sqFoot, 2)).toBe('square feet');
    expect(areaUnitName(sqFoot, 0.5)).toBe('square feet');
    expect(areaUnitName(acre, 1)).toBe('acre');
    expect(areaUnitName(acre, 1.5)).toBe('acres');
    expect(areaUnitName(sqMile, 0)).toBe('square miles');
  });
});

describe('areaStatement and areaRelation', () => {
  it('describes the fixed relationship between units', () => {
    expect(areaRelation('ha', 'acre')).toBe('1 hectare = 2.4710538 acres');
    expect(areaRelation('acre', 'ft2')).toBe('1 acre = 43,560 square feet');
    expect(areaRelation('acre', 'm2')).toBe('1 acre = 4,046.8564 square metres');
    expect(areaRelation('mi2', 'acre')).toBe('1 square mile = 640 acres');
    expect(areaRelation('ft2', 'in2')).toBe('1 square foot = 144 square inches');
    expect(areaRelation('km2', 'ha')).toBe('1 square kilometre = 100 hectares');
    expect(areaRelation('ha', 'ha')).toBe('1 hectare = 1 hectare');
  });

  it('describes the entered value with matching singular and plural names', () => {
    expect(areaStatement(1000, 'ft2', 'm2')).toBe('1,000 square feet = 92.90304 square metres');
    expect(areaStatement(1, 'acre', 'm2')).toBe('1 acre = 4,046.8564 square metres');
    expect(areaStatement(0.5, 'acre', 'ft2')).toBe('0.5 acres = 21,780 square feet');
    expect(areaStatement(-1, 'ha', 'm2')).toBe('-1 hectare = -10,000 square metres');
    expect(areaStatement(0, 'm2', 'ha')).toBe('0 square metres = 0 hectares');
  });

  it('returns an empty string for invalid units or values', () => {
    expect(areaStatement(NaN, 'ft2', 'm2')).toBe('');
    expect(areaStatement(5, 'sqft', 'm2')).toBe('');
    expect(areaStatement(5, 'ft2', 'sqft')).toBe('');
    expect(areaRelation('sqft', 'm2')).toBe('');
  });
});

describe('formatArea', () => {
  it('trims floating-point noise and trailing zeros', () => {
    expect(formatArea(0.1 + 0.2)).toBe('0.3');
    expect(formatArea(convertArea(1, 'cm2', 'mm2'))).toBe('100');
    expect(formatArea(convertArea(1, 'mi2', 'km2'))).toBe('2.5899881');
    expect(formatArea(convertArea(1, 'yd2', 'm2'))).toBe('0.83612736');
    expect(formatArea(2.5000000000000004)).toBe('2.5');
  });

  it('groups thousands and keeps up to 8 significant digits', () => {
    expect(formatArea(1000)).toBe('1,000');
    expect(formatArea(4046.8564224)).toBe('4,046.8564');
    expect(formatArea(2_589_988.110336)).toBe('2,589,988.1');
    expect(formatArea(1 / 3)).toBe('0.33333333');
    expect(formatArea(2 / 3)).toBe('0.66666667');
    expect(formatArea(123456789)).toBe('123,456,790');
    expect(formatArea(-2.5)).toBe('-2.5');
  });

  it('uses exponent notation below 1e-9 and from 1e15 upwards', () => {
    expect(formatArea(1e-12)).toBe('1e-12');
    expect(formatArea(1.5e-12)).toBe('1.5e-12');
    expect(formatArea(-1e-12)).toBe('-1e-12');
    expect(formatArea(1e15)).toBe('1e+15');
    expect(formatArea(1.23456789e21)).toBe('1.2345679e+21');
    expect(formatArea(convertArea(1, 'mm2', 'mi2'))).toBe('3.8610216e-13');
  });

  it('renders zero, negative zero and non-finite values safely', () => {
    expect(formatArea(0)).toBe('0');
    expect(formatArea(-0)).toBe('0');
    expect(formatArea(NaN)).toBe('—');
    expect(formatArea(Infinity)).toBe('—');
    expect(formatArea(-Infinity)).toBe('—');
  });
});
