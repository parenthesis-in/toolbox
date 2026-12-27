import { describe, expect, it } from 'vitest';
import {
  A4_PORTRAIT,
  DEFAULT_MARGIN_PT,
  MAX_IMAGES,
  MAX_MARGIN_PT,
  MIN_MARGIN_PT,
  isDuplicateImage,
  moveItem,
  normalizeImageMime,
  planImagePage,
  pointsToMillimetres,
  suggestedPdfName,
} from './images-to-pdf';

describe('constants', () => {
  it('expose standard A4 dimensions in points', () => {
    expect(A4_PORTRAIT).toEqual({ width: 595.28, height: 841.89 });
    expect(MAX_IMAGES).toBe(50);
    expect(MIN_MARGIN_PT).toBeLessThan(DEFAULT_MARGIN_PT);
    expect(DEFAULT_MARGIN_PT).toBeLessThan(MAX_MARGIN_PT);
  });
});

describe('planImagePage — fit mode', () => {
  it('makes the page exactly the image box', () => {
    expect(planImagePage({ imageWidth: 1200, imageHeight: 800, mode: 'fit', margin: 36 })).toEqual({
      pageWidth: 1200,
      pageHeight: 800,
      drawX: 0,
      drawY: 0,
      drawWidth: 1200,
      drawHeight: 800,
    });
  });

  it('ignores the margin in fit mode', () => {
    const a = planImagePage({ imageWidth: 640, imageHeight: 480, mode: 'fit', margin: 0 });
    const b = planImagePage({ imageWidth: 640, imageHeight: 480, mode: 'fit', margin: 200 });
    expect(a).toEqual(b);
  });
});

describe('planImagePage — a4 mode', () => {
  it('uses portrait A4 for tall images and landscape A4 for wide ones', () => {
    const tall = planImagePage({ imageWidth: 800, imageHeight: 1200, mode: 'a4', margin: 36 });
    expect(tall.pageWidth).toBe(A4_PORTRAIT.width);
    expect(tall.pageHeight).toBe(A4_PORTRAIT.height);

    const wide = planImagePage({ imageWidth: 1200, imageHeight: 800, mode: 'a4', margin: 36 });
    expect(wide.pageWidth).toBe(A4_PORTRAIT.height);
    expect(wide.pageHeight).toBe(A4_PORTRAIT.width);
  });

  it('treats square images as portrait', () => {
    const square = planImagePage({ imageWidth: 500, imageHeight: 500, mode: 'a4', margin: 0 });
    expect(square.pageWidth).toBe(A4_PORTRAIT.width);
    expect(square.pageHeight).toBe(A4_PORTRAIT.height);
  });

  it('fits a wide image inside the inner box and centres it vertically', () => {
    const plan = planImagePage({ imageWidth: 2000, imageHeight: 1000, mode: 'a4', margin: 36 });
    // Landscape A4: inner box is (841.89 - 72) × (595.28 - 72) = 769.89 × 523.28.
    expect(plan.drawWidth).toBeCloseTo(769.89, 3);
    expect(plan.drawHeight).toBeCloseTo(384.945, 3);
    expect(plan.drawX).toBeCloseTo(36, 3);
    expect(plan.drawY).toBeCloseTo((595.28 - 384.945) / 2, 3);
    // Aspect ratio preserved
    expect(plan.drawWidth / plan.drawHeight).toBeCloseTo(2, 4);
    // Inside the margins
    expect(plan.drawX).toBeGreaterThanOrEqual(36 - 0.001);
    expect(plan.drawX + plan.drawWidth).toBeLessThanOrEqual(841.89 - 36 + 0.001);
    expect(plan.drawY).toBeGreaterThanOrEqual(36 - 0.001);
    expect(plan.drawY + plan.drawHeight).toBeLessThanOrEqual(595.28 - 36 + 0.001);
  });

  it('fits a tall image inside a portrait page and centres it horizontally', () => {
    const plan = planImagePage({ imageWidth: 1000, imageHeight: 2000, mode: 'a4', margin: 36 });
    // Portrait inner box: 523.28 × 769.89; height is the limiting dimension.
    expect(plan.drawHeight).toBeCloseTo(769.89, 3);
    expect(plan.drawWidth).toBeCloseTo(384.945, 3);
    expect(plan.drawY).toBeCloseTo(36, 3);
    expect(plan.drawX).toBeCloseTo((595.28 - 384.945) / 2, 3);
  });

  it('with zero margin centres the image on the full page with no distortion', () => {
    const plan = planImagePage({ imageWidth: 400, imageHeight: 400, mode: 'a4', margin: 0 });
    expect(plan.drawWidth).toBe(A4_PORTRAIT.width);
    expect(plan.drawHeight).toBe(A4_PORTRAIT.width);
    expect(plan.drawX).toBe(0);
    expect(plan.drawY).toBeCloseTo((A4_PORTRAIT.height - A4_PORTRAIT.width) / 2, 3);
  });

  it('handles a small image by scaling it up to the inner box', () => {
    const plan = planImagePage({ imageWidth: 100, imageHeight: 50, mode: 'a4', margin: 36 });
    expect(plan.drawWidth).toBeCloseTo(769.89, 3);
    expect(plan.drawHeight).toBeCloseTo(384.945, 3);
  });

  it('clamps negative, oversized and non-finite margins to a usable printable area', () => {
    const zero = planImagePage({ imageWidth: 1000, imageHeight: 1000, mode: 'a4', margin: 0 });
    const negative = planImagePage({ imageWidth: 1000, imageHeight: 1000, mode: 'a4', margin: -50 });
    expect(negative).toEqual(zero);

    const huge = planImagePage({ imageWidth: 1000, imageHeight: 1000, mode: 'a4', margin: 100000 });
    expect(huge.drawWidth).toBeGreaterThan(0);
    expect(huge.drawHeight).toBeGreaterThan(0);
    expect(huge.drawX).toBeGreaterThanOrEqual(0);
    expect(huge.drawY).toBeGreaterThanOrEqual(0);

    const nan = planImagePage({ imageWidth: 1000, imageHeight: 1000, mode: 'a4', margin: Number.NaN });
    expect(nan).toEqual(zero);
  });

  it('throws for non-positive or non-finite image dimensions', () => {
    for (const [imageWidth, imageHeight] of [
      [0, 100],
      [100, 0],
      [-10, 100],
      [Number.NaN, 100],
      [Number.POSITIVE_INFINITY, 100],
    ]) {
      expect(() => planImagePage({ imageWidth, imageHeight, mode: 'a4', margin: 36 })).toThrow(RangeError);
      expect(() => planImagePage({ imageWidth, imageHeight, mode: 'fit', margin: 36 })).toThrow(RangeError);
    }
  });
});

describe('pointsToMillimetres', () => {
  it('converts points to millimetres to one decimal place', () => {
    expect(pointsToMillimetres(72)).toBe(25.4);
    expect(pointsToMillimetres(36)).toBe(12.7);
    expect(pointsToMillimetres(0)).toBe(0);
    expect(pointsToMillimetres(Number.NaN)).toBe(0);
  });
});

describe('suggestedPdfName', () => {
  it('always suggests images.pdf', () => {
    expect(suggestedPdfName(1)).toBe('images.pdf');
    expect(suggestedPdfName(3)).toBe('images.pdf');
    expect(suggestedPdfName(0)).toBe('images.pdf');
  });
});

describe('moveItem', () => {
  it('moves an item up or down without mutating the input', () => {
    const items = ['a', 'b', 'c', 'd'];
    expect(moveItem(items, 2, 1)).toEqual(['a', 'c', 'b', 'd']);
    expect(moveItem(items, 1, 2)).toEqual(['a', 'c', 'b', 'd']);
    expect(moveItem(items, 0, 3)).toEqual(['b', 'c', 'd', 'a']);
    expect(moveItem(items, 3, 0)).toEqual(['d', 'a', 'b', 'c']);
    expect(items).toEqual(['a', 'b', 'c', 'd']);
  });

  it('returns a copy with the same order for no-op or invalid indices', () => {
    const items = ['a', 'b', 'c'];
    const same = moveItem(items, 1, 1);
    expect(same).toEqual(items);
    expect(same).not.toBe(items);
    expect(moveItem(items, -1, 1)).toEqual(items);
    expect(moveItem(items, 0, 3)).toEqual(items);
    expect(moveItem(items, 5, 0)).toEqual(items);
    expect(moveItem(items, 0.5, 1)).toEqual(items);
    expect(moveItem(items, Number.NaN, 1)).toEqual(items);
  });

  it('handles empty and single-item lists', () => {
    expect(moveItem([], 0, 0)).toEqual([]);
    expect(moveItem(['only'], 0, 0)).toEqual(['only']);
  });
});

describe('normalizeImageMime', () => {
  it('accepts JPG, PNG and WebP MIME types, including the legacy image/jpg alias', () => {
    expect(normalizeImageMime('image/jpeg')).toBe('image/jpeg');
    expect(normalizeImageMime('image/jpg')).toBe('image/jpeg');
    expect(normalizeImageMime('IMAGE/PNG')).toBe('image/png');
    expect(normalizeImageMime(' image/webp ')).toBe('image/webp');
  });

  it('falls back to the file extension when the browser gives no usable type', () => {
    expect(normalizeImageMime('', 'photo.JPG')).toBe('image/jpeg');
    expect(normalizeImageMime('application/octet-stream', 'scan.jpeg')).toBe('image/jpeg');
    expect(normalizeImageMime('', 'shot.png')).toBe('image/png');
    expect(normalizeImageMime('', 'sticker.webp')).toBe('image/webp');
  });

  it('rejects unsupported types and unknown extensions', () => {
    expect(normalizeImageMime('image/gif', 'anim.gif')).toBeNull();
    expect(normalizeImageMime('image/svg+xml', 'logo.svg')).toBeNull();
    expect(normalizeImageMime('application/pdf', 'doc.pdf')).toBeNull();
    expect(normalizeImageMime('', '')).toBeNull();
    expect(normalizeImageMime('', 'noextension')).toBeNull();
  });
});

describe('isDuplicateImage', () => {
  const existing = [
    { name: 'beach.jpg', size: 1200 },
    { name: 'beach.jpg', size: 999 },
  ];

  it('flags the same name and size as a duplicate', () => {
    expect(isDuplicateImage(existing, { name: 'beach.jpg', size: 1200 })).toBe(true);
  });

  it('allows the same name with a different size or a different name with the same size', () => {
    expect(isDuplicateImage(existing, { name: 'beach.jpg', size: 1201 })).toBe(false);
    expect(isDuplicateImage(existing, { name: 'Beach.jpg', size: 1200 })).toBe(false);
    expect(isDuplicateImage([], { name: 'beach.jpg', size: 1200 })).toBe(false);
  });
});
