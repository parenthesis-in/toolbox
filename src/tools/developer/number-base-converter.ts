/**
 * Pure BigInt conversion logic for the Number Base Converter tool.
 *
 * Design notes:
 * - Every digit is accumulated with BigInt arithmetic (`value * base + digit`),
 *   so arbitrarily large integers stay exact and `parseInt` / `Number` are never used.
 * - `parseInBase` fixes the effective base (an optional 0x/0b/0o prefix can override
 *   the requested base) and returns original 1-based error positions.
 * - `raw` values are plain, ungrouped, uppercase digits with a leading "-" for
 *   negatives and no base prefix, so they can be copied straight into code.
 * - `display` values add readability grouping only: binary in 4s, octal in 3s,
 *   decimal with commas, hexadecimal in 4s. Other bases stay ungrouped.
 */

export const MIN_BASE = 2;
export const MAX_BASE = 36;
export const MAX_INPUT_LENGTH = 4096;
export const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const COMMON_BASES = [2, 8, 10, 16, 32, 36] as const;

export type DetectedPrefix = '0x' | '0b' | '0o';

export type ParseErrorCode = 'empty' | 'base-range' | 'too-long' | 'decimal' | 'missing-digits' | 'invalid-digit';

export interface ParseFailure {
  ok: false;
  code: ParseErrorCode;
  error: string;
}

export interface ParseSuccess {
  ok: true;
  /** Signed integer value. */
  value: bigint;
  /** Absolute value. */
  magnitude: bigint;
  negative: boolean;
  /** Effective base used for parsing (after prefix detection). */
  base: number;
  /** Base passed in by the caller, before prefix detection. */
  requestedBase: number;
  detectedPrefix: DetectedPrefix | null;
  prefixOverrodeBase: boolean;
  /** Significant digits: cleaned digits with leading zeros removed (minimum 1). */
  digitCount: number;
  /** Digit characters after removing separators, sign and prefix (includes leading zeros, minimum 1). */
  rawDigitCount: number;
}

export type ParseResult = ParseSuccess | ParseFailure;

export interface ParseOptions {
  /** Recognise a leading 0x / 0b / 0o prefix and let it override the base. Default true. */
  autoDetectPrefix?: boolean;
  /** Maximum accepted raw input length in characters. Default 4096. */
  maxLength?: number;
}

export interface FormatOptions {
  /** Uppercase letters for bases above ten. Default true. */
  uppercase?: boolean;
  /** Group digits from the right every N characters, or false for no grouping. Default false. */
  group?: number | false;
  /** Separator inserted between groups. Default a single space. */
  groupSeparator?: string;
  /** Prefix 0b / 0o / 0x for bases 2, 8 and 16 (placed after any minus sign). Default false. */
  prefix?: boolean;
}

export interface BaseRow {
  base: number;
  label: string;
  /** Ungrouped uppercase value ready to copy (minus sign kept, no base prefix). */
  raw: string;
  /** Grouped display value for readability; not intended for copying. */
  display: string;
}

export interface ConvertOptions {
  fromBase?: number;
  toBase?: number;
  autoDetectPrefix?: boolean;
  maxLength?: number;
}

export interface ConversionStats {
  digitCount: number;
  rawDigitCount: number;
  /** Binary digits of the magnitude (0n reports 1 bit). The sign is not counted. */
  bitLength: number;
  /** Whole bytes needed for the magnitude bits. */
  byteLength: number;
}

export interface ConvertSuccess {
  ok: true;
  value: bigint;
  magnitude: bigint;
  negative: boolean;
  /** Effective source base after prefix detection. */
  fromBase: number;
  requestedFromBase: number;
  toBase: number;
  detectedPrefix: DetectedPrefix | null;
  prefixOverrodeBase: boolean;
  /** Conversion into the selected To base. */
  primary: BaseRow;
  /** Fixed bases 2, 8, 10, 16, 32 and 36, plus the To base when it is not one of them. */
  rows: BaseRow[];
  /** Conversions into every base from 2 through 36, in ascending order. */
  allBases: BaseRow[];
  stats: ConversionStats;
}

export type ConvertResult = ConvertSuccess | ParseFailure;

const PREFIXES: Record<string, { prefix: DetectedPrefix; base: number }> = {
  x: { prefix: '0x', base: 16 },
  b: { prefix: '0b', base: 2 },
  o: { prefix: '0o', base: 8 },
};

const SEPARATOR_RE = /[\s_,]/;

export function isValidBase(base: number): boolean {
  return Number.isInteger(base) && base >= MIN_BASE && base <= MAX_BASE;
}

export function baseLabel(base: number): string {
  switch (base) {
    case 2:
      return 'Binary';
    case 8:
      return 'Octal';
    case 10:
      return 'Decimal';
    case 16:
      return 'Hexadecimal';
    default:
      return `Base ${base}`;
  }
}

function digitValue(ch: string): number {
  const code = ch.charCodeAt(0);
  if (code >= 48 && code <= 57) return code - 48;
  if (code >= 65 && code <= 90) return code - 55;
  if (code >= 97 && code <= 122) return code - 87;
  return -1;
}

function validDigitHint(base: number): string {
  if (base <= 10) return `0–${base - 1}`;
  if (base === 11) return '0–9 and A';
  return `0–9 and A–${DIGITS[base - 1]}`;
}

function baseRangeFailure(base: number, label: string): ParseFailure {
  const shown = Number.isFinite(base) ? ` — got ${base}` : '';
  return {
    ok: false,
    code: 'base-range',
    error: `${label} must be a whole number from ${MIN_BASE} to ${MAX_BASE}${shown}.`,
  };
}

/**
 * Parse a whole integer written in `base` (2–36) into an exact BigInt.
 *
 * Accepts an optional leading + or -, an optional 0x / 0b / 0o prefix when
 * `autoDetectPrefix` is on, leading zeros, and spaces, underscores or commas
 * anywhere as grouping separators. Decimal points are rejected explicitly.
 */
export function parseInBase(text: string, base: number, options: ParseOptions = {}): ParseResult {
  const autoDetectPrefix = options.autoDetectPrefix ?? true;
  const maxLength = options.maxLength ?? MAX_INPUT_LENGTH;

  if (!isValidBase(base)) return baseRangeFailure(base, 'Base');

  if (text.trim() === '') {
    return { ok: false, code: 'empty', error: 'Enter a number to convert.' };
  }
  if (text.length > maxLength) {
    return {
      ok: false,
      code: 'too-long',
      error: `Input is ${text.length.toLocaleString('en-US')} characters long. Keep it to ${maxLength.toLocaleString('en-US')} characters or fewer.`,
    };
  }

  let index = 0;
  while (index < text.length && /\s/.test(text[index])) index++;

  let negative = false;
  if (text[index] === '+' || text[index] === '-') {
    negative = text[index] === '-';
    index++;
  }

  let effectiveBase = base;
  let detectedPrefix: DetectedPrefix | null = null;
  let prefixOverrodeBase = false;
  if (autoDetectPrefix && text[index] === '0' && index + 1 < text.length) {
    const info = PREFIXES[text[index + 1].toLowerCase()];
    if (info) {
      effectiveBase = info.base;
      detectedPrefix = info.prefix;
      prefixOverrodeBase = info.base !== base;
      index += 2;
    }
  }

  // Collect digits without separators, keeping each character's 1-based position
  // in the original input so error messages point at what the user typed.
  const digits: Array<{ ch: string; pos: number }> = [];
  for (; index < text.length; index++) {
    const ch = text[index];
    if (SEPARATOR_RE.test(ch)) continue;
    digits.push({ ch, pos: index + 1 });
  }

  if (digits.length === 0) {
    return {
      ok: false,
      code: 'missing-digits',
      error: detectedPrefix
        ? `Add at least one digit after the ${detectedPrefix} prefix.`
        : 'Enter at least one digit after the sign.',
    };
  }

  const decimal = digits.find((entry) => entry.ch === '.');
  if (decimal) {
    return {
      ok: false,
      code: 'decimal',
      error: `The decimal point at position ${decimal.pos} is not supported — this converter handles whole integers only. Remove the fractional part and try again.`,
    };
  }

  let magnitude = 0n;
  const bigBase = BigInt(effectiveBase);
  for (const { ch, pos } of digits) {
    const digit = digitValue(ch);
    if (digit < 0 || digit >= effectiveBase) {
      return {
        ok: false,
        code: 'invalid-digit',
        error: `“${ch}” at position ${pos} is not a valid digit in base ${effectiveBase}. Allowed digits: ${validDigitHint(effectiveBase)}.`,
      };
    }
    magnitude = magnitude * bigBase + BigInt(digit);
  }

  const value = negative ? -magnitude : magnitude;
  const normalizedMagnitude = value < 0n ? -value : value;
  let firstSignificant = 0;
  while (firstSignificant < digits.length - 1 && digitValue(digits[firstSignificant].ch) === 0) {
    firstSignificant++;
  }

  return {
    ok: true,
    value,
    magnitude: normalizedMagnitude,
    negative: value < 0n,
    base: effectiveBase,
    requestedBase: base,
    detectedPrefix,
    prefixOverrodeBase,
    digitCount: digits.length - firstSignificant,
    rawDigitCount: digits.length,
  };
}

function groupDigits(digits: string, size: number, separator: string): string {
  if (digits.length <= size) return digits;
  const groups: string[] = [];
  for (let end = digits.length; end > 0; end -= size) {
    groups.push(digits.slice(Math.max(0, end - size), end));
  }
  return groups.reverse().join(separator);
}

/**
 * Format a BigInt in `base` (2–36). Throws RangeError for an invalid base,
 * group size or non-BigInt usage from TypeScript callers.
 */
export function formatInBase(value: bigint, base: number, options: FormatOptions = {}): string {
  if (!isValidBase(base)) {
    throw new RangeError(`Base must be a whole number from ${MIN_BASE} to ${MAX_BASE}.`);
  }
  const uppercase = options.uppercase ?? true;
  const group = options.group ?? false;
  if (group !== false && (!Number.isInteger(group) || group < 1)) {
    throw new RangeError('Group size must be a positive whole number or false.');
  }
  const separator = options.groupSeparator ?? ' ';
  const negative = value < 0n;
  const magnitude = negative ? -value : value;

  let digits = magnitude.toString(base);
  if (uppercase) digits = digits.toUpperCase();
  if (group !== false) digits = groupDigits(digits, group, separator);

  if (options.prefix) {
    const prefix = base === 2 ? '0b' : base === 8 ? '0o' : base === 16 ? '0x' : '';
    if (prefix) return negative ? `-${prefix}${digits}` : `${prefix}${digits}`;
  }
  return negative ? `-${digits}` : digits;
}

function displayOptionsForBase(base: number): FormatOptions {
  if (base === 2) return { group: 4, groupSeparator: ' ' };
  if (base === 8) return { group: 3, groupSeparator: ' ' };
  if (base === 10) return { group: 3, groupSeparator: ',' };
  if (base === 16) return { group: 4, groupSeparator: ' ' };
  return {};
}

/** Human-friendly grouping for the given base (binary 4s, octal 3s, decimal commas, hex 4s). */
export function formatForDisplay(value: bigint, base: number): string {
  return formatInBase(value, base, displayOptionsForBase(base));
}

function makeRow(value: bigint, base: number): BaseRow {
  return {
    base,
    label: baseLabel(base),
    raw: formatInBase(value, base),
    display: formatForDisplay(value, base),
  };
}

/**
 * Parse `input` and produce conversions for the common bases, the selected
 * target base, every base from 2 to 36, and summary statistics.
 */
export function convertNumberBase(input: string, options: ConvertOptions = {}): ConvertResult {
  const fromBase = options.fromBase ?? 10;
  const toBase = options.toBase ?? 2;

  if (!isValidBase(fromBase)) return baseRangeFailure(fromBase, 'From base');
  if (!isValidBase(toBase)) return baseRangeFailure(toBase, 'To base');

  const parsed = parseInBase(input, fromBase, {
    autoDetectPrefix: options.autoDetectPrefix,
    maxLength: options.maxLength,
  });
  if (!parsed.ok) return parsed;

  const { value, magnitude } = parsed;
  const bitLength = magnitude === 0n ? 1 : magnitude.toString(2).length;

  const cache = new Map<number, BaseRow>();
  const rowFor = (base: number): BaseRow => {
    let row = cache.get(base);
    if (!row) {
      row = makeRow(value, base);
      cache.set(base, row);
    }
    return row;
  };

  const primary = rowFor(toBase);
  const rows: BaseRow[] = COMMON_BASES.map((base) => rowFor(base));
  if (!(COMMON_BASES as readonly number[]).includes(toBase)) rows.push(primary);

  const allBases: BaseRow[] = [];
  for (let base = MIN_BASE; base <= MAX_BASE; base++) allBases.push(rowFor(base));

  return {
    ok: true,
    value,
    magnitude,
    negative: parsed.negative,
    fromBase: parsed.base,
    requestedFromBase: parsed.requestedBase,
    toBase,
    detectedPrefix: parsed.detectedPrefix,
    prefixOverrodeBase: parsed.prefixOverrodeBase,
    primary,
    rows,
    allBases,
    stats: {
      digitCount: parsed.digitCount,
      rawDigitCount: parsed.rawDigitCount,
      bitLength,
      byteLength: Math.ceil(bitLength / 8),
    },
  };
}
