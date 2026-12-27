import { describe, expect, it } from 'vitest';
import {
  BPM_NOTE,
  FREQUENCY_BASE_SYMBOL,
  FREQUENCY_BASE_UNIT,
  FREQUENCY_UNITS,
  PER_MINUTE_HERTZ,
  RADIAN_PER_SECOND_HERTZ,
  RADS_NOTE,
  RPM_NOTE,
  convertFrequency,
  convertFrequencyAll,
  formatFrequency,
  frequencyRelation,
  frequencyStatement,
  getFrequencyUnit,
} from './frequency-converter';

const EXPECTED_ORDER = ['hz', 'khz', 'mhz', 'ghz', 'thz', 'rpm', 'bpm', 'rads'];

describe('FREQUENCY_UNITS metadata', () => {
  it('lists eight frequency units in display order with unique ids and symbols', () => {
    expect(FREQUENCY_UNITS.map((unit) => unit.id)).toEqual(EXPECTED_ORDER);
    expect(FREQUENCY_UNITS).toHaveLength(8);
    expect(new Set(FREQUENCY_UNITS.map((unit) => unit.id)).size).toBe(8);
    expect(new Set(FREQUENCY_UNITS.map((unit) => unit.symbol)).size).toBe(8);
    expect(FREQUENCY_UNITS.every((unit) => unit.label.length > 0 && unit.factor > 0)).toBe(true);
    expect(FREQUENCY_BASE_UNIT).toBe('hz');
    expect(FREQUENCY_BASE_SYMBOL).toBe('Hz');
  });

  it('uses exact hertz factors from their definitions', () => {
    expect(getFrequencyUnit('hz')?.factor).toBe(1);
    expect(getFrequencyUnit('khz')?.factor).toBe(1e3);
    expect(getFrequencyUnit('mhz')?.factor).toBe(1e6);
    expect(getFrequencyUnit('ghz')?.factor).toBe(1e9);
    expect(getFrequencyUnit('thz')?.factor).toBe(1e12);
    expect(getFrequencyUnit('rpm')?.factor).toBe(PER_MINUTE_HERTZ);
    expect(getFrequencyUnit('bpm')?.factor).toBe(PER_MINUTE_HERTZ);
    expect(PER_MINUTE_HERTZ).toBeCloseTo(0.016666666666666666, 18);
    expect(getFrequencyUnit('rads')?.factor).toBe(RADIAN_PER_SECOND_HERTZ);
    expect(RADIAN_PER_SECOND_HERTZ).toBeCloseTo(0.15915494309189535, 15);
    expect(1 / RADIAN_PER_SECOND_HERTZ).toBeCloseTo(2 * Math.PI, 14);
  });

  it('keeps rpm and BPM as separate units that share the same 1/60 factor', () => {
    const rpm = getFrequencyUnit('rpm')!;
    const bpm = getFrequencyUnit('bpm')!;
    expect(rpm.factor).toBe(bpm.factor);
    expect(rpm.id).not.toBe(bpm.id);
    expect(rpm.symbol).toBe('rpm');
    expect(bpm.symbol).toBe('BPM');
    expect(rpm.label).toBe('Revolutions per minute (rpm)');
    expect(bpm.label).toBe('Beats per minute (BPM, 1/min)');
    expect(rpm.label).not.toBe(bpm.label);
    // Only these two entries share a factor.
    const shared = FREQUENCY_UNITS.filter((unit) => unit.factor === PER_MINUTE_HERTZ).map((unit) => unit.id);
    expect(shared).toEqual(['rpm', 'bpm']);
  });

  it('labels every unit with its symbol and groups the angular unit separately', () => {
    expect(getFrequencyUnit('ghz')).toMatchObject({ label: 'Gigahertz (GHz)', group: 'Metric (SI)' });
    expect(getFrequencyUnit('rpm')).toMatchObject({ group: 'Rotational & rate' });
    expect(getFrequencyUnit('bpm')).toMatchObject({ group: 'Rotational & rate' });
    expect(getFrequencyUnit('rads')).toMatchObject({ label: 'Radians per second (rad/s)', symbol: 'rad/s', group: 'Angular' });
    expect(getFrequencyUnit('rpm')?.note).toBe(RPM_NOTE);
    expect(getFrequencyUnit('bpm')?.note).toBe(BPM_NOTE);
    expect(getFrequencyUnit('rads')?.note).toBe(RADS_NOTE);
    expect(FREQUENCY_UNITS.filter((unit) => unit.note).map((unit) => unit.id)).toEqual(['rpm', 'bpm', 'rads']);
    expect(getFrequencyUnit('Hz')).toBeUndefined();
    expect(getFrequencyUnit('rps')).toBeUndefined();
    expect(getFrequencyUnit('')).toBeUndefined();
  });

  it('orients every factor so one base-unit amount converts back to one unit', () => {
    for (const unit of FREQUENCY_UNITS) {
      expect(convertFrequency(unit.factor, 'hz', unit.id), unit.id).toBeCloseTo(1, 12);
    }
  });
});

describe('convertFrequency', () => {
  it('converts the sample 60 Hz to revolutions per minute', () => {
    const result = convertFrequency(60, 'hz', 'rpm');
    expect(result).toBe(3600);
    expect(formatFrequency(result)).toBe('3,600');
  });

  it('converts metric frequency prefixes exactly', () => {
    expect(convertFrequency(1, 'khz', 'hz')).toBe(1000);
    expect(convertFrequency(2.5, 'khz', 'hz')).toBe(2500);
    expect(convertFrequency(1, 'mhz', 'hz')).toBe(1e6);
    expect(convertFrequency(1, 'ghz', 'mhz')).toBe(1000);
    expect(convertFrequency(1, 'ghz', 'hz')).toBe(1e9);
    expect(convertFrequency(1, 'thz', 'ghz')).toBe(1000);
    expect(convertFrequency(1, 'thz', 'hz')).toBe(1e12);
    expect(convertFrequency(2400, 'mhz', 'ghz')).toBeCloseTo(2.4, 12);
    expect(convertFrequency(100, 'mhz', 'khz')).toBe(100000);
  });

  it('treats rpm and BPM as one event per minute while keeping their labels distinct', () => {
    expect(convertFrequency(60, 'rpm', 'hz')).toBe(1);
    expect(convertFrequency(3600, 'rpm', 'hz')).toBe(60);
    expect(convertFrequency(1, 'rpm', 'hz')).toBeCloseTo(1 / 60, 15);
    expect(convertFrequency(1, 'hz', 'rpm')).toBeCloseTo(60, 12);
    expect(convertFrequency(60, 'bpm', 'hz')).toBe(1);
    expect(convertFrequency(60, 'bpm', 'rpm')).toBe(60);
    expect(convertFrequency(120, 'bpm', 'rpm')).toBe(120);
    expect(convertFrequency(3000, 'rpm', 'bpm')).toBe(3000);
    expect(formatFrequency(convertFrequency(1, 'rpm', 'hz'))).toBe('0.016666667');
    expect(formatFrequency(convertFrequency(1, 'hz', 'bpm'))).toBe('60');
  });

  it('converts angular frequency through 2π radians per cycle', () => {
    expect(convertFrequency(1, 'rads', 'hz')).toBeCloseTo(0.15915494309189535, 15);
    expect(formatFrequency(convertFrequency(1, 'rads', 'hz'))).toBe('0.15915494');
    expect(convertFrequency(1, 'hz', 'rads')).toBeCloseTo(6.283185307179586, 12);
    expect(formatFrequency(convertFrequency(1, 'hz', 'rads'))).toBe('6.2831853');
    expect(convertFrequency(2 * Math.PI, 'rads', 'hz')).toBeCloseTo(1, 14);
    expect(convertFrequency(60, 'hz', 'rads')).toBeCloseTo(376.99111843077515, 10);
    expect(formatFrequency(convertFrequency(60, 'hz', 'rads'))).toBe('376.99112');
    expect(convertFrequency(1, 'rpm', 'rads')).toBeCloseTo(0.10471975511965977, 12);
    expect(convertFrequency(60, 'rads', 'rpm')).toBeCloseTo(572.9577951308232, 9);
  });

  it('returns the value unchanged for identical units', () => {
    for (const unit of FREQUENCY_UNITS) {
      expect(convertFrequency(1 / 3, unit.id, unit.id), unit.id).toBe(1 / 3);
    }
    // rpm and BPM share a factor but are distinct ids, so the pass-through does not apply.
    expect(convertFrequency(90, 'rpm', 'bpm')).toBeCloseTo(90, 12);
  });

  it('handles zero, decimals and negative values', () => {
    expect(convertFrequency(0, 'hz', 'rpm')).toBe(0);
    expect(convertFrequency(-60, 'hz', 'rpm')).toBe(-3600);
    expect(convertFrequency(0.5, 'hz', 'rpm')).toBeCloseTo(30, 12);
    expect(convertFrequency(-2.5, 'ghz', 'mhz')).toBeCloseTo(-2500, 9);
    expect(Object.is(convertFrequency(-0, 'hz', 'rpm'), 0)).toBe(true);
  });

  it('returns NaN for unknown units or non-finite values', () => {
    expect(convertFrequency(1, 'hz', 'HZ')).toBeNaN();
    expect(convertFrequency(1, 'hz', 'hz ')).toBeNaN();
    expect(convertFrequency(1, 'rpms', 'hz')).toBeNaN();
    expect(convertFrequency(1, '', 'hz')).toBeNaN();
    expect(convertFrequency(NaN, 'hz', 'rpm')).toBeNaN();
    expect(convertFrequency(Infinity, 'hz', 'rpm')).toBeNaN();
    expect(convertFrequency(-Infinity, 'hz', 'rpm')).toBeNaN();
  });

  it('returns NaN when the conversion overflows', () => {
    expect(convertFrequency(1e308, 'thz', 'hz')).toBeNaN();
    expect(convertFrequency(1e308, 'ghz', 'rads')).toBeNaN();
    expect(convertFrequency(1e307, 'thz', 'rpm')).toBeNaN();
    // The opposite direction stays finite: 1e308 Hz is 1e296 THz.
    expect(convertFrequency(1e308, 'hz', 'thz')).toBeCloseTo(1e296, -280);
    expect(formatFrequency(convertFrequency(1e308, 'hz', 'thz'))).toBe('1e+296');
  });

  it('round-trips every pair of units without drift', () => {
    for (const a of FREQUENCY_UNITS) {
      for (const b of FREQUENCY_UNITS) {
        for (const value of [123.456, 0.001, -42.5]) {
          const roundTrip = convertFrequency(convertFrequency(value, a.id, b.id), b.id, a.id);
          expect(roundTrip, `${value} ${a.id} → ${b.id} → ${a.id}`).toBeCloseTo(value, 9);
        }
      }
    }
  });
});

describe('convertFrequencyAll', () => {
  it('expresses 60 Hz in every unit, in display order', () => {
    const rows = convertFrequencyAll(60, 'hz');
    expect(rows.map((row) => row.unit.id)).toEqual(EXPECTED_ORDER);
    expect(rows.map((row) => row.formatted)).toEqual([
      '60',
      '0.06',
      '0.00006',
      '0.00000006',
      '6e-11',
      '3,600',
      '3,600',
      '376.99112',
    ]);
    expect(rows[0].value).toBe(60);
    expect(rows[5].value).toBe(3600);
    expect(rows[6].value).toBe(3600);
  });

  it('expresses 1 GHz across radio, timing and angular units', () => {
    const byId = Object.fromEntries(convertFrequencyAll(1, 'ghz').map((row) => [row.unit.id, row]));
    expect(byId.hz.formatted).toBe('1,000,000,000');
    expect(byId.khz.formatted).toBe('1,000,000');
    expect(byId.mhz.formatted).toBe('1,000');
    expect(byId.ghz.formatted).toBe('1');
    expect(byId.thz.formatted).toBe('0.001');
    expect(byId.rpm.formatted).toBe('60,000,000,000');
    expect(byId.bpm.formatted).toBe('60,000,000,000');
    expect(byId.rads.formatted).toBe('6,283,185,300');
  });

  it('expresses 1 radian per second with exponent notation for tiny rows', () => {
    const byId = Object.fromEntries(convertFrequencyAll(1, 'rads').map((row) => [row.unit.id, row]));
    expect(byId.hz.formatted).toBe('0.15915494');
    expect(byId.khz.formatted).toBe('0.00015915494');
    expect(byId.ghz.formatted).toBe('1.5915494e-10');
    expect(byId.thz.formatted).toBe('1.5915494e-13');
    expect(byId.rpm.formatted).toBe('9.5492966');
    expect(byId.bpm.formatted).toBe('9.5492966');
    expect(byId.rads.formatted).toBe('1');
  });

  it('keeps raw values consistent with convertFrequency and formatFrequency', () => {
    const rows = convertFrequencyAll(2.4, 'ghz');
    expect(rows).toHaveLength(FREQUENCY_UNITS.length);
    for (const row of rows) {
      expect(row.formatted).toBe(formatFrequency(row.value));
      expect(row.value).toBeCloseTo(convertFrequency(2.4, 'ghz', row.unit.id), 12);
    }
    expect(rows.find((row) => row.unit.id === 'ghz')?.formatted).toBe('2.4');
  });

  it('gives rpm and BPM identical values for every input', () => {
    const rows = convertFrequencyAll(7.25, 'hz');
    const rpm = rows.find((row) => row.unit.id === 'rpm');
    const bpm = rows.find((row) => row.unit.id === 'bpm');
    expect(rpm?.value).toBe(bpm?.value);
    expect(rpm?.formatted).toBe('435');
    expect(bpm?.formatted).toBe('435');
    expect(rpm?.unit.symbol).toBe('rpm');
    expect(bpm?.unit.symbol).toBe('BPM');
  });

  it('returns every unit as 1 when starting from itself', () => {
    for (const unit of FREQUENCY_UNITS) {
      const rows = convertFrequencyAll(1, unit.id);
      const own = rows.find((row) => row.unit.id === unit.id);
      expect(own?.value, unit.id).toBe(1);
      expect(own?.formatted, unit.id).toBe('1');
    }
  });

  it('returns an empty list for an unknown source unit', () => {
    expect(convertFrequencyAll(1, 'rps')).toEqual([]);
    expect(convertFrequencyAll(1, '')).toEqual([]);
    expect(convertFrequencyAll(1, 'HZ')).toEqual([]);
  });

  it('marks every row with an em dash when the value is not finite', () => {
    for (const bad of [NaN, Infinity, -Infinity]) {
      const rows = convertFrequencyAll(bad, 'thz');
      expect(rows).toHaveLength(FREQUENCY_UNITS.length);
      for (const row of rows) {
        expect(row.value).toBeNaN();
        expect(row.formatted).toBe('—');
      }
    }
  });

  it('marks only the rows that overflow with an em dash for huge inputs', () => {
    const rows = convertFrequencyAll(1e308, 'thz');
    const byId = Object.fromEntries(rows.map((row) => [row.unit.id, row]));
    // 1e308 THz in hertz overflows, as does every smaller unit.
    expect(byId.hz.value).toBeNaN();
    expect(byId.hz.formatted).toBe('—');
    expect(byId.khz.formatted).toBe('—');
    expect(byId.rpm.formatted).toBe('—');
    // The source unit itself stays finite.
    expect(byId.thz.value).toBe(1e308);
    expect(byId.thz.formatted).toBe('1e+308');
    expect(rows.every((row) => row.formatted !== 'NaN' && row.formatted !== 'Infinity')).toBe(true);
  });

  it('converts zero to zero everywhere', () => {
    const rows = convertFrequencyAll(0, 'hz');
    expect(rows.every((row) => row.value === 0 && row.formatted === '0')).toBe(true);
  });
});

describe('frequencyStatement and frequencyRelation', () => {
  it('describes the fixed relationship between units', () => {
    expect(frequencyRelation('hz', 'rpm')).toBe('1 Hz = 60 rpm');
    expect(frequencyRelation('hz', 'rads')).toBe('1 Hz = 6.2831853 rad/s');
    expect(frequencyRelation('ghz', 'mhz')).toBe('1 GHz = 1,000 MHz');
    expect(frequencyRelation('bpm', 'hz')).toBe('1 BPM = 0.016666667 Hz');
    expect(frequencyRelation('rpm', 'bpm')).toBe('1 rpm = 1 BPM');
    expect(frequencyRelation('thz', 'hz')).toBe('1 THz = 1,000,000,000,000 Hz');
    expect(frequencyRelation('hz', 'hz')).toBe('1 Hz = 1 Hz');
  });

  it('describes the entered value in symbols', () => {
    expect(frequencyStatement(60, 'hz', 'rpm')).toBe('60 Hz = 3,600 rpm');
    expect(frequencyStatement(0, 'hz', 'rpm')).toBe('0 Hz = 0 rpm');
    expect(frequencyStatement(-60, 'hz', 'rpm')).toBe('-60 Hz = -3,600 rpm');
    expect(frequencyStatement(120, 'bpm', 'hz')).toBe('120 BPM = 2 Hz');
    expect(frequencyStatement(1, 'hz', 'rads')).toBe('1 Hz = 6.2831853 rad/s');
  });

  it('returns an empty string for invalid units, values or overflow', () => {
    expect(frequencyStatement(NaN, 'hz', 'rpm')).toBe('');
    expect(frequencyStatement(Infinity, 'hz', 'rpm')).toBe('');
    expect(frequencyStatement(1e308, 'thz', 'hz')).toBe('');
    expect(frequencyStatement(5, 'HZ', 'rpm')).toBe('');
    expect(frequencyStatement(5, 'hz', 'hertz')).toBe('');
    expect(frequencyRelation('rps', 'hz')).toBe('');
    expect(frequencyRelation('hz', '')).toBe('');
  });
});

describe('formatFrequency', () => {
  it('trims floating-point noise and trailing zeros', () => {
    expect(formatFrequency(0.1 + 0.2)).toBe('0.3');
    expect(formatFrequency(convertFrequency(120, 'bpm', 'rpm'))).toBe('120');
    expect(formatFrequency(2.5000000000000004)).toBe('2.5');
  });

  it('groups thousands and keeps up to 8 significant digits', () => {
    expect(formatFrequency(3600)).toBe('3,600');
    expect(formatFrequency(1e12)).toBe('1,000,000,000,000');
    expect(formatFrequency(1 / 3)).toBe('0.33333333');
    expect(formatFrequency(2 / 3)).toBe('0.66666667');
    expect(formatFrequency(0.15915494309189535)).toBe('0.15915494');
    expect(formatFrequency(6.283185307179586)).toBe('6.2831853');
    expect(formatFrequency(123456789)).toBe('123,456,790');
    expect(formatFrequency(-2.5)).toBe('-2.5');
  });

  it('uses exponent notation below 1e-9 and from 1e15 upwards', () => {
    expect(formatFrequency(1e-9)).toBe('0.000000001');
    expect(formatFrequency(6e-11)).toBe('6e-11');
    expect(formatFrequency(1e-12)).toBe('1e-12');
    expect(formatFrequency(1.5e-12)).toBe('1.5e-12');
    expect(formatFrequency(-1e-12)).toBe('-1e-12');
    expect(formatFrequency(1e15)).toBe('1e+15');
    expect(formatFrequency(1e21)).toBe('1e+21');
    expect(formatFrequency(1.23456789e21)).toBe('1.2345679e+21');
  });

  it('honours a custom significant-digit count', () => {
    expect(formatFrequency(376.99111843077515, 4)).toBe('377');
    expect(formatFrequency(376.99111843077515, 5)).toBe('376.99');
    expect(formatFrequency(1.5915494e-10, 3)).toBe('1.59e-10');
  });

  it('renders zero, negative zero and non-finite values safely', () => {
    expect(formatFrequency(0)).toBe('0');
    expect(formatFrequency(-0)).toBe('0');
    expect(formatFrequency(NaN)).toBe('—');
    expect(formatFrequency(Infinity)).toBe('—');
    expect(formatFrequency(-Infinity)).toBe('—');
  });
});
