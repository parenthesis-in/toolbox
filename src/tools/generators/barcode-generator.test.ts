import { describe, expect, it } from 'vitest';
import { normalizeHex } from '@/lib/color';
import {
  BARCODE_FORMATS,
  BARCODE_MAX_TEXT_LENGTH,
  DEFAULT_BARCODE_FORMAT,
  barcodeFileName,
  completeEan13,
  eanChecksum,
  getBarcodeFormat,
  isBarcodeFormat,
  validateBarcodeValue,
  type BarcodeFormat,
} from './barcode-generator';

describe('BARCODE_FORMATS metadata', () => {
  it('lists the six supported formats in order with CODE128 first and default', () => {
    expect(BARCODE_FORMATS.map((meta) => meta.value)).toEqual([
      'CODE128',
      'CODE39',
      'EAN13',
      'EAN8',
      'UPC',
      'ITF14',
    ]);
    expect(DEFAULT_BARCODE_FORMAT).toBe('CODE128');
    expect(BARCODE_FORMATS[0].value).toBe(DEFAULT_BARCODE_FORMAT);
  });

  it('gives every format a label, hint, placeholder and example', () => {
    for (const meta of BARCODE_FORMATS) {
      expect(meta.label.length).toBeGreaterThan(0);
      expect(meta.hint.length).toBeGreaterThan(20);
      expect(meta.placeholder.length).toBeGreaterThan(0);
      expect(meta.example.length).toBeGreaterThan(0);
    }
    const numeric = BARCODE_FORMATS.filter((meta) => meta.inputMode === 'numeric');
    expect(numeric.map((meta) => meta.value)).toEqual(['EAN13', 'EAN8', 'UPC', 'ITF14']);
    for (const meta of numeric) {
      expect(meta.totalLength).toBe((meta.payloadLength ?? 0) + 1);
    }
  });

  it('every example validates and produces its full normalised value', () => {
    const expected: Record<BarcodeFormat, string> = {
      CODE128: 'Hello-Toolbox-2026',
      CODE39: 'TOOLBOX-2026',
      EAN13: '4006381333931',
      EAN8: '96385074',
      UPC: '036000291452',
      ITF14: '15400141288763',
    };
    for (const meta of BARCODE_FORMATS) {
      const result = validateBarcodeValue(meta.value, meta.example);
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.normalized).toBe(expected[meta.value]);
    }
  });

  it('looks up formats safely and narrows strings', () => {
    expect(getBarcodeFormat('EAN8').label).toBe('EAN-8');
    expect(getBarcodeFormat('nope' as BarcodeFormat).value).toBe('CODE128');
    expect(isBarcodeFormat('ITF14')).toBe(true);
    expect(isBarcodeFormat('QR')).toBe(false);
    expect(getBarcodeFormat('UPC').label).toBe('UPC-A');
  });
});

describe('eanChecksum', () => {
  it('computes standard GS1 check digits for EAN-13, EAN-8, UPC-A and ITF-14 payloads', () => {
    expect(eanChecksum('400638133393')).toBe(1);
    expect(eanChecksum('9638507')).toBe(4);
    expect(eanChecksum('03600029145')).toBe(2);
    expect(eanChecksum('1540014128876')).toBe(3);
  });

  it('returns 0 when the weighted sum is already a multiple of ten', () => {
    expect(eanChecksum('000000000000')).toBe(0);
    // 0*3 + 3*1 + 2*3 + 1*1 = 10 → already a multiple of ten
    expect(eanChecksum('1230')).toBe(0);
  });

  it('handles payloads of any length with weights 3 and 1 from the right', () => {
    // 1*3 = 3 → check 7
    expect(eanChecksum('0001')).toBe(7);
    // 9*3 + 1*1 = 28 → check 2
    expect(eanChecksum('19')).toBe(2);
    // 7*3 + 6*1 + 5*3 + 4*1 + 3*3 + 2*1 + 1*3 = 21+6+15+4+9+2+3 = 60 → check 0
    expect(eanChecksum('1234567')).toBe(0);
  });

  it('ignores spaces and throws for empty or non-digit input', () => {
    expect(eanChecksum('963 8507')).toBe(4);
    expect(() => eanChecksum('')).toThrow(TypeError);
    expect(() => eanChecksum('   ')).toThrow(TypeError);
    expect(() => eanChecksum('12a4')).toThrow(TypeError);
    expect(() => eanChecksum('12.4')).toThrow(TypeError);
  });
});

describe('completeEan13', () => {
  it('appends the check digit to a 12-digit payload', () => {
    expect(completeEan13('400638133393')).toBe('4006381333931');
    expect(completeEan13('000000000000')).toBe('0000000000000');
  });

  it('accepts a valid 13-digit value, ignoring spaces and dashes', () => {
    expect(completeEan13('4006381333931')).toBe('4006381333931');
    expect(completeEan13('4006 3813 3393')).toBe('4006381333931');
    expect(completeEan13('4006-3813-3393-1')).toBe('4006381333931');
  });

  it('rejects wrong check digits, wrong lengths and non-digits', () => {
    expect(completeEan13('4006381333932')).toBeNull();
    expect(completeEan13('40063813339')).toBeNull();
    expect(completeEan13('40063813339312')).toBeNull();
    expect(completeEan13('40063813339a')).toBeNull();
    expect(completeEan13('')).toBeNull();
  });
});

describe('validateBarcodeValue — CODE128', () => {
  it('accepts printable ASCII, trims the ends and keeps inner spaces', () => {
    expect(validateBarcodeValue('CODE128', '  Hello Toolbox 2026!  ')).toEqual({
      ok: true,
      normalized: 'Hello Toolbox 2026!',
    });
    expect(validateBarcodeValue('CODE128', '~!@#$%^&*()_+')).toEqual({ ok: true, normalized: '~!@#$%^&*()_+' });
  });

  it('rejects empty, overlong and non-ASCII values', () => {
    expect(validateBarcodeValue('CODE128', '   ').ok).toBe(false);
    const atLimit = 'a'.repeat(BARCODE_MAX_TEXT_LENGTH);
    expect(validateBarcodeValue('CODE128', atLimit).ok).toBe(true);
    const over = validateBarcodeValue('CODE128', `${atLimit}b`);
    expect(over.ok).toBe(false);
    if (!over.ok) expect(over.error).toContain('81');
    expect(validateBarcodeValue('CODE128', 'café').ok).toBe(false);
    expect(validateBarcodeValue('CODE128', 'ok 🚀').ok).toBe(false);
    expect(validateBarcodeValue('CODE128', `a${String.fromCharCode(9)}b`).ok).toBe(false);
  });
});

describe('validateBarcodeValue — CODE39', () => {
  it('upper-cases input and accepts the full CODE39 character set', () => {
    expect(validateBarcodeValue('CODE39', ' toolbox-2026 ')).toEqual({ ok: true, normalized: 'TOOLBOX-2026' });
    expect(validateBarcodeValue('CODE39', 'AB 12-. $/+%')).toEqual({ ok: true, normalized: 'AB 12-. $/+%' });
  });

  it('rejects unsupported characters and empty input', () => {
    const bad = validateBarcodeValue('CODE39', 'ABC@123');
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(bad.error).toContain('@');
      expect(bad.error).toContain('CODE39');
    }
    expect(validateBarcodeValue('CODE39', 'abc_def').ok).toBe(false);
    expect(validateBarcodeValue('CODE39', 'a*b').ok).toBe(false);
    expect(validateBarcodeValue('CODE39', 'name:1').ok).toBe(false);
    expect(validateBarcodeValue('CODE39', '').ok).toBe(false);
    expect(validateBarcodeValue('CODE39', '   ').ok).toBe(false);
  });

  it('enforces the 80-character limit after upper-casing', () => {
    const atLimit = 'A'.repeat(BARCODE_MAX_TEXT_LENGTH);
    expect(validateBarcodeValue('CODE39', atLimit.toLowerCase()).ok).toBe(true);
    expect(validateBarcodeValue('CODE39', `${atLimit}9`).ok).toBe(false);
  });
});

describe('validateBarcodeValue — EAN-13', () => {
  it('completes a 12-digit payload with the check digit', () => {
    expect(validateBarcodeValue('EAN13', '400638133393')).toEqual({ ok: true, normalized: '4006381333931' });
    expect(validateBarcodeValue('EAN13', '4006 3813 3393')).toEqual({ ok: true, normalized: '4006381333931' });
    expect(validateBarcodeValue('EAN13', '4006-3813-3393')).toEqual({ ok: true, normalized: '4006381333931' });
  });

  it('accepts a valid 13-digit value and rejects a wrong check digit with the correction', () => {
    expect(validateBarcodeValue('EAN13', '4006381333931')).toEqual({ ok: true, normalized: '4006381333931' });
    const wrong = validateBarcodeValue('EAN13', '4006381333932');
    expect(wrong.ok).toBe(false);
    if (!wrong.ok) {
      expect(wrong.error).toContain('4006381333931');
      expect(wrong.error).toContain('should be 1');
    }
  });

  it('explains wrong lengths and non-digit input', () => {
    const short = validateBarcodeValue('EAN13', '400638');
    expect(short.ok).toBe(false);
    if (!short.ok) expect(short.error).toContain('Add 6 more digits');

    const oneMissing = validateBarcodeValue('EAN13', '40063813339');
    expect(oneMissing.ok).toBe(false);
    if (!oneMissing.ok) expect(oneMissing.error).toContain('Add 1 more digit');
    if (!oneMissing.ok) expect(oneMissing.error).not.toContain('digits.');

    const long = validateBarcodeValue('EAN13', '40063813339310');
    expect(long.ok).toBe(false);
    if (!long.ok) expect(long.error).toContain('cannot hold 14 digits');

    const letters = validateBarcodeValue('EAN13', '40063813339X');
    expect(letters.ok).toBe(false);
    if (!letters.ok) expect(letters.error).toContain('digits only');

    expect(validateBarcodeValue('EAN13', '').ok).toBe(false);
  });
});

describe('validateBarcodeValue — EAN-8, UPC-A and ITF-14', () => {
  it('handles EAN-8 payloads and full values', () => {
    expect(validateBarcodeValue('EAN8', '9638507')).toEqual({ ok: true, normalized: '96385074' });
    expect(validateBarcodeValue('EAN8', '96385074')).toEqual({ ok: true, normalized: '96385074' });
    const wrong = validateBarcodeValue('EAN8', '96385075');
    expect(wrong.ok).toBe(false);
    if (!wrong.ok) expect(wrong.error).toContain('96385074');
    expect(validateBarcodeValue('EAN8', '123456').ok).toBe(false);
    expect(validateBarcodeValue('EAN8', '123456789').ok).toBe(false);
  });

  it('handles UPC-A payloads and full values, keeping leading zeros', () => {
    expect(validateBarcodeValue('UPC', '03600029145')).toEqual({ ok: true, normalized: '036000291452' });
    expect(validateBarcodeValue('UPC', '036000291452')).toEqual({ ok: true, normalized: '036000291452' });
    const wrong = validateBarcodeValue('UPC', '036000291453');
    expect(wrong.ok).toBe(false);
    if (!wrong.ok) expect(wrong.error).toContain('036000291452');
    expect(validateBarcodeValue('UPC', '0360002914').ok).toBe(false);
    expect(validateBarcodeValue('UPC', '0360002914520').ok).toBe(false);
  });

  it('handles ITF-14 payloads and full values', () => {
    expect(validateBarcodeValue('ITF14', '1540014128876')).toEqual({ ok: true, normalized: '15400141288763' });
    expect(validateBarcodeValue('ITF14', '15400141288763')).toEqual({ ok: true, normalized: '15400141288763' });
    const wrong = validateBarcodeValue('ITF14', '15400141288760');
    expect(wrong.ok).toBe(false);
    if (!wrong.ok) expect(wrong.error).toContain('15400141288763');
    expect(validateBarcodeValue('ITF14', '154001412887').ok).toBe(false);
    expect(validateBarcodeValue('ITF14', '154001412887630').ok).toBe(false);
  });
});

describe('barcodeFileName', () => {
  it('builds a readable name from the format and encoded value', () => {
    expect(barcodeFileName('Hello-Toolbox-2026', 'CODE128')).toBe('barcode-code128-hello-toolbox-2026.svg');
    expect(barcodeFileName('4006381333931', 'EAN13')).toBe('barcode-ean13-4006381333931.svg');
    expect(barcodeFileName('96385074', 'EAN8', 'png')).toBe('barcode-ean8-96385074.png');
  });

  it('replaces punctuation, collapses runs and trims stray hyphens', () => {
    expect(barcodeFileName('  A/B C!!  ', 'CODE39', 'png')).toBe('barcode-code39-a-b-c.png');
    expect(barcodeFileName('AB-. $/+%', 'CODE39')).toBe('barcode-code39-ab.svg');
  });

  it('falls back to "code" when nothing usable remains and caps the slug length', () => {
    expect(barcodeFileName('', 'UPC')).toBe('barcode-upc-code.svg');
    expect(barcodeFileName('!!!', 'UPC')).toBe('barcode-upc-code.svg');
    expect(barcodeFileName('नमस्ते', 'CODE128')).toBe('barcode-code128-code.svg');

    const long = barcodeFileName('a'.repeat(20) + '-' + 'b'.repeat(40), 'CODE128');
    expect(long.startsWith('barcode-code128-')).toBe(true);
    expect(long.endsWith('.svg')).toBe(true);
    expect(long).not.toContain('--');
    const slug = long.slice('barcode-code128-'.length, -'.svg'.length);
    expect(slug.length).toBeLessThanOrEqual(32);
  });
});

describe('colour normalisation used by the UI', () => {
  it('normalises hex colours for jsbarcode options', () => {
    expect(normalizeHex('#abc')).toBe('#AABBCC');
    expect(normalizeHex('nope')).toBeNull();
  });
});
