import { describe, expect, it } from 'vitest';
import {
  LENGTH_UNITS,
  convertLength,
  convertLengthAll,
  formatLength,
  getLengthUnit,
  lengthRelation,
  lengthStatement,
  lengthUnitName,
} from './length-converter';

describe('LENGTH_UNITS metadata', () => {
  it('lists nine units with unique ids and exact metre factors', () => {
    expect(LENGTH_UNITS).toHaveLength(9);
    expect(new Set(LENGTH_UNITS.map((unit) => unit.id)).size).toBe(9);
    const factors = Object.fromEntries(LENGTH_UNITS.map((unit) => [unit.id, unit.factor]));
    expect(factors).toEqual({
      mm: 0.001,
      cm: 0.01,
      m: 1,
      km: 1000,
      in: 0.0254,
      ft: 0.3048,
      yd: 0.9144,
      mi: 1609.344,
      nmi: 1852,
    });
  });

  it('exposes labels and symbols and looks units up by id', () => {
    expect(getLengthUnit('nmi')).toMatchObject({
      label: 'nautical mile',
      plural: 'nautical miles',
      symbol: 'nmi',
      system: 'nautical',
    });
    expect(getLengthUnit('mi')).toMatchObject({ label: 'mile', plural: 'miles', symbol: 'mi' });
    expect(getLengthUnit('ft')).toMatchObject({ label: 'foot', plural: 'feet', symbol: 'ft' });
    expect(getLengthUnit('furlong')).toBeUndefined();
  });
});

describe('convertLength', () => {
  it('converts metric units', () => {
    expect(convertLength(1, 'km', 'm')).toBe(1000);
    expect(convertLength(1, 'm', 'cm')).toBe(100);
    expect(convertLength(1, 'm', 'mm')).toBe(1000);
    expect(convertLength(2.5, 'km', 'm')).toBe(2500);
    expect(convertLength(0.75, 'km', 'cm')).toBeCloseTo(75000, 9);
    expect(convertLength(2500, 'mm', 'm')).toBeCloseTo(2.5, 12);
  });

  it('uses the exact international definitions for imperial units', () => {
    expect(convertLength(1, 'in', 'cm')).toBeCloseTo(2.54, 12);
    expect(convertLength(1, 'in', 'mm')).toBeCloseTo(25.4, 12);
    expect(convertLength(1, 'ft', 'cm')).toBeCloseTo(30.48, 12);
    expect(convertLength(1, 'ft', 'in')).toBeCloseTo(12, 12);
    expect(convertLength(1, 'yd', 'm')).toBeCloseTo(0.9144, 12);
    expect(convertLength(1, 'yd', 'ft')).toBeCloseTo(3, 12);
    expect(convertLength(1, 'mi', 'km')).toBeCloseTo(1.609344, 12);
    expect(convertLength(1, 'mi', 'ft')).toBeCloseTo(5280, 9);
    expect(convertLength(1, 'mi', 'yd')).toBeCloseTo(1760, 9);
    expect(convertLength(1, 'nmi', 'km')).toBeCloseTo(1.852, 12);
    expect(convertLength(1, 'nmi', 'm')).toBeCloseTo(1852, 12);
  });

  it('converts across metric, imperial and nautical systems', () => {
    expect(convertLength(1, 'km', 'mi')).toBeCloseTo(0.621371192237334, 12);
    expect(convertLength(1, 'm', 'ft')).toBeCloseTo(3.280839895013123, 12);
    expect(convertLength(100, 'km', 'nmi')).toBeCloseTo(53.99568034557235, 10);
    expect(convertLength(1, 'in', 'nmi')).toBeCloseTo(0.0254 / 1852, 15);
    expect(convertLength(1.5, 'mi', 'km')).toBeCloseTo(2.414016, 12);
    expect(convertLength(1, 'nmi', 'mi')).toBeCloseTo(1.1507794480235425, 12);
  });

  it('returns the value unchanged for identical units', () => {
    for (const unit of LENGTH_UNITS) {
      expect(convertLength(12.345, unit.id, unit.id)).toBeCloseTo(12.345, 12);
    }
  });

  it('handles zero, decimals and negative values', () => {
    expect(convertLength(0, 'km', 'mi')).toBe(0);
    expect(convertLength(-5, 'km', 'm')).toBe(-5000);
    expect(convertLength(-1, 'ft', 'in')).toBeCloseTo(-12, 12);
    expect(convertLength(0.5, 'ft', 'in')).toBeCloseTo(6, 12);
    expect(convertLength(-2.5, 'mi', 'km')).toBeCloseTo(-4.02336, 12);
  });

  it('returns NaN for unknown units or non-finite values', () => {
    expect(convertLength(1, 'furlong', 'm')).toBeNaN();
    expect(convertLength(1, 'm', 'furlong')).toBeNaN();
    expect(convertLength(1, 'furlong', 'league')).toBeNaN();
    expect(convertLength(1, '', 'm')).toBeNaN();
    expect(convertLength(NaN, 'm', 'ft')).toBeNaN();
    expect(convertLength(Infinity, 'm', 'ft')).toBeNaN();
    expect(convertLength(-Infinity, 'm', 'ft')).toBeNaN();
  });

  it('round-trips every pair of units without drift', () => {
    for (const a of LENGTH_UNITS) {
      for (const b of LENGTH_UNITS) {
        for (const value of [123.456, 0.001, -42.5]) {
          const roundTrip = convertLength(convertLength(value, a.id, b.id), b.id, a.id);
          expect(roundTrip, `${value} ${a.id} → ${b.id} → ${a.id}`).toBeCloseTo(value, 9);
        }
      }
    }
  });
});

describe('convertLengthAll', () => {
  it('expresses 1 kilometre in every unit, in display order', () => {
    const rows = convertLengthAll(1, 'km');
    expect(rows.map((row) => row.unit.id)).toEqual(['mm', 'cm', 'm', 'km', 'in', 'ft', 'yd', 'mi', 'nmi']);
    expect(rows.map((row) => row.formatted)).toEqual([
      '1,000,000',
      '100,000',
      '1,000',
      '1',
      '39,370.079',
      '3,280.8399',
      '1,093.6133',
      '0.62137119',
      '0.5399568',
    ]);
    expect(rows[2].value).toBe(1000);
    expect(rows[7].value).toBeCloseTo(0.621371192237334, 12);
  });

  it('keeps raw values consistent with the formatted strings', () => {
    const rows = convertLengthAll(3.5, 'yd');
    expect(rows).toHaveLength(LENGTH_UNITS.length);
    for (const row of rows) {
      expect(row.formatted).toBe(formatLength(row.value));
      expect(row.value).toBeCloseTo(convertLength(3.5, 'yd', row.unit.id), 12);
    }
    expect(rows.find((row) => row.unit.id === 'ft')?.formatted).toBe('10.5');
  });

  it('returns an empty list for an unknown source unit', () => {
    expect(convertLengthAll(1, 'furlong')).toEqual([]);
    expect(convertLengthAll(1, '')).toEqual([]);
  });

  it('marks every row with an em dash when the value is not finite', () => {
    const rows = convertLengthAll(NaN, 'm');
    expect(rows).toHaveLength(LENGTH_UNITS.length);
    for (const row of rows) {
      expect(row.value).toBeNaN();
      expect(row.formatted).toBe('—');
    }
  });
});

describe('lengthUnitName', () => {
  it('uses singular only for exactly one unit and plural otherwise', () => {
    const inch = getLengthUnit('in')!;
    const foot = getLengthUnit('ft')!;
    expect(lengthUnitName(inch, 1)).toBe('inch');
    expect(lengthUnitName(inch, -1)).toBe('inch');
    expect(lengthUnitName(inch, 2)).toBe('inches');
    expect(lengthUnitName(inch, 0.5)).toBe('inches');
    expect(lengthUnitName(foot, 1)).toBe('foot');
    expect(lengthUnitName(foot, 0)).toBe('feet');
  });
});

describe('lengthStatement and lengthRelation', () => {
  it('describes the fixed relationship between units', () => {
    expect(lengthRelation('km', 'mi')).toBe('1 kilometre = 0.62137119 miles');
    expect(lengthRelation('mi', 'km')).toBe('1 mile = 1.609344 kilometres');
    expect(lengthRelation('in', 'cm')).toBe('1 inch = 2.54 centimetres');
    expect(lengthRelation('nmi', 'km')).toBe('1 nautical mile = 1.852 kilometres');
    expect(lengthRelation('ft', 'ft')).toBe('1 foot = 1 foot');
  });

  it('describes the entered value with matching singular and plural names', () => {
    expect(lengthStatement(5, 'km', 'mi')).toBe('5 kilometres = 3.106856 miles');
    expect(lengthStatement(1, 'km', 'mi')).toBe('1 kilometre = 0.62137119 miles');
    expect(lengthStatement(0, 'km', 'm')).toBe('0 kilometres = 0 metres');
    expect(lengthStatement(-1, 'km', 'mi')).toBe('-1 kilometre = -0.62137119 miles');
    expect(lengthStatement(2.5, 'm', 'cm')).toBe('2.5 metres = 250 centimetres');
  });

  it('returns an empty string for invalid units or values', () => {
    expect(lengthStatement(NaN, 'km', 'mi')).toBe('');
    expect(lengthStatement(5, 'furlong', 'mi')).toBe('');
    expect(lengthStatement(5, 'km', 'furlong')).toBe('');
    expect(lengthRelation('furlong', 'm')).toBe('');
  });
});

describe('formatLength', () => {
  it('trims floating-point noise and trailing zeros', () => {
    expect(formatLength(0.1 + 0.2)).toBe('0.3');
    expect(formatLength(convertLength(1, 'ft', 'in'))).toBe('12');
    expect(formatLength(convertLength(1, 'mi', 'ft'))).toBe('5,280');
    expect(formatLength(2.5000000000000004)).toBe('2.5');
  });

  it('groups thousands and keeps up to 8 significant digits', () => {
    expect(formatLength(1000)).toBe('1,000');
    expect(formatLength(1609.344)).toBe('1,609.344');
    expect(formatLength(1 / 3)).toBe('0.33333333');
    expect(formatLength(2 / 3)).toBe('0.66666667');
    expect(formatLength(123456789)).toBe('123,456,790');
    expect(formatLength(0.621371192237334)).toBe('0.62137119');
    expect(formatLength(-2.5)).toBe('-2.5');
  });

  it('uses exponent notation below 1e-9 and from 1e15 upwards', () => {
    expect(formatLength(1e-12)).toBe('1e-12');
    expect(formatLength(1.5e-12)).toBe('1.5e-12');
    expect(formatLength(-1e-12)).toBe('-1e-12');
    expect(formatLength(1e15)).toBe('1e+15');
    expect(formatLength(1e21)).toBe('1e+21');
    expect(formatLength(1.23456789e21)).toBe('1.2345679e+21');
    expect(formatLength(convertLength(1, 'mm', 'nmi'))).toBe('0.0000005399568');
  });

  it('renders zero, negative zero and non-finite values safely', () => {
    expect(formatLength(0)).toBe('0');
    expect(formatLength(-0)).toBe('0');
    expect(formatLength(NaN)).toBe('—');
    expect(formatLength(Infinity)).toBe('—');
    expect(formatLength(-Infinity)).toBe('—');
  });
});
