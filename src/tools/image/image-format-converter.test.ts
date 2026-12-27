import { describe, expect, it } from 'vitest';
import {
  IMAGE_FORMATS,
  convertTargetFormat,
  extensionForMime,
  mimeFromFormat,
  normalizeSourceMime,
  outputFilenameForFormat,
} from './image-format-converter';

describe('mimeFromFormat', () => {
  it('returns the MIME type for each target format', () => {
    expect(mimeFromFormat('png')).toBe('image/png');
    expect(mimeFromFormat('jpeg')).toBe('image/jpeg');
    expect(mimeFromFormat('webp')).toBe('image/webp');
  });
});

describe('convertTargetFormat', () => {
  it('resolves label, MIME, extension, lossy flag and whether the target matches the source', () => {
    expect(convertTargetFormat('image/png', 'jpeg')).toEqual({
      sourceMime: 'image/png',
      format: 'jpeg',
      label: 'JPEG',
      mime: 'image/jpeg',
      extension: 'jpg',
      lossy: true,
      sameAsSource: false,
    });
    expect(convertTargetFormat('image/png', 'webp')).toMatchObject({
      sourceMime: 'image/png',
      label: 'WebP',
      mime: 'image/webp',
      extension: 'webp',
      lossy: true,
      sameAsSource: false,
    });
    expect(convertTargetFormat('image/webp', 'png')).toMatchObject({
      sourceMime: 'image/webp',
      label: 'PNG',
      mime: 'image/png',
      extension: 'png',
      lossy: false,
      sameAsSource: false,
    });
  });

  it('normalises source MIME casing and the image/jpg alias', () => {
    expect(convertTargetFormat('image/jpg', 'jpeg')).toMatchObject({ sourceMime: 'image/jpeg', sameAsSource: true });
    expect(convertTargetFormat(' IMAGE/WEBP ', 'webp')).toMatchObject({ sourceMime: 'image/webp', sameAsSource: true });
    expect(convertTargetFormat('image/jpeg', 'webp')).toMatchObject({ sourceMime: 'image/jpeg', sameAsSource: false });
    expect(convertTargetFormat('', 'png')).toMatchObject({ sourceMime: '', sameAsSource: false });
  });
});

describe('normalizeSourceMime / extensionForMime', () => {
  it('accepts PNG, JPEG and WebP source files only', () => {
    expect(normalizeSourceMime('image/png')).toBe('image/png');
    expect(normalizeSourceMime('image/jpeg')).toBe('image/jpeg');
    expect(normalizeSourceMime('image/jpg')).toBe('image/jpeg');
    expect(normalizeSourceMime('image/webp')).toBe('image/webp');
    expect(normalizeSourceMime('image/gif')).toBeNull();
    expect(normalizeSourceMime('application/pdf')).toBeNull();
    expect(normalizeSourceMime('')).toBeNull();
  });

  it('maps known MIME types to extensions and falls back to bin', () => {
    expect(extensionForMime('image/png')).toBe('png');
    expect(extensionForMime('image/jpeg')).toBe('jpg');
    expect(extensionForMime('image/jpg')).toBe('jpg');
    expect(extensionForMime('image/webp')).toBe('webp');
    expect(extensionForMime('image/avif')).toBe('avif');
    expect(extensionForMime('image/svg+xml')).toBe('svg');
    expect(extensionForMime(' IMAGE/GIF ')).toBe('gif');
    expect(extensionForMime('application/octet-stream')).toBe('bin');
  });
});

describe('outputFilenameForFormat', () => {
  it('replaces the original extension with the output extension', () => {
    expect(outputFilenameForFormat('photo.PNG', 'image/webp')).toBe('photo.webp');
    expect(outputFilenameForFormat('my.holiday.jpeg', 'image/png')).toBe('my.holiday.png');
    expect(outputFilenameForFormat('portrait.webp', 'image/jpeg')).toBe('portrait.jpg');
    expect(outputFilenameForFormat('photo.png', 'image/avif')).toBe('photo.avif');
  });

  it('handles names without an extension and unknown MIME types', () => {
    expect(outputFilenameForFormat('README', 'image/jpeg')).toBe('README.jpg');
    expect(outputFilenameForFormat('photo.png', 'application/octet-stream')).toBe('photo.bin');
    expect(outputFilenameForFormat('', 'image/png')).toBe('image.png');
    expect(outputFilenameForFormat('.png', 'image/webp')).toBe('image.webp');
  });
});

describe('IMAGE_FORMATS', () => {
  it('lists PNG, JPEG and WebP in order', () => {
    expect(IMAGE_FORMATS.map((f) => [f.value, f.label, f.mime, f.extension, f.lossy])).toEqual([
      ['png', 'PNG', 'image/png', 'png', false],
      ['jpeg', 'JPEG', 'image/jpeg', 'jpg', true],
      ['webp', 'WebP', 'image/webp', 'webp', true],
    ]);
  });
});
