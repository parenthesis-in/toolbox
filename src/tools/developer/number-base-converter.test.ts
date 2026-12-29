import { describe, expect, it } from 'vitest';
import {
  COMMON_BASES,
  MAX_INPUT_LENGTH,
  baseLabel,
  convertNumberBase,
  formatForDisplay,
  formatInBase,
  isValidBase,
  parseInBase,
  type ParseOptions,
  type ParseSuccess,
} from './number-base-converter';

function parseOk(text: string, base: number, options?: ParseOptions): ParseSuccess {
  const result = parseInBase(text, base, options);
  if (!result.ok) {
    throw new Error(`Expected "${text}" to parse in base ${base}, but got: ${result.error}`);
  }
  return result;
}

describe('isValidBase and baseLabel', () => {
  it('accepts whole numbers from 2 to 36 only', () => {
    for (let base = 2; base <= 36; base++) expect(isValidBase(base)).toBe(true);
    for (const base of [-10, 0, 1, 37, 100, 2.5, 16.1, NaN, Infinity, -Infinity]) {
      expect(isValidBase(base)).toBe(false);
    }
  });

  it('names the common bases and falls back to "Base N"', () => {
    expect(baseLabel(2)).toBe('Binary');
    expect(baseLabel(8)).toBe('Octal');
    expect(baseLabel(10)).toBe('Decimal');
    expect(baseLabel(16)).toBe('Hexadecimal');
    expect(baseLabel(3)).toBe('Base 3');
    expect(baseLabel(32)).toBe('Base 32');
    expect(baseLabel(36)).toBe('Base 36');
  });
});

describe('parseInBase', () => {
  it('parses 0, 1, 255 and 1024 in decimal', () => {
    expect(parseOk('0', 10)).toMatchObject({
      value: 0n,
      magnitude: 0n,
      negative: false,
      base: 10,
      digitCount: 1,
      rawDigitCount: 1,
    });
    expect(parseOk('1', 10)).toMatchObject({ value: 1n, magnitude: 1n, digitCount: 1 });
    expect(parseOk('255', 10)).toMatchObject({
      value: 255n,
      magnitude: 255n,
      negative: false,
      digitCount: 3,
      rawDigitCount: 3,
      detectedPrefix: null,
      prefixOverrodeBase: false,
    });
    expect(parseOk('1024', 10)).toMatchObject({ value: 1024n, digitCount: 4 });
  });

  it('handles leading zeros and counts significant versus raw digits', () => {
    const result = parseOk('000255', 10);
    expect(result.value).toBe(255n);
    expect(result.digitCount).toBe(3);
    expect(result.rawDigitCount).toBe(6);
    const zero = parseOk('000', 10);
    expect(zero.value).toBe(0n);
    expect(zero.digitCount).toBe(1);
    expect(zero.rawDigitCount).toBe(3);
  });

  it('accepts optional + and - signs and normalises negative zero', () => {
    expect(parseOk('-255', 10)).toMatchObject({ value: -255n, magnitude: 255n, negative: true });
    expect(parseOk('+255', 10)).toMatchObject({ value: 255n, magnitude: 255n, negative: false });
    expect(parseOk('-FF', 16)).toMatchObject({ value: -255n, magnitude: 255n, negative: true });
    expect(parseOk('-0', 10)).toMatchObject({ value: 0n, magnitude: 0n, negative: false });
    expect(parseOk('+0', 10)).toMatchObject({ value: 0n, negative: false });
  });

  it('parses binary, octal, hexadecimal and other bases case-insensitively', () => {
    expect(parseOk('11111111', 2).value).toBe(255n);
    expect(parseOk('377', 8).value).toBe(255n);
    expect(parseOk('FF', 16).value).toBe(255n);
    expect(parseOk('ff', 16).value).toBe(255n);
    expect(parseOk('7V', 32).value).toBe(255n);
    expect(parseOk('73', 36).value).toBe(255n);
    expect(parseOk('Z', 36).value).toBe(35n);
    expect(parseOk('10', 36).value).toBe(36n);
    expect(parseOk('zz', 36).value).toBe(1295n);
    expect(parseOk('A', 11).value).toBe(10n);
    expect(parseOk('2', 11).value).toBe(2n);
  });

  it('keeps values beyond Number.MAX_SAFE_INTEGER exact', () => {
    const beyond = parseOk('9007199254740993', 10);
    expect(beyond.value).toBe(9007199254740993n);
    expect(beyond.value).toBeGreaterThan(BigInt(Number.MAX_SAFE_INTEGER));

    const huge = parseOk('123456789012345678901234567890', 10);
    expect(huge.value).toBe(123456789012345678901234567890n);

    const hex = parseOk('0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF', 10);
    expect(hex.value).toBe(2n ** 128n - 1n);
    expect(hex.base).toBe(16);
    expect(hex.rawDigitCount).toBe(32);
  });

  it('strips spaces, underscores and commas as grouping separators', () => {
    for (const input of ['1,048,576', '1_048_576', '1 048 576', ' 1,048,576 ', '1_048 576']) {
      const result = parseOk(input, 10);
      expect(result.value).toBe(1048576n);
      expect(result.digitCount).toBe(7);
      expect(result.rawDigitCount).toBe(7);
    }
    // A comma is always a grouping separator, never a decimal mark.
    expect(parseOk('1,5', 10).value).toBe(15n);
    expect(parseOk('- 1_000', 10).value).toBe(-1000n);
  });

  it('detects 0x, 0b and 0o prefixes and lets them override the requested base', () => {
    const hex = parseOk('0xFF', 10);
    expect(hex).toMatchObject({
      value: 255n,
      base: 16,
      requestedBase: 10,
      detectedPrefix: '0x',
      prefixOverrodeBase: true,
    });

    const upperHex = parseOk('0Xff', 10);
    expect(upperHex).toMatchObject({ value: 255n, base: 16, detectedPrefix: '0x', prefixOverrodeBase: true });

    const bin = parseOk('-0b1010', 10);
    expect(bin).toMatchObject({
      value: -10n,
      base: 2,
      requestedBase: 10,
      detectedPrefix: '0b',
      prefixOverrodeBase: true,
    });

    const oct = parseOk('+0o17', 10);
    expect(oct).toMatchObject({
      value: 15n,
      base: 8,
      requestedBase: 10,
      detectedPrefix: '0o',
      prefixOverrodeBase: true,
    });

    const upperBin = parseOk('0B11', 2);
    expect(upperBin).toMatchObject({ value: 3n, base: 2, detectedPrefix: '0b', prefixOverrodeBase: false });

    const matching = parseOk('0xFF', 16);
    expect(matching).toMatchObject({ value: 255n, base: 16, detectedPrefix: '0x', prefixOverrodeBase: false });

    const negativeZero = parseOk('-0x0', 10);
    expect(negativeZero).toMatchObject({ value: 0n, negative: false, base: 16, detectedPrefix: '0x' });
  });

  it('treats 0x / 0b / 0o as ordinary digits when prefix detection is off or the base is 36', () => {
    expect(parseOk('0x10', 36).value).toBe(16n);
    expect(parseOk('0x10', 36)).toMatchObject({ base: 16, detectedPrefix: '0x', prefixOverrodeBase: true });

    const plain36 = parseOk('0x10', 36, { autoDetectPrefix: false });
    expect(plain36).toMatchObject({ value: 42804n, base: 36, detectedPrefix: null, prefixOverrodeBase: false });

    const offBaseTen = parseInBase('0x10', 10, { autoDetectPrefix: false });
    expect(offBaseTen).toMatchObject({ ok: false, code: 'invalid-digit' });
    if (!offBaseTen.ok) {
      expect(offBaseTen.error).toContain('“x”');
      expect(offBaseTen.error).toContain('position 2');
      expect(offBaseTen.error).toContain('base 10');
    }

    // A prefix is only recognised immediately after the optional sign.
    const notAtStart = parseInBase('00x10', 10);
    expect(notAtStart).toMatchObject({ ok: false, code: 'invalid-digit' });
    if (!notAtStart.ok) expect(notAtStart.error).toContain('position 3');
  });

  it('reports a missing digit after a sign or prefix', () => {
    for (const input of ['-', '+']) {
      const result = parseInBase(input, 10);
      expect(result).toMatchObject({ ok: false, code: 'missing-digits' });
    }
    const prefixOnly = parseInBase('0x', 10);
    expect(prefixOnly).toMatchObject({ ok: false, code: 'missing-digits' });
    if (!prefixOnly.ok) expect(prefixOnly.error).toContain('0x');

    const prefixSeparators = parseInBase('0b__ ,', 10);
    expect(prefixSeparators).toMatchObject({ ok: false, code: 'missing-digits' });
    if (!prefixSeparators.ok) expect(prefixSeparators.error).toContain('0b');
  });

  it('rejects invalid digits with the character and its 1-based position', () => {
    const decimal = parseInBase('10G', 10);
    expect(decimal).toMatchObject({ ok: false, code: 'invalid-digit' });
    if (!decimal.ok) {
      expect(decimal.error).toContain('“G”');
      expect(decimal.error).toContain('position 3');
      expect(decimal.error).toContain('base 10');
      expect(decimal.error).toContain('0–9');
    }

    // Separators still count towards the position in the original input.
    const spaced = parseInBase('1 0 G', 10);
    expect(spaced).toMatchObject({ ok: false, code: 'invalid-digit' });
    if (!spaced.ok) expect(spaced.error).toContain('position 5');

    const binary = parseInBase('102', 2);
    expect(binary).toMatchObject({ ok: false, code: 'invalid-digit' });
    if (!binary.ok) {
      expect(binary.error).toContain('“2”');
      expect(binary.error).toContain('position 3');
      expect(binary.error).toContain('0–1');
    }

    const prefixed = parseInBase('0b102', 10);
    expect(prefixed).toMatchObject({ ok: false, code: 'invalid-digit' });
    if (!prefixed.ok) {
      expect(prefixed.error).toContain('“2”');
      expect(prefixed.error).toContain('position 5');
      expect(prefixed.error).toContain('base 2');
    }

    const base35 = parseInBase('Z', 35);
    expect(base35).toMatchObject({ ok: false, code: 'invalid-digit' });
    if (!base35.ok) expect(base35.error).toContain('A–Y');

    const base11 = parseInBase('B', 11);
    expect(base11).toMatchObject({ ok: false, code: 'invalid-digit' });
    if (!base11.ok) expect(base11.error).toContain('0–9 and A');

    const nonAscii = parseInBase('٢', 10);
    expect(nonAscii).toMatchObject({ ok: false, code: 'invalid-digit' });
    if (!nonAscii.ok) expect(nonAscii.error).toContain('position 1');
  });

  it('rejects bases outside 2–36', () => {
    for (const base of [0, 1, 37, -2, 2.5, NaN, Infinity]) {
      const result = parseInBase('10', base);
      expect(result).toMatchObject({ ok: false, code: 'base-range' });
      if (!result.ok) {
        expect(result.error).toContain('2');
        expect(result.error).toContain('36');
      }
    }
  });

  it('rejects decimal points with a clear whole-integer message', () => {
    const fraction = parseInBase('12.5', 10);
    expect(fraction).toMatchObject({ ok: false, code: 'decimal' });
    if (!fraction.ok) {
      expect(fraction.error).toContain('position 3');
      expect(fraction.error).toContain('whole integers');
    }

    const lead = parseInBase('0.5', 10);
    expect(lead).toMatchObject({ ok: false, code: 'decimal' });
    if (!lead.ok) expect(lead.error).toContain('position 2');

    const prefixed = parseInBase('0x1.8', 10);
    expect(prefixed).toMatchObject({ ok: false, code: 'decimal' });
    if (!prefixed.ok) expect(prefixed.error).toContain('position 4');

    const trailing = parseInBase('1.', 10);
    expect(trailing).toMatchObject({ ok: false, code: 'decimal' });
  });

  it('distinguishes empty input from separators without digits', () => {
    for (const input of ['', '   ', '\t\n']) {
      expect(parseInBase(input, 10)).toEqual({
        ok: false,
        code: 'empty',
        error: 'Enter a number to convert.',
      });
    }
    for (const input of ['_', ',', '  , _ ']) {
      expect(parseInBase(input, 10)).toMatchObject({ ok: false, code: 'missing-digits' });
    }
  });

  it('caps input length at 4096 characters by default', () => {
    const atLimit = parseInBase('1'.repeat(MAX_INPUT_LENGTH), 10);
    expect(atLimit.ok).toBe(true);
    if (atLimit.ok) {
      expect(atLimit.rawDigitCount).toBe(MAX_INPUT_LENGTH);
      expect(atLimit.digitCount).toBe(MAX_INPUT_LENGTH);
    }

    const overLimit = parseInBase('1'.repeat(MAX_INPUT_LENGTH + 1), 10);
    expect(overLimit).toMatchObject({ ok: false, code: 'too-long' });
    if (!overLimit.ok) {
      expect(overLimit.error).toContain('4,097');
      expect(overLimit.error).toContain('4,096');
    }

    const custom = parseInBase('123456', 10, { maxLength: 5 });
    expect(custom).toMatchObject({ ok: false, code: 'too-long' });
    if (!custom.ok) {
      expect(custom.error).toContain('6');
      expect(custom.error).toContain('5');
    }
  });
});

describe('formatInBase', () => {
  it('formats values in common bases with uppercase digits by default', () => {
    expect(formatInBase(255n, 2)).toBe('11111111');
    expect(formatInBase(255n, 8)).toBe('377');
    expect(formatInBase(255n, 10)).toBe('255');
    expect(formatInBase(255n, 16)).toBe('FF');
    expect(formatInBase(255n, 32)).toBe('7V');
    expect(formatInBase(255n, 36)).toBe('73');
    expect(formatInBase(0n, 2)).toBe('0');
    expect(formatInBase(0n, 36)).toBe('0');
  });

  it('keeps a leading minus sign and supports lowercase output', () => {
    expect(formatInBase(-255n, 16)).toBe('-FF');
    expect(formatInBase(-255n, 2, { group: 4 })).toBe('-1111 1111');
    expect(formatInBase(-255n, 16, { uppercase: false })).toBe('-ff');
    expect(formatInBase(255n, 36, { uppercase: false })).toBe('73');
    expect(formatInBase(1295n, 36, { uppercase: false })).toBe('zz');
  });

  it('groups digits from the right with a configurable size and separator', () => {
    expect(formatInBase(255n, 2, { group: 4 })).toBe('1111 1111');
    expect(formatInBase(1024n, 2, { group: 4 })).toBe('100 0000 0000');
    expect(formatInBase(1048576n, 10, { group: 3, groupSeparator: ',' })).toBe('1,048,576');
    expect(formatInBase(65535n, 16, { group: 4 })).toBe('FFFF');
    expect(formatInBase(65536n, 16, { group: 4 })).toBe('1 0000');
    expect(formatInBase(4095n, 8, { group: 3 })).toBe('7 777');
    expect(formatInBase(1048576n, 2, { group: 8 })).toBe('10000 00000000 00000000');
    expect(formatInBase(1234567n, 10, { group: 3, groupSeparator: '_' })).toBe('1_234_567');
    expect(formatInBase(-65536n, 16, { group: 4, groupSeparator: ':' })).toBe('-1:0000');
  });

  it('adds 0b / 0o / 0x prefixes only for those bases and places them after the sign', () => {
    expect(formatInBase(10n, 2, { prefix: true })).toBe('0b1010');
    expect(formatInBase(15n, 8, { prefix: true })).toBe('0o17');
    expect(formatInBase(255n, 16, { prefix: true })).toBe('0xFF');
    expect(formatInBase(-255n, 16, { prefix: true })).toBe('-0xFF');
    expect(formatInBase(255n, 16, { prefix: true, group: 4, groupSeparator: ' ' })).toBe('0xFF');
    expect(formatInBase(65536n, 16, { prefix: true, group: 4, groupSeparator: ' ' })).toBe('0x1 0000');
    expect(formatInBase(35n, 36, { prefix: true })).toBe('Z');
    expect(formatInBase(255n, 10, { prefix: true })).toBe('255');
  });

  it('throws RangeError for invalid bases or group sizes', () => {
    for (const base of [1, 37, 2.5, NaN]) {
      expect(() => formatInBase(10n, base)).toThrow(RangeError);
    }
    for (const group of [0, -1, 1.5, NaN]) {
      expect(() => formatInBase(10n, 10, { group })).toThrow(RangeError);
    }
  });

  it('formats display strings with per-base grouping', () => {
    expect(formatForDisplay(255n, 2)).toBe('1111 1111');
    expect(formatForDisplay(255n, 8)).toBe('377');
    expect(formatForDisplay(1048576n, 10)).toBe('1,048,576');
    expect(formatForDisplay(65535n, 16)).toBe('FFFF');
    expect(formatForDisplay(65536n, 16)).toBe('1 0000');
    expect(formatForDisplay(4095n, 8)).toBe('7 777');
    expect(formatForDisplay(255n, 32)).toBe('7V');
    expect(formatForDisplay(255n, 36)).toBe('73');
    expect(formatForDisplay(1048576n, 16)).toBe('10 0000');
    expect(formatForDisplay(-1048576n, 10)).toBe('-1,048,576');
  });
});

describe('round-trips across every base 2–36', () => {
  const values = [
    0n,
    1n,
    35n,
    42n,
    255n,
    1024n,
    -12345n,
    9007199254740993n,
    2n ** 100n + 12345n,
  ];

  it('formatInBase -> parseInBase returns the original value for all bases and sizes', () => {
    for (let base = 2; base <= 36; base++) {
      for (const value of values) {
        const text = formatInBase(value, base);
        const parsed = parseOk(text, base);
        expect(parsed.value).toBe(value);
        expect(parsed.base).toBe(base);
        expect(parsed.detectedPrefix).toBeNull();

        const grouped = formatInBase(value, base, { group: 4, groupSeparator: ' ' });
        expect(parseOk(grouped, base).value).toBe(value);
      }
    }
  });

  it('prefixed output for bases 2, 8 and 16 parses back with auto-detection from base 10', () => {
    for (const base of [2, 8, 16]) {
      for (const value of values) {
        const text = formatInBase(value, base, { prefix: true });
        const parsed = parseOk(text, 10);
        expect(parsed.value).toBe(value);
        expect(parsed.base).toBe(base);
      }
    }
  });
});

describe('convertNumberBase', () => {
  it('defaults to decimal input and binary output with fixed-base rows and stats', () => {
    const result = convertNumberBase('255');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value).toBe(255n);
    expect(result.magnitude).toBe(255n);
    expect(result.negative).toBe(false);
    expect(result.fromBase).toBe(10);
    expect(result.requestedFromBase).toBe(10);
    expect(result.toBase).toBe(2);
    expect(result.detectedPrefix).toBeNull();
    expect(result.prefixOverrodeBase).toBe(false);
    expect(result.stats).toEqual({ digitCount: 3, rawDigitCount: 3, bitLength: 8, byteLength: 1 });

    expect(result.primary).toEqual({
      base: 2,
      label: 'Binary',
      raw: '11111111',
      display: '1111 1111',
    });

    expect(result.rows.map((row) => row.base)).toEqual([...COMMON_BASES]);
    expect(result.rows.map((row) => row.label)).toEqual([
      'Binary',
      'Octal',
      'Decimal',
      'Hexadecimal',
      'Base 32',
      'Base 36',
    ]);
    expect(result.rows.map((row) => row.raw)).toEqual([
      '11111111',
      '377',
      '255',
      'FF',
      '7V',
      '73',
    ]);

    expect(result.allBases).toHaveLength(35);
    expect(result.allBases.map((row) => row.base)).toEqual(
      Array.from({ length: 35 }, (_, index) => index + 2),
    );
    for (const row of result.allBases) {
      expect(row.raw).toBe(formatInBase(255n, row.base));
      expect(row.display).toBe(formatForDisplay(255n, row.base));
    }
  });

  it('converts the grouped sample 1,048,576 with sensible display grouping', () => {
    const result = convertNumberBase('1,048,576');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value).toBe(1048576n);
    expect(result.primary.raw).toBe('100000000000000000000');
    expect(result.primary.display).toBe('1 0000 0000 0000 0000 0000');
    expect(result.stats).toEqual({ digitCount: 7, rawDigitCount: 7, bitLength: 21, byteLength: 3 });

    const byBase = new Map(result.rows.map((row) => [row.base, row]));
    expect(byBase.get(10)).toMatchObject({ raw: '1048576', display: '1,048,576' });
    expect(byBase.get(16)).toMatchObject({ raw: '100000', display: '10 0000' });
    expect(byBase.get(8)).toMatchObject({ raw: '4000000', display: '4 000 000' });
    expect(byBase.get(32)).toMatchObject({ raw: '10000', display: '10000' });
  });

  it('handles 1 and 1024 exactly', () => {
    const one = convertNumberBase('1');
    expect(one.ok).toBe(true);
    if (one.ok) {
      expect(one.primary.raw).toBe('1');
      expect(one.primary.display).toBe('1');
      expect(one.stats).toEqual({ digitCount: 1, rawDigitCount: 1, bitLength: 1, byteLength: 1 });
    }

    const result = convertNumberBase('1024');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toBe(1024n);
    expect(result.primary.raw).toBe('10000000000');
    expect(result.primary.display).toBe('100 0000 0000');
    expect(result.stats).toEqual({ digitCount: 4, rawDigitCount: 4, bitLength: 11, byteLength: 2 });

    const byBase = new Map(result.rows.map((row) => [row.base, row]));
    expect(byBase.get(2)?.raw).toBe('10000000000');
    expect(byBase.get(8)?.raw).toBe('2000');
    expect(byBase.get(10)?.raw).toBe('1024');
    expect(byBase.get(16)?.raw).toBe('400');
    expect(byBase.get(32)?.raw).toBe('100');
    expect(byBase.get(36)?.raw).toBe('SG');
  });

  it('treats zero as a valid 1-bit value in every base', () => {
    const result = convertNumberBase('0', { toBase: 16 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toBe(0n);
    expect(result.negative).toBe(false);
    expect(result.primary.raw).toBe('0');
    expect(result.primary.display).toBe('0');
    expect(result.stats).toEqual({ digitCount: 1, rawDigitCount: 1, bitLength: 1, byteLength: 1 });
    for (const row of result.allBases) {
      expect(row.raw).toBe('0');
      expect(row.display).toBe('0');
    }
  });

  it('converts negative values, keeps the sign out of bit length and normalises -0', () => {
    const result = convertNumberBase('-255', { fromBase: 10, toBase: 16 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value).toBe(-255n);
    expect(result.magnitude).toBe(255n);
    expect(result.negative).toBe(true);
    expect(result.primary).toMatchObject({ base: 16, raw: '-FF', display: '-FF' });
    expect(result.stats).toEqual({ digitCount: 3, rawDigitCount: 3, bitLength: 8, byteLength: 1 });

    const byBase = new Map(result.rows.map((row) => [row.base, row]));
    expect(byBase.get(2)).toMatchObject({ raw: '-11111111', display: '-1111 1111' });
    expect(byBase.get(10)).toMatchObject({ raw: '-255', display: '-255' });

    const minusZero = convertNumberBase('-0');
    expect(minusZero.ok).toBe(true);
    if (minusZero.ok) {
      expect(minusZero.value).toBe(0n);
      expect(minusZero.negative).toBe(false);
      expect(minusZero.primary.raw).toBe('0');
    }
  });

  it('reports leading-zero digit counts separately from raw input digits', () => {
    const result = convertNumberBase('000255');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.stats).toEqual({ digitCount: 3, rawDigitCount: 6, bitLength: 8, byteLength: 1 });
  });

  it('appends the selected To base when it is outside the fixed set and reuses it when inside', () => {
    const extra = convertNumberBase('255', { fromBase: 10, toBase: 12 });
    expect(extra.ok).toBe(true);
    if (!extra.ok) return;
    expect(extra.rows.map((row) => row.base)).toEqual([2, 8, 10, 16, 32, 36, 12]);
    expect(extra.rows[extra.rows.length - 1]).toEqual(extra.primary);
    expect(extra.primary).toEqual({ base: 12, label: 'Base 12', raw: '193', display: '193' });
    expect(extra.allBases[10]).toMatchObject({ base: 12, raw: '193' });

    const inside = convertNumberBase('255', { fromBase: 10, toBase: 16 });
    expect(inside.ok).toBe(true);
    if (!inside.ok) return;
    expect(inside.rows.map((row) => row.base)).toEqual([2, 8, 10, 16, 32, 36]);
    expect(inside.primary.raw).toBe('FF');
    expect(inside.rows.find((row) => row.base === 16)).toEqual(inside.primary);
  });

  it('lets a detected prefix override From base and reports the effective base', () => {
    const result = convertNumberBase('0b1111', { fromBase: 16, toBase: 10 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toBe(15n);
    expect(result.fromBase).toBe(2);
    expect(result.requestedFromBase).toBe(16);
    expect(result.detectedPrefix).toBe('0b');
    expect(result.prefixOverrodeBase).toBe(true);
    expect(result.primary.raw).toBe('15');
    expect(result.rows.find((row) => row.base === 2)?.raw).toBe('1111');
    expect(result.stats.bitLength).toBe(4);
  });

  it('respects autoDetectPrefix: false', () => {
    const decimal = convertNumberBase('0b1111', { fromBase: 10, autoDetectPrefix: false });
    expect(decimal).toMatchObject({ ok: false, code: 'invalid-digit' });
    if (!decimal.ok) expect(decimal.error).toContain('position 2');

    // In base 16 the letter b is a valid digit, so the prefix simply becomes a hex digit.
    const hexLetter = convertNumberBase('0b1111', { fromBase: 16, toBase: 10, autoDetectPrefix: false });
    expect(hexLetter).toMatchObject({ ok: true, value: 725265n, fromBase: 16, detectedPrefix: null });

    const hexPrefix = convertNumberBase('0xFF', { fromBase: 16, autoDetectPrefix: false });
    expect(hexPrefix).toMatchObject({ ok: false, code: 'invalid-digit' });
    if (!hexPrefix.ok) {
      expect(hexPrefix.error).toContain('“x”');
      expect(hexPrefix.error).toContain('position 2');
      expect(hexPrefix.error).toContain('base 16');
    }

    const base36 = convertNumberBase('0b1111', { fromBase: 36, toBase: 10, autoDetectPrefix: false });
    expect(base36.ok).toBe(true);
    if (base36.ok) {
      expect(base36.value).toBe(18523765n);
      expect(base36.detectedPrefix).toBeNull();
      expect(base36.fromBase).toBe(36);
      expect(base36.primary.raw).toBe('18523765');
    }
  });

  it('keeps values beyond Number.MAX_SAFE_INTEGER exact', () => {
    const result = convertNumberBase('9007199254740993', { fromBase: 10, toBase: 16 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value).toBe(9007199254740993n);
    expect(result.primary.raw).toBe('20000000000001');
    expect(result.stats).toEqual({ digitCount: 16, rawDigitCount: 16, bitLength: 54, byteLength: 7 });

    const byBase = new Map(result.rows.map((row) => [row.base, row]));
    expect(byBase.get(2)?.raw).toBe(`1${'0'.repeat(52)}1`);
    // 54 bits grouped in 4s from the right: a 2-digit lead group, twelve full groups, then 0001.
    expect(byBase.get(2)?.display).toBe(['10', ...Array<string>(12).fill('0000'), '0001'].join(' '));

    const huge = convertNumberBase('0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF', { fromBase: 10, toBase: 10 });
    expect(huge.ok).toBe(true);
    if (!huge.ok) return;
    expect(huge.value).toBe(2n ** 128n - 1n);
    expect(huge.fromBase).toBe(16);
    expect(huge.detectedPrefix).toBe('0x');
    expect(huge.prefixOverrodeBase).toBe(true);
    expect(huge.primary.raw).toBe('340282366920938463463374607431768211455');
    expect(huge.primary.display).toBe('340,282,366,920,938,463,463,374,607,431,768,211,455');
    expect(huge.stats).toEqual({ digitCount: 32, rawDigitCount: 32, bitLength: 128, byteLength: 16 });
  });

  it('rejects From base and To base outside 2–36', () => {
    for (const bad of [0, 1, 37, 2.5, NaN, Infinity]) {
      const from = convertNumberBase('10', { fromBase: bad, toBase: 2 });
      expect(from).toMatchObject({ ok: false, code: 'base-range' });
      if (!from.ok) expect(from.error).toContain('From base');

      const to = convertNumberBase('10', { fromBase: 10, toBase: bad });
      expect(to).toMatchObject({ ok: false, code: 'base-range' });
      if (!to.ok) expect(to.error).toContain('To base');
    }
  });

  it('propagates empty, decimal, invalid-digit and length errors from parsing', () => {
    expect(convertNumberBase('')).toMatchObject({ ok: false, code: 'empty' });
    expect(convertNumberBase('12.5')).toMatchObject({ ok: false, code: 'decimal' });
    expect(convertNumberBase('10G')).toMatchObject({ ok: false, code: 'invalid-digit' });
    expect(convertNumberBase('0x', { fromBase: 10 })).toMatchObject({ ok: false, code: 'missing-digits' });

    const tooLong = convertNumberBase('123456', { maxLength: 5 });
    expect(tooLong).toMatchObject({ ok: false, code: 'too-long' });

    const defaultTooLong = convertNumberBase('1'.repeat(MAX_INPUT_LENGTH + 1));
    expect(defaultTooLong).toMatchObject({ ok: false, code: 'too-long' });
  });
});
