/**
 * Pure MIME type reference data and search — no React, no DOM.
 *
 * MIME_TYPES lists registered and de facto media types with the file
 * extensions usually mapped to them. The top-level part of a MIME type
 * ("image", "text", "application"…) is called its class here; every entry
 * uses one of the eight classes in MIME_CLASSES. A few registered types
 * (model/*, for example) fall outside those classes, so the MIME reference
 * sticks to the eight families browsers and mail clients handle natively.
 */

export const MIME_CLASSES = [
  'text',
  'image',
  'audio',
  'video',
  'application',
  'font',
  'multipart',
  'message',
] as const;

export type MimeClass = (typeof MIME_CLASSES)[number];

export interface MimeTypeEntry {
  /** Full MIME type string, e.g. "image/png". */
  type: string;
  /** Lowercase file extensions without dots commonly mapped to this type. May be empty for form and message types. */
  extensions: readonly string[];
  /** Plain-language description of what the type carries. */
  description: string;
}

export const MIME_TYPES: ReadonlyArray<MimeTypeEntry> = [
  /* ------------------------------- text ------------------------------- */
  { type: 'text/html', extensions: ['html', 'htm'], description: 'Web page markup rendered by browsers; the backbone of every website.' },
  { type: 'text/css', extensions: ['css'], description: 'Stylesheet rules controlling layout, colour, typography and animation.' },
  { type: 'text/plain', extensions: ['txt', 'text', 'conf', 'log', 'ini'], description: 'Unformatted text with no markup; browsers display it as-is.' },
  { type: 'text/csv', extensions: ['csv'], description: 'Comma-separated tabular data with one record per line.' },
  { type: 'text/javascript', extensions: ['js', 'mjs', 'cjs'], description: 'JavaScript source code; the standards-defined type for scripts and ES modules.' },
  { type: 'text/markdown', extensions: ['md', 'markdown'], description: 'Lightweight plain-text markup that converts cleanly to HTML.' },
  { type: 'text/calendar', extensions: ['ics'], description: 'Calendar events and meeting invitations in iCalendar format.' },
  { type: 'text/vcard', extensions: ['vcf', 'vcard'], description: 'Contact details exchanged in vCard format.' },
  { type: 'text/tab-separated-values', extensions: ['tsv'], description: 'Tab-separated tabular data, the TSV sibling of CSV.' },
  { type: 'text/xml', extensions: [], description: 'Legacy XML alias still sent by some services; application/xml is preferred today.' },

  /* ------------------------------ image ------------------------------- */
  { type: 'image/png', extensions: ['png'], description: 'Lossless raster image with an alpha channel, ideal for screenshots and graphics.' },
  { type: 'image/jpeg', extensions: ['jpg', 'jpeg', 'jpe', 'jfif'], description: 'Lossy compressed photograph; the most widely supported image type.' },
  { type: 'image/gif', extensions: ['gif'], description: 'Palette-based image format that also supports short animation loops.' },
  { type: 'image/webp', extensions: ['webp'], description: 'Modern image format with lossy, lossless and transparent modes for the web.' },
  { type: 'image/svg+xml', extensions: ['svg', 'svgz'], description: 'Vector graphics written in XML; scales to any size without pixelation.' },
  { type: 'image/avif', extensions: ['avif'], description: 'AV1 image file format offering strong compression at low bitrates.' },
  { type: 'image/bmp', extensions: ['bmp'], description: 'Uncompressed bitmap image made of raw pixel data.' },
  { type: 'image/tiff', extensions: ['tif', 'tiff'], description: 'Tagged Image File Format used in scanning, print and photography.' },
  { type: 'image/vnd.microsoft.icon', extensions: ['ico'], description: 'Icon file holding one or more small images, used for favicons.' },
  { type: 'image/apng', extensions: ['apng'], description: 'Animated PNG that keeps full-colour transparency in every frame.' },
  { type: 'image/heic', extensions: ['heic'], description: 'High-efficiency image container produced by Apple devices.' },
  { type: 'image/heif', extensions: ['heif'], description: 'High Efficiency Image File Format for photos and image sequences.' },
  { type: 'image/jxl', extensions: ['jxl'], description: 'JPEG XL image format built for efficient lossless and lossy compression.' },
  { type: 'image/vnd.adobe.photoshop', extensions: ['psd'], description: 'Adobe Photoshop document that keeps layers and editing history.' },

  /* ------------------------------ audio ------------------------------- */
  { type: 'audio/mpeg', extensions: ['mp3', 'mp2', 'mpga'], description: 'MPEG audio layer III, the long-standing lossy music format.' },
  { type: 'audio/wav', extensions: ['wav'], description: 'Waveform audio, usually uncompressed PCM; some servers send audio/x-wav.' },
  { type: 'audio/ogg', extensions: ['ogg', 'oga'], description: 'Ogg container carrying Vorbis or Opus audio.' },
  { type: 'audio/opus', extensions: ['opus'], description: 'Opus audio stream, efficient for speech and music at low bitrates.' },
  { type: 'audio/flac', extensions: ['flac'], description: 'Free Lossless Audio Codec that compresses audio without dropping quality.' },
  { type: 'audio/aac', extensions: ['aac'], description: 'Advanced Audio Coding, a lossy codec that succeeds MP3.' },
  { type: 'audio/mp4', extensions: ['m4a', 'm4b'], description: 'MPEG-4 audio, usually AAC inside an MP4 container.' },
  { type: 'audio/webm', extensions: ['weba'], description: 'Audio-only WebM container, normally Opus or Vorbis.' },
  { type: 'audio/x-ms-wma', extensions: ['wma'], description: 'Windows Media Audio, a proprietary lossy format from Microsoft.' },
  { type: 'audio/aiff', extensions: ['aiff', 'aif'], description: 'Audio Interchange File Format, an uncompressed Apple format.' },
  { type: 'audio/midi', extensions: ['mid', 'midi'], description: 'MIDI note and instrument data rather than recorded sound.' },
  { type: 'audio/amr', extensions: ['amr'], description: 'Adaptive Multi-Rate narrowband speech codec from mobile telephony.' },

  /* ------------------------------ video ------------------------------- */
  { type: 'video/mp4', extensions: ['mp4', 'm4v'], description: 'MPEG-4 video container, standard for web players and downloads.' },
  { type: 'video/webm', extensions: ['webm'], description: 'Royalty-free WebM video container designed for HTML5 playback.' },
  { type: 'video/ogg', extensions: ['ogv'], description: 'Ogg video, typically Theora or VP8 inside an Ogg container.' },
  { type: 'video/quicktime', extensions: ['mov', 'qt'], description: 'Apple QuickTime movie container, often H.264 or HEVC video.' },
  { type: 'video/x-msvideo', extensions: ['avi'], description: 'Audio Video Interleave, an older Windows container with wide codec support.' },
  { type: 'video/x-matroska', extensions: ['mkv'], description: 'Matroska container able to hold almost any video, audio or subtitle codec.' },
  { type: 'video/x-ms-wmv', extensions: ['wmv'], description: 'Windows Media Video, a proprietary Microsoft streaming format.' },
  { type: 'video/x-flv', extensions: ['flv'], description: 'Flash video container widely used before HTML5 video arrived.' },
  { type: 'video/mpeg', extensions: ['mpg', 'mpeg', 'mpe'], description: 'MPEG program stream video from camcorders and DVD rips.' },
  { type: 'video/3gpp', extensions: ['3gp', '3gpp'], description: '3GPP video container built for older mobile phones.' },
  { type: 'video/mp2t', extensions: ['ts'], description: 'MPEG-2 transport stream used in broadcast and HLS segments; browsers also claim .ts files as this type.' },

  /* ------------------------------ font -------------------------------- */
  { type: 'font/woff', extensions: ['woff'], description: 'Web Open Font Format, a compressed font for web pages.' },
  { type: 'font/woff2', extensions: ['woff2'], description: 'WOFF2 with Brotli compression, the modern default for web fonts.' },
  { type: 'font/ttf', extensions: ['ttf'], description: 'TrueType font outline format used on desktops and in documents.' },
  { type: 'font/otf', extensions: ['otf'], description: 'OpenType font with advanced typography and broad character coverage.' },

  /* --------------------------- application ---------------------------- */
  { type: 'application/json', extensions: ['json'], description: 'Lightweight data interchange format built from objects, arrays and primitives.' },
  { type: 'application/ld+json', extensions: ['jsonld'], description: 'JSON-LD structured data used for schema.org markup and linked data.' },
  { type: 'application/xml', extensions: ['xml', 'xsl', 'xslt', 'xsd'], description: 'XML document with a namespace-aware structure; the recommended XML type.' },
  { type: 'application/xhtml+xml', extensions: ['xhtml', 'xht'], description: 'HTML expressed as well-formed XML for stricter parsing.' },
  { type: 'application/pdf', extensions: ['pdf'], description: 'Fixed-layout document format that embeds fonts, images and page geometry.' },
  { type: 'application/zip', extensions: ['zip'], description: 'ZIP archive using DEFLATE compression, with many entries in one file.' },
  { type: 'application/gzip', extensions: ['gz', 'tgz'], description: 'Gzip-compressed stream, usually wrapping a single file or tar archive.' },
  { type: 'application/x-tar', extensions: ['tar'], description: 'Tape archive bundling many files; compression is applied separately.' },
  { type: 'application/x-7z-compressed', extensions: ['7z'], description: '7-Zip archive with LZMA-family compression and optional encryption.' },
  { type: 'application/vnd.rar', extensions: ['rar'], description: 'RAR archive; this registered type replaced the older application/x-rar-compressed.' },
  { type: 'application/x-bzip2', extensions: ['bz2', 'bz'], description: 'Bzip2-compressed data with block sorting for better ratios than gzip.' },
  { type: 'application/x-xz', extensions: ['xz'], description: 'XZ-compressed data built on the LZMA2 algorithm.' },
  { type: 'application/zstd', extensions: ['zst'], description: 'Zstandard frame designed for fast compression and decompression.' },
  { type: 'application/java-archive', extensions: ['jar'], description: 'ZIP-based Java archive with a manifest and optional signature.' },
  { type: 'application/vnd.ms-cab-compressed', extensions: ['cab'], description: 'Microsoft Cabinet archive used by Windows installers.' },
  { type: 'application/wasm', extensions: ['wasm'], description: 'WebAssembly binary module executed by browsers inside a sandbox.' },
  { type: 'application/manifest+json', extensions: ['webmanifest', 'manifest'], description: 'Web app manifest describing a PWA name, icons and display mode.' },
  { type: 'application/geo+json', extensions: ['geojson'], description: 'GeoJSON features such as points and polygons serialised as JSON.' },
  { type: 'application/x-ndjson', extensions: ['ndjson', 'jsonl'], description: 'Newline-delimited JSON with one complete value per line.' },
  { type: 'application/yaml', extensions: ['yaml', 'yml'], description: 'YAML data or configuration; the registered successor to text/yaml.' },
  { type: 'application/toml', extensions: ['toml'], description: 'TOML configuration with tables, arrays and explicit value types.' },
  { type: 'application/sql', extensions: ['sql'], description: 'SQL statements stored as a file.' },
  { type: 'application/x-www-form-urlencoded', extensions: [], description: 'Form data encoded as key=value pairs joined by ampersands, used by GET forms and POST bodies.' },
  { type: 'application/octet-stream', extensions: ['bin', 'dat'], description: 'Arbitrary binary data with no more specific type; browsers download it instead of rendering.' },
  { type: 'application/msword', extensions: ['doc', 'dot'], description: 'Legacy Word binary document format.' },
  { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', extensions: ['docx'], description: 'OOXML Word document, actually a ZIP package of XML parts.' },
  { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.template', extensions: ['dotx'], description: 'OOXML Word template that creates new documents from a fixed layout.' },
  { type: 'application/vnd.ms-excel', extensions: ['xls', 'xlt'], description: 'Legacy Excel binary spreadsheet workbook format.' },
  { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', extensions: ['xlsx'], description: 'OOXML Excel workbook stored as zipped XML parts.' },
  { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.template', extensions: ['xltx'], description: 'OOXML Excel template with predefined sheets and styles.' },
  { type: 'application/vnd.ms-powerpoint', extensions: ['ppt', 'pot'], description: 'Legacy PowerPoint binary presentation format.' },
  { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', extensions: ['pptx'], description: 'OOXML PowerPoint presentation stored as zipped XML.' },
  { type: 'application/vnd.openxmlformats-officedocument.presentationml.slideshow', extensions: ['ppsx'], description: 'OOXML slide show that opens straight into presentation mode.' },
  { type: 'application/vnd.oasis.opendocument.text', extensions: ['odt'], description: 'OpenDocument text document from LibreOffice Writer.' },
  { type: 'application/vnd.oasis.opendocument.spreadsheet', extensions: ['ods'], description: 'OpenDocument spreadsheet from LibreOffice Calc.' },
  { type: 'application/vnd.oasis.opendocument.presentation', extensions: ['odp'], description: 'OpenDocument presentation from LibreOffice Impress.' },
  { type: 'application/epub+zip', extensions: ['epub'], description: 'EPUB e-book: a ZIP package of XHTML, styles and metadata.' },
  { type: 'application/rtf', extensions: ['rtf'], description: 'Rich Text Format: styled text readable by many word processors.' },
  { type: 'application/vnd.ms-outlook', extensions: ['msg'], description: 'Microsoft Outlook email message saved as a file.' },
  { type: 'application/vnd.android.package-archive', extensions: ['apk'], description: 'Android application package built on a ZIP container.' },
  { type: 'application/vnd.debian.binary-package', extensions: ['deb'], description: 'Debian binary package installed with dpkg or apt.' },
  { type: 'application/x-rpm', extensions: ['rpm'], description: 'RPM package format used by Fedora, RHEL and openSUSE.' },
  { type: 'application/x-msi', extensions: ['msi'], description: 'Windows Installer package for installing and removing software.' },
  { type: 'application/x-apple-diskimage', extensions: ['dmg'], description: 'Apple disk image that mounts as a volume or installer.' },
  { type: 'application/x-iso9660-image', extensions: ['iso'], description: 'ISO 9660 optical disc image.' },
  { type: 'application/vnd.microsoft.portable-executable', extensions: ['exe', 'dll'], description: 'Windows PE binary: an executable, DLL or driver.' },
  { type: 'application/java-vm', extensions: ['class'], description: 'Compiled Java class file containing JVM bytecode.' },
  { type: 'application/vnd.sqlite3', extensions: ['sqlite', 'sqlite3', 'db'], description: 'SQLite database file holding tables, indexes and data in one file.' },
  { type: 'application/vnd.apache.parquet', extensions: ['parquet'], description: 'Apache Parquet columnar storage file for analytics.' },
  { type: 'application/x-pem-file', extensions: ['pem'], description: 'PEM-encoded certificate, key or chain in Base64 text.' },
  { type: 'application/x-x509-ca-cert', extensions: ['crt', 'der'], description: 'X.509 certificate in DER or Base64 form.' },
  { type: 'application/pkix-cert', extensions: ['cer'], description: 'X.509 certificate issued for PKIX infrastructure.' },
  { type: 'application/vnd.apple.mpegurl', extensions: ['m3u8'], description: 'HLS playlist referenced by video players for adaptive streaming.' },
  { type: 'application/x-bittorrent', extensions: ['torrent'], description: 'BitTorrent metainfo file describing trackers, files and piece hashes.' },
  { type: 'application/x-shockwave-flash', extensions: ['swf'], description: 'Shockwave Flash movie or interactive application.' },
  { type: 'application/postscript', extensions: ['ps', 'ai', 'eps'], description: 'PostScript page description language; also the basis of Illustrator and EPS artwork.' },
  { type: 'application/rss+xml', extensions: ['rss'], description: 'RSS syndication feed written in XML.' },
  { type: 'application/atom+xml', extensions: ['atom'], description: 'Atom syndication feed written in XML.' },
  { type: 'application/vnd.ms-fontobject', extensions: ['eot'], description: 'Embedded OpenType font wrapper used by older Internet Explorer versions.' },

  /* ---------------------------- multipart ----------------------------- */
  { type: 'multipart/form-data', extensions: [], description: 'Form data split into parts, used for file uploads and HTML form submissions.' },
  { type: 'multipart/mixed', extensions: [], description: 'A message bundling several independent parts, such as attachments or byte ranges.' },

  /* ----------------------------- message ------------------------------ */
  { type: 'message/rfc822', extensions: ['eml'], description: 'An email message with headers and body as defined by RFC 822.' },
];

/** Compare two entries alphabetically by MIME type string. */
function compareByType(a: MimeTypeEntry, b: MimeTypeEntry): number {
  if (a.type === b.type) return 0;
  return a.type < b.type ? -1 : 1;
}

/**
 * Return the top-level class of a MIME type: the part before the slash when
 * it is one of the eight known classes. Input is case-insensitive and
 * surrounding whitespace is ignored. Malformed values (no slash) and
 * unregistered top-level types fall back to "application".
 */
export function mimeClass(mime: string): MimeClass {
  const normalised = mime.trim().toLowerCase();
  const slash = normalised.indexOf('/');
  if (slash <= 0) return 'application';
  const prefix = normalised.slice(0, slash);
  return (MIME_CLASSES as readonly string[]).includes(prefix) ? (prefix as MimeClass) : 'application';
}

/** Split a MIME type into its top-level type and subtype, or null if malformed. */
export function mimeParts(mime: string): { type: string; subtype: string } | null {
  const normalised = mime.trim().toLowerCase();
  const slash = normalised.indexOf('/');
  if (slash <= 0 || slash === normalised.length - 1) return null;
  return { type: normalised.slice(0, slash), subtype: normalised.slice(slash + 1) };
}

/**
 * Rank how well an entry matches a normalised query. Lower is better; null
 * means no match. Priority: exact MIME string, MIME prefix ("text/"), exact
 * extension, MIME substring, extension prefix, then description keyword.
 */
function rankMimeMatch(entry: MimeTypeEntry, trimmed: string, needle: string): number | null {
  const type = entry.type.toLowerCase();
  if (type === trimmed) return 0;
  if (type.startsWith(trimmed)) return 1;
  if (needle !== '' && entry.extensions.includes(needle)) return 2;
  if (type.includes(trimmed)) return 3;
  if (needle !== '' && entry.extensions.some((ext) => ext.startsWith(needle))) return 4;
  if (needle !== '' && entry.description.toLowerCase().includes(needle)) return 5;
  return null;
}

/**
 * Search the MIME reference by full MIME type, type prefix, file extension or
 * keyword. Matching is case-insensitive, a leading dot on an extension is
 * ignored ("png" and ".png" both find image/png), and an empty query returns
 * every entry sorted alphabetically by MIME type. Exact MIME matches come
 * first, followed by prefix, extension, substring and keyword matches.
 */
export function lookupMimeTypes(query: string): MimeTypeEntry[] {
  const trimmed = query.trim().toLowerCase();
  const needle = trimmed.replace(/^\.+/, '');
  if (trimmed === '') return [...MIME_TYPES].sort(compareByType);

  const ranked: Array<{ entry: MimeTypeEntry; rank: number }> = [];
  for (const entry of MIME_TYPES) {
    const rank = rankMimeMatch(entry, trimmed, needle);
    if (rank !== null) ranked.push({ entry, rank });
  }
  ranked.sort((a, b) => a.rank - b.rank || compareByType(a.entry, b.entry));
  return ranked.map((item) => item.entry);
}
