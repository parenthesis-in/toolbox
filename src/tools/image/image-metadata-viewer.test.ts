import { describe, expect, it } from 'vitest';
import {
  exifValueToString,
  formatAspectRatio,
  formatCoordinate,
  formatExifDate,
  formatExposureTime,
  formatFlash,
  formatFNumber,
  formatFocalLength,
  formatMimeLabel,
  formatOrientation,
  groupExifEntries,
  humanizeExifKey,
  megapixels,
  rawExifEntries,
} from './image-metadata-viewer';

describe('humanizeExifKey', () => {
  it('splits CamelCase tag names into words', () => {
    expect(humanizeExifKey('DateTimeOriginal')).toBe('Date Time Original');
    expect(humanizeExifKey('LensModel')).toBe('Lens Model');
    expect(humanizeExifKey('whiteBalance')).toBe('White Balance');
    expect(humanizeExifKey('apertureValue')).toBe('Aperture Value');
    expect(humanizeExifKey('colorSpace')).toBe('Color Space');
  });

  it('splits single-letter prefixes and trailing capitals', () => {
    expect(humanizeExifKey('FNumber')).toBe('F Number');
    expect(humanizeExifKey('fNumber')).toBe('F Number');
    expect(humanizeExifKey('XResolution')).toBe('X Resolution');
    expect(humanizeExifKey('xResolution')).toBe('X Resolution');
  });

  it('keeps known acronyms uppercase', () => {
    expect(humanizeExifKey('ISO')).toBe('ISO');
    expect(humanizeExifKey('GPSLatitude')).toBe('GPS Latitude');
    expect(humanizeExifKey('gpsLongitude')).toBe('GPS Longitude');
    expect(humanizeExifKey('ISOSpeedRatings')).toBe('ISO Speed Ratings');
    expect(humanizeExifKey('ExifVersion')).toBe('EXIF Version');
    expect(humanizeExifKey('gpsLatitude')).toBe('GPS Latitude');
  });

  it('handles separators, plain words and blank input', () => {
    expect(humanizeExifKey('focal_length')).toBe('Focal Length');
    expect(humanizeExifKey('Software')).toBe('Software');
    expect(humanizeExifKey('Model')).toBe('Model');
    expect(humanizeExifKey('  Make  ')).toBe('Make');
    expect(humanizeExifKey('')).toBe('');
    expect(humanizeExifKey('   ')).toBe('');
    expect(humanizeExifKey('___')).toBe('');
  });
});

describe('formatExposureTime', () => {
  it('turns fractions of a second into 1/n shutter speeds', () => {
    expect(formatExposureTime(0.008)).toBe('1/125 s');
    expect(formatExposureTime(0.004)).toBe('1/250 s');
    expect(formatExposureTime(0.000125)).toBe('1/8000 s');
    expect(formatExposureTime(1 / 60)).toBe('1/60 s');
    expect(formatExposureTime(1 / 3)).toBe('1/3 s');
    expect(formatExposureTime(0.5)).toBe('1/2 s');
    expect(formatExposureTime(0.025)).toBe('1/40 s');
  });

  it('keeps long exposures as decimal seconds', () => {
    expect(formatExposureTime(1)).toBe('1 s');
    expect(formatExposureTime(2)).toBe('2 s');
    expect(formatExposureTime(2.5)).toBe('2.5 s');
    expect(formatExposureTime(30)).toBe('30 s');
    expect(formatExposureTime(1.999)).toBe('2 s');
    expect(formatExposureTime(0.8)).toBe('0.8 s');
  });

  it('returns a dash for zero, negative and non-finite values', () => {
    expect(formatExposureTime(0)).toBe('—');
    expect(formatExposureTime(-1)).toBe('—');
    expect(formatExposureTime(Number.NaN)).toBe('—');
    expect(formatExposureTime(Number.POSITIVE_INFINITY)).toBe('—');
  });
});

describe('formatFNumber / formatFocalLength', () => {
  it('formats apertures as f-numbers', () => {
    expect(formatFNumber(2.8)).toBe('f/2.8');
    expect(formatFNumber(4)).toBe('f/4');
    expect(formatFNumber(1.8)).toBe('f/1.8');
    expect(formatFNumber(0)).toBe('—');
    expect(formatFNumber(-2)).toBe('—');
    expect(formatFNumber(Number.NaN)).toBe('—');
  });

  it('formats focal lengths in millimetres', () => {
    expect(formatFocalLength(50)).toBe('50 mm');
    expect(formatFocalLength(4.2)).toBe('4.2 mm');
    expect(formatFocalLength(24)).toBe('24 mm');
    expect(formatFocalLength(0)).toBe('—');
    expect(formatFocalLength(Number.NaN)).toBe('—');
  });
});

describe('formatFlash', () => {
  it('passes through translated strings', () => {
    expect(formatFlash('Flash fired, auto mode')).toBe('Flash fired, auto mode');
    expect(formatFlash('  ')).toBe('—');
  });

  it('decodes the flash bit field', () => {
    expect(formatFlash(0)).toBe('Flash did not fire');
    expect(formatFlash(1)).toBe('Flash fired');
    expect(formatFlash(9)).toBe('Flash fired (compulsory)');
    expect(formatFlash(25)).toBe('Flash fired (auto)');
    expect(formatFlash(16)).toBe('Flash did not fire');
    expect(formatFlash(0x19)).toBe('Flash fired (auto)');
  });

  it('returns a dash for other values', () => {
    expect(formatFlash(null)).toBe('—');
    expect(formatFlash(undefined)).toBe('—');
    expect(formatFlash(Number.NaN)).toBe('—');
  });
});

describe('formatOrientation', () => {
  it('labels numeric EXIF orientation codes', () => {
    expect(formatOrientation(1)).toBe('1 — Horizontal (normal)');
    expect(formatOrientation(6)).toBe('6 — Rotate 90° CW');
    expect(formatOrientation(8)).toBe('8 — Rotate 270° CW');
    expect(formatOrientation(3)).toBe('3 — Rotate 180°');
    expect(formatOrientation(9)).toBe('Value 9');
  });

  it('passes through translated strings and rejects other values', () => {
    expect(formatOrientation('Horizontal (normal)')).toBe('Horizontal (normal)');
    expect(formatOrientation('  ')).toBe('—');
    expect(formatOrientation(null)).toBe('—');
    expect(formatOrientation(Number.NaN)).toBe('—');
  });
});

describe('formatCoordinate', () => {
  it('formats signed decimal degrees with a hemisphere letter', () => {
    expect(formatCoordinate(28.6139, 'N', 'S')).toBe('28.613900° N');
    expect(formatCoordinate(-33.8688, 'N', 'S')).toBe('33.868800° S');
    expect(formatCoordinate(77.209, 'E', 'W')).toBe('77.209000° E');
    expect(formatCoordinate(-0.1276, 'E', 'W')).toBe('0.127600° W');
    expect(formatCoordinate(0, 'N', 'S')).toBe('0.000000° N');
    expect(formatCoordinate(Number.NaN, 'N', 'S')).toBe('—');
  });
});

describe('formatExifDate', () => {
  it('formats local date parts with zero padding', () => {
    expect(formatExifDate(new Date(2024, 4, 12, 14, 30, 5))).toBe('2024-05-12 14:30:05');
    expect(formatExifDate(new Date(2024, 0, 2, 3, 4, 5))).toBe('2024-01-02 03:04:05');
    expect(formatExifDate(new Date(2024, 0, 2, 3, 4, 5, 750))).toBe('2024-01-02 03:04:05.750');
  });

  it('returns a dash for invalid dates', () => {
    expect(formatExifDate(new Date('not a date'))).toBe('—');
  });
});

describe('exifValueToString', () => {
  it('handles null, undefined and primitive strings', () => {
    expect(exifValueToString(null)).toBe('—');
    expect(exifValueToString(undefined)).toBe('—');
    expect(exifValueToString('Canon')).toBe('Canon');
    expect(exifValueToString('  padded  ')).toBe('padded');
    expect(exifValueToString('trimmed\0\0')).toBe('trimmed');
    expect(exifValueToString('')).toBe('—');
    expect(exifValueToString('\0')).toBe('—');
  });

  it('handles numbers without floating-point noise', () => {
    expect(exifValueToString(42)).toBe('42');
    expect(exifValueToString(2.8)).toBe('2.8');
    expect(exifValueToString(0.008)).toBe('0.008');
    expect(exifValueToString(1.1000000000000001)).toBe('1.1');
    expect(exifValueToString(-0.5)).toBe('-0.5');
    expect(exifValueToString(Number.NaN)).toBe('—');
    expect(exifValueToString(Number.POSITIVE_INFINITY)).toBe('—');
  });

  it('handles booleans and bigints', () => {
    expect(exifValueToString(true)).toBe('Yes');
    expect(exifValueToString(false)).toBe('No');
    expect(exifValueToString(BigInt('9007199254740993'))).toBe('9007199254740993');
  });

  it('formats Date values as readable timestamps', () => {
    expect(exifValueToString(new Date(2024, 4, 12, 14, 30, 5))).toBe('2024-05-12 14:30:05');
    expect(exifValueToString(new Date('invalid'))).toBe('—');
  });

  it('joins arrays and typed arrays', () => {
    expect(exifValueToString([1, 2, 3])).toBe('1, 2, 3');
    expect(exifValueToString(['a', 'b'])).toBe('a, b');
    expect(exifValueToString([1.5, 2.25])).toBe('1.5, 2.25');
    expect(exifValueToString([1, 'two', null])).toBe('1, two, —');
    expect(exifValueToString([])).toBe('(empty)');
    expect(exifValueToString(new Uint16Array([1, 258]))).toBe('1, 258');
    expect(exifValueToString(new Uint8Array([0x89, 0x50]))).toBe('89 50');
  });

  it('renders Uint8Array payloads as hex and truncates long ones', () => {
    expect(exifValueToString(new Uint8Array([1, 2, 255]))).toBe('01 02 FF');
    expect(exifValueToString(new Uint8Array([]))).toBe('(empty)');
    const long = exifValueToString(new Uint8Array(20).fill(0xab));
    expect(long).toBe('AB AB AB AB AB AB AB AB AB AB AB AB AB AB AB AB … (20 bytes)');
  });

  it('serialises plain objects as JSON', () => {
    expect(exifValueToString({ a: 1, b: 'two' })).toBe('{"a":1,"b":"two"}');
  });

  it('applies tag-aware formatting when a key is supplied', () => {
    expect(exifValueToString(0.008, 'ExposureTime')).toBe('1/125 s');
    expect(exifValueToString(2.8, 'FNumber')).toBe('f/2.8');
    expect(exifValueToString(50, 'FocalLength')).toBe('50 mm');
    expect(exifValueToString(6, 'Orientation')).toBe('6 — Rotate 90° CW');
    expect(exifValueToString('Horizontal (normal)', 'Orientation')).toBe('Horizontal (normal)');
    expect(exifValueToString(1, 'Flash')).toBe('Flash fired');
    expect(exifValueToString(0, 'Flash')).toBe('Flash did not fire');
    expect(exifValueToString(28.6139, 'latitude')).toBe('28.613900° N');
    expect(exifValueToString(-0.1276, 'longitude')).toBe('0.127600° W');
  });

  it('falls back to generic formatting when the contextual type does not match', () => {
    expect(exifValueToString('1/125 sec.', 'ExposureTime')).toBe('1/125 sec.');
    expect(exifValueToString(null, 'FNumber')).toBe('—');
    expect(exifValueToString([1, 2, 3], 'ExposureTime')).toBe('1, 2, 3');
    expect(exifValueToString(100, 'ISO')).toBe('100');
  });
});

describe('groupExifEntries', () => {
  const record: Record<string, unknown> = {
    Model: 'Pixel 8',
    DateTimeOriginal: new Date(2024, 4, 12, 14, 30, 5),
    ExposureTime: 0.008,
    FNumber: 2.8,
    ISO: 100,
    FocalLength: 6.9,
    Flash: 0,
    latitude: 28.6139,
    longitude: 77.209,
    GPSAltitude: 216,
    Orientation: 'Horizontal (normal)',
    XResolution: 72,
    ColorSpace: 'sRGB',
    Make: 'Google',
    LensModel: 'Pixel 8 back camera',
    Software: 'HDR+ 1.0',
    CustomTag: 'hello',
    IgnoredNull: null,
    IgnoredUndefined: undefined,
  };

  it('returns groups in Camera → Capture → GPS → Image → Other order', () => {
    const groups = groupExifEntries(record);
    expect(groups.map((group) => group.id)).toEqual(['camera', 'capture', 'gps', 'image', 'other']);
    expect(groups.map((group) => group.title)).toEqual(['Camera', 'Capture', 'GPS location', 'Image', 'Other tags']);
  });

  it('orders and formats camera tags', () => {
    const camera = groupExifEntries(record).find((group) => group.id === 'camera');
    expect(camera?.entries).toEqual([
      { key: 'Make', label: 'Make', value: 'Google' },
      { key: 'Model', label: 'Model', value: 'Pixel 8' },
      { key: 'LensModel', label: 'Lens Model', value: 'Pixel 8 back camera' },
      { key: 'Software', label: 'Software', value: 'HDR+ 1.0' },
    ]);
  });

  it('formats capture tags with friendly shutter speed, aperture and focal length', () => {
    const capture = groupExifEntries(record).find((group) => group.id === 'capture');
    expect(capture?.entries).toEqual([
      { key: 'DateTimeOriginal', label: 'Date taken', value: '2024-05-12 14:30:05' },
      { key: 'ExposureTime', label: 'Shutter speed', value: '1/125 s' },
      { key: 'FNumber', label: 'Aperture', value: 'f/2.8' },
      { key: 'ISO', label: 'ISO', value: '100' },
      { key: 'FocalLength', label: 'Focal length', value: '6.9 mm' },
      { key: 'Flash', label: 'Flash', value: 'Flash did not fire' },
    ]);
  });

  it('groups GPS tags with hemisphere readouts first', () => {
    const gps = groupExifEntries(record).find((group) => group.id === 'gps');
    expect(gps?.entries).toEqual([
      { key: 'latitude', label: 'Latitude', value: '28.613900° N' },
      { key: 'longitude', label: 'Longitude', value: '77.209000° E' },
      { key: 'GPSAltitude', label: 'GPS Altitude', value: '216' },
    ]);
  });

  it('groups image tags and puts unknown keys in Other tags', () => {
    const groups = groupExifEntries(record);
    const image = groups.find((group) => group.id === 'image');
    expect(image?.entries).toEqual([
      { key: 'Orientation', label: 'Orientation', value: 'Horizontal (normal)' },
      { key: 'ColorSpace', label: 'Color Space', value: 'sRGB' },
      { key: 'XResolution', label: 'X Resolution', value: '72' },
    ]);
    const other = groups.find((group) => group.id === 'other');
    expect(other?.entries).toEqual([{ key: 'CustomTag', label: 'Custom Tag', value: 'hello' }]);
  });

  it('omits empty groups and null/undefined values', () => {
    expect(groupExifEntries({})).toEqual([]);
    expect(groupExifEntries({ Make: null, Model: undefined })).toEqual([]);
    const gpsOnly = groupExifEntries({ latitude: 51.5074, longitude: -0.1278 });
    expect(gpsOnly.map((group) => group.id)).toEqual(['gps']);
    expect(gpsOnly[0].entries.map((entry) => entry.value)).toEqual(['51.507400° N', '0.127800° W']);
  });

  it('keeps raw tag names on every entry so tables can show the original key', () => {
    const groups = groupExifEntries(record);
    const keys = groups.flatMap((group) => group.entries.map((entry) => entry.key));
    expect(keys).toContain('DateTimeOriginal');
    expect(keys).toContain('FNumber');
    expect(keys).toContain('latitude');
    expect(keys).not.toContain('IgnoredNull');
    expect(keys).not.toContain('IgnoredUndefined');
  });
});

describe('rawExifEntries', () => {
  it('lists every present tag in record order with plain value formatting', () => {
    const entries = rawExifEntries({
      Model: 'Pixel 8',
      ExposureTime: 0.008,
      latitude: 5,
      FNumber: 2.8,
      Missing: null,
      Empty: undefined,
      Flash: 1,
    });
    expect(entries).toEqual([
      { key: 'Model', label: 'Model', value: 'Pixel 8' },
      { key: 'ExposureTime', label: 'Exposure Time', value: '0.008' },
      { key: 'latitude', label: 'Latitude', value: '5' },
      { key: 'FNumber', label: 'F Number', value: '2.8' },
      { key: 'Flash', label: 'Flash', value: '1' },
    ]);
    expect(rawExifEntries({})).toEqual([]);
  });
});

describe('file fact helpers', () => {
  it('formats aspect ratios as reduced whole numbers when small', () => {
    expect(formatAspectRatio(1920, 1080)).toBe('16:9');
    expect(formatAspectRatio(1080, 1920)).toBe('9:16');
    expect(formatAspectRatio(4000, 3000)).toBe('4:3');
    expect(formatAspectRatio(3000, 2000)).toBe('3:2');
    expect(formatAspectRatio(1000, 1000)).toBe('1:1');
    expect(formatAspectRatio(1440, 900)).toBe('8:5');
  });

  it('falls back to a decimal ratio for awkward dimensions', () => {
    expect(formatAspectRatio(1366, 768)).toBe('1.78:1');
    expect(formatAspectRatio(2560, 1080)).toBe('2.37:1');
  });

  it('returns a dash for invalid dimensions', () => {
    expect(formatAspectRatio(0, 100)).toBe('—');
    expect(formatAspectRatio(100, -1)).toBe('—');
    expect(formatAspectRatio(Number.NaN, 100)).toBe('—');
  });

  it('computes megapixels with sensible rounding', () => {
    expect(megapixels(4000, 3000)).toBe(12);
    expect(megapixels(6000, 4000)).toBe(24);
    expect(megapixels(12000, 9000)).toBe(108);
    expect(megapixels(1920, 1080)).toBe(2.07);
    expect(megapixels(800, 600)).toBe(0.48);
    expect(megapixels(0, 600)).toBe(0);
    expect(megapixels(Number.NaN, 600)).toBe(0);
  });

  it('turns MIME types into friendly labels', () => {
    expect(formatMimeLabel('image/jpeg')).toBe('JPEG image');
    expect(formatMimeLabel('IMAGE/PNG')).toBe('PNG image');
    expect(formatMimeLabel('image/svg+xml')).toBe('SVG vector image');
    expect(formatMimeLabel('image/heic')).toBe('HEIC image');
    expect(formatMimeLabel('image/x-custom')).toBe('image/x-custom');
    expect(formatMimeLabel('')).toBe('Unknown type');
  });
});
