/**
 * Pure metadata and validation for the Barcode Generator. No DOM, no React,
 * and no jsbarcode import — the encoder is loaded lazily by the UI.
 */

export type BarcodeFormat = 'CODE128' | 'CODE39' | 'EAN13' | 'EAN8' | 'UPC' | 'ITF14';

export interface BarcodeFormatMeta {
  /** Format id passed straight to JsBarcode. */
  value: BarcodeFormat;
  /** Human-readable symbology name. */
  label: string;
  /** Short input guidance shown beneath the value field. */
  hint: string;
  /** Placeholder and example value for the input. */
  placeholder: string;
  example: string;
  inputMode: 'text' | 'numeric';
  /** Number of digits before the check digit, for GS1-style formats. */
  payloadLength?: number;
  /** Total number of digits including the check digit. */
  totalLength?: number;
}

export const BARCODE_FORMATS: BarcodeFormatMeta[] = [
  {
    value: 'CODE128',
    label: 'CODE128',
    hint: 'Letters, digits, punctuation and spaces from the printable ASCII set. Up to 80 characters.',
    placeholder: 'Hello-Toolbox-2026',
    example: 'Hello-Toolbox-2026',
    inputMode: 'text',
  },
  {
    value: 'CODE39',
    label: 'CODE39',
    hint: 'Uppercase A–Z, digits 0–9, spaces and - . $ / + %. Lowercase letters are converted to uppercase.',
    placeholder: 'TOOLBOX-2026',
    example: 'TOOLBOX-2026',
    inputMode: 'text',
  },
  {
    value: 'EAN13',
    label: 'EAN-13',
    hint: 'Enter 12 digits and the check digit is calculated, or all 13 digits with a valid check digit.',
    placeholder: '400638133393',
    example: '400638133393',
    inputMode: 'numeric',
    payloadLength: 12,
    totalLength: 13,
  },
  {
    value: 'EAN8',
    label: 'EAN-8',
    hint: 'Enter 7 digits and the check digit is calculated, or all 8 digits with a valid check digit.',
    placeholder: '9638507',
    example: '9638507',
    inputMode: 'numeric',
    payloadLength: 7,
    totalLength: 8,
  },
  {
    value: 'UPC',
    label: 'UPC-A',
    hint: 'Enter 11 digits and the check digit is calculated, or all 12 digits with a valid check digit.',
    placeholder: '03600029145',
    example: '03600029145',
    inputMode: 'numeric',
    payloadLength: 11,
    totalLength: 12,
  },
  {
    value: 'ITF14',
    label: 'ITF-14',
    hint: 'Enter 13 digits and the check digit is calculated, or all 14 digits with a valid check digit.',
    placeholder: '1540014128876',
    example: '1540014128876',
    inputMode: 'numeric',
    payloadLength: 13,
    totalLength: 14,
  },
];

export const DEFAULT_BARCODE_FORMAT: BarcodeFormat = 'CODE128';

/** Maximum number of characters accepted for the two variable-length symbologies. */
export const BARCODE_MAX_TEXT_LENGTH = 80;

export type BarcodeValidation = { ok: true; normalized: string } | { ok: false; error: string };

/** Look up the metadata for a format; falls back to CODE128 for unknown ids. */
export function getBarcodeFormat(format: BarcodeFormat): BarcodeFormatMeta {
  return BARCODE_FORMATS.find((meta) => meta.value === format) ?? BARCODE_FORMATS[0];
}

export function isBarcodeFormat(value: string): value is BarcodeFormat {
  return BARCODE_FORMATS.some((meta) => meta.value === value);
}

/**
 * Standard GS1 mod-10 check digit (the weights used by EAN-13, EAN-8, UPC-A
 * and ITF-14). The rightmost payload digit is multiplied by 3, the next by 1,
 * alternating; the check digit is whatever brings the total up to a multiple
 * of ten. Expects a non-empty string of digits and throws a TypeError otherwise.
 */
export function eanChecksum(digits: string): number {
  const clean = digits.replace(/\s+/g, '');
  if (clean.length === 0 || !/^\d+$/.test(clean)) {
    throw new TypeError('eanChecksum expects a non-empty string of digits.');
  }
  let sum = 0;
  for (let i = 0; i < clean.length; i += 1) {
    const digit = clean.charCodeAt(clean.length - 1 - i) - 48;
    sum += digit * (i % 2 === 0 ? 3 : 1);
  }
  return (10 - (sum % 10)) % 10;
}

/**
 * Complete a 12-digit EAN-13 payload by appending its check digit. A full
 * 13-digit value is returned unchanged only when its check digit is correct;
 * anything else returns null.
 */
export function completeEan13(input: string): string | null {
  const clean = input.replace(/[\s-]+/g, '');
  if (!/^\d{12,13}$/.test(clean)) return null;
  const payload = clean.slice(0, 12);
  const check = eanChecksum(payload);
  if (clean.length === 13 && Number(clean[12]) !== check) return null;
  return `${payload}${check}`;
}

/** Validate a fixed-length numeric symbology (EAN-13, EAN-8, UPC-A, ITF-14). */
function validateNumericFormat(
  raw: string,
  payloadLength: number,
  totalLength: number,
  name: string,
): BarcodeValidation {
  // Spaces and dashes are ignored so "4006 3813 3393" can be pasted from a label.
  const clean = raw.replace(/[\s-]+/g, '');

  if (clean.length === 0) {
    return {
      ok: false,
      error: `Enter ${payloadLength} digits to create a ${name} barcode; the check digit is added for you.`,
    };
  }
  if (!/^\d+$/.test(clean)) {
    return {
      ok: false,
      error: `${name} holds digits only. Remove letters, symbols or decimal points and enter ${payloadLength} or ${totalLength} digits.`,
    };
  }
  if (clean.length === payloadLength) {
    return { ok: true, normalized: `${clean}${eanChecksum(clean)}` };
  }
  if (clean.length === totalLength) {
    const payload = clean.slice(0, payloadLength);
    const expected = eanChecksum(payload);
    if (Number(clean[payloadLength]) === expected) {
      return { ok: true, normalized: clean };
    }
    return {
      ok: false,
      error: `The check digit is wrong: ${name} expects ${payload}${expected} (the last digit should be ${expected}). Enter the first ${payloadLength} digits and the check digit is calculated for you.`,
    };
  }
  if (clean.length < payloadLength) {
    const missing = payloadLength - clean.length;
    return {
      ok: false,
      error: `${name} needs ${payloadLength} digits before the check digit (or ${totalLength} in total). Add ${missing} more ${missing === 1 ? 'digit' : 'digits'}.`,
    };
  }
  return {
    ok: false,
    error: `${name} cannot hold ${clean.length} digits. Enter ${payloadLength} digits and the check digit is calculated, or all ${totalLength} digits.`,
  };
}

/**
 * Validate and normalise a value for the given symbology.
 *
 * - CODE128: non-empty printable ASCII (32–126), trimmed, up to 80 characters.
 * - CODE39: A–Z, 0–9, space and `- . $ / + %`; trimmed and upper-cased, up to 80 characters.
 * - EAN13 / EAN8 / UPC / ITF14: digits only (spaces and dashes ignored); a
 *   payload without its check digit gets one appended, a full-length value is
 *   accepted only when the check digit matches, and a wrong check digit
 *   returns the corrected number in the error message.
 */
export function validateBarcodeValue(format: BarcodeFormat, value: string): BarcodeValidation {
  switch (format) {
    case 'EAN13':
      return validateNumericFormat(value, 12, 13, 'EAN-13');
    case 'EAN8':
      return validateNumericFormat(value, 7, 8, 'EAN-8');
    case 'UPC':
      return validateNumericFormat(value, 11, 12, 'UPC-A');
    case 'ITF14':
      return validateNumericFormat(value, 13, 14, 'ITF-14');
    case 'CODE39': {
      const normalized = value.trim().toUpperCase();
      if (!normalized) {
        return { ok: false, error: 'Enter letters, digits or symbols to encode as CODE39.' };
      }
      if (normalized.length > BARCODE_MAX_TEXT_LENGTH) {
        return {
          ok: false,
          error: `CODE39 is limited to ${BARCODE_MAX_TEXT_LENGTH} characters here, and this value has ${normalized.length}. Shorten it and try again.`,
        };
      }
      const invalid = [...new Set([...normalized].filter((char) => !/[A-Z0-9\-. $/+%]/.test(char)))];
      if (invalid.length > 0) {
        return {
          ok: false,
          error: `CODE39 cannot encode ${invalid.slice(0, 5).join(' ')}. Use A–Z, 0–9, spaces or - . $ / + % only.`,
        };
      }
      return { ok: true, normalized };
    }
    case 'CODE128':
    default: {
      const normalized = value.trim();
      if (!normalized) {
        return { ok: false, error: 'Enter some text, digits or symbols to encode as CODE128.' };
      }
      if (normalized.length > BARCODE_MAX_TEXT_LENGTH) {
        return {
          ok: false,
          error: `CODE128 is limited to ${BARCODE_MAX_TEXT_LENGTH} characters here, and this value has ${normalized.length}. Shorten it and try again.`,
        };
      }
      const invalid = [...new Set([...normalized].filter((char) => {
        const code = char.codePointAt(0) ?? 0;
        return code < 32 || code > 126;
      }))];
      if (invalid.length > 0) {
        return {
          ok: false,
          error: `CODE128 supports printable ASCII only, so ${invalid.slice(0, 5).join(' ')} cannot be encoded. Remove accents, emoji or control characters and try again.`,
        };
      }
      return { ok: true, normalized };
    }
  }
}

/**
 * Download file name derived from the encoded value and format, e.g.
 * "barcode-ean13-4006381333931.svg". Defaults to the .svg extension.
 */
export function barcodeFileName(
  value: string,
  format: BarcodeFormat,
  extension: 'svg' | 'png' = 'svg',
): string {
  const slug = value
    .normalize('NFKD')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32)
    .replace(/-+$/g, '')
    .toLowerCase();
  return `barcode-${format.toLowerCase()}-${slug || 'code'}.${extension}`;
}
