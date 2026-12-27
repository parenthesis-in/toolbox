import { describe, expect, it } from 'vitest';
import {
  BTU_IT_JOULES,
  BTU_NOTE,
  CALORIE_JOULES,
  CALORIE_NOTE,
  ELECTRONVOLT_JOULES,
  ENERGY_BASE_SYMBOL,
  ENERGY_BASE_UNIT,
  ENERGY_UNITS,
  EV_NOTE,
  KCAL_NOTE,
  THERM_EC_JOULES,
  THERM_NOTE,
  convertEnergy,
  convertEnergyAll,
  energyRelation,
  energyStatement,
  formatEnergy,
  getEnergyUnit,
} from './energy-converter';

const EXPECTED_ORDER = ['j', 'kj', 'mj', 'wh', 'kwh', 'mwh', 'cal', 'kcal', 'ev', 'btu', 'ftlb', 'therm'];

describe('ENERGY_UNITS metadata', () => {
  it('lists twelve energy units in display order with unique ids and symbols', () => {
    expect(ENERGY_UNITS.map((unit) => unit.id)).toEqual(EXPECTED_ORDER);
    expect(ENERGY_UNITS).toHaveLength(12);
    expect(new Set(ENERGY_UNITS.map((unit) => unit.id)).size).toBe(12);
    expect(new Set(ENERGY_UNITS.map((unit) => unit.symbol)).size).toBe(12);
    expect(ENERGY_UNITS.every((unit) => unit.label.length > 0 && unit.factor > 0)).toBe(true);
    expect(ENERGY_BASE_UNIT).toBe('j');
    expect(ENERGY_BASE_SYMBOL).toBe('J');
  });

  it('uses exact joule factors from their definitions', () => {
    expect(getEnergyUnit('j')?.factor).toBe(1);
    expect(getEnergyUnit('kj')?.factor).toBe(1e3);
    expect(getEnergyUnit('mj')?.factor).toBe(1e6);
    expect(getEnergyUnit('wh')?.factor).toBe(3600);
    expect(getEnergyUnit('kwh')?.factor).toBe(3.6e6);
    expect(getEnergyUnit('mwh')?.factor).toBe(3.6e9);
    expect(getEnergyUnit('cal')?.factor).toBe(4.184);
    expect(getEnergyUnit('kcal')?.factor).toBe(4184);
    expect(getEnergyUnit('cal')?.factor).toBe(CALORIE_JOULES);
    expect(getEnergyUnit('ev')?.factor).toBe(1.602176634e-19);
    expect(getEnergyUnit('ev')?.factor).toBe(ELECTRONVOLT_JOULES);
    expect(getEnergyUnit('btu')?.factor).toBe(1055.05585262);
    expect(getEnergyUnit('btu')?.factor).toBe(BTU_IT_JOULES);
    expect(getEnergyUnit('ftlb')?.factor).toBeCloseTo(1.3558179483314004, 15);
    expect(getEnergyUnit('therm')?.factor).toBe(105505585.262);
    expect(getEnergyUnit('therm')?.factor).toBe(THERM_EC_JOULES);
  });

  it('ties the EC therm, BTU and foot-pound to their exact definitions', () => {
    expect(THERM_EC_JOULES).toBeCloseTo(100000 * BTU_IT_JOULES, 6);
    expect(getEnergyUnit('ftlb')?.factor).toBeCloseTo(0.45359237 * 9.80665 * 0.3048, 14);
    expect(getEnergyUnit('kcal')?.factor).toBe(1000 * CALORIE_JOULES);
    expect(getEnergyUnit('mwh')?.factor).toBe(1000 * (getEnergyUnit('kwh')?.factor ?? 0));
  });

  it('labels units with symbols and groups and annotates the qualified ones', () => {
    expect(getEnergyUnit('kwh')).toMatchObject({ label: 'Kilowatt-hour', symbol: 'kWh', group: 'Electrical' });
    expect(getEnergyUnit('cal')).toMatchObject({ label: 'Calorie (thermochemical)', symbol: 'cal', group: 'Calories' });
    expect(getEnergyUnit('btu')).toMatchObject({ label: 'British thermal unit (IT)', symbol: 'BTU', group: 'US & Imperial' });
    expect(getEnergyUnit('ftlb')).toMatchObject({ symbol: 'ft·lbf', label: 'Foot-pound' });
    expect(getEnergyUnit('ev')?.note).toBe(EV_NOTE);
    expect(getEnergyUnit('cal')?.note).toBe(CALORIE_NOTE);
    expect(getEnergyUnit('kcal')?.note).toBe(KCAL_NOTE);
    expect(getEnergyUnit('btu')?.note).toBe(BTU_NOTE);
    expect(getEnergyUnit('therm')?.note).toBe(THERM_NOTE);
    expect(ENERGY_UNITS.filter((unit) => unit.note).map((unit) => unit.id)).toEqual(['cal', 'kcal', 'ev', 'btu', 'therm']);
    expect(getEnergyUnit('KWH')).toBeUndefined();
    expect(getEnergyUnit('joule')).toBeUndefined();
    expect(getEnergyUnit('')).toBeUndefined();
  });

  it('orients every factor so one base-unit amount converts back to one unit', () => {
    for (const unit of ENERGY_UNITS) {
      expect(convertEnergy(unit.factor, 'j', unit.id), unit.id).toBeCloseTo(1, 12);
    }
  });
});

describe('convertEnergy', () => {
  it('converts the sample 1 kWh to megajoules', () => {
    expect(convertEnergy(1, 'kwh', 'mj')).toBeCloseTo(3.6, 12);
    expect(formatEnergy(convertEnergy(1, 'kwh', 'mj'))).toBe('3.6');
    expect(convertEnergy(1, 'kwh', 'j')).toBeCloseTo(3.6e6, 6);
    expect(convertEnergy(1, 'kwh', 'kj')).toBeCloseTo(3600, 12);
    expect(convertEnergy(1, 'kwh', 'wh')).toBeCloseTo(1000, 12);
    expect(convertEnergy(1, 'kwh', 'mwh')).toBeCloseTo(0.001, 12);
  });

  it('converts thermochemical calories and food kilocalories', () => {
    expect(convertEnergy(1, 'cal', 'j')).toBe(4.184);
    expect(convertEnergy(1, 'kcal', 'j')).toBe(4184);
    expect(convertEnergy(1, 'kcal', 'cal')).toBe(1000);
    expect(convertEnergy(1, 'kcal', 'kj')).toBeCloseTo(4.184, 12);
    expect(convertEnergy(1, 'kwh', 'kcal')).toBeCloseTo(860.4206500956022, 9);
    expect(formatEnergy(convertEnergy(1, 'kwh', 'kcal'))).toBe('860.42065');
    expect(convertEnergy(2100, 'kj', 'kcal')).toBeCloseTo(501.9120458891013, 9);
  });

  it('uses the exact 2019 SI definition of the electronvolt', () => {
    expect(convertEnergy(1, 'ev', 'j')).toBe(1.602176634e-19);
    expect(formatEnergy(convertEnergy(1, 'ev', 'j'))).toBe('1.6021766e-19');
    expect(convertEnergy(1, 'j', 'ev')).toBeCloseTo(6.241509074460763e18, 2);
    expect(formatEnergy(convertEnergy(1, 'j', 'ev'))).toBe('6.2415091e+18');
    expect(formatEnergy(convertEnergy(1, 'kj', 'ev'))).toBe('6.2415091e+21');
    expect(formatEnergy(convertEnergy(100, 'ev', 'j'))).toBe('1.6021766e-17');
  });

  it('uses International Table BTU, EC therm and foot-pound definitions', () => {
    expect(convertEnergy(1, 'btu', 'j')).toBe(1055.05585262);
    expect(formatEnergy(convertEnergy(1, 'btu', 'j'))).toBe('1,055.0559');
    expect(convertEnergy(1, 'btu', 'ftlb')).toBeCloseTo(778.1692622659649, 9);
    expect(convertEnergy(1, 'ftlb', 'j')).toBeCloseTo(1.3558179483314004, 15);
    expect(convertEnergy(1, 'ftlb', 'btu')).toBeCloseTo(0.0012850674634565778, 15);
    expect(convertEnergy(1, 'therm', 'j')).toBe(105505585.262);
    expect(convertEnergy(1, 'therm', 'btu')).toBe(100000);
    expect(convertEnergy(1, 'therm', 'kwh')).toBeCloseTo(29.307107017222222, 9);
    expect(formatEnergy(convertEnergy(1, 'therm', 'kwh'))).toBe('29.307107');
    expect(convertEnergy(1, 'kwh', 'therm')).toBeCloseTo(0.03412141633127942, 12);
    expect(formatEnergy(convertEnergy(1, 'kwh', 'therm'))).toBe('0.034121416');
  });

  it('returns the value unchanged for identical units', () => {
    for (const unit of ENERGY_UNITS) {
      expect(convertEnergy(4184, unit.id, unit.id), unit.id).toBe(4184);
    }
  });

  it('handles zero, decimals and negative values', () => {
    expect(convertEnergy(0, 'kwh', 'mj')).toBe(0);
    expect(convertEnergy(-1, 'kwh', 'mj')).toBeCloseTo(-3.6, 12);
    expect(convertEnergy(2.5, 'kwh', 'mj')).toBeCloseTo(9, 12);
    expect(convertEnergy(-0.5, 'kcal', 'kj')).toBeCloseTo(-2.092, 12);
    expect(Object.is(convertEnergy(-0, 'kwh', 'j'), 0)).toBe(true);
  });

  it('returns NaN for unknown units or non-finite values', () => {
    expect(convertEnergy(1, 'kwh', 'KWH')).toBeNaN();
    expect(convertEnergy(1, 'kwh', 'kwh ')).toBeNaN();
    expect(convertEnergy(1, 'btu ', 'j')).toBeNaN();
    expect(convertEnergy(1, '', 'j')).toBeNaN();
    expect(convertEnergy(NaN, 'kwh', 'mj')).toBeNaN();
    expect(convertEnergy(Infinity, 'kwh', 'mj')).toBeNaN();
    expect(convertEnergy(-Infinity, 'kwh', 'mj')).toBeNaN();
  });

  it('returns NaN when the conversion overflows', () => {
    expect(convertEnergy(1e308, 'therm', 'ev')).toBeNaN();
    expect(convertEnergy(1e308, 'j', 'ev')).toBeNaN();
    expect(convertEnergy(1e300, 'mwh', 'ev')).toBeNaN();
    // The opposite direction stays finite: 1e308 J is about 9.48e299 therm.
    expect(convertEnergy(1e308, 'j', 'therm')).toBeCloseTo(9.478171203133172e299, -280);
  });

  it('round-trips every pair of units without drift', () => {
    for (const a of ENERGY_UNITS) {
      for (const b of ENERGY_UNITS) {
        for (const value of [123.456, 0.001, -42.5]) {
          const roundTrip = convertEnergy(convertEnergy(value, a.id, b.id), b.id, a.id);
          expect(roundTrip, `${value} ${a.id} → ${b.id} → ${a.id}`).toBeCloseTo(value, 9);
        }
      }
    }
  });
});

describe('convertEnergyAll', () => {
  it('expresses 1 kWh in every unit, in display order', () => {
    const rows = convertEnergyAll(1, 'kwh');
    expect(rows.map((row) => row.unit.id)).toEqual(EXPECTED_ORDER);
    expect(rows.map((row) => row.formatted)).toEqual([
      '3,600,000',
      '3,600',
      '3.6',
      '1,000',
      '1',
      '0.001',
      '860,420.65',
      '860.42065',
      '2.2469433e+25',
      '3,412.1416',
      '2,655,223.7',
      '0.034121416',
    ]);
    expect(rows[0].value).toBe(3600000);
    expect(rows[2].value).toBeCloseTo(3.6, 12);
  });

  it('expresses 1 kcal in the key energy units', () => {
    const byId = Object.fromEntries(convertEnergyAll(1, 'kcal').map((row) => [row.unit.id, row]));
    expect(byId.j.formatted).toBe('4,184');
    expect(byId.kj.formatted).toBe('4.184');
    expect(byId.cal.formatted).toBe('1,000');
    expect(byId.kcal.formatted).toBe('1');
    expect(byId.kwh.formatted).toBe('0.0011622222');
    expect(byId.ev.formatted).toBe('2.6114474e+22');
  });

  it('keeps raw values consistent with convertEnergy and formatEnergy', () => {
    const rows = convertEnergyAll(250, 'btu');
    expect(rows).toHaveLength(ENERGY_UNITS.length);
    for (const row of rows) {
      expect(row.formatted).toBe(formatEnergy(row.value));
      expect(row.value).toBeCloseTo(convertEnergy(250, 'btu', row.unit.id), 9);
    }
    expect(rows.find((row) => row.unit.id === 'btu')?.formatted).toBe('250');
  });

  it('returns every unit as 1 when starting from itself', () => {
    for (const unit of ENERGY_UNITS) {
      const rows = convertEnergyAll(1, unit.id);
      const own = rows.find((row) => row.unit.id === unit.id);
      expect(own?.value, unit.id).toBe(1);
      expect(own?.formatted, unit.id).toBe('1');
    }
  });

  it('returns an empty list for an unknown source unit', () => {
    expect(convertEnergyAll(1, 'btu_it')).toEqual([]);
    expect(convertEnergyAll(1, '')).toEqual([]);
    expect(convertEnergyAll(1, 'KWH')).toEqual([]);
  });

  it('marks every row with an em dash when the value is not finite', () => {
    for (const bad of [NaN, Infinity, -Infinity]) {
      const rows = convertEnergyAll(bad, 'therm');
      expect(rows).toHaveLength(ENERGY_UNITS.length);
      for (const row of rows) {
        expect(row.value).toBeNaN();
        expect(row.formatted).toBe('—');
      }
    }
  });

  it('marks only the rows that overflow with an em dash for huge inputs', () => {
    const rows = convertEnergyAll(1e308, 'therm');
    const byId = Object.fromEntries(rows.map((row) => [row.unit.id, row]));
    // 1e308 therm in joules overflows a double, so every smaller unit is blank.
    expect(byId.j.value).toBeNaN();
    expect(byId.j.formatted).toBe('—');
    expect(byId.ev.formatted).toBe('—');
    expect(byId.btu.formatted).toBe('—');
    // The source unit itself stays finite.
    expect(byId.therm.value).toBe(1e308);
    expect(byId.therm.formatted).toBe('1e+308');
    expect(rows.every((row) => row.formatted !== 'NaN' && row.formatted !== 'Infinity')).toBe(true);
  });

  it('converts zero to zero everywhere', () => {
    const rows = convertEnergyAll(0, 'kwh');
    expect(rows.every((row) => row.value === 0 && row.formatted === '0')).toBe(true);
  });
});

describe('energyStatement and energyRelation', () => {
  it('describes the fixed relationship between units', () => {
    expect(energyRelation('kwh', 'mj')).toBe('1 kWh = 3.6 MJ');
    expect(energyRelation('kcal', 'kj')).toBe('1 kcal = 4.184 kJ');
    expect(energyRelation('btu', 'j')).toBe('1 BTU = 1,055.0559 J');
    expect(energyRelation('j', 'ev')).toBe('1 J = 6.2415091e+18 eV');
    expect(energyRelation('cal', 'j')).toBe('1 cal = 4.184 J');
    expect(energyRelation('therm', 'btu')).toBe('1 therm = 100,000 BTU');
    expect(energyRelation('kwh', 'kwh')).toBe('1 kWh = 1 kWh');
  });

  it('describes the entered value in symbols', () => {
    expect(energyStatement(2.5, 'kwh', 'mj')).toBe('2.5 kWh = 9 MJ');
    expect(energyStatement(100, 'ev', 'j')).toBe('100 eV = 1.6021766e-17 J');
    expect(energyStatement(0, 'j', 'cal')).toBe('0 J = 0 cal');
    expect(energyStatement(-1, 'kwh', 'mj')).toBe('-1 kWh = -3.6 MJ');
    expect(energyStatement(10, 'ftlb', 'j')).toBe('10 ft·lbf = 13.558179 J');
  });

  it('returns an empty string for invalid units, values or overflow', () => {
    expect(energyStatement(NaN, 'kwh', 'mj')).toBe('');
    expect(energyStatement(Infinity, 'kwh', 'mj')).toBe('');
    expect(energyStatement(1e308, 'j', 'ev')).toBe('');
    expect(energyStatement(5, 'KWH', 'mj')).toBe('');
    expect(energyStatement(5, 'kwh', 'joules')).toBe('');
    expect(energyRelation('joule', 'j')).toBe('');
    expect(energyRelation('kwh', '')).toBe('');
  });
});

describe('formatEnergy', () => {
  it('trims floating-point noise and trailing zeros', () => {
    expect(formatEnergy(0.1 + 0.2)).toBe('0.3');
    expect(formatEnergy(convertEnergy(1, 'kwh', 'mj'))).toBe('3.6');
    expect(formatEnergy(2.5000000000000004)).toBe('2.5');
  });

  it('groups thousands and keeps up to 8 significant digits', () => {
    expect(formatEnergy(4184)).toBe('4,184');
    expect(formatEnergy(3600000)).toBe('3,600,000');
    expect(formatEnergy(1055.05585262)).toBe('1,055.0559');
    expect(formatEnergy(105505585.262)).toBe('105,505,590');
    expect(formatEnergy(1 / 3)).toBe('0.33333333');
    expect(formatEnergy(2 / 3)).toBe('0.66666667');
    expect(formatEnergy(123456789)).toBe('123,456,790');
    expect(formatEnergy(-2.5)).toBe('-2.5');
  });

  it('uses exponent notation below 1e-9 and from 1e15 upwards', () => {
    expect(formatEnergy(1.602176634e-19)).toBe('1.6021766e-19');
    expect(formatEnergy(-1.602176634e-19)).toBe('-1.6021766e-19');
    expect(formatEnergy(6.241509074460763e18)).toBe('6.2415091e+18');
    expect(formatEnergy(1e-12)).toBe('1e-12');
    expect(formatEnergy(1.5e-12)).toBe('1.5e-12');
    expect(formatEnergy(1e15)).toBe('1e+15');
    expect(formatEnergy(1e21)).toBe('1e+21');
    expect(formatEnergy(1.23456789e21)).toBe('1.2345679e+21');
    expect(formatEnergy(1e-9)).toBe('0.000000001');
    expect(formatEnergy(convertEnergy(1, 'j', 'therm'))).toBe('0.0000000094781712');
  });

  it('honours a custom significant-digit count', () => {
    expect(formatEnergy(1055.05585262, 4)).toBe('1,055');
    expect(formatEnergy(1.602176634e-19, 5)).toBe('1.6022e-19');
    expect(formatEnergy(860.4206500956022, 6)).toBe('860.421');
  });

  it('renders zero, negative zero and non-finite values safely', () => {
    expect(formatEnergy(0)).toBe('0');
    expect(formatEnergy(-0)).toBe('0');
    expect(formatEnergy(NaN)).toBe('—');
    expect(formatEnergy(Infinity)).toBe('—');
    expect(formatEnergy(-Infinity)).toBe('—');
  });
});
