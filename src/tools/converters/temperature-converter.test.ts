import { describe, expect, it } from 'vitest';
import {
  ABSOLUTE_ZERO_C,
  TEMPERATURE_UNITS,
  convertTemperature,
  convertTemperatureAll,
  formatTemperature,
  fromCelsius,
  getTemperatureUnit,
  temperatureFormula,
  temperatureStatement,
  toCelsius,
} from './temperature-converter';

describe('TEMPERATURE_UNITS metadata', () => {
  it('lists the four scales with symbols', () => {
    expect(TEMPERATURE_UNITS.map((unit) => unit.id)).toEqual(['c', 'f', 'k', 'r']);
    expect(TEMPERATURE_UNITS.map((unit) => unit.symbol)).toEqual(['°C', '°F', 'K', '°R']);
    expect(getTemperatureUnit('f')).toMatchObject({ name: 'Fahrenheit', symbol: '°F' });
    expect(getTemperatureUnit('kelvin')).toBeUndefined();
    expect(ABSOLUTE_ZERO_C).toBe(-273.15);
  });
});

describe('convertTemperature — reference points', () => {
  it('freezing point of water: 0 °C = 32 °F = 273.15 K = 491.67 °R', () => {
    expect(convertTemperature(0, 'c', 'f')).toMatchObject({ value: 32, belowAbsoluteZero: false });
    expect(convertTemperature(0, 'c', 'k').value).toBe(273.15);
    expect(convertTemperature(0, 'c', 'r').value).toBeCloseTo(491.67, 10);
    expect(convertTemperature(32, 'f', 'c').value).toBe(0);
    expect(convertTemperature(32, 'f', 'k').value).toBe(273.15);
    expect(convertTemperature(273.15, 'k', 'c').value).toBe(0);
    expect(convertTemperature(273.15, 'k', 'f').value).toBe(32);
  });

  it('boiling point of water: 100 °C = 212 °F = 373.15 K = 671.67 °R', () => {
    expect(convertTemperature(100, 'c', 'f').value).toBe(212);
    expect(convertTemperature(100, 'c', 'k').value).toBe(373.15);
    expect(convertTemperature(100, 'c', 'r').value).toBeCloseTo(671.67, 10);
    expect(convertTemperature(212, 'f', 'c').value).toBe(100);
    expect(convertTemperature(212, 'f', 'k').value).toBe(373.15);
    expect(convertTemperature(373.15, 'k', 'f').value).toBe(212);
  });

  it('the scales meet at −40: −40 °C = −40 °F', () => {
    expect(convertTemperature(-40, 'c', 'f').value).toBeCloseTo(-40, 12);
    expect(convertTemperature(-40, 'f', 'c').value).toBeCloseTo(-40, 12);
    expect(convertTemperature(-40, 'c', 'k').value).toBeCloseTo(233.15, 12);
    expect(convertTemperature(-40, 'c', 'r').value).toBeCloseTo(419.67, 12);
  });

  it('common body and room temperatures', () => {
    expect(convertTemperature(37, 'c', 'f').value).toBeCloseTo(98.6, 12);
    expect(convertTemperature(98.6, 'f', 'c').value).toBeCloseTo(37, 12);
    expect(convertTemperature(20, 'c', 'f').value).toBe(68);
    expect(convertTemperature(22, 'c', 'k').value).toBe(295.15);
    expect(convertTemperature(98.6, 'f', 'k').value).toBeCloseTo(310.15, 10);
    expect(convertTemperature(0, 'f', 'c').value).toBeCloseTo(-17.77777777777778, 12);
    expect(convertTemperature(300, 'k', 'c').value).toBeCloseTo(26.85, 12);
    expect(convertTemperature(300, 'k', 'f').value).toBeCloseTo(80.33, 12);
  });

  it('Rankine conversions treat °R as Fahrenheit-sized degrees above absolute zero', () => {
    expect(convertTemperature(0, 'f', 'r').value).toBeCloseTo(459.67, 10);
    expect(convertTemperature(32, 'f', 'r').value).toBeCloseTo(491.67, 10);
    expect(convertTemperature(491.67, 'r', 'f').value).toBeCloseTo(32, 10);
    expect(convertTemperature(491.67, 'r', 'c').value).toBeCloseTo(0, 12);
    expect(convertTemperature(0, 'c', 'r').value).toBeCloseTo(491.67, 10);
    expect(convertTemperature(671.67, 'r', 'c').value).toBeCloseTo(100, 10);
    expect(convertTemperature(0, 'k', 'r').value).toBeCloseTo(0, 12);
    expect(convertTemperature(1.8, 'k', 'r').value).toBeCloseTo(3.24, 12);
    expect(convertTemperature(9, 'r', 'k').value).toBeCloseTo(5, 12);
  });
});

describe('convertTemperature — absolute zero', () => {
  it('treats absolute zero itself as valid on every scale', () => {
    expect(convertTemperature(-273.15, 'c', 'k')).toEqual({ value: 0, celsius: -273.15, belowAbsoluteZero: false });
    expect(convertTemperature(-273.15, 'c', 'f')).toMatchObject({ belowAbsoluteZero: false });
    expect(convertTemperature(-273.15, 'c', 'f').value).toBeCloseTo(-459.67, 10);
    expect(convertTemperature(0, 'k', 'c').value).toBe(-273.15);
    expect(convertTemperature(0, 'k', 'f').value).toBeCloseTo(-459.67, 10);
    expect(convertTemperature(-459.67, 'f', 'k').value).toBeCloseTo(0, 10);
    expect(convertTemperature(-459.67, 'f', 'c').value).toBeCloseTo(-273.15, 10);
    expect(convertTemperature(-459.67, 'f', 'k').belowAbsoluteZero).toBe(false);
    expect(convertTemperature(-459.67, 'f', 'c').belowAbsoluteZero).toBe(false);
    expect(convertTemperature(0, 'r', 'k').value).toBeCloseTo(0, 10);
    expect(convertTemperature(0, 'r', 'c').value).toBeCloseTo(-273.15, 10);
    expect(convertTemperature(0, 'r', 'f').value).toBeCloseTo(-459.67, 10);
    expect(convertTemperature(0, 'r', 'k').belowAbsoluteZero).toBe(false);
  });

  it('flags temperatures below absolute zero but still computes the affine result', () => {
    const coldCelsius = convertTemperature(-274, 'c', 'k');
    expect(coldCelsius.belowAbsoluteZero).toBe(true);
    expect(coldCelsius.celsius).toBe(-274);
    expect(coldCelsius.value).toBeCloseTo(-0.85, 12);

    const coldKelvin = convertTemperature(-1, 'k', 'c');
    expect(coldKelvin.belowAbsoluteZero).toBe(true);
    expect(coldKelvin.value).toBeCloseTo(-274.15, 12);

    const coldFahrenheit = convertTemperature(-460, 'f', 'c');
    expect(coldFahrenheit.belowAbsoluteZero).toBe(true);
    expect(coldFahrenheit.value).toBeCloseTo(-273.3333333333333, 10);

    const coldRankine = convertTemperature(-1, 'r', 'k');
    expect(coldRankine.belowAbsoluteZero).toBe(true);
    expect(coldRankine.value).toBeCloseTo(-0.5555555555555556, 12);

    expect(convertTemperature(-300, 'c', 'c').belowAbsoluteZero).toBe(true);
    expect(convertTemperature(-500, 'f', 'f').belowAbsoluteZero).toBe(true);
  });

  it('does not flag temperatures just above absolute zero', () => {
    expect(convertTemperature(-273, 'c', 'k').belowAbsoluteZero).toBe(false);
    expect(convertTemperature(0.001, 'k', 'c').belowAbsoluteZero).toBe(false);
    expect(convertTemperature(-459, 'f', 'k').belowAbsoluteZero).toBe(false);
    expect(convertTemperature(0.001, 'r', 'k').belowAbsoluteZero).toBe(false);
  });
});

describe('convertTemperature — general behaviour', () => {
  it('returns the value unchanged for identical units', () => {
    for (const unit of TEMPERATURE_UNITS) {
      const result = convertTemperature(25, unit.id, unit.id);
      expect(result.value).toBe(25);
      expect(result.belowAbsoluteZero).toBe(false);
    }
  });

  it('handles zero and negative values', () => {
    expect(convertTemperature(0, 'c', 'c')).toEqual({ value: 0, celsius: 0, belowAbsoluteZero: false });
    expect(convertTemperature(-10, 'c', 'f').value).toBe(14);
    expect(convertTemperature(-17.77777777777778, 'c', 'f').value).toBeCloseTo(0, 10);
    expect(convertTemperature(-100, 'c', 'f').value).toBe(-148);
  });

  it('returns NaN and no flag for unknown units or non-finite values', () => {
    expect(convertTemperature(25, 'kelvin', 'c')).toEqual({ value: NaN, celsius: NaN, belowAbsoluteZero: false });
    expect(convertTemperature(25, 'c', 'kelvin')).toEqual({ value: NaN, celsius: NaN, belowAbsoluteZero: false });
    expect(convertTemperature(25, '', 'c')).toEqual({ value: NaN, celsius: NaN, belowAbsoluteZero: false });
    expect(convertTemperature(NaN, 'c', 'f')).toEqual({ value: NaN, celsius: NaN, belowAbsoluteZero: false });
    expect(convertTemperature(Infinity, 'c', 'f')).toEqual({ value: NaN, celsius: NaN, belowAbsoluteZero: false });
    expect(convertTemperature(-Infinity, 'c', 'f')).toEqual({ value: NaN, celsius: NaN, belowAbsoluteZero: false });
  });

  it('round-trips every pair of scales', () => {
    for (const a of TEMPERATURE_UNITS) {
      for (const b of TEMPERATURE_UNITS) {
        for (const value of [0, 25, -40, 123.456, -123.456, 310.15]) {
          let celsius = value;
          if (a.id === 'f') celsius = ((value - 32) * 5) / 9;
          else if (a.id === 'k') celsius = value - 273.15;
          else if (a.id === 'r') celsius = ((value - 491.67) * 5) / 9;
          const back = convertTemperature(convertTemperature(value, a.id, b.id).value, b.id, a.id);
          expect(back.value, `${value} ${a.id} → ${b.id} → ${a.id}`).toBeCloseTo(value, 8);
          expect(back.belowAbsoluteZero).toBe(celsius < -273.15 - 1e-9);
        }
      }
    }
  });
});

describe('toCelsius and fromCelsius', () => {
  it('converts to and from the Celsius hub', () => {
    expect(toCelsius(32, 'f')).toBe(0);
    expect(toCelsius(0, 'k')).toBe(-273.15);
    expect(toCelsius(491.67, 'r')).toBeCloseTo(0, 12);
    expect(toCelsius(10, 'c')).toBe(10);
    expect(toCelsius(10, 'kelvin')).toBeNaN();
    expect(fromCelsius(0, 'f')).toBe(32);
    expect(fromCelsius(0, 'k')).toBe(273.15);
    expect(fromCelsius(0, 'r')).toBeCloseTo(491.67, 10);
    expect(fromCelsius(10, 'c')).toBe(10);
    expect(fromCelsius(10, 'kelvin')).toBeNaN();
    expect(toCelsius(NaN, 'c')).toBeNaN();
    expect(fromCelsius(Infinity, 'k')).toBeNaN();
  });
});

describe('convertTemperatureAll', () => {
  it('expresses 25 °C on every scale, in display order', () => {
    const rows = convertTemperatureAll(25, 'c');
    expect(rows.map((row) => row.unit.id)).toEqual(['c', 'f', 'k', 'r']);
    expect(rows.map((row) => row.formatted)).toEqual(['25', '77', '298.15', '536.67']);
    for (const row of rows) {
      expect(row.belowAbsoluteZero).toBe(false);
    }
  });

  it('formats clean absolute-zero values without float noise', () => {
    const fromKelvin = convertTemperatureAll(0, 'k');
    expect(fromKelvin.map((row) => row.formatted)).toEqual(['-273.15', '-459.67', '0', '0']);
    expect(fromKelvin.every((row) => !row.belowAbsoluteZero)).toBe(true);

    const fromRankine = convertTemperatureAll(0, 'r');
    expect(fromRankine.map((row) => row.formatted)).toEqual(['-273.15', '-459.67', '0', '0']);

    const fromFahrenheit = convertTemperatureAll(-459.67, 'f');
    expect(fromFahrenheit.map((row) => row.formatted)).toEqual(['-273.15', '-459.67', '0', '0']);
  });

  it('flags every row when the input is below absolute zero', () => {
    const rows = convertTemperatureAll(-300, 'c');
    expect(rows.map((row) => row.formatted)).toEqual(['-300', '-508', '-26.85', '-48.33']);
    expect(rows.every((row) => row.belowAbsoluteZero)).toBe(true);
  });

  it('returns an empty list for an unknown source unit', () => {
    expect(convertTemperatureAll(25, 'kelvin')).toEqual([]);
    expect(convertTemperatureAll(25, '')).toEqual([]);
  });

  it('marks every row with an em dash when the value is not finite', () => {
    const rows = convertTemperatureAll(NaN, 'c');
    expect(rows).toHaveLength(TEMPERATURE_UNITS.length);
    for (const row of rows) {
      expect(row.value).toBeNaN();
      expect(row.formatted).toBe('—');
      expect(row.belowAbsoluteZero).toBe(false);
    }
  });
});

describe('temperatureStatement and temperatureFormula', () => {
  it('writes a readable equation with degree symbols', () => {
    expect(temperatureStatement(25, 'c', 'f')).toBe('25 °C = 77 °F');
    expect(temperatureStatement(100, 'c', 'k')).toBe('100 °C = 373.15 K');
    expect(temperatureStatement(0, 'c', 'f')).toBe('0 °C = 32 °F');
    expect(temperatureStatement(0, 'k', 'f')).toBe('0 K = -459.67 °F');
    expect(temperatureStatement(-40, 'c', 'f')).toBe('-40 °C = -40 °F');
    expect(temperatureStatement(98.6, 'f', 'c')).toBe('98.6 °F = 37 °C');
  });

  it('returns an empty statement for invalid units or values', () => {
    expect(temperatureStatement(NaN, 'c', 'f')).toBe('');
    expect(temperatureStatement(25, 'kelvin', 'c')).toBe('');
    expect(temperatureStatement(25, 'c', 'kelvin')).toBe('');
  });

  it('gives the affine formula for every ordered pair of scales', () => {
    expect(temperatureFormula('c', 'f')).toBe('°F = °C × 9/5 + 32');
    expect(temperatureFormula('f', 'c')).toBe('°C = (°F − 32) × 5/9');
    expect(temperatureFormula('c', 'k')).toBe('K = °C + 273.15');
    expect(temperatureFormula('k', 'c')).toBe('°C = K − 273.15');
    expect(temperatureFormula('f', 'k')).toBe('K = (°F − 32) × 5/9 + 273.15');
    expect(temperatureFormula('k', 'f')).toBe('°F = (K − 273.15) × 9/5 + 32');
    expect(temperatureFormula('c', 'r')).toBe('°R = (°C + 273.15) × 9/5');
    expect(temperatureFormula('r', 'c')).toBe('°C = (°R − 491.67) × 5/9');
    expect(temperatureFormula('f', 'r')).toBe('°R = °F + 459.67');
    expect(temperatureFormula('r', 'f')).toBe('°F = °R − 459.67');
    expect(temperatureFormula('k', 'r')).toBe('°R = K × 9/5');
    expect(temperatureFormula('r', 'k')).toBe('K = °R × 5/9');
    expect(temperatureFormula('c', 'c')).toBe('°C = °C');
    expect(temperatureFormula('f', 'f')).toBe('°F = °F');
    expect(temperatureFormula('k', 'k')).toBe('K = K');
    expect(temperatureFormula('r', 'r')).toBe('°R = °R');
    expect(temperatureFormula('c', 'kelvin')).toBe('');
    expect(temperatureFormula('kelvin', 'c')).toBe('');
  });
});

describe('formatTemperature', () => {
  it('trims floating-point noise and trailing zeros', () => {
    expect(formatTemperature(0.1 + 0.2)).toBe('0.3');
    expect(formatTemperature((37 * 9) / 5 + 32)).toBe('98.6');
    expect(formatTemperature((0 - 273.15) * 9 / 5 + 32)).toBe('-459.67');
    expect(formatTemperature(2.5000000000000004)).toBe('2.5');
  });

  it('groups thousands and keeps up to 8 significant digits', () => {
    expect(formatTemperature(273.15)).toBe('273.15');
    expect(formatTemperature(123456789)).toBe('123,456,790');
    expect(formatTemperature(1 / 3)).toBe('0.33333333');
    expect(formatTemperature(2 / 3)).toBe('0.66666667');
    expect(formatTemperature(-40)).toBe('-40');
    expect(formatTemperature((100 - 32) * 5 / 9)).toBe('37.777778');
  });

  it('uses exponent notation below 1e-9 and from 1e15 upwards', () => {
    expect(formatTemperature(1e-12)).toBe('1e-12');
    expect(formatTemperature(1.5e-12)).toBe('1.5e-12');
    expect(formatTemperature(1e-8)).toBe('0.00000001');
    expect(formatTemperature(1e15)).toBe('1e+15');
    expect(formatTemperature(1.23456789e21)).toBe('1.2345679e+21');
  });

  it('renders zero, negative zero and non-finite values safely', () => {
    expect(formatTemperature(0)).toBe('0');
    expect(formatTemperature(-0)).toBe('0');
    expect(formatTemperature(NaN)).toBe('—');
    expect(formatTemperature(Infinity)).toBe('—');
    expect(formatTemperature(-Infinity)).toBe('—');
  });
});
