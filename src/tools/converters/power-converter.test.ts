import { describe, expect, it } from 'vitest';
import {
  BTU_PER_HOUR_WATTS,
  BTUH_NOTE,
  MECHANICAL_HP_NOTE,
  MECHANICAL_HP_WATTS,
  METRIC_HP_NOTE,
  METRIC_HP_WATTS,
  POWER_BASE_SYMBOL,
  POWER_BASE_UNIT,
  POWER_UNITS,
  REFRIGERATION_TON_NOTE,
  REFRIGERATION_TON_WATTS,
  convertPower,
  convertPowerAll,
  formatPower,
  getPowerUnit,
  powerRelation,
  powerStatement,
} from './power-converter';

const EXPECTED_ORDER = ['w', 'kw', 'mw', 'gw', 'hp', 'ps', 'btuh', 'ftlbs', 'cals', 'tr'];

describe('POWER_UNITS metadata', () => {
  it('lists ten power units in display order with unique ids and symbols', () => {
    expect(POWER_UNITS.map((unit) => unit.id)).toEqual(EXPECTED_ORDER);
    expect(POWER_UNITS).toHaveLength(10);
    expect(new Set(POWER_UNITS.map((unit) => unit.id)).size).toBe(10);
    expect(new Set(POWER_UNITS.map((unit) => unit.symbol)).size).toBe(10);
    expect(POWER_UNITS.every((unit) => unit.label.length > 0 && unit.factor > 0)).toBe(true);
    expect(POWER_BASE_UNIT).toBe('w');
    expect(POWER_BASE_SYMBOL).toBe('W');
  });

  it('uses exact watt factors from their definitions', () => {
    expect(getPowerUnit('w')?.factor).toBe(1);
    expect(getPowerUnit('kw')?.factor).toBe(1e3);
    expect(getPowerUnit('mw')?.factor).toBe(1e6);
    expect(getPowerUnit('gw')?.factor).toBe(1e9);
    expect(getPowerUnit('hp')?.factor).toBe(MECHANICAL_HP_WATTS);
    expect(MECHANICAL_HP_WATTS).toBeCloseTo(745.6998715822702, 10);
    expect(getPowerUnit('ps')?.factor).toBe(METRIC_HP_WATTS);
    expect(getPowerUnit('ps')?.factor).toBe(735.49875);
    expect(getPowerUnit('cals')?.factor).toBe(4.184);
    expect(getPowerUnit('ftlbs')?.factor).toBeCloseTo(1.3558179483314004, 15);
    expect(getPowerUnit('btuh')?.factor).toBe(BTU_PER_HOUR_WATTS);
    expect(BTU_PER_HOUR_WATTS).toBeCloseTo(0.2930710701722222, 15);
    expect(getPowerUnit('tr')?.factor).toBe(REFRIGERATION_TON_WATTS);
    expect(REFRIGERATION_TON_WATTS).toBeCloseTo(3516.8528420667, 9);
  });

  it('ties horsepower, BTU/h, foot-pound and ton of refrigeration to exact definitions', () => {
    expect(MECHANICAL_HP_WATTS).toBeCloseTo(550 * 1.3558179483314004, 9);
    expect(METRIC_HP_WATTS).toBe(75 * 9.80665);
    expect(BTU_PER_HOUR_WATTS).toBeCloseTo(1055.05585262 / 3600, 15);
    expect(REFRIGERATION_TON_WATTS).toBeCloseTo(12000 * BTU_PER_HOUR_WATTS, 9);
    expect(REFRIGERATION_TON_WATTS).toBeCloseTo(12000 * (getPowerUnit('btuh')?.factor ?? 0), 9);
  });

  it('labels the horsepower variants clearly and keeps them distinct', () => {
    expect(getPowerUnit('hp')).toMatchObject({ label: 'Mechanical horsepower', symbol: 'hp', group: 'Horsepower' });
    expect(getPowerUnit('ps')).toMatchObject({ label: 'Metric horsepower', symbol: 'PS', group: 'Horsepower' });
    expect(MECHANICAL_HP_WATTS / METRIC_HP_WATTS).toBeCloseTo(1.013869665424, 10);
    expect(MECHANICAL_HP_WATTS).toBeGreaterThan(METRIC_HP_WATTS);
    expect(new Set(POWER_UNITS.map((unit) => unit.factor)).size).toBe(POWER_UNITS.length);
  });

  it('attaches notes to the horsepower, BTU/h and refrigeration ton rows only', () => {
    expect(getPowerUnit('hp')?.note).toBe(MECHANICAL_HP_NOTE);
    expect(getPowerUnit('ps')?.note).toBe(METRIC_HP_NOTE);
    expect(getPowerUnit('btuh')?.note).toBe(BTUH_NOTE);
    expect(getPowerUnit('tr')?.note).toBe(REFRIGERATION_TON_NOTE);
    expect(POWER_UNITS.filter((unit) => unit.note).map((unit) => unit.id)).toEqual(['hp', 'ps', 'btuh', 'tr']);
    expect(getPowerUnit('HP')).toBeUndefined();
    expect(getPowerUnit('kwatt')).toBeUndefined();
    expect(getPowerUnit('')).toBeUndefined();
  });

  it('orients every factor so one base-unit amount converts back to one unit', () => {
    for (const unit of POWER_UNITS) {
      expect(convertPower(unit.factor, 'w', unit.id), unit.id).toBeCloseTo(1, 12);
    }
  });
});

describe('convertPower', () => {
  it('converts the sample 1 kW to mechanical horsepower', () => {
    const result = convertPower(1, 'kw', 'hp');
    expect(result).toBeCloseTo(1.3410220895950278, 12);
    expect(formatPower(result)).toBe('1.3410221');
  });

  it('converts metric power units exactly', () => {
    expect(convertPower(1, 'kw', 'w')).toBe(1000);
    expect(convertPower(1, 'mw', 'kw')).toBe(1000);
    expect(convertPower(1, 'gw', 'mw')).toBe(1000);
    expect(convertPower(1, 'gw', 'w')).toBe(1e9);
    expect(convertPower(1, 'mw', 'gw')).toBeCloseTo(0.001, 12);
    expect(convertPower(2.5, 'gw', 'mw')).toBeCloseTo(2500, 9);
    expect(convertPower(500, 'w', 'kw')).toBeCloseTo(0.5, 12);
  });

  it('separates mechanical horsepower from metric horsepower', () => {
    expect(convertPower(1, 'hp', 'w')).toBe(MECHANICAL_HP_WATTS);
    expect(convertPower(1, 'ps', 'w')).toBe(735.49875);
    expect(convertPower(1, 'hp', 'ps')).toBeCloseTo(1.013869665424, 12);
    expect(formatPower(convertPower(1, 'hp', 'ps'))).toBe('1.0138697');
    expect(formatPower(convertPower(1, 'ps', 'hp'))).toBe('0.98632007');
    expect(formatPower(convertPower(1, 'kw', 'ps'))).toBe('1.3596216');
    expect(formatPower(convertPower(1, 'kw', 'hp'))).toBe('1.3410221');
    expect(convertPower(1, 'hp', 'ftlbs')).toBeCloseTo(550, 9);
  });

  it('converts thermal and refrigeration units', () => {
    expect(convertPower(1, 'btuh', 'w')).toBeCloseTo(0.2930710701722222, 15);
    expect(convertPower(1, 'ftlbs', 'w')).toBeCloseTo(1.3558179483314004, 15);
    expect(convertPower(1, 'cals', 'w')).toBe(4.184);
    expect(convertPower(1, 'tr', 'w')).toBeCloseTo(3516.8528420666667, 9);
    expect(convertPower(1, 'tr', 'kw')).toBeCloseTo(3.5168528420666667, 12);
    expect(convertPower(1, 'tr', 'btuh')).toBeCloseTo(12000, 9);
    expect(formatPower(convertPower(1, 'kw', 'btuh'))).toBe('3,412.1416');
    expect(formatPower(convertPower(1, 'kw', 'ftlbs'))).toBe('737.56215');
    expect(formatPower(convertPower(1, 'kw', 'cals'))).toBe('239.00574');
    expect(formatPower(convertPower(1, 'kw', 'tr'))).toBe('0.28434514');
  });

  it('returns the value unchanged for identical units', () => {
    for (const unit of POWER_UNITS) {
      expect(convertPower(90.5, unit.id, unit.id), unit.id).toBe(90.5);
    }
  });

  it('handles zero, decimals and negative values', () => {
    expect(convertPower(0, 'kw', 'hp')).toBe(0);
    expect(convertPower(-1, 'kw', 'hp')).toBeCloseTo(-1.3410220895950278, 12);
    expect(convertPower(2.5, 'kw', 'hp')).toBeCloseTo(3.3525552239875695, 10);
    expect(Object.is(convertPower(-0, 'kw', 'hp'), 0)).toBe(true);
  });

  it('returns NaN for unknown units or non-finite values', () => {
    expect(convertPower(1, 'hp', 'HP')).toBeNaN();
    expect(convertPower(1, 'bhp', 'w')).toBeNaN();
    expect(convertPower(1, 'kw ', 'w')).toBeNaN();
    expect(convertPower(1, '', 'w')).toBeNaN();
    expect(convertPower(NaN, 'kw', 'hp')).toBeNaN();
    expect(convertPower(Infinity, 'kw', 'hp')).toBeNaN();
    expect(convertPower(-Infinity, 'kw', 'hp')).toBeNaN();
  });

  it('returns NaN when the conversion overflows', () => {
    expect(convertPower(1e308, 'tr', 'w')).toBeNaN();
    expect(convertPower(1e308, 'gw', 'w')).toBeNaN();
    expect(convertPower(1e308, 'hp', 'w')).toBeNaN();
    // The opposite direction stays finite: 1e308 W is 1e299 GW.
    expect(convertPower(1e308, 'w', 'gw')).toBeCloseTo(1e299, -285);
  });

  it('round-trips every pair of units without drift', () => {
    for (const a of POWER_UNITS) {
      for (const b of POWER_UNITS) {
        for (const value of [123.456, 0.001, -42.5]) {
          const roundTrip = convertPower(convertPower(value, a.id, b.id), b.id, a.id);
          expect(roundTrip, `${value} ${a.id} → ${b.id} → ${a.id}`).toBeCloseTo(value, 9);
        }
      }
    }
  });
});

describe('convertPowerAll', () => {
  it('expresses 1 kW in every unit, in display order', () => {
    const rows = convertPowerAll(1, 'kw');
    expect(rows.map((row) => row.unit.id)).toEqual(EXPECTED_ORDER);
    expect(rows.map((row) => row.formatted)).toEqual([
      '1,000',
      '1',
      '0.001',
      '0.000001',
      '1.3410221',
      '1.3596216',
      '3,412.1416',
      '737.56215',
      '239.00574',
      '0.28434514',
    ]);
    expect(rows[0].value).toBe(1000);
    expect(rows[4].value).toBeCloseTo(1.3410220895950278, 12);
  });

  it('expresses 1 mechanical horsepower in the key units', () => {
    const byId = Object.fromEntries(convertPowerAll(1, 'hp').map((row) => [row.unit.id, row]));
    expect(byId.w.formatted).toBe('745.69987');
    expect(byId.kw.formatted).toBe('0.74569987');
    expect(byId.ps.formatted).toBe('1.0138697');
    expect(byId.btuh.formatted).toBe('2,544.4336');
    expect(byId.ftlbs.formatted).toBe('550');
    expect(byId.cals.formatted).toBe('178.22655');
    expect(byId.tr.formatted).toBe('0.21203613');
  });

  it('keeps raw values consistent with convertPower and formatPower', () => {
    const rows = convertPowerAll(3.5, 'tr');
    expect(rows).toHaveLength(POWER_UNITS.length);
    for (const row of rows) {
      expect(row.formatted).toBe(formatPower(row.value));
      expect(row.value).toBeCloseTo(convertPower(3.5, 'tr', row.unit.id), 12);
    }
    expect(rows.find((row) => row.unit.id === 'tr')?.formatted).toBe('3.5');
  });

  it('returns every unit as 1 when starting from itself', () => {
    for (const unit of POWER_UNITS) {
      const rows = convertPowerAll(1, unit.id);
      const own = rows.find((row) => row.unit.id === unit.id);
      expect(own?.value, unit.id).toBe(1);
      expect(own?.formatted, unit.id).toBe('1');
    }
  });

  it('returns an empty list for an unknown source unit', () => {
    expect(convertPowerAll(1, 'hp_metric')).toEqual([]);
    expect(convertPowerAll(1, '')).toEqual([]);
    expect(convertPowerAll(1, 'KW')).toEqual([]);
  });

  it('marks every row with an em dash when the value is not finite', () => {
    for (const bad of [NaN, Infinity, -Infinity]) {
      const rows = convertPowerAll(bad, 'tr');
      expect(rows).toHaveLength(POWER_UNITS.length);
      for (const row of rows) {
        expect(row.value).toBeNaN();
        expect(row.formatted).toBe('—');
      }
    }
  });

  it('marks only the rows that overflow with an em dash for huge inputs', () => {
    const rows = convertPowerAll(1e308, 'tr');
    const byId = Object.fromEntries(rows.map((row) => [row.unit.id, row]));
    // 1e308 refrigeration tons in watts overflows, as do all smaller units.
    expect(byId.w.value).toBeNaN();
    expect(byId.w.formatted).toBe('—');
    expect(byId.kw.formatted).toBe('—');
    expect(byId.hp.formatted).toBe('—');
    // The source unit itself stays finite.
    expect(byId.tr.value).toBe(1e308);
    expect(byId.tr.formatted).toBe('1e+308');
    expect(rows.every((row) => row.formatted !== 'NaN' && row.formatted !== 'Infinity')).toBe(true);
  });

  it('converts zero to zero everywhere', () => {
    const rows = convertPowerAll(0, 'kw');
    expect(rows.every((row) => row.value === 0 && row.formatted === '0')).toBe(true);
  });
});

describe('powerStatement and powerRelation', () => {
  it('describes the fixed relationship between units', () => {
    expect(powerRelation('kw', 'hp')).toBe('1 kW = 1.3410221 hp');
    expect(powerRelation('hp', 'ps')).toBe('1 hp = 1.0138697 PS');
    expect(powerRelation('tr', 'kw')).toBe('1 RT = 3.5168528 kW');
    expect(powerRelation('kw', 'btuh')).toBe('1 kW = 3,412.1416 BTU/h');
    expect(powerRelation('hp', 'ftlbs')).toBe('1 hp = 550 ft·lbf/s');
    expect(powerRelation('kw', 'ps')).toBe('1 kW = 1.3596216 PS');
    expect(powerRelation('kw', 'kw')).toBe('1 kW = 1 kW');
  });

  it('describes the entered value in symbols', () => {
    expect(powerStatement(2.5, 'kw', 'hp')).toBe('2.5 kW = 3.3525552 hp');
    expect(powerStatement(0, 'kw', 'w')).toBe('0 kW = 0 W');
    expect(powerStatement(-1, 'kw', 'hp')).toBe('-1 kW = -1.3410221 hp');
    expect(powerStatement(10, 'hp', 'ps')).toBe('10 hp = 10.138697 PS');
    expect(powerStatement(1, 'tr', 'btuh')).toBe('1 RT = 12,000 BTU/h');
  });

  it('returns an empty string for invalid units, values or overflow', () => {
    expect(powerStatement(NaN, 'kw', 'hp')).toBe('');
    expect(powerStatement(-Infinity, 'kw', 'hp')).toBe('');
    expect(powerStatement(1e308, 'tr', 'w')).toBe('');
    expect(powerStatement(5, 'KW', 'hp')).toBe('');
    expect(powerStatement(5, 'kw', 'horsepower')).toBe('');
    expect(powerRelation('bhp', 'kw')).toBe('');
    expect(powerRelation('kw', '')).toBe('');
  });
});

describe('formatPower', () => {
  it('trims floating-point noise and trailing zeros', () => {
    expect(formatPower(0.1 + 0.2)).toBe('0.3');
    expect(formatPower(convertPower(1, 'tr', 'btuh'))).toBe('12,000');
    expect(formatPower(2.5000000000000004)).toBe('2.5');
  });

  it('groups thousands and keeps up to 8 significant digits', () => {
    expect(formatPower(1000)).toBe('1,000');
    expect(formatPower(745.6998715822702)).toBe('745.69987');
    expect(formatPower(3516.8528420666667)).toBe('3,516.8528');
    expect(formatPower(1 / 3)).toBe('0.33333333');
    expect(formatPower(123456789)).toBe('123,456,790');
    expect(formatPower(1000000)).toBe('1,000,000');
    expect(formatPower(-2.5)).toBe('-2.5');
  });

  it('uses exponent notation below 1e-9 and from 1e15 upwards', () => {
    expect(formatPower(1e-9)).toBe('0.000000001');
    expect(formatPower(1e-10)).toBe('1e-10');
    expect(formatPower(1.5e-10)).toBe('1.5e-10');
    expect(formatPower(-1e-10)).toBe('-1e-10');
    expect(formatPower(1e15)).toBe('1e+15');
    expect(formatPower(1e21)).toBe('1e+21');
    expect(formatPower(1.23456789e21)).toBe('1.2345679e+21');
  });

  it('honours a custom significant-digit count', () => {
    expect(formatPower(1.3410220895950278, 4)).toBe('1.341');
    expect(formatPower(3412.141633127942, 5)).toBe('3,412.1');
    expect(formatPower(1.23456e-10, 3)).toBe('1.23e-10');
  });

  it('renders zero, negative zero and non-finite values safely', () => {
    expect(formatPower(0)).toBe('0');
    expect(formatPower(-0)).toBe('0');
    expect(formatPower(NaN)).toBe('—');
    expect(formatPower(Infinity)).toBe('—');
    expect(formatPower(-Infinity)).toBe('—');
  });
});
