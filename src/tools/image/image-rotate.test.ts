import { describe, expect, it } from 'vitest';
import {
  MAX_ROTATE_ANGLE,
  MIN_ROTATE_ANGLE,
  QUICK_ROTATIONS,
  ROTATE_FORMATS,
  normalizeAngle,
  rotateDimensions,
  rotateFormatFromMime,
  rotateFormatMeta,
  rotatedOutputName,
  totalRotation,
} from './image-rotate';

describe('rotation constants and formats', () => {
  it('exposes the quick-turn deltas and the 0–360° slider range', () => {
    expect([...QUICK_ROTATIONS]).toEqual([-90, 90, 180]);
    expect(MIN_ROTATE_ANGLE).toBe(0);
    expect(MAX_ROTATE_ANGLE).toBe(360);
  });

  it('lists PNG, JPEG and WebP output formats', () => {
    expect(ROTATE_FORMATS.map((item) => item.label)).toEqual(['PNG', 'JPEG', 'WebP']);
    expect(ROTATE_FORMATS.map((item) => item.mime)).toEqual(['image/png', 'image/jpeg', 'image/webp']);
    expect(ROTATE_FORMATS.map((item) => item.extension)).toEqual(['png', 'jpg', 'webp']);
    expect(ROTATE_FORMATS.map((item) => item.lossy)).toEqual([false, true, true]);
  });

  it('maps source MIME types to output formats', () => {
    expect(rotateFormatFromMime('image/png')).toBe('png');
    expect(rotateFormatFromMime('image/jpeg')).toBe('jpeg');
    expect(rotateFormatFromMime('image/jpg')).toBe('jpeg');
    expect(rotateFormatFromMime('IMAGE/WEBP')).toBe('webp');
    expect(rotateFormatFromMime('image/svg+xml')).toBeNull();
    expect(rotateFormatFromMime('')).toBeNull();
  });

  it('returns metadata for a format', () => {
    expect(rotateFormatMeta('jpeg')).toMatchObject({ label: 'JPEG', mime: 'image/jpeg', lossy: true });
    expect(rotateFormatMeta('png').lossy).toBe(false);
    expect(rotateFormatMeta('webp').extension).toBe('webp');
  });
});

describe('normalizeAngle', () => {
  it('keeps angles that are already in range', () => {
    expect(normalizeAngle(0)).toBe(0);
    expect(normalizeAngle(45)).toBe(45);
    expect(normalizeAngle(180)).toBe(180);
    expect(normalizeAngle(359)).toBe(359);
  });

  it('wraps full turns to 0', () => {
    expect(normalizeAngle(360)).toBe(0);
    expect(normalizeAngle(720)).toBe(0);
    expect(normalizeAngle(-360)).toBe(0);
    expect(normalizeAngle(-720)).toBe(0);
  });

  it('wraps negative angles into [0, 360)', () => {
    expect(normalizeAngle(-90)).toBe(270);
    expect(normalizeAngle(-180)).toBe(180);
    expect(normalizeAngle(-270)).toBe(90);
    expect(normalizeAngle(-450)).toBe(270);
    expect(normalizeAngle(-0.5)).toBe(359.5);
    expect(normalizeAngle(-30)).toBe(330);
  });

  it('reduces angles above 360', () => {
    expect(normalizeAngle(450)).toBe(90);
    expect(normalizeAngle(540)).toBe(180);
    expect(normalizeAngle(810)).toBe(90);
    expect(normalizeAngle(360.5)).toBe(0.5);
    expect(normalizeAngle(1081)).toBe(1);
  });

  it('rounds values that would otherwise land on 360 back to 0', () => {
    expect(normalizeAngle(359.9999)).toBe(0);
    expect(normalizeAngle(-0.0001)).toBe(0);
  });

  it('returns 0 for non-finite input', () => {
    expect(normalizeAngle(Number.NaN)).toBe(0);
    expect(normalizeAngle(Number.POSITIVE_INFINITY)).toBe(0);
    expect(normalizeAngle(Number.NEGATIVE_INFINITY)).toBe(0);
  });
});

describe('totalRotation', () => {
  it('adds quick-turn deltas and wraps the result', () => {
    expect(totalRotation(0, -90)).toBe(270);
    expect(totalRotation(0, 90)).toBe(90);
    expect(totalRotation(0, 180)).toBe(180);
    expect(totalRotation(90, 90)).toBe(180);
    expect(totalRotation(270, 90)).toBe(0);
    expect(totalRotation(270, -90)).toBe(180);
    expect(totalRotation(350, 20)).toBe(10);
    expect(totalRotation(10, -20)).toBe(350);
    expect(totalRotation(45, 180)).toBe(225);
    expect(totalRotation(180, 180)).toBe(0);
  });

  it('supports repeated turns without drifting', () => {
    let angle = 0;
    for (let i = 0; i < 4; i += 1) angle = totalRotation(angle, 90);
    expect(angle).toBe(0);
    for (let i = 0; i < 4; i += 1) angle = totalRotation(angle, -90);
    expect(angle).toBe(0);
  });

  it('ignores a non-finite delta and wraps current angles first', () => {
    expect(totalRotation(45, Number.NaN)).toBe(45);
    expect(totalRotation(Number.NaN, 90)).toBe(90);
    expect(totalRotation(405, 10)).toBe(55);
    expect(totalRotation(-10, 0)).toBe(350);
  });
});

describe('rotateDimensions', () => {
  it('keeps the original size at 0°, 180° and 360°', () => {
    expect(rotateDimensions(4000, 3000, 0)).toEqual({ width: 4000, height: 3000 });
    expect(rotateDimensions(4000, 3000, 180)).toEqual({ width: 4000, height: 3000 });
    expect(rotateDimensions(4000, 3000, 360)).toEqual({ width: 4000, height: 3000 });
  });

  it('swaps width and height at 90° and 270°', () => {
    expect(rotateDimensions(4000, 3000, 90)).toEqual({ width: 3000, height: 4000 });
    expect(rotateDimensions(4000, 3000, 270)).toEqual({ width: 3000, height: 4000 });
  });

  it('treats negative and oversized angles the same way', () => {
    expect(rotateDimensions(4000, 3000, -90)).toEqual({ width: 3000, height: 4000 });
    expect(rotateDimensions(4000, 3000, 450)).toEqual({ width: 3000, height: 4000 });
    expect(rotateDimensions(4000, 3000, -270)).toEqual({ width: 3000, height: 4000 });
    expect(rotateDimensions(4000, 3000, -180)).toEqual({ width: 4000, height: 3000 });
    expect(rotateDimensions(1232, 1024, 180)).toEqual({ width: 1232, height: 1024 });
  });

  it('computes the bounding box for 45°', () => {
    // (400 + 200) × 0.70710678 = 424.264 → 424
    expect(rotateDimensions(400, 200, 45)).toEqual({ width: 424, height: 424 });
    // (100 + 100) × 0.70710678 = 141.42 → 141
    expect(rotateDimensions(100, 100, 45)).toEqual({ width: 141, height: 141 });
    // Negative / wrapped equivalent: 315° gives the same box as 45°.
    expect(rotateDimensions(400, 200, 315)).toEqual({ width: 424, height: 424 });
    expect(rotateDimensions(400, 200, -45)).toEqual({ width: 424, height: 424 });
  });

  it('computes the bounding box for other arbitrary angles', () => {
    // 30°: 400×200 → W = 400·0.8660 + 200·0.5 = 446.41 → 446; H = 400·0.5 + 200·0.8660 = 373.21 → 373
    expect(rotateDimensions(400, 200, 30)).toEqual({ width: 446, height: 373 });
    // 60° swaps those two values.
    expect(rotateDimensions(400, 200, 60)).toEqual({ width: 373, height: 446 });
    // 135° behaves like 45° with the sides unchanged (square bounding box).
    expect(rotateDimensions(400, 200, 135)).toEqual({ width: 424, height: 424 });
  });

  it('rounds inputs and never returns less than 1 px', () => {
    expect(rotateDimensions(400.4, 200.6, 90)).toEqual({ width: 201, height: 400 });
    expect(rotateDimensions(0, 0, 0)).toEqual({ width: 1, height: 1 });
    expect(rotateDimensions(-50, 10, 0)).toEqual({ width: 1, height: 10 });
    expect(rotateDimensions(Number.NaN, 10, 0)).toEqual({ width: 1, height: 10 });
  });
});

describe('rotatedOutputName', () => {
  it('appends -rotated with the extension for the output MIME type', () => {
    expect(rotatedOutputName('photo.JPG', 'image/jpeg')).toBe('photo-rotated.jpg');
    expect(rotatedOutputName('my.trip.png', 'image/png')).toBe('my.trip-rotated.png');
    expect(rotatedOutputName('banner', 'image/webp')).toBe('banner-rotated.webp');
    expect(rotatedOutputName('scan.jpeg', 'image/jpg')).toBe('scan-rotated.jpg');
  });

  it('falls back to image-rotated.png for blank names and unknown types', () => {
    expect(rotatedOutputName('', 'image/jpeg')).toBe('image-rotated.jpg');
    expect(rotatedOutputName('.png', 'image/png')).toBe('image-rotated.png');
    expect(rotatedOutputName('   ', 'image/png')).toBe('image-rotated.png');
    expect(rotatedOutputName('photo.png', 'image/gif')).toBe('photo-rotated.png');
    expect(rotatedOutputName('photo.png', '')).toBe('photo-rotated.png');
  });

  it('keeps earlier dots in the base name', () => {
    expect(rotatedOutputName('archive.tar.gz', 'image/webp')).toBe('archive.tar-rotated.webp');
  });
});
