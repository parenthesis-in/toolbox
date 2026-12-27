/**
 * Pure file-extension reference data and search — no React, no DOM.
 *
 * FILE_EXTENSIONS is a curated set of common extensions across twelve
 * categories. Each record stores the extension without its dot in lowercase,
 * a human name, the MIME type usually reported for it, and a one-line note.
 * Some formats have no single registered MIME type; those records name the
 * value browsers and servers most commonly use and say so in the description.
 */

export const EXTENSION_CATEGORIES = [
  'Documents',
  'Images',
  'Audio',
  'Video',
  'Archives',
  'Code',
  'Data & Config',
  'Fonts',
  '3D & CAD',
  'Executables & Disk',
  'Web',
  'Other',
] as const;

export type ExtensionCategory = (typeof EXTENSION_CATEGORIES)[number];

export interface FileExtensionEntry {
  /** Lowercase extension without a leading dot, e.g. "pdf". */
  ext: string;
  /** Human-readable type name, e.g. "PDF document". */
  name: string;
  /** MIME type most commonly associated with the extension. */
  mime: string;
  category: ExtensionCategory;
  /** Short, plain-language description of what the file holds. */
  description: string;
}

export const FILE_EXTENSIONS: ReadonlyArray<FileExtensionEntry> = [
  /* ----------------------------- Documents ----------------------------- */
  { ext: 'pdf', name: 'PDF document', mime: 'application/pdf', category: 'Documents', description: 'Fixed-layout document that keeps fonts, images and page breaks intact.' },
  { ext: 'doc', name: 'Word document (legacy)', mime: 'application/msword', category: 'Documents', description: 'Legacy Microsoft Word document; the binary format replaced by DOCX in Office 2007.' },
  { ext: 'docx', name: 'Word document', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', category: 'Documents', description: 'Microsoft Word document stored as XML inside a ZIP container.' },
  { ext: 'odt', name: 'OpenDocument text', mime: 'application/vnd.oasis.opendocument.text', category: 'Documents', description: 'OpenDocument text file from LibreOffice Writer or a Google Docs export.' },
  { ext: 'rtf', name: 'Rich Text Format document', mime: 'application/rtf', category: 'Documents', description: 'Rich Text Format document with basic styling that most word processors open.' },
  { ext: 'txt', name: 'Plain text file', mime: 'text/plain', category: 'Documents', description: 'Plain text file with no formatting beyond line breaks.' },
  { ext: 'md', name: 'Markdown document', mime: 'text/markdown', category: 'Documents', description: 'Markdown document with lightweight markup for headings, lists and links.' },
  { ext: 'tex', name: 'LaTeX source', mime: 'application/x-tex', category: 'Documents', description: 'LaTeX source file compiled into typeset PDF documents.' },
  { ext: 'pages', name: 'Apple Pages document', mime: 'application/vnd.apple.pages', category: 'Documents', description: 'Apple Pages document; the newer package format is a ZIP bundle.' },
  { ext: 'xls', name: 'Excel workbook (legacy)', mime: 'application/vnd.ms-excel', category: 'Documents', description: 'Legacy Microsoft Excel workbook in the binary BIFF format.' },
  { ext: 'xlsx', name: 'Excel workbook', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', category: 'Documents', description: 'Microsoft Excel workbook stored as XML inside a ZIP container.' },
  { ext: 'ods', name: 'OpenDocument spreadsheet', mime: 'application/vnd.oasis.opendocument.spreadsheet', category: 'Documents', description: 'OpenDocument spreadsheet used by LibreOffice Calc and similar suites.' },
  { ext: 'ppt', name: 'PowerPoint presentation (legacy)', mime: 'application/vnd.ms-powerpoint', category: 'Documents', description: 'Legacy Microsoft PowerPoint presentation in the binary format.' },
  { ext: 'pptx', name: 'PowerPoint presentation', mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', category: 'Documents', description: 'Microsoft PowerPoint presentation stored as XML inside a ZIP container.' },
  { ext: 'odp', name: 'OpenDocument presentation', mime: 'application/vnd.oasis.opendocument.presentation', category: 'Documents', description: 'OpenDocument slideshow from LibreOffice Impress.' },
  { ext: 'epub', name: 'EPUB e-book', mime: 'application/epub+zip', category: 'Documents', description: 'EPUB e-book package that reflows text to fit the reader screen.' },
  { ext: 'mobi', name: 'Mobipocket e-book', mime: 'application/x-mobipocket-ebook', category: 'Documents', description: 'Older Mobipocket e-book format read by classic Kindle devices and apps.' },
  { ext: 'azw3', name: 'Kindle Format 8 e-book', mime: 'application/vnd.amazon.ebook', category: 'Documents', description: 'Kindle Format 8 e-book with better layout and font support than MOBI.' },
  { ext: 'csv', name: 'Comma-separated values', mime: 'text/csv', category: 'Documents', description: 'Comma-separated values: one table row per line, commas between fields.' },
  { ext: 'tsv', name: 'Tab-separated values', mime: 'text/tab-separated-values', category: 'Documents', description: 'Tab-separated values, handy when fields themselves contain commas.' },
  { ext: 'log', name: 'Log file', mime: 'text/plain', category: 'Documents', description: 'Plain-text log written by applications, servers or scripts.' },
  { ext: 'eml', name: 'Email message', mime: 'message/rfc822', category: 'Documents', description: 'Saved email message in the MIME-based RFC 822 format.' },
  { ext: 'msg', name: 'Outlook message', mime: 'application/vnd.ms-outlook', category: 'Documents', description: 'Microsoft Outlook email message saved as a single file.' },
  { ext: 'vcf', name: 'vCard contact', mime: 'text/vcard', category: 'Documents', description: 'vCard contact card holding a name, phone numbers and email addresses.' },
  { ext: 'ics', name: 'iCalendar file', mime: 'text/calendar', category: 'Documents', description: 'iCalendar file for events, reminders and meeting invitations.' },
  { ext: 'djvu', name: 'DjVu document', mime: 'image/vnd.djvu', category: 'Documents', description: 'Compressed scanned-document format that stores page images in layers.' },
  { ext: 'xps', name: 'XPS document', mime: 'application/vnd.ms-xpsdocument', category: 'Documents', description: 'XML Paper Specification document, Microsoft’s fixed-layout rival to PDF.' },

  /* ------------------------------ Images ------------------------------- */
  { ext: 'jpg', name: 'JPEG image', mime: 'image/jpeg', category: 'Images', description: 'Lossy compressed photograph; the most widely accepted image format.' },
  { ext: 'jpeg', name: 'JPEG image (long extension)', mime: 'image/jpeg', category: 'Images', description: 'Long-form spelling of JPEG, identical in content to a .jpg file.' },
  { ext: 'png', name: 'PNG image', mime: 'image/png', category: 'Images', description: 'Lossless raster image with transparency, sharp edges and crisp text.' },
  { ext: 'gif', name: 'GIF image', mime: 'image/gif', category: 'Images', description: 'Small palette-based image format that supports simple animation loops.' },
  { ext: 'webp', name: 'WebP image', mime: 'image/webp', category: 'Images', description: 'Google image format offering lossy or lossless compression for the web.' },
  { ext: 'svg', name: 'SVG vector image', mime: 'image/svg+xml', category: 'Images', description: 'Scalable vector graphic described in XML; stays sharp at any zoom level.' },
  { ext: 'avif', name: 'AVIF image', mime: 'image/avif', category: 'Images', description: 'AV1-based image format with strong compression at low file sizes.' },
  { ext: 'heic', name: 'HEIC image', mime: 'image/heic', category: 'Images', description: 'High-efficiency image container used by iPhone and iPad cameras.' },
  { ext: 'heif', name: 'HEIF image', mime: 'image/heif', category: 'Images', description: 'HEIF container for photos and image sequences built on modern codecs.' },
  { ext: 'bmp', name: 'Bitmap image', mime: 'image/bmp', category: 'Images', description: 'Uncompressed Windows bitmap image where every pixel is stored as-is.' },
  { ext: 'tif', name: 'TIFF image', mime: 'image/tiff', category: 'Images', description: 'TIFF image used in scanning, print and professional photography.' },
  { ext: 'tiff', name: 'TIFF image (long extension)', mime: 'image/tiff', category: 'Images', description: 'Long-form spelling of TIFF, common for archival and print-ready images.' },
  { ext: 'ico', name: 'Icon file', mime: 'image/vnd.microsoft.icon', category: 'Images', description: 'Icon file that can hold several small images, used for favicons.' },
  { ext: 'psd', name: 'Photoshop document', mime: 'image/vnd.adobe.photoshop', category: 'Images', description: 'Adobe Photoshop document that keeps layers and editing history.' },
  { ext: 'ai', name: 'Adobe Illustrator artwork', mime: 'application/postscript', category: 'Images', description: 'Adobe Illustrator vector artwork, saved in a PostScript-compatible format.' },
  { ext: 'eps', name: 'Encapsulated PostScript', mime: 'application/postscript', category: 'Images', description: 'Encapsulated PostScript file for vector logos and print graphics.' },
  { ext: 'xcf', name: 'GIMP project', mime: 'image/x-xcf', category: 'Images', description: 'GIMP project file that keeps layers, masks and paths.' },
  { ext: 'dng', name: 'Digital Negative (raw image)', mime: 'image/x-adobe-dng', category: 'Images', description: 'Digital Negative, an open raw photo format from Adobe.' },
  { ext: 'cr2', name: 'Canon raw image', mime: 'image/x-canon-cr2', category: 'Images', description: 'Canon camera raw image holding unprocessed sensor data.' },
  { ext: 'nef', name: 'Nikon raw image', mime: 'image/x-nikon-nef', category: 'Images', description: 'Nikon camera raw image holding unprocessed sensor data.' },
  { ext: 'jxl', name: 'JPEG XL image', mime: 'image/jxl', category: 'Images', description: 'JPEG XL image format built for efficient lossless and lossy compression.' },
  { ext: 'apng', name: 'Animated PNG', mime: 'image/apng', category: 'Images', description: 'Animated PNG that keeps full-colour transparency in every frame.' },

  /* ------------------------------- Audio ------------------------------- */
  { ext: 'mp3', name: 'MP3 audio', mime: 'audio/mpeg', category: 'Audio', description: 'MPEG audio layer III, the dominant lossy music format for decades.' },
  { ext: 'wav', name: 'WAV audio', mime: 'audio/wav', category: 'Audio', description: 'Uncompressed PCM audio in a Microsoft WAVE container.' },
  { ext: 'flac', name: 'FLAC audio', mime: 'audio/flac', category: 'Audio', description: 'Free Lossless Audio Codec that shrinks audio without losing quality.' },
  { ext: 'aac', name: 'AAC audio', mime: 'audio/aac', category: 'Audio', description: 'Advanced Audio Coding, the lossy codec behind most M4A files and streams.' },
  { ext: 'ogg', name: 'Ogg audio', mime: 'audio/ogg', category: 'Audio', description: 'Ogg container usually carrying Vorbis or Opus audio.' },
  { ext: 'oga', name: 'Ogg audio (audio only)', mime: 'audio/ogg', category: 'Audio', description: 'Ogg audio file, the audio-only sibling of OGV video.' },
  { ext: 'opus', name: 'Opus audio', mime: 'audio/opus', category: 'Audio', description: 'Opus audio stream; efficient for speech and music at low bitrates.' },
  { ext: 'm4a', name: 'MPEG-4 audio', mime: 'audio/mp4', category: 'Audio', description: 'MPEG-4 audio file, typically AAC encoded inside an MP4 container.' },
  { ext: 'wma', name: 'Windows Media Audio', mime: 'audio/x-ms-wma', category: 'Audio', description: 'Windows Media Audio, a proprietary lossy format from Microsoft.' },
  { ext: 'aiff', name: 'AIFF audio', mime: 'audio/aiff', category: 'Audio', description: 'Audio Interchange File Format, an uncompressed format from Apple.' },
  { ext: 'mid', name: 'MIDI file', mime: 'audio/midi', category: 'Audio', description: 'MIDI file storing musical notes and instrument instructions, not recorded sound.' },
  { ext: 'midi', name: 'MIDI file (long extension)', mime: 'audio/midi', category: 'Audio', description: 'Long-form spelling of MIDI, carrying the same note-based music data.' },
  { ext: 'amr', name: 'AMR audio', mime: 'audio/amr', category: 'Audio', description: 'Adaptive Multi-Rate audio, a narrowband speech codec from mobile phones.' },
  { ext: 'm3u', name: 'MP3 URL playlist', mime: 'audio/x-mpegurl', category: 'Audio', description: 'Plain-text playlist that points to audio files or streams.' },
  { ext: 'weba', name: 'WebM audio', mime: 'audio/webm', category: 'Audio', description: 'WebM container holding audio only, usually Opus or Vorbis.' },

  /* ------------------------------- Video ------------------------------- */
  { ext: 'mp4', name: 'MP4 video', mime: 'video/mp4', category: 'Video', description: 'MPEG-4 video container, the standard for web video and downloads.' },
  { ext: 'webm', name: 'WebM video', mime: 'video/webm', category: 'Video', description: 'Royalty-free video container designed for HTML5 playback.' },
  { ext: 'ogv', name: 'Ogg video', mime: 'video/ogg', category: 'Video', description: 'Ogg video file, typically Theora or VP8 video inside an Ogg container.' },
  { ext: 'mov', name: 'QuickTime movie', mime: 'video/quicktime', category: 'Video', description: 'QuickTime movie from Apple, usually carrying H.264 or HEVC video.' },
  { ext: 'avi', name: 'AVI video', mime: 'video/x-msvideo', category: 'Video', description: 'Older Windows video container that pairs many codecs with a simple index.' },
  { ext: 'mkv', name: 'Matroska video', mime: 'video/x-matroska', category: 'Video', description: 'Matroska video that can hold nearly any codec, audio track or subtitle.' },
  { ext: 'wmv', name: 'Windows Media Video', mime: 'video/x-ms-wmv', category: 'Video', description: 'Windows Media Video, a proprietary format from Microsoft.' },
  { ext: 'flv', name: 'Flash video', mime: 'video/x-flv', category: 'Video', description: 'Flash video container once used by streaming sites before HTML5.' },
  { ext: 'm4v', name: 'Apple MP4 video', mime: 'video/x-m4v', category: 'Video', description: 'Apple video file based on MP4, sometimes wrapped in FairPlay DRM.' },
  { ext: 'mpg', name: 'MPEG video', mime: 'video/mpeg', category: 'Video', description: 'MPEG program stream video from older camcorders and DVD rips.' },
  { ext: 'mpeg', name: 'MPEG video (long extension)', mime: 'video/mpeg', category: 'Video', description: 'Long-form spelling of MPEG video, identical to the .mpg container.' },
  { ext: 'm3u8', name: 'HLS playlist', mime: 'application/vnd.apple.mpegurl', category: 'Video', description: 'UTF-8 playlist that drives HLS adaptive streaming.' },
  { ext: '3gp', name: '3GPP video', mime: 'video/3gpp', category: 'Video', description: '3GPP video made for older mobile phones, a simplified MP4.' },
  { ext: 'asf', name: 'Advanced Systems Format', mime: 'video/x-ms-asf', category: 'Video', description: 'Advanced Systems Format, a Microsoft container for streaming media.' },

  /* ----------------------------- Archives ------------------------------ */
  { ext: 'zip', name: 'ZIP archive', mime: 'application/zip', category: 'Archives', description: 'ZIP archive with lossless compression; opens on every desktop and phone.' },
  { ext: 'rar', name: 'RAR archive', mime: 'application/vnd.rar', category: 'Archives', description: 'RAR archive with strong compression; needs a dedicated extractor.' },
  { ext: '7z', name: '7-Zip archive', mime: 'application/x-7z-compressed', category: 'Archives', description: '7-Zip archive using LZMA or LZMA2, often the smallest option.' },
  { ext: 'tar', name: 'Tape archive', mime: 'application/x-tar', category: 'Archives', description: 'Tape archive that bundles files and folders without compressing them.' },
  { ext: 'gz', name: 'Gzip archive', mime: 'application/gzip', category: 'Archives', description: 'Gzip-compressed single file, usually a compressed tarball or log.' },
  { ext: 'tgz', name: 'Gzipped tar archive', mime: 'application/gzip', category: 'Archives', description: 'Shorthand for a tar archive that has been compressed with gzip.' },
  { ext: 'bz2', name: 'Bzip2 archive', mime: 'application/x-bzip2', category: 'Archives', description: 'Bzip2-compressed file, slower than gzip but usually smaller.' },
  { ext: 'xz', name: 'XZ archive', mime: 'application/x-xz', category: 'Archives', description: 'XZ-compressed file using LZMA2 for very high compression ratios.' },
  { ext: 'zst', name: 'Zstandard archive', mime: 'application/zstd', category: 'Archives', description: 'Zstandard-compressed file that trades a little size for fast speed.' },
  { ext: 'cab', name: 'Windows Cabinet archive', mime: 'application/vnd.ms-cab-compressed', category: 'Archives', description: 'Microsoft Cabinet archive used for Windows software installers.' },
  { ext: 'jar', name: 'Java archive', mime: 'application/java-archive', category: 'Archives', description: 'Java archive: a ZIP file with a manifest and compiled classes.' },

  /* ------------------------------- Code -------------------------------- */
  { ext: 'js', name: 'JavaScript file', mime: 'text/javascript', category: 'Code', description: 'JavaScript source file executed by browsers and Node.js.' },
  { ext: 'mjs', name: 'JavaScript module', mime: 'text/javascript', category: 'Code', description: 'ES module JavaScript file with import and export syntax.' },
  { ext: 'cjs', name: 'CommonJS module', mime: 'text/javascript', category: 'Code', description: 'CommonJS JavaScript file that uses require and module.exports.' },
  { ext: 'jsx', name: 'React JSX file', mime: 'text/jsx', category: 'Code', description: 'React component source using JSX syntax alongside JavaScript.' },
  { ext: 'ts', name: 'TypeScript source', mime: 'text/typescript', category: 'Code', description: 'TypeScript source; browsers cannot run it without compiling to JavaScript first.' },
  { ext: 'py', name: 'Python script', mime: 'text/x-python', category: 'Code', description: 'Python source script or module.' },
  { ext: 'rb', name: 'Ruby script', mime: 'text/x-ruby', category: 'Code', description: 'Ruby source file, often a script, library or Rails component.' },
  { ext: 'java', name: 'Java source', mime: 'text/x-java-source', category: 'Code', description: 'Java source file compiled into bytecode for the JVM.' },
  { ext: 'c', name: 'C source', mime: 'text/x-c', category: 'Code', description: 'C source file compiled by a native compiler such as GCC or Clang.' },
  { ext: 'h', name: 'C or C++ header', mime: 'text/x-c', category: 'Code', description: 'C or C++ header file declaring functions, types and constants.' },
  { ext: 'cpp', name: 'C++ source', mime: 'text/x-c++src', category: 'Code', description: 'C++ source file with classes, templates and namespaces.' },
  { ext: 'cs', name: 'C# source', mime: 'text/x-csharp', category: 'Code', description: 'C# source file for .NET applications and Unity scripts.' },
  { ext: 'go', name: 'Go source', mime: 'text/x-go', category: 'Code', description: 'Go source file compiled into a single native binary.' },
  { ext: 'rs', name: 'Rust source', mime: 'text/x-rust', category: 'Code', description: 'Rust source file compiled with Cargo and rustc.' },
  { ext: 'php', name: 'PHP script', mime: 'application/x-httpd-php', category: 'Code', description: 'PHP server-side script embedded in web pages.' },
  { ext: 'swift', name: 'Swift source', mime: 'text/x-swift', category: 'Code', description: 'Swift source file for iOS, macOS and other Apple platforms.' },
  { ext: 'kt', name: 'Kotlin source', mime: 'text/x-kotlin', category: 'Code', description: 'Kotlin source file for Android, JVM and multiplatform projects.' },
  { ext: 'sql', name: 'SQL script', mime: 'application/sql', category: 'Code', description: 'Structured Query Language script for creating or querying databases.' },
  { ext: 'sh', name: 'Shell script', mime: 'application/x-sh', category: 'Code', description: 'POSIX shell script for automating Unix and Linux tasks.' },
  { ext: 'pl', name: 'Perl script', mime: 'text/x-perl', category: 'Code', description: 'Perl script used for text processing and system administration.' },
  { ext: 'lua', name: 'Lua script', mime: 'text/x-lua', category: 'Code', description: 'Lua script used in games, embedded systems and configuration.' },

  /* --------------------------- Data & Config --------------------------- */
  { ext: 'json', name: 'JSON data', mime: 'application/json', category: 'Data & Config', description: 'JSON data interchange format built from objects, arrays and primitives.' },
  { ext: 'xml', name: 'XML document', mime: 'application/xml', category: 'Data & Config', description: 'XML document with custom tags describing structured data.' },
  { ext: 'yaml', name: 'YAML file', mime: 'application/yaml', category: 'Data & Config', description: 'YAML configuration or data file that reads cleanly as indented text.' },
  { ext: 'yml', name: 'YAML file (short extension)', mime: 'application/yaml', category: 'Data & Config', description: 'Short extension for YAML, identical in content to a .yaml file.' },
  { ext: 'toml', name: 'TOML configuration', mime: 'application/toml', category: 'Data & Config', description: 'TOML configuration file with explicit tables and typed values.' },
  { ext: 'ini', name: 'INI settings file', mime: 'text/plain', category: 'Data & Config', description: 'INI settings file of sections and key=value lines; served as plain text.' },
  { ext: 'conf', name: 'Configuration file', mime: 'text/plain', category: 'Data & Config', description: 'Generic configuration file, usually plain text read by a server or app.' },
  { ext: 'sqlite', name: 'SQLite database', mime: 'application/vnd.sqlite3', category: 'Data & Config', description: 'SQLite database file holding tables, indexes and data in one file.' },
  { ext: 'parquet', name: 'Apache Parquet file', mime: 'application/vnd.apache.parquet', category: 'Data & Config', description: 'Apache Parquet columnar data file used in analytics pipelines.' },
  { ext: 'ndjson', name: 'Newline-delimited JSON', mime: 'application/x-ndjson', category: 'Data & Config', description: 'Newline-delimited JSON with one independent JSON value per line.' },
  { ext: 'geojson', name: 'GeoJSON file', mime: 'application/geo+json', category: 'Data & Config', description: 'GeoJSON file describing points, lines and polygons as JSON.' },
  { ext: 'rss', name: 'RSS feed', mime: 'application/rss+xml', category: 'Data & Config', description: 'RSS feed in XML for syndicating news and podcast episodes.' },
  { ext: 'atom', name: 'Atom feed', mime: 'application/atom+xml', category: 'Data & Config', description: 'Atom syndication feed in XML, an alternative to RSS.' },
  { ext: 'pem', name: 'PEM certificate or key', mime: 'application/x-pem-file', category: 'Data & Config', description: 'PEM-encoded certificate, key or bundle stored as Base64 text.' },
  { ext: 'crt', name: 'X.509 certificate', mime: 'application/x-x509-ca-cert', category: 'Data & Config', description: 'X.509 certificate file used to verify TLS servers or sign code.' },
  { ext: 'cer', name: 'X.509 certificate (CER)', mime: 'application/pkix-cert', category: 'Data & Config', description: 'X.509 certificate in binary DER or Base64 form.' },
  { ext: 'gpx', name: 'GPS Exchange file', mime: 'application/gpx+xml', category: 'Data & Config', description: 'GPS Exchange Format for tracks, routes and waypoints.' },
  { ext: 'kml', name: 'Keyhole Markup Language', mime: 'application/vnd.google-earth.kml+xml', category: 'Data & Config', description: 'Keyhole Markup Language placemarks for Google Earth.' },
  { ext: 'kmz', name: 'Compressed KML', mime: 'application/vnd.google-earth.kmz', category: 'Data & Config', description: 'Zipped KML file bundling placemarks with icons and overlays.' },

  /* ------------------------------- Fonts ------------------------------- */
  { ext: 'woff', name: 'WOFF font', mime: 'font/woff', category: 'Fonts', description: 'Web Open Font Format, a compressed font designed for web pages.' },
  { ext: 'woff2', name: 'WOFF2 font', mime: 'font/woff2', category: 'Fonts', description: 'Second-generation WOFF with Brotli compression, now the web default.' },
  { ext: 'ttf', name: 'TrueType font', mime: 'font/ttf', category: 'Fonts', description: 'TrueType font installed on desktops and embedded in documents.' },
  { ext: 'otf', name: 'OpenType font', mime: 'font/otf', category: 'Fonts', description: 'OpenType font supporting advanced typography and large character sets.' },
  { ext: 'eot', name: 'Embedded OpenType font', mime: 'application/vnd.ms-fontobject', category: 'Fonts', description: 'Embedded OpenType font created for Internet Explorer.' },

  /* ------------------------------ 3D & CAD ----------------------------- */
  { ext: 'stl', name: 'STL 3D model', mime: 'model/stl', category: '3D & CAD', description: 'Stereolithography mesh of triangles, the usual format for 3D printing.' },
  { ext: 'obj', name: 'Wavefront OBJ model', mime: 'model/obj', category: '3D & CAD', description: 'Wavefront OBJ 3D model storing geometry, UVs and material references.' },
  { ext: 'fbx', name: 'Autodesk FBX scene', mime: 'application/octet-stream', category: '3D & CAD', description: 'Autodesk FBX scene with geometry, rigs and animation; served as binary data.' },
  { ext: 'gltf', name: 'glTF 3D model', mime: 'model/gltf+json', category: '3D & CAD', description: 'glTF 3D scene in JSON with external buffers and textures.' },
  { ext: 'glb', name: 'glTF binary model', mime: 'model/gltf-binary', category: '3D & CAD', description: 'Binary glTF that packs geometry and textures into a single file.' },
  { ext: 'dae', name: 'COLLADA 3D model', mime: 'model/vnd.collada+xml', category: '3D & CAD', description: 'COLLADA 3D scene in XML, supported by many modelling tools.' },
  { ext: 'usdz', name: 'USDZ AR package', mime: 'model/vnd.usdz+zip', category: '3D & CAD', description: 'Universal Scene Description package used by AR Quick Look.' },
  { ext: 'step', name: 'STEP CAD model', mime: 'model/step', category: '3D & CAD', description: 'STEP CAD exchange file carrying precise solid geometry.' },
  { ext: 'iges', name: 'IGES CAD model', mime: 'model/iges', category: '3D & CAD', description: 'IGES CAD exchange format from the 1980s, still seen in engineering.' },
  { ext: '3mf', name: '3D Manufacturing Format', mime: 'model/3mf', category: '3D & CAD', description: '3D Manufacturing Format for 3D printing with colours and materials.' },
  { ext: 'dwg', name: 'AutoCAD drawing', mime: 'image/vnd.dwg', category: '3D & CAD', description: 'AutoCAD drawing with layers, blocks and dimensions.' },
  { ext: 'dxf', name: 'AutoCAD DXF drawing', mime: 'image/vnd.dxf', category: '3D & CAD', description: 'Drawing Exchange Format for CAD drawings, stored as text or binary.' },
  { ext: 'blend', name: 'Blender project', mime: 'application/x-blender', category: '3D & CAD', description: 'Blender project file with scenes, objects and settings.' },

  /* -------------------------- Executables & Disk ----------------------- */
  { ext: 'exe', name: 'Windows executable', mime: 'application/vnd.microsoft.portable-executable', category: 'Executables & Disk', description: 'Windows program or installer that runs native machine code.' },
  { ext: 'dll', name: 'Windows library', mime: 'application/vnd.microsoft.portable-executable', category: 'Executables & Disk', description: 'Windows dynamic-link library loaded by programs at run time.' },
  { ext: 'apk', name: 'Android package', mime: 'application/vnd.android.package-archive', category: 'Executables & Disk', description: 'Android application package installed on phones and tablets.' },
  { ext: 'deb', name: 'Debian package', mime: 'application/vnd.debian.binary-package', category: 'Executables & Disk', description: 'Debian software package for Debian, Ubuntu and their derivatives.' },
  { ext: 'rpm', name: 'RPM package', mime: 'application/x-rpm', category: 'Executables & Disk', description: 'RPM software package for Fedora, RHEL and openSUSE.' },
  { ext: 'msi', name: 'Windows Installer package', mime: 'application/x-msi', category: 'Executables & Disk', description: 'Windows Installer package that guides and records an installation.' },
  { ext: 'dmg', name: 'Apple disk image', mime: 'application/x-apple-diskimage', category: 'Executables & Disk', description: 'Apple disk image used to distribute macOS applications.' },
  { ext: 'iso', name: 'ISO disc image', mime: 'application/x-iso9660-image', category: 'Executables & Disk', description: 'ISO 9660 disc image of a CD, DVD or bootable installer.' },
  { ext: 'bin', name: 'Binary file or disc image', mime: 'application/octet-stream', category: 'Executables & Disk', description: 'Raw binary data or a disc image, usually downloaded rather than opened.' },
  { ext: 'class', name: 'Java class file', mime: 'application/java-vm', category: 'Executables & Disk', description: 'Compiled Java class file containing JVM bytecode.' },

  /* -------------------------------- Web -------------------------------- */
  { ext: 'html', name: 'HTML document', mime: 'text/html', category: 'Web', description: 'HTML web page markup with tags, text and links.' },
  { ext: 'htm', name: 'HTML document (short extension)', mime: 'text/html', category: 'Web', description: 'Older three-letter form of HTML, usually served the same way.' },
  { ext: 'css', name: 'CSS stylesheet', mime: 'text/css', category: 'Web', description: 'Cascading Style Sheets file that styles HTML elements.' },
  { ext: 'scss', name: 'Sass stylesheet (SCSS syntax)', mime: 'text/x-scss', category: 'Web', description: 'Sass stylesheet with variables, nesting and mixins, compiled to CSS.' },
  { ext: 'sass', name: 'Sass stylesheet (indented syntax)', mime: 'text/x-sass', category: 'Web', description: 'Indented-syntax Sass stylesheet, compiled into CSS.' },
  { ext: 'less', name: 'Less stylesheet', mime: 'text/less', category: 'Web', description: 'Less stylesheet with variables and mixins that compiles to CSS.' },
  { ext: 'wasm', name: 'WebAssembly module', mime: 'application/wasm', category: 'Web', description: 'WebAssembly binary module that runs near-native code in browsers.' },
  { ext: 'manifest', name: 'Web app manifest', mime: 'application/manifest+json', category: 'Web', description: 'Web app manifest in JSON describing name, icons and display mode.' },
  { ext: 'webmanifest', name: 'Web app manifest (standard extension)', mime: 'application/manifest+json', category: 'Web', description: 'Web app manifest used to install a PWA on phones and desktops.' },
  { ext: 'xhtml', name: 'XHTML document', mime: 'application/xhtml+xml', category: 'Web', description: 'XHTML document: HTML written as well-formed XML.' },
  { ext: 'map', name: 'Source map', mime: 'application/json', category: 'Web', description: 'Source map in JSON linking minified code back to original sources.' },

  /* ------------------------------- Other ------------------------------- */
  { ext: 'torrent', name: 'BitTorrent metainfo', mime: 'application/x-bittorrent', category: 'Other', description: 'BitTorrent metainfo file pointing to trackers and file piece hashes.' },
  { ext: 'bak', name: 'Backup file', mime: 'application/octet-stream', category: 'Other', description: 'Backup copy of a file, often created before an edit or upgrade.' },
  { ext: 'tmp', name: 'Temporary file', mime: 'application/octet-stream', category: 'Other', description: 'Temporary file created by a program and usually deleted on exit.' },
  { ext: 'swf', name: 'Shockwave Flash movie', mime: 'application/x-shockwave-flash', category: 'Other', description: 'Shockwave Flash animation from the pre-HTML5 web.' },
  { ext: 'db', name: 'Generic database file', mime: 'application/octet-stream', category: 'Other', description: 'Generic database file; the program that created it decides the format.' },
];

/** Compare two entries alphabetically by extension, then by name. */
function compareByExtension(a: FileExtensionEntry, b: FileExtensionEntry): number {
  if (a.ext !== b.ext) return a.ext < b.ext ? -1 : 1;
  if (a.name !== b.name) return a.name < b.name ? -1 : 1;
  return 0;
}

/**
 * Rank how well one entry matches a normalised query. Lower is better; null
 * means no match. An exact extension hit always wins, then prefix hits, then
 * entries whose name contains the query, then partial extension hits, and
 * finally anything matching MIME type, category or description.
 */
function rankExtensionMatch(entry: FileExtensionEntry, needle: string): number | null {
  if (entry.ext === needle) return 0;
  if (entry.ext.startsWith(needle)) return 1;
  if (entry.name.toLowerCase().includes(needle)) return 2;
  if (entry.ext.includes(needle)) return 3;
  if (
    entry.mime.toLowerCase().includes(needle) ||
    entry.category.toLowerCase().includes(needle) ||
    entry.description.toLowerCase().includes(needle)
  ) {
    return 4;
  }
  return null;
}

/**
 * Search the extension reference by extension, name, MIME type, category or
 * description. Matching is case-insensitive and tolerates a leading dot, so
 * "pdf", ".pdf" and "PDF" behave the same. An empty query returns every entry
 * in alphabetical order; other queries return exact extension matches first,
 * then the remaining hits alphabetically.
 */
export function lookupFileExtensions(query: string): FileExtensionEntry[] {
  const trimmed = query.trim().toLowerCase();
  const needle = trimmed.replace(/^\.+/, '');
  if (needle === '') return [...FILE_EXTENSIONS].sort(compareByExtension);

  const ranked: Array<{ entry: FileExtensionEntry; rank: number }> = [];
  for (const entry of FILE_EXTENSIONS) {
    const rank = rankExtensionMatch(entry, needle);
    if (rank !== null) ranked.push({ entry, rank });
  }
  ranked.sort((a, b) => a.rank - b.rank || compareByExtension(a.entry, b.entry));
  return ranked.map((item) => item.entry);
}

/** Extensions grouped under a category, in dataset order. */
export function extensionsInCategory(category: ExtensionCategory): FileExtensionEntry[] {
  return FILE_EXTENSIONS.filter((entry) => entry.category === category);
}
