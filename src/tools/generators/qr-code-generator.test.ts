import { describe, expect, it } from 'vitest';
import {
  QR_LEVEL_OPTIONS,
  QR_RECOVERY_PERCENT,
  normalizeQrColor,
  qrByteCapacity,
  qrContrastRatio,
  qrDownloadFilename,
  qrReadabilityWarning,
  utf8ByteLength,
  validateQrInput,
  type QrErrorCorrectionLevel,
} from './qr-code-generator';

describe('qrByteCapacity', () => {
  it('returns the version-40 byte-mode capacities', () => {
    expect(qrByteCapacity('L')).toBe(2953);
    expect(qrByteCapacity('M')).toBe(2331);
    expect(qrByteCapacity('Q')).toBe(1663);
    expect(qrByteCapacity('H')).toBe(1273);
  });

  it('exposes the four levels and their recovery percentages for the UI', () => {
    expect(QR_LEVEL_OPTIONS.map((option) => option.value)).toEqual(['L', 'M', 'Q', 'H']);
    expect(QR_RECOVERY_PERCENT).toEqual({ L: '7%', M: '15%', Q: '25%', H: '30%' });
  });
});

describe('validateQrInput', () => {
  it('accepts a normal URL and reports byte usage', () => {
    const result = validateQrInput('https://toolbox.example', 'M');
    expect(result.ok).toBe(true);
    expect(result.bytes).toBe(23);
    expect(result.capacity).toBe(2331);
    expect(result.remaining).toBe(2308);
    expect(result.error).toBeNull();
  });

  it('rejects empty and whitespace-only input', () => {
    for (const input of ['', '   ', '\n\t']) {
      const result = validateQrInput(input, 'M');
      expect(result.ok).toBe(false);
      expect(result.error).toMatch(/Enter a link/);
    }
  });

  it('counts UTF-8 bytes rather than characters', () => {
    expect(utf8ByteLength('é')).toBe(2);
    expect(utf8ByteLength('😀')).toBe(4);
    const result = validateQrInput('café ☕', 'M');
    expect(result.bytes).toBe(9);
    expect(result.ok).toBe(true);
  });

  it('accepts text exactly at the capacity and rejects one byte more', () => {
    const levels: QrErrorCorrectionLevel[] = ['L', 'M', 'Q', 'H'];
    for (const level of levels) {
      const capacity = qrByteCapacity(level);
      const atLimit = validateQrInput('a'.repeat(capacity), level);
      expect(atLimit.ok).toBe(true);
      expect(atLimit.remaining).toBe(0);

      const over = validateQrInput('a'.repeat(capacity + 1), level);
      expect(over.ok).toBe(false);
      expect(over.remaining).toBe(0);
      expect(over.error).toContain('1 byte');
    }
  });

  it('lower levels hold more data than higher levels', () => {
    const text = 'x'.repeat(1500);
    expect(validateQrInput(text, 'L').ok).toBe(true);
    expect(validateQrInput(text, 'M').ok).toBe(true);
    expect(validateQrInput(text, 'Q').ok).toBe(true);
    expect(validateQrInput(text, 'H').ok).toBe(false);
  });
});

describe('qrDownloadFilename', () => {
  it('derives a filename from a URL hostname', () => {
    expect(qrDownloadFilename('https://toolbox.example')).toBe('qr-toolbox-example.png');
    expect(qrDownloadFilename('https://www.Example.com/path?x=1')).toBe('qr-www-example-com.png');
  });

  it('slugifies plain text', () => {
    expect(qrDownloadFilename('Hello, World!')).toBe('qr-hello-world.png');
    expect(qrDownloadFilename('  Table 12 - Menu  ')).toBe('qr-table-12-menu.png');
  });

  it('falls back when nothing usable remains', () => {
    expect(qrDownloadFilename('')).toBe('qr-code.png');
    expect(qrDownloadFilename('नमस्ते')).toBe('qr-code.png');
    expect(qrDownloadFilename('!!!')).toBe('qr-code.png');
  });

  it('truncates very long input without leaving a trailing hyphen', () => {
    const name = qrDownloadFilename('a'.repeat(30) + '-' + 'b'.repeat(30));
    expect(name.startsWith('qr-')).toBe(true);
    expect(name.endsWith('.png')).toBe(true);
    expect(name.length).toBeLessThanOrEqual(50);
    expect(name).not.toContain('--');
  });
});

describe('normalizeQrColor', () => {
  it('normalises shorthand and long hex values', () => {
    expect(normalizeQrColor('#abc', '#000000')).toBe('#AABBCC');
    expect(normalizeQrColor('0f1e2d', '#000000')).toBe('#0F1E2D');
    expect(normalizeQrColor('#ff8800', '#000000')).toBe('#FF8800');
  });

  it('uses the fallback for invalid input', () => {
    expect(normalizeQrColor('not-a-colour', '#123456')).toBe('#123456');
    expect(normalizeQrColor('', '#fff')).toBe('#FFFFFF');
    expect(normalizeQrColor('rgb(0,0,0)', 'nonsense')).toBe('#000000');
  });
});

describe('contrast and readability warnings', () => {
  it('computes the WCAG contrast ratio', () => {
    expect(qrContrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(qrContrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
    expect(qrContrastRatio('#abc', '#AABBCC')).toBeCloseTo(1, 5);
  });

  it('accepts dark-on-light pairs with healthy contrast', () => {
    expect(qrReadabilityWarning('#000000', '#FFFFFF')).toBeNull();
    expect(qrReadabilityWarning('#1E3A8A', '#F8FAFC')).toBeNull();
  });

  it('flags identical colours', () => {
    expect(qrReadabilityWarning('#FFFFFF', '#fff')).toMatch(/same colour/);
  });

  it('flags low contrast pairs', () => {
    const warning = qrReadabilityWarning('#BBBBBB', '#FFFFFF');
    expect(warning).toMatch(/Contrast is only/);
    expect(warning).toMatch(/4\.5:1/);
  });

  it('warns about inverted palettes even at high contrast', () => {
    expect(qrReadabilityWarning('#FFFFFF', '#000000')).toMatch(/inverted/i);
    expect(qrReadabilityWarning('#FDE68A', '#1E1B4B')).toMatch(/inverted/i);
  });
});
