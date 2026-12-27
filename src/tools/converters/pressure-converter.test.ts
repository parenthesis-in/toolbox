import { describe, expect, it } from 'vitest';
import {
  KGFCM2_NOTE,
  MMHG_NOTE,
  PRESSURE_BASE_SYMBOL,
  PRESSURE_BASE_UNIT,
  PRESSURE_UNITS,
  PSI_PASCALS,
  TORR_NOTE,
  convertPressure,
  convertPressureAll,
  formatPressure,
  getPressureUnit,
  pressureRelation,
  pressureStatement,
} from './pressure-converter';

const EXPECTED_ORDER = ['pa', 'kpa', 'mpa', 'bar', 'mbar', 'torr', 'mmhg', 'inhg', 'psi', 'atm', 'kgfcm2'];

describe('PRESSURE_UNITS metadata', () => {
  it('lists eleven pressure units in display order with unique ids and symbols', () => {
    expect(PRESSURE_UNITS.map((unit) => unit.id)).toEqual(EXPECTED_ORDER);
    expect(PRESSURE_UNITS).toHaveLength(11);
    expect(new Set(PRESSURE_UNITS.map((unit) => unit.id)).size).toBe(11);
    expect(new Set(PRESSURE_UNITS.map((unit) => unit.symbol)).size).toBe(11);
    expect(PRESSURE_UNITS.every((unit) => unit.label.length > 0 && unit.factor > 0)).toBe(true);
    expect(PRESSURE_BASE_UNIT).toBe('pa');
    expect(PRESSURE_BASE_SYMBOL).toBe('Pa');
  });

  it('uses exact pascal factors from their definitions', () => {
    expect(getPressureUnit('pa')?.factor).toBe(1);
    expect(getPressureUnit('kpa')?.factor).toBe(1e3);
    expect(getPressureUnit('mpa')?.factor).toBe(1e6);
    expect(getPressureUnit('bar')?.factor).toBe(1e5);
    expect(getPressureUnit('mbar')?.factor).toBe(100);
    expect(getPressureUnit('atm')?.factor).toBe(101325);
    expect(getPressureUnit('kgfcm2')?.factor).toBe(98066.5);
    expect(getPressureUnit('inhg')?.factor).toBe(3386.389);
    expect(getPressureUnit('mmhg')?.factor).toBe(133.322387415);
    expect(getPressureUnit('torr')?.factor).toBeCloseTo(101325 / 760, 15);
    expect(getPressureUnit('psi')?.factor).toBe(PSI_PASCALS);
    expect(PSI_PASCALS).toBeCloseTo(6894.757293168361, 12);
    expect(PSI_PASCALS).toBeCloseTo((0.45359237 * 9.80665) / 0.00064516, 12);
  });

  it('keeps torr and conventional mmHg as separate, slightly different units', () => {
    const torr = getPressureUnit('torr')!;
    const mmhg = getPressureUnit('mmhg')!;
    expect(torr.factor).not.toBe(mmhg.factor);
    expect(mmhg.factor).toBeGreaterThan(torr.factor);
    // The gap is about one part in seven million.
    expect(mmhg.factor / torr.factor - 1).toBeCloseTo(1.4246e-7, 9);
    expect(convertPressure(1, 'torr', 'mmhg')).toBeCloseTo(0.9999998575, 10);
    expect(convertPressure(1, 'torr', 'mmhg')).toBeLessThan(1);
  });

  it('does not duplicate the technical atmosphere because kgf/cm² already equals it', () => {
    const ids = PRESSURE_UNITS.map((unit) => unit.id) as string[];
    expect(ids).not.toContain('at');
    expect(ids).not.toContain('hpa');
    // Every listed unit has its own distinct factor.
    expect(new Set(PRESSURE_UNITS.map((unit) => unit.factor)).size).toBe(PRESSURE_UNITS.length);
  });

  it('labels units with symbols and groups and only annotates the subtle ones', () => {
    expect(getPressureUnit('psi')).toMatchObject({ label: 'Pound-force per square inch', symbol: 'psi', group: 'Other common' });
    expect(getPressureUnit('kgfcm2')).toMatchObject({ symbol: 'kgf/cm²', label: 'Kilogram-force per square centimetre' });
    expect(getPressureUnit('mmhg')).toMatchObject({ label: 'Millimetre of mercury', symbol: 'mmHg', group: 'Mercury-based' });
    expect(getPressureUnit('torr')?.note).toBe(TORR_NOTE);
    expect(getPressureUnit('mmhg')?.note).toBe(MMHG_NOTE);
    expect(getPressureUnit('kgfcm2')?.note).toBe(KGFCM2_NOTE);
    expect(PRESSURE_UNITS.filter((unit) => unit.note).map((unit) => unit.id)).toEqual(['torr', 'mmhg', 'kgfcm2']);
    expect(getPressureUnit('mmHg')).toBeUndefined();
    expect(getPressureUnit('hpa')).toBeUndefined();
    expect(getPressureUnit('')).toBeUndefined();
  });

  it('orients every factor so one base-unit amount converts back to one unit', () => {
    for (const unit of PRESSURE_UNITS) {
      expect(convertPressure(unit.factor, 'pa', unit.id), unit.id).toBeCloseTo(1, 12);
    }
  });
});

describe('convertPressure', () => {
  it('converts the sample 1 bar to psi', () => {
    const result = convertPressure(1, 'bar', 'psi');
    expect(result).toBeCloseTo(14.503773773020923, 12);
    expect(formatPressure(result)).toBe('14.503774');
  });

  it('converts metric pressure units exactly', () => {
    expect(convertPressure(1, 'bar', 'pa')).toBe(100000);
    expect(convertPressure(1, 'bar', 'kpa')).toBe(100);
    expect(convertPressure(1, 'bar', 'mbar')).toBe(1000);
    expect(convertPressure(100, 'kpa', 'bar')).toBe(1);
    expect(convertPressure(1, 'mpa', 'bar')).toBe(10);
    expect(convertPressure(1, 'mpa', 'kpa')).toBe(1000);
    expect(convertPressure(1, 'mpa', 'pa')).toBe(1000000);
    expect(convertPressure(250, 'mbar', 'kpa')).toBeCloseTo(25, 12);
    expect(convertPressure(850, 'mbar', 'bar')).toBeCloseTo(0.85, 12);
  });

  it('uses the standard atmosphere and mercury column definitions', () => {
    expect(convertPressure(1, 'atm', 'pa')).toBe(101325);
    expect(convertPressure(1, 'atm', 'bar')).toBeCloseTo(1.01325, 12);
    expect(convertPressure(1, 'atm', 'kpa')).toBeCloseTo(101.325, 12);
    expect(convertPressure(1, 'atm', 'torr')).toBeCloseTo(760, 9);
    expect(formatPressure(convertPressure(1, 'atm', 'torr'))).toBe('760');
    expect(convertPressure(760, 'torr', 'atm')).toBeCloseTo(1, 12);
    expect(convertPressure(1, 'inhg', 'pa')).toBe(3386.389);
    expect(convertPressure(1, 'atm', 'inhg')).toBeCloseTo(29.921252, 6);
    expect(convertPressure(1, 'bar', 'torr')).toBeCloseTo(750.0616827041698, 9);
    expect(convertPressure(1, 'bar', 'mmhg')).toBeCloseTo(750.0615758456563, 9);
    expect(convertPressure(1, 'mmhg', 'pa')).toBe(133.322387415);
  });

  it('uses exact customary and gravitational definitions', () => {
    expect(convertPressure(1, 'psi', 'pa')).toBe(PSI_PASCALS);
    expect(convertPressure(1, 'psi', 'kpa')).toBeCloseTo(6.894757293168361, 12);
    expect(convertPressure(1, 'atm', 'psi')).toBeCloseTo(14.69594877551345, 9);
    expect(formatPressure(convertPressure(1, 'atm', 'psi'))).toBe('14.695949');
    expect(convertPressure(1, 'mpa', 'psi')).toBeCloseTo(145.03773773020922, 9);
    expect(convertPressure(1, 'kgfcm2', 'pa')).toBe(98066.5);
    expect(convertPressure(1, 'kgfcm2', 'bar')).toBeCloseTo(0.980665, 12);
    expect(convertPressure(1, 'kgfcm2', 'psi')).toBeCloseTo(14.223343307119563, 9);
    expect(formatPressure(convertPressure(1, 'kgfcm2', 'psi'))).toBe('14.223343');
  });

  it('returns the value unchanged for identical units', () => {
    for (const unit of PRESSURE_UNITS) {
      expect(convertPressure(101.325, unit.id, unit.id), unit.id).toBe(101.325);
    }
  });

  it('handles zero, decimals and negative values', () => {
    expect(convertPressure(0, 'bar', 'psi')).toBe(0);
    expect(convertPressure(-1, 'bar', 'psi')).toBeCloseTo(-14.503773773020923, 12);
    expect(convertPressure(2.5, 'bar', 'psi')).toBeCloseTo(36.25943443255231, 10);
    expect(Object.is(convertPressure(-0, 'bar', 'psi'), 0)).toBe(true);
  });

  it('returns NaN for unknown units or non-finite values', () => {
    expect(convertPressure(1, 'hpa', 'pa')).toBeNaN();
    expect(convertPressure(1, 'bar', 'BAR')).toBeNaN();
    expect(convertPressure(1, '', 'psi')).toBeNaN();
    expect(convertPressure(1, 'bar', 'atm ')).toBeNaN();
    expect(convertPressure(NaN, 'bar', 'psi')).toBeNaN();
    expect(convertPressure(Infinity, 'bar', 'psi')).toBeNaN();
    expect(convertPressure(-Infinity, 'bar', 'psi')).toBeNaN();
  });

  it('returns NaN when the conversion overflows', () => {
    expect(convertPressure(1e308, 'bar', 'psi')).toBeNaN();
    expect(convertPressure(1e308, 'atm', 'inhg')).toBeNaN();
    expect(convertPressure(1e307, 'bar', 'pa')).toBeNaN();
    // The opposite direction stays finite: 1e308 Pa is 1e305 kPa.
    expect(formatPressure(convertPressure(1e308, 'pa', 'kpa'))).toBe('1e+305');
  });

  it('round-trips every pair of units without drift', () => {
    for (const a of PRESSURE_UNITS) {
      for (const b of PRESSURE_UNITS) {
        for (const value of [123.456, 0.001, -42.5]) {
          const roundTrip = convertPressure(convertPressure(value, a.id, b.id), b.id, a.id);
          expect(roundTrip, `${value} ${a.id} → ${b.id} → ${a.id}`).toBeCloseTo(value, 9);
        }
      }
    }
  });
});

describe('convertPressureAll', () => {
  it('expresses 1 bar in every unit, in display order', () => {
    const rows = convertPressureAll(1, 'bar');
    expect(rows.map((row) => row.unit.id)).toEqual(EXPECTED_ORDER);
    expect(rows.map((row) => row.formatted)).toEqual([
      '100,000',
      '100',
      '0.1',
      '1',
      '1,000',
      '750.06168',
      '750.06158',
      '29.52998',
      '14.503774',
      '0.98692327',
      '1.0197162',
    ]);
    expect(rows[0].value).toBe(100000);
    expect(rows[8].value).toBeCloseTo(14.503773773020923, 12);
  });

  it('shows the tiny torr–mmHg difference for one standard atmosphere', () => {
    const rows = convertPressureAll(1, 'atm');
    const byId = Object.fromEntries(rows.map((row) => [row.unit.id, row]));
    expect(byId.pa.formatted).toBe('101,325');
    expect(byId.bar.formatted).toBe('1.01325');
    expect(byId.torr.formatted).toBe('760');
    expect(byId.mmhg.formatted).toBe('759.99989');
    expect(byId.psi.formatted).toBe('14.695949');
  });

  it('keeps raw values consistent with convertPressure and formatPressure', () => {
    const rows = convertPressureAll(2.5, 'psi');
    expect(rows).toHaveLength(PRESSURE_UNITS.length);
    for (const row of rows) {
      expect(row.formatted).toBe(formatPressure(row.value));
      expect(row.value).toBeCloseTo(convertPressure(2.5, 'psi', row.unit.id), 12);
    }
    expect(rows.find((row) => row.unit.id === 'psi')?.formatted).toBe('2.5');
  });

  it('returns every unit as 1 when starting from itself', () => {
    for (const unit of PRESSURE_UNITS) {
      const rows = convertPressureAll(1, unit.id);
      const own = rows.find((row) => row.unit.id === unit.id);
      expect(own?.value, unit.id).toBe(1);
      expect(own?.formatted, unit.id).toBe('1');
    }
  });

  it('returns an empty list for an unknown source unit', () => {
    expect(convertPressureAll(1, 'hpa')).toEqual([]);
    expect(convertPressureAll(1, '')).toEqual([]);
    expect(convertPressureAll(1, 'BAR')).toEqual([]);
  });

  it('marks every row with an em dash when the value is not finite', () => {
    for (const bad of [NaN, Infinity, -Infinity]) {
      const rows = convertPressureAll(bad, 'bar');
      expect(rows).toHaveLength(PRESSURE_UNITS.length);
      for (const row of rows) {
        expect(row.value).toBeNaN();
        expect(row.formatted).toBe('—');
      }
    }
  });

  it('marks only the rows that overflow with an em dash for huge inputs', () => {
    const rows = convertPressureAll(1e308, 'bar');
    const byId = Object.fromEntries(rows.map((row) => [row.unit.id, row]));
    // 1e308 bar × 100,000 Pa overflows, and so does every target with a small factor.
    expect(byId.pa.value).toBeNaN();
    expect(byId.pa.formatted).toBe('—');
    expect(byId.psi.formatted).toBe('—');
    expect(byId.kpa.formatted).toBe('—');
    // Only the source unit itself stays finite, because it passes through untouched.
    expect(byId.bar.value).toBe(1e308);
    expect(byId.bar.formatted).toBe('1e+308');
    expect(byId.mpa.formatted).toBe('—');
    expect(rows.every((row) => row.formatted !== 'NaN' && row.formatted !== 'Infinity')).toBe(true);
  });

  it('converts zero to zero everywhere', () => {
    const rows = convertPressureAll(0, 'atm');
    expect(rows.every((row) => row.value === 0 && row.formatted === '0')).toBe(true);
  });
});

describe('pressureStatement and pressureRelation', () => {
  it('describes the fixed relationship between units', () => {
    expect(pressureRelation('bar', 'psi')).toBe('1 bar = 14.503774 psi');
    expect(pressureRelation('atm', 'torr')).toBe('1 atm = 760 Torr');
    expect(pressureRelation('psi', 'kpa')).toBe('1 psi = 6.8947573 kPa');
    expect(pressureRelation('kgfcm2', 'pa')).toBe('1 kgf/cm² = 98,066.5 Pa');
    expect(pressureRelation('inhg', 'mmhg')).toBe('1 inHg = 25.400003 mmHg');
    expect(pressureRelation('bar', 'bar')).toBe('1 bar = 1 bar');
  });

  it('describes the entered value in symbols', () => {
    expect(pressureStatement(2.5, 'bar', 'psi')).toBe('2.5 bar = 36.259434 psi');
    expect(pressureStatement(1, 'atm', 'kpa')).toBe('1 atm = 101.325 kPa');
    expect(pressureStatement(0, 'bar', 'pa')).toBe('0 bar = 0 Pa');
    expect(pressureStatement(-1, 'bar', 'psi')).toBe('-1 bar = -14.503774 psi');
    expect(pressureStatement(1000, 'pa', 'inhg')).toBe('1,000 Pa = 0.2952998 inHg');
  });

  it('returns an empty string for invalid units, values or overflow', () => {
    expect(pressureStatement(NaN, 'bar', 'psi')).toBe('');
    expect(pressureStatement(Infinity, 'bar', 'psi')).toBe('');
    expect(pressureStatement(1e308, 'bar', 'psi')).toBe('');
    expect(pressureStatement(5, 'hpa', 'psi')).toBe('');
    expect(pressureStatement(5, 'bar', 'PSI')).toBe('');
    expect(pressureRelation('furlong', 'bar')).toBe('');
    expect(pressureRelation('bar', '')).toBe('');
  });
});

describe('formatPressure', () => {
  it('trims floating-point noise and trailing zeros', () => {
    expect(formatPressure(0.1 + 0.2)).toBe('0.3');
    expect(formatPressure(convertPressure(1, 'atm', 'bar'))).toBe('1.01325');
    expect(formatPressure(2.5000000000000004)).toBe('2.5');
    expect(formatPressure(convertPressure(760, 'torr', 'atm'))).toBe('1');
    expect(formatPressure(convertPressure(760, 'mmhg', 'atm'))).toBe('1.0000001');
  });

  it('groups thousands and keeps up to 8 significant digits', () => {
    expect(formatPressure(1000)).toBe('1,000');
    expect(formatPressure(100000)).toBe('100,000');
    expect(formatPressure(1 / 3)).toBe('0.33333333');
    expect(formatPressure(2 / 3)).toBe('0.66666667');
    expect(formatPressure(123456789)).toBe('123,456,790');
    expect(formatPressure(6894.757293168361)).toBe('6,894.7573');
    expect(formatPressure(-2.5)).toBe('-2.5');
  });

  it('uses exponent notation below 1e-9 and from 1e15 upwards', () => {
    expect(formatPressure(1e-12)).toBe('1e-12');
    expect(formatPressure(1.5e-12)).toBe('1.5e-12');
    expect(formatPressure(-1e-12)).toBe('-1e-12');
    expect(formatPressure(1e15)).toBe('1e+15');
    expect(formatPressure(1e21)).toBe('1e+21');
    expect(formatPressure(1.23456789e21)).toBe('1.2345679e+21');
    expect(formatPressure(1e-9)).toBe('0.000000001');
    expect(formatPressure(convertPressure(1, 'pa', 'psi'))).toBe('0.00014503774');
  });

  it('honours a custom significant-digit count', () => {
    expect(formatPressure(14.503773773020923, 4)).toBe('14.5');
    expect(formatPressure(1234.5678, 3)).toBe('1,230');
    expect(formatPressure(1.602176634e-19, 5)).toBe('1.6022e-19');
  });

  it('renders zero, negative zero and non-finite values safely', () => {
    expect(formatPressure(0)).toBe('0');
    expect(formatPressure(-0)).toBe('0');
    expect(formatPressure(NaN)).toBe('—');
    expect(formatPressure(Infinity)).toBe('—');
    expect(formatPressure(-Infinity)).toBe('—');
  });
});
