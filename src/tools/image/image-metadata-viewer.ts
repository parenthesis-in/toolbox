/** Pure EXIF formatting, grouping and file-fact helpers for the Image Metadata Viewer (no DOM, no React). */

/* ------------------------------------------------------------------ */
/* Labels                                                              */
/* ------------------------------------------------------------------ */

const ACRONYMS = new Set([
  'ISO',
  'GPS',
  'EV',
  'DPI',
  'PPI',
  'XMP',
  'IPTC',
  'ICC',
  'EXIF',
  'JPEG',
  'PNG',
  'TIFF',
  'HDR',
  'XYZ',
  'RGB',
  'CMYK',
  'UUID',
  'ID',
  'URL',
  'FPS',
]);

/**
 * Turn a raw EXIF tag name into a readable label:
 * "DateTimeOriginal" → "Date Time Original", "FNumber" → "F Number",
 * "ISOSpeedRatings" → "ISO Speed Ratings", "gpsLongitude" → "GPS Longitude".
 */
export function humanizeExifKey(key: string): string {
  const raw = key.trim();
  if (!raw) return '';
  const spaced = raw
    .replace(/[_\-.]+/g, ' ')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();
  if (!spaced) return '';
  return spaced
    .split(' ')
    .map((word) => {
      const upper = word.toUpperCase();
      if (ACRONYMS.has(upper)) return upper;
      if (word.length === 1) return upper;
      return upper[0] + word.slice(1).toLowerCase();
    })
    .join(' ');
}

/* ------------------------------------------------------------------ */
/* Value formatters                                                    */
/* ------------------------------------------------------------------ */

function pad2(value: number, length = 2): string {
  return String(value).padStart(length, '0');
}

/** Format a Date using local wall-clock parts: 2024-05-12 14:30:05 (plus .sss when set). */
export function formatExifDate(date: Date): string {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '—';
  const base = `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(
    date.getMinutes(),
  )}:${pad2(date.getSeconds())}`;
  const ms = date.getMilliseconds();
  return ms > 0 ? `${base}.${pad2(ms, 3)}` : base;
}

/** 0.008 → "1/125 s", 2.5 → "2.5 s", 0.8 → "0.8 s", invalid → "—". */
export function formatExposureTime(seconds: number): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) return '—';
  if (seconds < 1) {
    const denominator = Math.round(1 / seconds);
    if (denominator >= 2) return `1/${denominator} s`;
  }
  return `${Number(seconds.toFixed(2))} s`;
}

/** 2.8 → "f/2.8", 4 → "f/4", invalid → "—". */
export function formatFNumber(value: number): string {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return '—';
  return `f/${Number(value.toFixed(2))}`;
}

/** 50 → "50 mm", 4.2 → "4.2 mm", invalid → "—". */
export function formatFocalLength(value: number): string {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return '—';
  return `${Number(value.toFixed(2))} mm`;
}

/** Decode the EXIF Flash tag (bit 0 = fired, bits 3–4 = mode) or pass a translated string through. */
export function formatFlash(value: unknown): string {
  if (typeof value === 'string') return value.trim() || '—';
  if (typeof value === 'number' && Number.isFinite(value)) {
    const code = Math.trunc(value);
    const fired = (code & 1) === 1;
    const mode = (code >> 3) & 3;
    const suffix = mode === 1 ? ' (compulsory)' : mode === 2 ? ' (compulsory, suppressed)' : mode === 3 ? ' (auto)' : '';
    return fired ? `Flash fired${suffix}` : 'Flash did not fire';
  }
  return '—';
}

const ORIENTATION_LABELS: Record<number, string> = {
  1: 'Horizontal (normal)',
  2: 'Mirror horizontal',
  3: 'Rotate 180°',
  4: 'Mirror vertical',
  5: 'Mirror horizontal and rotate 270° CW',
  6: 'Rotate 90° CW',
  7: 'Mirror horizontal and rotate 90° CW',
  8: 'Rotate 270° CW',
};

/** "6" → "6 — Rotate 90° CW"; already-translated strings pass through. */
export function formatOrientation(value: unknown): string {
  if (typeof value === 'string') return value.trim() || '—';
  if (typeof value === 'number' && Number.isFinite(value)) {
    const code = Math.trunc(value);
    const label = ORIENTATION_LABELS[code];
    return label ? `${code} — ${label}` : `Value ${code}`;
  }
  return '—';
}

/** Signed decimal degrees with hemisphere: 28.6139, "N", "S" → "28.613900° N". */
export function formatCoordinate(value: number, positive: string, negative: string): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  const hemisphere = value < 0 ? negative : positive;
  return `${Math.abs(value).toFixed(6)}° ${hemisphere}`;
}

function formatByteSequence(bytes: Uint8Array): string {
  if (bytes.length === 0) return '(empty)';
  const hex = (chunk: Uint8Array) =>
    Array.from(chunk, (byte) => byte.toString(16).padStart(2, '0').toUpperCase()).join(' ');
  if (bytes.length <= 16) return hex(bytes);
  return `${hex(bytes.subarray(0, 16))} … (${bytes.length} bytes)`;
}

function formatContextualValue(value: unknown, key: string): string | null {
  switch (key) {
    case 'ExposureTime':
      return typeof value === 'number' && Number.isFinite(value) ? formatExposureTime(value) : null;
    case 'FNumber':
      return typeof value === 'number' && Number.isFinite(value) ? formatFNumber(value) : null;
    case 'FocalLength':
      return typeof value === 'number' && Number.isFinite(value) ? formatFocalLength(value) : null;
    case 'Flash':
      return typeof value === 'number' || typeof value === 'string' ? formatFlash(value) : null;
    case 'Orientation':
      return typeof value === 'number' || typeof value === 'string' ? formatOrientation(value) : null;
    case 'latitude':
      return typeof value === 'number' && Number.isFinite(value) ? formatCoordinate(value, 'N', 'S') : null;
    case 'longitude':
      return typeof value === 'number' && Number.isFinite(value) ? formatCoordinate(value, 'E', 'W') : null;
    default:
      return null;
  }
}

/**
 * Render any EXIF value as human-readable text: Dates, numbers, arrays,
 * typed arrays (hex for Uint8Array), booleans and plain objects.
 * Pass the tag `key` to apply tag-aware formatting (shutter speed, aperture, focal length, GPS).
 */
export function exifValueToString(value: unknown, key?: string): string {
  if (value === null || value === undefined) return '—';
  if (key) {
    const contextual = formatContextualValue(value, key);
    if (contextual !== null) return contextual;
  }
  if (value instanceof Date) return formatExifDate(value);
  if (typeof value === 'string') {
    const cleaned = value.replace(/\0+$/g, '').trim();
    return cleaned || '—';
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return '—';
    return String(Number(value.toPrecision(12)));
  }
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'bigint') return value.toString();
  if (value instanceof Uint8Array) return formatByteSequence(value);
  if (ArrayBuffer.isView(value)) {
    const list = Array.from(value as unknown as ArrayLike<number>);
    return list.length > 0 ? list.map((item) => exifValueToString(item)).join(', ') : '(empty)';
  }
  if (Array.isArray(value)) {
    return value.length > 0 ? value.map((item) => exifValueToString(item)).join(', ') : '(empty)';
  }
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

/* ------------------------------------------------------------------ */
/* Grouping                                                            */
/* ------------------------------------------------------------------ */

export type ExifGroupId = 'camera' | 'capture' | 'gps' | 'image' | 'other';

export interface ExifEntry {
  /** Raw tag name, e.g. "DateTimeOriginal". */
  key: string;
  /** Readable label, e.g. "Date taken". */
  label: string;
  /** Formatted value, e.g. "2024-05-12 14:30:05". */
  value: string;
}

export interface ExifGroup {
  id: ExifGroupId;
  title: string;
  entries: ExifEntry[];
}

const GROUP_DEFS: ReadonlyArray<{ id: ExifGroupId; title: string; keys: ReadonlyArray<string> }> = [
  {
    id: 'camera',
    title: 'Camera',
    keys: [
      'Make',
      'Model',
      'LensMake',
      'LensModel',
      'LensInfo',
      'LensSerialNumber',
      'Software',
      'Artist',
      'Copyright',
      'CameraOwnerName',
      'BodySerialNumber',
      'SerialNumber',
      'OwnerName',
      'HostComputer',
      'ProcessingSoftware',
    ],
  },
  {
    id: 'capture',
    title: 'Capture',
    keys: [
      'DateTimeOriginal',
      'CreateDate',
      'ModifyDate',
      'DateTimeDigitized',
      'OffsetTime',
      'OffsetTimeOriginal',
      'OffsetTimeDigitized',
      'ExposureTime',
      'ShutterSpeedValue',
      'FNumber',
      'ApertureValue',
      'MaxApertureValue',
      'ISO',
      'ISOSpeedRatings',
      'FocalLength',
      'FocalLengthIn35mmFormat',
      'Flash',
      'ExposureProgram',
      'ExposureMode',
      'ExposureCompensation',
      'WhiteBalance',
      'MeteringMode',
      'LightSource',
      'SceneCaptureType',
      'DigitalZoomRatio',
      'BrightnessValue',
      'SensingMethod',
      'SceneType',
      'FileSource',
      'CustomRendered',
      'Contrast',
      'Saturation',
      'Sharpness',
    ],
  },
  {
    id: 'gps',
    title: 'GPS location',
    keys: [
      'latitude',
      'longitude',
      'GPSLatitude',
      'GPSLongitude',
      'GPSLatitudeRef',
      'GPSLongitudeRef',
      'GPSAltitude',
      'GPSAltitudeRef',
      'GPSTimeStamp',
      'GPSDateStamp',
      'GPSMapDatum',
      'GPSSpeed',
      'GPSSpeedRef',
      'GPSTrack',
      'GPSTrackRef',
      'GPSImgDirection',
      'GPSImgDirectionRef',
      'GPSProcessingMethod',
      'GPSHPositioningError',
      'GPSVersionID',
    ],
  },
  {
    id: 'image',
    title: 'Image',
    keys: [
      'Orientation',
      'ColorSpace',
      'ExifImageWidth',
      'ExifImageHeight',
      'ImageWidth',
      'ImageHeight',
      'PixelXDimension',
      'PixelYDimension',
      'XResolution',
      'YResolution',
      'ResolutionUnit',
      'BitsPerSample',
      'Compression',
      'SamplesPerPixel',
      'PhotometricInterpretation',
      'YCbCrPositioning',
      'ICCProfile',
      'ProfileDescription',
      'ExifVersion',
      'FlashpixVersion',
      'ExifOffset',
      'InteropIndex',
      'InteropVersion',
      'RelatedImageWidth',
      'RelatedImageHeight',
      'ImageUniqueID',
    ],
  },
];

const LABEL_OVERRIDES: Record<string, string> = {
  latitude: 'Latitude',
  longitude: 'Longitude',
  FNumber: 'Aperture',
  ExposureTime: 'Shutter speed',
  FocalLength: 'Focal length',
  DateTimeOriginal: 'Date taken',
  YCbCrPositioning: 'YCbCr Positioning',
  YCbCrSubSampling: 'YCbCr Sub Sampling',
};

function labelFor(key: string): string {
  return LABEL_OVERRIDES[key] ?? humanizeExifKey(key);
}

function isPresent(value: unknown): boolean {
  return value !== undefined && value !== null;
}

/**
 * Sort a flat EXIF record into ordered, human-readable groups:
 * Camera → Capture → GPS location → Image → Other tags. Empty groups are omitted.
 * Known tags inside each group keep a fixed, sensible order; unknown tags go to "Other tags".
 */
export function groupExifEntries(record: Record<string, unknown>): ExifGroup[] {
  const claimed = new Set<string>();
  const groups: ExifGroup[] = [];

  for (const def of GROUP_DEFS) {
    const entries: ExifEntry[] = [];
    for (const key of def.keys) {
      if (!Object.prototype.hasOwnProperty.call(record, key)) continue;
      const value = record[key];
      if (!isPresent(value)) continue;
      claimed.add(key);
      entries.push({ key, label: labelFor(key), value: exifValueToString(value, key) });
    }
    if (entries.length > 0) groups.push({ id: def.id, title: def.title, entries });
  }

  const otherEntries: ExifEntry[] = [];
  for (const [key, value] of Object.entries(record)) {
    if (claimed.has(key) || !isPresent(value)) continue;
    otherEntries.push({ key, label: labelFor(key), value: exifValueToString(value, key) });
  }
  if (otherEntries.length > 0) groups.push({ id: 'other', title: 'Other tags', entries: otherEntries });

  return groups;
}

/** Flat key/value list of every present tag, in record order, using plain (non-contextual) formatting. */
export function rawExifEntries(record: Record<string, unknown>): ExifEntry[] {
  const entries: ExifEntry[] = [];
  for (const [key, value] of Object.entries(record)) {
    if (!isPresent(value)) continue;
    entries.push({ key, label: humanizeExifKey(key), value: exifValueToString(value) });
  }
  return entries;
}

/* ------------------------------------------------------------------ */
/* File facts                                                          */
/* ------------------------------------------------------------------ */

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const remainder = x % y;
    x = y;
    y = remainder;
  }
  return x;
}

/** 1920×1080 → "16:9"; awkward ratios fall back to a decimal "1.78:1"; invalid input → "—". */
export function formatAspectRatio(width: number, height: number): string {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return '—';
  const w = Math.round(width);
  const h = Math.round(height);
  if (w <= 0 || h <= 0) return '—';
  const divisor = gcd(w, h) || 1;
  const ratioW = w / divisor;
  const ratioH = h / divisor;
  if (ratioW <= 40 && ratioH <= 40) return `${ratioW}:${ratioH}`;
  return `${(w / h).toFixed(2)}:1`;
}

/** Pixel count in megapixels, rounded to 2 decimals below 10 MP and 1 decimal above. */
export function megapixels(width: number, height: number): number {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return 0;
  const mp = (width * height) / 1_000_000;
  const factor = mp >= 10 ? 10 : 100;
  return Math.round(mp * factor) / factor;
}

const FRIENDLY_TYPES: Record<string, string> = {
  'image/jpeg': 'JPEG image',
  'image/jpg': 'JPEG image',
  'image/png': 'PNG image',
  'image/webp': 'WebP image',
  'image/gif': 'GIF image',
  'image/svg+xml': 'SVG vector image',
  'image/avif': 'AVIF image',
  'image/heic': 'HEIC image',
  'image/heif': 'HEIF image',
  'image/tiff': 'TIFF image',
  'image/bmp': 'BMP image',
  'image/x-icon': 'ICO icon',
  'image/vnd.microsoft.icon': 'ICO icon',
};

/** "image/jpeg" → "JPEG image"; unknown types fall back to the raw MIME string. */
export function formatMimeLabel(mime: string): string {
  const normalized = mime.trim().toLowerCase();
  if (!normalized) return 'Unknown type';
  return FRIENDLY_TYPES[normalized] ?? normalized;
}
