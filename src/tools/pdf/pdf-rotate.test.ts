import { describe, expect, it } from 'vitest';
import {
  ROTATION_OPTIONS,
  applyRotation,
  normaliseDegrees,
  parsePageList,
  rotationLabel,
} from './pdf-rotate';

describe('normaliseDegrees', () => {
  it('keeps the four quarter turns unchanged', () => {
    expect(normaliseDegrees(0)).toBe(0);
    expect(normaliseDegrees(90)).toBe(90);
    expect(normaliseDegrees(180)).toBe(180);
    expect(normaliseDegrees(270)).toBe(270);
  });

  it('wraps positive angles beyond a full turn', () => {
    expect(normaliseDegrees(360)).toBe(0);
    expect(normaliseDegrees(450)).toBe(90);
    expect(normaliseDegrees(540)).toBe(180);
    expect(normaliseDegrees(630)).toBe(270);
    expect(normaliseDegrees(720)).toBe(0);
    expect(normaliseDegrees(1080)).toBe(0);
  });

  it('wraps negative angles into 0–270', () => {
    expect(normaliseDegrees(-90)).toBe(270);
    expect(normaliseDegrees(-180)).toBe(180);
    expect(normaliseDegrees(-270)).toBe(90);
    expect(normaliseDegrees(-360)).toBe(0);
    expect(normaliseDegrees(-450)).toBe(270);
  });

  it('snaps non-multiples of 90 to the nearest quarter turn', () => {
    expect(normaliseDegrees(44)).toBe(0);
    expect(normaliseDegrees(46)).toBe(90);
    expect(normaliseDegrees(89)).toBe(90);
    expect(normaliseDegrees(91)).toBe(90);
    expect(normaliseDegrees(359)).toBe(0);
    expect(normaliseDegrees(360 + 45)).toBe(90);
    expect(normaliseDegrees(-46)).toBe(270);
  });

  it('returns 0 for non-finite values', () => {
    expect(normaliseDegrees(Number.NaN)).toBe(0);
    expect(normaliseDegrees(Number.POSITIVE_INFINITY)).toBe(0);
    expect(normaliseDegrees(Number.NEGATIVE_INFINITY)).toBe(0);
  });
});

describe('applyRotation', () => {
  it('adds the delta to the current rotation and wraps at 360', () => {
    expect(applyRotation(0, 90)).toBe(90);
    expect(applyRotation(0, 180)).toBe(180);
    expect(applyRotation(0, 270)).toBe(270);
    expect(applyRotation(90, 90)).toBe(180);
    expect(applyRotation(180, 90)).toBe(270);
    expect(applyRotation(270, 90)).toBe(0);
    expect(applyRotation(90, 270)).toBe(0);
    expect(applyRotation(270, 270)).toBe(180);
    expect(applyRotation(180, 180)).toBe(0);
    expect(applyRotation(270, 180)).toBe(90);
    expect(applyRotation(180, 270)).toBe(90);
  });

  it('normalises unusual inputs before adding', () => {
    expect(applyRotation(360, 90)).toBe(90);
    expect(applyRotation(-90, 90)).toBe(0);
    expect(applyRotation(-90, 180)).toBe(90);
    expect(applyRotation(450, 270)).toBe(0);
    expect(applyRotation(90, 450)).toBe(180);
    expect(applyRotation(Number.NaN, 90)).toBe(90);
    expect(applyRotation(90, Number.NaN)).toBe(90);
  });

  it('is associative for repeated 90° rotations', () => {
    let angle = 0;
    for (let i = 0; i < 4; i += 1) angle = applyRotation(angle, 90);
    expect(angle).toBe(0);
    expect(applyRotation(applyRotation(applyRotation(0, 90), 90), 90)).toBe(270);
  });
});

describe('rotationLabel', () => {
  it('describes each quarter turn', () => {
    expect(rotationLabel(90)).toBe('90° clockwise');
    expect(rotationLabel(180)).toBe('180°');
    expect(rotationLabel(270)).toBe('90° counter-clockwise');
    expect(rotationLabel(0)).toBe('No rotation');
  });

  it('normalises the angle before labelling', () => {
    expect(rotationLabel(360)).toBe('No rotation');
    expect(rotationLabel(450)).toBe('90° clockwise');
    expect(rotationLabel(-90)).toBe('90° counter-clockwise');
    expect(rotationLabel(-180)).toBe('180°');
    expect(rotationLabel(Number.NaN)).toBe('No rotation');
  });
});

describe('ROTATION_OPTIONS', () => {
  it('offers clockwise 90, 180 and counter-clockwise 90', () => {
    expect(ROTATION_OPTIONS.map((option) => option.value)).toEqual([90, 180, 270]);
    expect(ROTATION_OPTIONS.map((option) => option.label)).toEqual([
      '90° clockwise',
      '180°',
      '90° counter-clockwise',
    ]);
  });
});

describe('parsePageList', () => {
  it('parses a comma-separated list with ranges', () => {
    expect(parsePageList('1, 3-5', 10)).toEqual({ pages: [1, 3, 4, 5] });
    expect(parsePageList('7', 10)).toEqual({ pages: [7] });
    expect(parsePageList('2-4', 10)).toEqual({ pages: [2, 3, 4] });
  });

  it('dedupes, merges overlaps and sorts ascending', () => {
    expect(parsePageList('5, 1, 3-5, 2, 1-2', 10)).toEqual({ pages: [1, 2, 3, 4, 5] });
    expect(parsePageList('4-6, 5', 8)).toEqual({ pages: [4, 5, 6] });
    expect(parsePageList('3, 3, 3', 5)).toEqual({ pages: [3] });
  });

  it('supports open-ended ranges, typographic dashes, semicolons and spaces', () => {
    expect(parsePageList('4-', 6)).toEqual({ pages: [4, 5, 6] });
    expect(parsePageList('5-', 5)).toEqual({ pages: [5] });
    expect(parsePageList('1 - 2; 4 – 5', 6)).toEqual({ pages: [1, 2, 4, 5] });
    expect(parsePageList('1 3 5', 6)).toEqual({ pages: [1, 3, 5] });
    expect(parsePageList(' 2 , 4 , ', 5)).toEqual({ pages: [2, 4] });
  });

  it('accepts every page when the whole document is listed', () => {
    expect(parsePageList('1-4', 4)).toEqual({ pages: [1, 2, 3, 4] });
    expect(parsePageList('1-', 3)).toEqual({ pages: [1, 2, 3] });
  });

  it('rejects empty input and separator-only input', () => {
    for (const raw of ['', '   ', ',', ' , ; ', ' - ']) {
      const result = parsePageList(raw, 5);
      expect('error' in result).toBe(true);
    }
  });

  it('rejects malformed tokens', () => {
    for (const raw of ['abc', '1-2-3', '1..3', '1.5', 'page 2', '1, two', '1--2', '+3', '-']) {
      const result = parsePageList(raw, 10);
      expect('error' in result && result.error.length > 0).toBe(true);
    }
  });

  it('rejects zero, negative, reversed and out-of-range pages', () => {
    for (const raw of ['0', '1, 0', '0-2']) {
      const result = parsePageList(raw, 5);
      expect('error' in result && /start at 1/.test(result.error)).toBe(true);
    }
    const negative = parsePageList('-2', 5);
    expect('error' in negative && /negative/.test(negative.error)).toBe(true);

    const reversed = parsePageList('5-2', 10);
    expect('error' in reversed && /ends before it starts/.test(reversed.error)).toBe(true);

    for (const raw of ['6', '1-6', '6-', '6-8', '2, 9']) {
      const result = parsePageList(raw, 5);
      expect('error' in result && result.error).toContain('5 pages');
    }
    const single = parsePageList('2', 1);
    expect('error' in single && /1 page total/.test(single.error)).toBe(true);
  });

  it('rejects unsafe integers and documents without pages', () => {
    expect('error' in parsePageList('99999999999999999999', 5)).toBe(true);
    for (const count of [0, -1, 2.5, Number.NaN]) {
      const result = parsePageList('1', count);
      expect('error' in result && /no pages/.test(result.error)).toBe(true);
    }
  });
});
