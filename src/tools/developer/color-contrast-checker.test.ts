import { describe, expect, it } from 'vitest';
import {
  CONTRAST_CRITERIA,
  CONTRAST_MINIMUMS,
  DEFAULT_BG_HEX,
  DEFAULT_TEXT_HEX,
  SUGGESTION_TARGET,
  WCAG_LUMINANCE_THRESHOLD,
  contrastRatio,
  evaluateContrast,
  formatRatio,
  hexToRgb,
  normalizeHex,
  relativeLuminance,
  suggestTextColor,
  summarizeContrast,
  type RGB,
} from './color-contrast-checker';

function rgbDistanceSquared(a: RGB, b: RGB): number {
  return (a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2;
}

describe('normalizeHex', () => {
  it('expands shorthand and normalises case, whitespace and a missing hash', () => {
    expect(normalizeHex('#abc')).toBe('#AABBCC');
    expect(normalizeHex('ABC')).toBe('#AABBCC');
    expect(normalizeHex('  #4f46e5  ')).toBe('#4F46E5');
    expect(normalizeHex('4F46E5')).toBe('#4F46E5');
    expect(normalizeHex('#000000')).toBe('#000000');
    expect(normalizeHex('#FFFFFF')).toBe('#FFFFFF');
    expect(normalizeHex('fff')).toBe('#FFFFFF');
    expect(normalizeHex('#0f0')).toBe('#00FF00');
  });

  it('rejects every form that is not 3 or 6 hex digits', () => {
    for (const invalid of [
      '',
      '   ',
      '#',
      '#abcd',
      '#12345',
      '#1234567',
      '#ggg',
      'red',
      'rgb(0, 0, 0)',
      '#12 34 56',
      '##fff',
      '0xFFFFFF',
    ]) {
      expect(normalizeHex(invalid), `expected "${invalid}" to be rejected`).toBeNull();
    }
  });
});

describe('hexToRgb', () => {
  it('parses shorthand and long hex colours', () => {
    expect(hexToRgb('#000000')).toEqual({ r: 0, g: 0, b: 0 });
    expect(hexToRgb('#FFFFFF')).toEqual({ r: 255, g: 255, b: 255 });
    expect(hexToRgb('#4f46e5')).toEqual({ r: 79, g: 70, b: 229 });
    expect(hexToRgb('#abc')).toEqual({ r: 170, g: 187, b: 204 });
    expect(hexToRgb('0f0')).toEqual({ r: 0, g: 255, b: 0 });
  });

  it('returns null for invalid colours', () => {
    expect(hexToRgb('not-a-colour')).toBeNull();
    expect(hexToRgb('#12345')).toBeNull();
    expect(hexToRgb('')).toBeNull();
  });
});

describe('relativeLuminance', () => {
  it('matches the WCAG samples for black, white and the primary channels', () => {
    expect(relativeLuminance('#000000')).toBe(0);
    expect(relativeLuminance('#FFFFFF')).toBe(1);
    expect(relativeLuminance('#FF0000')).toBeCloseTo(0.2126, 4);
    expect(relativeLuminance('#00FF00')).toBeCloseTo(0.7152, 4);
    expect(relativeLuminance('#0000FF')).toBeCloseTo(0.0722, 4);
    expect(relativeLuminance('#808080')).toBeCloseTo(0.21586, 4);
    expect(relativeLuminance('#767676')).toBeCloseTo(0.18116, 4);
    expect(relativeLuminance('#777777')).toBeCloseTo(0.18447, 4);
  });

  it('is symmetric in the RGB channels and uses the 0.03928 threshold', () => {
    expect(WCAG_LUMINANCE_THRESHOLD).toBe(0.03928);
    expect(relativeLuminance('#FF0000')).toBeCloseTo((relativeLuminance('#0000FF') ?? 0) * (0.2126 / 0.0722), 6);
    // 10/255 sits below the threshold and enters the linear segment; 11/255 is above it.
    expect(relativeLuminance('#0A0A0A')).toBeCloseTo((10 / 255 / 12.92) * (0.2126 + 0.7152 + 0.0722), 10);
    expect(relativeLuminance('#0B0B0B')).toBeGreaterThan(relativeLuminance('#0A0A0A') ?? 0);
  });

  it('returns null for invalid colours', () => {
    expect(relativeLuminance('nope')).toBeNull();
    expect(relativeLuminance('#12345')).toBeNull();
  });
});

describe('contrastRatio', () => {
  it('matches known WCAG pairs', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBe(21);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBe(1);
    expect(contrastRatio('#000000', '#000000')).toBeCloseTo(1, 12);
    expect(contrastRatio('#767676', '#FFFFFF')).toBeCloseTo(4.5422, 4);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.4781, 4);
    expect(contrastRatio('#595959', '#FFFFFF')).toBeCloseTo(7.0047, 4);
  });

  it('is symmetric when the colours are swapped', () => {
    expect(contrastRatio('#777777', '#FFFFFF')).toBe(contrastRatio('#FFFFFF', '#777777'));
    expect(contrastRatio('#4F46E5', '#F8FAFC')).toBe(contrastRatio('#F8FAFC', '#4F46E5'));
    expect(contrastRatio('#abc', '#123')).toBe(contrastRatio('#AABBCC', '#112233'));
  });

  it('stays inside the 1–21 range and accepts shorthand', () => {
    const whiteBlack = contrastRatio('#fff', '#000');
    expect(whiteBlack).toBe(21);
    expect(contrastRatio('#fff', '#fff')).toBe(1);
    const mid = contrastRatio('#808080', '#FFFFFF');
    expect(mid).not.toBeNull();
    expect(mid ?? 0).toBeGreaterThan(1);
    expect(mid ?? 99).toBeLessThan(21);
  });

  it('returns null when either colour is invalid', () => {
    expect(contrastRatio('nope', '#FFFFFF')).toBeNull();
    expect(contrastRatio('#FFFFFF', 'nope')).toBeNull();
    expect(contrastRatio('', '')).toBeNull();
  });
});

describe('evaluateContrast', () => {
  it('reports ratio, luminances and all five criteria for the default demo pair', () => {
    expect(DEFAULT_TEXT_HEX).toBe('#777777');
    expect(DEFAULT_BG_HEX).toBe('#FFFFFF');

    const result = evaluateContrast(DEFAULT_TEXT_HEX, DEFAULT_BG_HEX);
    expect(result).not.toBeNull();
    if (!result) return;
    expect(result.textHex).toBe('#777777');
    expect(result.bgHex).toBe('#FFFFFF');
    expect(result.ratio).toBe(4.48);
    expect(result.rawRatio).toBeCloseTo(4.4781, 4);
    expect(result.textLuminance).toBeCloseTo(0.18447, 4);
    expect(result.bgLuminance).toBe(1);
    expect(result.checks).toEqual({
      normalAA: false,
      normalAAA: false,
      largeAA: true,
      largeAAA: false,
      uiAA: true,
    });
    expect(result.criteria).toHaveLength(5);
    expect(result.criteria.map((criterion) => criterion.id)).toEqual([
      'normalAA',
      'normalAAA',
      'largeAA',
      'largeAAA',
      'uiAA',
    ]);
    expect(result.criteria.map((criterion) => criterion.passes)).toEqual([false, false, true, false, true]);
  });

  it('normalises shorthand and lowercase hex in its result', () => {
    const result = evaluateContrast('fff', '000');
    expect(result?.textHex).toBe('#FFFFFF');
    expect(result?.bgHex).toBe('#000000');
    expect(result?.ratio).toBe(21);
    expect(result?.checks).toEqual({
      normalAA: true,
      normalAAA: true,
      largeAA: true,
      largeAAA: true,
      uiAA: true,
    });
  });

  it('handles the AA normal boundary #767676 vs #777777 on white', () => {
    const passing = evaluateContrast('#767676', '#FFFFFF');
    const failing = evaluateContrast('#777777', '#FFFFFF');
    expect(passing?.ratio).toBe(4.54);
    expect(passing?.checks.normalAA).toBe(true);
    expect(passing?.checks.normalAAA).toBe(false);
    expect(failing?.ratio).toBe(4.48);
    expect(failing?.checks.normalAA).toBe(false);
  });

  it('handles the AAA normal boundary #595959 vs #5A5A5A on white', () => {
    expect(CONTRAST_MINIMUMS.normalAAA).toBe(7);
    expect(evaluateContrast('#595959', '#FFFFFF')?.checks.normalAAA).toBe(true);
    expect(evaluateContrast('#5A5A5A', '#FFFFFF')?.checks.normalAAA).toBe(false);
    expect(evaluateContrast('#5A5A5A', '#FFFFFF')?.checks.largeAAA).toBe(true);
  });

  it('handles the large-text AA and UI boundary #949494 vs #959595 on white', () => {
    const passing = evaluateContrast('#949494', '#FFFFFF');
    const failing = evaluateContrast('#959595', '#FFFFFF');
    expect(passing?.ratio).toBe(3.03);
    expect(passing?.checks.largeAA).toBe(true);
    expect(passing?.checks.uiAA).toBe(true);
    expect(passing?.checks.largeAAA).toBe(false);
    // 2.9953 rounds to "3.00" for display but remains below the 3:1 threshold.
    expect(failing?.ratio).toBe(3);
    expect(failing?.rawRatio ?? 0).toBeLessThan(3);
    expect(failing?.checks.largeAA).toBe(false);
    expect(failing?.checks.uiAA).toBe(false);
    expect(failing?.checks.normalAA).toBe(false);
  });

  it('handles the large-text AAA boundary with the same 4.5 threshold', () => {
    expect(CONTRAST_MINIMUMS.largeAAA).toBe(4.5);
    expect(evaluateContrast('#767676', '#FFFFFF')?.checks.largeAAA).toBe(true);
    expect(evaluateContrast('#777777', '#FFFFFF')?.checks.largeAAA).toBe(false);
  });

  it('fails every criterion for identical colours and passes every criterion for black on white', () => {
    const same = evaluateContrast('#808080', '#808080');
    expect(same?.ratio).toBe(1);
    expect(Object.values(same?.checks ?? {})).toEqual([false, false, false, false, false]);

    const max = evaluateContrast('#000000', '#FFFFFF');
    expect(Object.values(max?.checks ?? {})).toEqual([true, true, true, true, true]);
  });

  it('is symmetric when text and background are swapped for the ratio', () => {
    const a = evaluateContrast('#777777', '#FFFFFF');
    const b = evaluateContrast('#FFFFFF', '#777777');
    expect(a?.ratio).toBe(b?.ratio);
    expect(a?.rawRatio).toBeCloseTo(b?.rawRatio ?? 0, 12);
    expect(a?.textLuminance).toBeCloseTo(b?.bgLuminance ?? 0, 12);
  });

  it('returns null when either input is invalid', () => {
    expect(evaluateContrast('not-a-colour', '#FFFFFF')).toBeNull();
    expect(evaluateContrast('#777777', '#12345')).toBeNull();
    expect(evaluateContrast('', '')).toBeNull();
  });

  it('exposes criteria metadata matching the minimum thresholds', () => {
    expect(CONTRAST_CRITERIA.map((criterion) => criterion.id)).toEqual([
      'normalAA',
      'normalAAA',
      'largeAA',
      'largeAAA',
      'uiAA',
    ]);
    expect(CONTRAST_CRITERIA.map((criterion) => criterion.threshold)).toEqual([4.5, 7, 3, 4.5, 3]);
    expect(CONTRAST_MINIMUMS).toEqual({ normalAA: 4.5, normalAAA: 7, largeAA: 3, largeAAA: 4.5, uiAA: 3 });
    for (const criterion of CONTRAST_CRITERIA) {
      expect(criterion.label.length).toBeGreaterThan(0);
      expect(criterion.shortLabel.length).toBeGreaterThan(0);
      expect(criterion.description.length).toBeGreaterThan(20);
    }
  });
});

describe('suggestTextColor', () => {
  it('uses 4.5 as the default suggestion target', () => {
    expect(SUGGESTION_TARGET).toBe(4.5);
  });

  it('finds the nearest darker pass for the default pair and no lighter candidate', () => {
    const suggestions = suggestTextColor(DEFAULT_BG_HEX, DEFAULT_TEXT_HEX);
    expect(suggestions).not.toBeNull();
    if (!suggestions) return;
    expect(suggestions.target).toBe(4.5);
    expect(suggestions.preferredPasses).toBe(false);
    expect(suggestions.preferred).toBeNull();
    expect(suggestions.lighter).toBeNull();
    expect(suggestions.darker).not.toBeNull();
    if (!suggestions.darker) return;
    expect(suggestions.darker.hex).toBe('#767676');
    expect(suggestions.darker.ratio).toBe(4.54);
    expect(suggestions.darker.rawRatio).toBeGreaterThanOrEqual(4.5);
    expect(suggestions.darker.direction).toBe('darker');
    // The nearest passing darker shade is much closer than plain black.
    const preferred = hexToRgb(DEFAULT_TEXT_HEX);
    const found = hexToRgb(suggestions.darker.hex);
    const black = hexToRgb('#000000');
    const white = hexToRgb('#FFFFFF');
    if (!preferred || !found || !black || !white) return;
    expect(rgbDistanceSquared(found, preferred)).toBeLessThan(rgbDistanceSquared(black, preferred));
    expect(suggestions.darker.hex).not.toBe('#000000');
    expect(suggestions.darker.hex).not.toBe('#FFFFFF');
  });

  it('returns both lighter and darker candidates when each direction can reach 4.5:1', () => {
    const suggestions = suggestTextColor('#767676', '#808080', 4.5);
    expect(suggestions).not.toBeNull();
    if (!suggestions) return;
    expect(suggestions.preferredPasses).toBe(false);
    expect(suggestions.lighter).not.toBeNull();
    expect(suggestions.darker).not.toBeNull();
    if (!suggestions.lighter || !suggestions.darker) return;

    expect(suggestions.lighter.direction).toBe('lighter');
    expect(suggestions.darker.direction).toBe('darker');
    expect(suggestions.lighter.rawRatio).toBeGreaterThanOrEqual(4.5);
    expect(suggestions.darker.rawRatio).toBeGreaterThanOrEqual(4.5);
    expect(suggestions.lighter.hex).not.toBe('#FFFFFF');
    expect(suggestions.darker.hex).not.toBe('#000000');
    expect(suggestions.lighter.step).toBeLessThan(255);
    expect(suggestions.darker.step).toBeLessThan(255);

    const preferred = hexToRgb('#808080');
    const lighter = hexToRgb(suggestions.lighter.hex);
    const darker = hexToRgb(suggestions.darker.hex);
    const white = hexToRgb('#FFFFFF');
    const black = hexToRgb('#000000');
    if (!preferred || !lighter || !darker || !white || !black) return;
    expect(rgbDistanceSquared(lighter, preferred)).toBeLessThan(rgbDistanceSquared(white, preferred));
    expect(rgbDistanceSquared(darker, preferred)).toBeLessThan(rgbDistanceSquared(black, preferred));

    // Applying the suggestion really does satisfy the target under evaluateContrast.
    expect(evaluateContrast(suggestions.lighter.hex, '#767676')?.checks.normalAA).toBe(true);
    expect(evaluateContrast(suggestions.darker.hex, '#767676')?.checks.normalAA).toBe(true);
  });

  it('finds a lighter candidate on a dark background and no darker candidate', () => {
    const suggestions = suggestTextColor('#000000', '#555555', 4.5);
    expect(suggestions?.preferredPasses).toBe(false);
    expect(suggestions?.lighter).not.toBeNull();
    expect(suggestions?.darker).toBeNull();
    if (suggestions?.lighter) {
      expect(suggestions.lighter.rawRatio).toBeGreaterThanOrEqual(4.5);
      expect(evaluateContrast(suggestions.lighter.hex, '#000000')?.checks.normalAA).toBe(true);
      expect(suggestions.lighter.hex).not.toBe('#FFFFFF');
    }
  });

  it('returns the preferred colour unchanged when it already meets the target', () => {
    const suggestions = suggestTextColor('#FFFFFF', '#000000', 4.5);
    expect(suggestions).not.toBeNull();
    if (!suggestions) return;
    expect(suggestions.preferredPasses).toBe(true);
    expect(suggestions.preferred).toMatchObject({
      hex: '#000000',
      ratio: 21,
      direction: 'preferred',
      step: 0,
    });
    expect(suggestions.preferred?.rawRatio).toBe(21);
    expect(suggestions.lighter).toBeNull();
    expect(suggestions.darker).toBeNull();

    const shorthand = suggestTextColor('fff', '000');
    expect(shorthand?.preferred?.hex).toBe('#000000');
    expect(shorthand?.preferredPasses).toBe(true);
  });

  it('treats the target as a raw-ratio threshold, not a rounded display value', () => {
    // #777777 on white has raw ratio ~4.478; it passes a 4.47 target but not 4.48.
    expect(suggestTextColor('#FFFFFF', '#777777', 4.47)?.preferredPasses).toBe(true);
    const stricter = suggestTextColor('#FFFFFF', '#777777', 4.48);
    expect(stricter?.preferredPasses).toBe(false);
    expect(stricter?.preferred).toBeNull();
  });

  it('honours a higher target such as AAA 7:1', () => {
    const suggestions = suggestTextColor('#FFFFFF', '#777777', 7);
    expect(suggestions?.preferredPasses).toBe(false);
    expect(suggestions?.lighter).toBeNull();
    expect(suggestions?.darker).not.toBeNull();
    if (suggestions?.darker) {
      expect(suggestions.darker.rawRatio).toBeGreaterThanOrEqual(7);
      expect(evaluateContrast(suggestions.darker.hex, '#FFFFFF')?.checks.normalAAA).toBe(true);
      const preferred = hexToRgb('#777777');
      const found = hexToRgb(suggestions.darker.hex);
      const black = hexToRgb('#000000');
      if (!preferred || !found || !black) return;
      expect(rgbDistanceSquared(found, preferred)).toBeLessThan(rgbDistanceSquared(black, preferred));
      expect(suggestions.darker.hex).not.toBe('#000000');
    }
  });

  it('returns null candidates when even pure white and black cannot reach the target', () => {
    const suggestions = suggestTextColor('#FFFFFF', '#777777', 22);
    expect(suggestions).not.toBeNull();
    expect(suggestions?.preferredPasses).toBe(false);
    expect(suggestions?.preferred).toBeNull();
    expect(suggestions?.lighter).toBeNull();
    expect(suggestions?.darker).toBeNull();
  });

  it('returns null for invalid inputs or a non-finite target', () => {
    expect(suggestTextColor('nope', '#777777')).toBeNull();
    expect(suggestTextColor('#FFFFFF', '#12345')).toBeNull();
    expect(suggestTextColor('', '#777777')).toBeNull();
    expect(suggestTextColor('#FFFFFF', '')).toBeNull();
    expect(suggestTextColor('#FFFFFF', '#777777', Number.NaN)).toBeNull();
    expect(suggestTextColor('#FFFFFF', '#777777', Number.POSITIVE_INFINITY)).toBeNull();
  });
});

describe('formatRatio and summarizeContrast', () => {
  it('formats ratios with two decimals for the result panel', () => {
    expect(formatRatio(4.48)).toBe('4.48 : 1');
    expect(formatRatio(21)).toBe('21.00 : 1');
    expect(formatRatio(1)).toBe('1.00 : 1');
    expect(formatRatio(3)).toBe('3.00 : 1');
  });

  it('builds the clipboard summary for the default pair using the real thresholds', () => {
    const result = evaluateContrast('#777777', '#FFFFFF');
    expect(result).not.toBeNull();
    if (!result) return;
    expect(summarizeContrast(result)).toBe(
      'Text #777777 on #FFFFFF — contrast 4.48:1 — AA normal: fail, AA large: pass, AAA normal: fail, AAA large: fail, UI: pass',
    );
  });

  it('builds a passing summary for black on white and normalises shorthand', () => {
    const result = evaluateContrast('000', 'fff');
    expect(result).not.toBeNull();
    if (!result) return;
    expect(summarizeContrast(result)).toBe(
      'Text #000000 on #FFFFFF — contrast 21.00:1 — AA normal: pass, AA large: pass, AAA normal: pass, AAA large: pass, UI: pass',
    );
  });
});
