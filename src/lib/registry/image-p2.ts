import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * Image tools, part B (Phase 2, 4 tools): Blur Image, Rotate Image, Image Metadata Viewer, Favicon Generator.
 *   - image-blur
 *   - image-rotate
 *   - image-metadata-viewer
 *   - favicon-generator
 */
export const imageP2Tools: ToolEntry[] = [
  {
    slug: 'image-blur',
    name: 'Blur Image',
    category: 'image',
    title: buildToolTitle('Blur Image', 'image'),
    description:
      'Use this free blur image tool to soften faces, licence plates or busy backgrounds with a live canvas preview, then download PNG, JPEG or WebP — no upload.',
    nameHi: 'इमेज ब्लर टूल',
    descriptionHi: 'इस मुफ़्त ब्लर टूल से चेहरे, नंबर प्लेट या व्यस्त बैकग्राउंड धुंधले करें। लाइव कैनवास प्रीव्यू देखें और PNG, JPEG या WebP में डाउनलोड करें—बिना अपलोड।',
    keywords: ['blur image', 'blur photo online', 'blur face in photo', 'gaussian blur image', 'blur part of an image', 'blur background online'],
    primaryKeyword: 'blur image',
    intro:
      'Soften a photo, hide a face or quieten a busy background with this free blur image tool. Drop in a PNG, JPEG or WebP file up to 20 MB, slide the radius from 0 to 40 pixels and watch the preview refresh. Export the blurred result as PNG, JPEG or WebP without sending the picture anywhere.',
    about: [
      'Blurring is drawn with the browser’s own canvas engine. Your picture is loaded into an off-screen canvas at its original size, the context filter is set to blur(Npx) and the image is painted once, so the Gaussian softening is baked into real pixels before export. A short pause after each slider move keeps large photos responsive, and a request counter discards stale renders.',
      'Two details explain most surprises. A canvas blur samples pixels from beyond the image border, so at higher radii the outer edge can look soft or fade: PNG and WebP keep that as transparency, while JPEG output is painted on a white backdrop first. Blur cost also grows with radius and pixel count, so a 20-megapixel photo at 40 px may take a second or two on a phone.',
      'Output format drives both size and character. PNG stores every blurred pixel losslessly and keeps transparency, which suits screenshots and graphics. JPEG is usually smallest for photographs and WebP often beats both; the lossy pair share a quality slider from 50% to 95%. Nothing leaves the tab: no pixel, file name or EXIF block is transmitted, and the page plus its cached code chunk work offline after one online visit.',
    ],
    features: [
      'Upload a PNG, JPEG or WebP picture up to 20 MB and blur it in your browser',
      'Radius slider from 0 to 40 pixels with a debounced live preview',
      'Export as lossless PNG or lossy JPEG and WebP with a 50–95% quality slider',
      'White backdrop painted before blurring when the output format is JPEG',
      'Before and after file sizes with the percentage change',
      'Download named like photo-blurred.jpg, photo-blurred.png or photo-blurred.webp',
    ],
    howTo: [
      'Drop a PNG, JPEG or WebP file into the box above, or click it to browse for a picture.',
      'Drag the Blur radius slider: 0 px keeps the picture sharp, while 8–40 px softens it progressively.',
      'Pick PNG, JPEG or WebP under Output format and adjust Quality for the lossy options.',
      'Wait briefly for the preview, size cards and Download button to update.',
      'Click Download blurred image to save the file, for example photo-blurred.jpg.',
    ],
    faq: [
      {
        q: 'How do I blur an image on my device?',
        a: 'Choose a PNG, JPEG or WebP file, drag the radius slider, check the preview, pick an output format and press Download. The blur is rendered in your browser, so there is no queue, sign-up or upload step.',
      },
      {
        q: 'What blur radius hides a face or licence plate?',
        a: 'For small details such as a number plate, 12–20 px usually obscures the characters, while faces and house numbers often need 25–40 px at full resolution. Inspect the preview at 100% zoom, because mild blur can sometimes be reversed.',
      },
      {
        q: 'Why do the edges look soft or faded after blurring?',
        a: 'A blur averages each pixel with its neighbours, and pixels just outside the picture act as transparent, so the border fades slightly at large radii. JPEG exports sit on a white backdrop; pick PNG or WebP only when you want see-through edges.',
      },
      {
        q: 'Is the blur baked into the downloaded file?',
        a: 'Yes. The filter is applied to the canvas pixels before encoding, so the downloaded PNG, JPEG or WebP contains genuinely blurred pixels. Nothing relies on a CSS overlay that could disappear when the file is opened elsewhere.',
      },
      {
        q: 'Should I export a blurred photo as PNG, JPEG or WebP?',
        a: 'JPEG gives dependable compatibility and small files for photos. WebP usually comes out smallest while supporting transparency, and PNG is lossless but heavy for photographs. JPEG and WebP let you trade detail for size with the quality slider.',
      },
      {
        q: 'Why does a large radius take longer on high-resolution photos?',
        a: 'Blurring touches every pixel, and a wider radius reads from a larger neighbourhood, so a 20-megapixel image at 40 px is much heavier work than a small screenshot at 8 px. Rendering pauses briefly after each slider move.',
      },
      {
        q: 'Can I blur images offline with this tool?',
        a: 'Once the page and its blurring code have been loaded online at least once, Toolbox caches both and the tool works with no connection. Before that first online use, the interactive chunk is not yet on your device.',
      },
    ],
    related: ['image-compressor', 'image-resizer', 'image-rotate', 'image-format-converter', 'image-metadata-viewer'],
    fileSupport: ['PNG', 'JPEG', 'WebP'],
    maxFileSizeMB: 20,
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'image-rotate',
    name: 'Rotate Image',
    category: 'image',
    title: buildToolTitle('Rotate Image', 'image'),
    description:
      'Rotate image files by 90°, 180° or any fine angle, flip them horizontally or vertically, and download as PNG, JPEG or WebP — free and private in your browser.',
    nameHi: 'इमेज रोटेट टूल',
    descriptionHi: 'इमेज फ़ाइलों को 90°, 180° या किसी भी बारीक कोण पर घुमाएँ, क्षैतिज/लंबवत फ़्लिप करें और PNG, JPEG या WebP के रूप में डाउनलोड करें—ब्राउज़र में मुफ़्त और निजी।',
    keywords: ['rotate image', 'rotate image online', 'rotate photo 90 degrees', 'flip image horizontally', 'straighten image online', 'rotate picture free'],
    primaryKeyword: 'rotate image',
    intro:
      'Turn a sideways phone photo upright or straighten a crooked scan with this free rotate image tool. Drop in a PNG, JPEG or WebP file up to 20 MB, tap −90°, +90° or 180°, or choose any angle from 0 to 360 degrees while the preview updates. Flip horizontally or vertically, pick an output format and download the result.',
    about: [
      'Rotating happens on an off-screen canvas sized to the rotated bounding box. For an angle θ the output width is |w·cos θ| + |h·sin θ| and the height is |w·sin θ| + |h·cos θ|, so nothing is cropped when the picture is not square to the frame. Quarter turns are exact: 90° and 270° swap width and height, while 180° leaves them unchanged. At 45° a 400 × 200 image grows to a 424 × 424 canvas.',
      'To draw, the context is translated to the canvas centre, rotated clockwise by the chosen angle and scaled by −1 on whichever axis you flipped, then the image is painted centred on the origin. Flips act on the source picture in its own frame before the turn. Quick buttons add −90°, +90° or 180° and wrap around 360°, the fine slider covers every whole degree, and Reset adjustments restores the defaults.',
      'Empty corners become transparent in PNG and WebP exports; for JPEG, which has no alpha channel, the canvas is filled white first so those wedges do not turn black. Lossy formats also offer a quality slider from 50% to 95%. Rotating a large photo at an awkward angle can briefly occupy the tab. Decoding and drawing run entirely in your browser, and after the first online visit the page and its code are cached for offline use.',
    ],
    features: [
      'One-tap −90°, +90° and 180° turns plus a fine angle slider from 0 to 360 degrees',
      'Output canvas sized to the rotated bounding box so arbitrary angles never crop corners',
      'Optional horizontal and vertical flips applied to the source before rotation',
      'Export as PNG, JPEG or WebP with a quality slider for the lossy formats',
      'White fill behind empty corners when saving a JPEG',
      'Live preview with output dimensions, file size, size change and Reset adjustments',
    ],
    howTo: [
      'Add a PNG, JPEG or WebP image through the drop zone or the file browser.',
      'Tap −90°, +90° or 180°, or drag the Fine angle slider to set any angle; the current rotation is shown beside it.',
      'Tick Flip horizontal or Flip vertical if the picture also needs mirroring.',
      'Select PNG, JPEG or WebP and adjust Quality when you choose JPEG or WebP.',
      'Check the preview and output dimensions, then press Download rotated image.',
    ],
    faq: [
      {
        q: 'How do I rotate an image by 90 degrees?',
        a: 'Press +90° to turn the picture clockwise or −90° to turn it anticlockwise; each click adds to the current angle and wraps back to 0° after a full turn. The fine slider and preview update at the same time.',
      },
      {
        q: 'Will rotating crop part of my picture?',
        a: 'No. The output canvas grows to the rotated bounding box, so every corner of the original survives. At angles like 45° that box is larger than the picture, leaving empty triangles in the corners that become transparent (PNG or WebP) or white (JPEG).',
      },
      {
        q: 'Why are there empty triangles in the corners at 5 degrees?',
        a: 'A tilted rectangle does not fill its upright bounding box. With PNG or WebP those wedges are transparent; with JPEG they are painted white. Rotating by 90°, 180° or 270° fills the canvas exactly, and the Image Resizer can trim extra space.',
      },
      {
        q: 'What is the difference between −90° and +90°?',
        a: 'The buttons rotate clockwise (+) or anticlockwise (−) as the picture appears on screen. Two +90° clicks equal 180°, and a −90° turn matches +270°; the tool normalises every angle into the range 0° to 359°.',
      },
      {
        q: 'Do flips happen before or after rotation?',
        a: 'Mirroring is applied to the source image in its own coordinate frame first, and the flipped picture is then rotated. That matches most photo editors, so a horizontal flip followed by +90° mirrors the original left to right before turning it.',
      },
      {
        q: 'Can I straighten a slightly tilted scan or document?',
        a: 'Yes. Set the fine slider to a small angle such as 1° to 3° to level a crooked scan, and check the preview. Small corrections add only thin empty corners; export to PNG if you need transparency there or JPEG on white.',
      },
      {
        q: 'Does the rotate tool work offline and keep photos private?',
        a: 'The page is precached when Toolbox is installed, while the rotation chunk is stored on your first online visit. After that, rotating and downloading work without a connection, and no image ever leaves the tab.',
      },
    ],
    related: ['image-resizer', 'image-blur', 'image-format-converter', 'pdf-rotate', 'image-compressor'],
    fileSupport: ['PNG', 'JPEG', 'WebP'],
    maxFileSizeMB: 20,
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'image-metadata-viewer',
    name: 'Image Metadata Viewer',
    category: 'image',
    title: buildToolTitle('Image Metadata Viewer', 'image'),
    description:
      'Inspect EXIF metadata with this free image metadata viewer: camera model, shutter speed, aperture, ISO, GPS coordinates and timestamps, parsed locally.',
    nameHi: 'इमेज मेटाडेटा व्यूअर',
    descriptionHi: 'इस मुफ़्त व्यूअर से EXIF मेटाडेटा जाँचें: कैमरा मॉडल, शटर स्पीड, अपर्चर, ISO, GPS निर्देशांक और टाइमस्टैम्प—सब स्थानीय रूप से पार्स होते हैं।',
    keywords: ['image metadata viewer', 'exif viewer', 'view exif data online', 'photo metadata viewer', 'check image gps location', 'read exif from jpeg'],
    primaryKeyword: 'image metadata viewer',
    intro:
      'See exactly what a photo reveals about where and how it was taken with this free image metadata viewer. Drop in a JPEG, PNG, TIFF, HEIC, AVIF or WebP file up to 30 MB and read camera details, exposure settings, GPS coordinates and file facts in tidy tables. Parsing runs inside your browser tab, so the picture never leaves your device.',
    about: [
      'The viewer combines two sources. Your browser decodes the image to report pixel dimensions, which the tool turns into an aspect ratio and megapixel count alongside name, MIME type, byte size and modified date. Separately, a slim JavaScript library called exifr is downloaded on demand to parse the EXIF block inside JPEG, TIFF, HEIC, AVIF and some PNG files. Tags are sorted into Camera, Capture, GPS location, Image and Other groups, with values translated into familiar forms such as 1/125 s, f/2.8 and 50 mm.',
      'What you find varies enormously by device and app. A photo straight from a phone camera often carries make and model, lens, capture date, exposure triangle, flash status, orientation, colour space and sometimes GPS latitude, longitude and altitude. Messaging apps, social networks and screenshot tools usually strip that block, and screenshots, generated PNGs, SVGs and most WebP files rarely contain readable EXIF, so the tool reports that nothing was found.',
      'Metadata can be more revealing than the picture itself: GPS tags can pinpoint a home or workplace, and timestamps can link anonymous uploads to a device. Because the file is read directly in the tab and never transmitted, you can inspect a private photo without exposing it to a third-party service. The page is precached at install and the exifr chunk is stored on your first inspection, so later checks run offline.',
    ],
    features: [
      'Inspect EXIF from JPEG, TIFF, HEIC, AVIF and PNG photos up to 30 MB',
      'File facts: name, type, size, dimensions, aspect ratio, megapixels and modified date',
      'Camera, Capture, GPS location and Image tables with readable labels',
      'Friendly values for shutter speeds (1/125 s), apertures (f/2.8) and focal lengths (mm)',
      'GPS coordinates shown in decimal degrees with hemisphere letters when present',
      'Full raw tag list you can copy or download as a text file',
      'Clear notice when an image has no EXIF plus a local-processing privacy reminder',
    ],
    howTo: [
      'Drop a photo into the box above, or click it to browse for a file up to 30 MB.',
      'Wait a moment while the image is decoded and its EXIF block is parsed on your device.',
      'Read the file facts and the Camera, Capture, GPS location and Image tables.',
      'Open the raw tag list at the bottom to copy or download every parsed key and value.',
      'Check the privacy note before sharing the original photo with anyone.',
    ],
    faq: [
      {
        q: 'What EXIF data can an image metadata viewer show?',
        a: 'Typical photos reveal camera make and model, lens, date taken, exposure time, aperture, ISO, focal length, flash use, orientation, colour space and sometimes GPS latitude, longitude and altitude. Which tags appear depends on the device and on whether an app removed them.',
      },
      {
        q: 'Why does my screenshot or edited photo show no EXIF?',
        a: 'Screenshots, PNG exports and images re-saved through a canvas rarely contain camera tags, and chat apps, social networks and many editors strip EXIF for privacy. When that happens the viewer says no metadata was found and still lists the file’s own facts.',
      },
      {
        q: 'Can this image metadata viewer show where a photo was taken?',
        a: 'Yes, when the file includes GPS tags from a phone or camera with location enabled. The GPS location table shows latitude and longitude in decimal degrees with hemisphere letters plus altitude where available. If the tags were stripped or never recorded, no location appears.',
      },
      {
        q: 'Are my photos uploaded when I inspect metadata?',
        a: 'No. File facts come from the browser’s own image decoder, and exifr reads the EXIF bytes directly inside the tab. Nothing is transmitted, stored or logged, so confidential IDs, contracts and personal photos stay on your device.',
      },
      {
        q: 'Does the metadata viewer work offline?',
        a: 'The page shell is cached when you install Toolbox, but the exifr parsing library is fetched on your first online inspection and cached after that. Once both are on your device, opening photos and reading their metadata works with no connection.',
      },
      {
        q: 'How can I remove EXIF information before sharing a photo?',
        a: 'Re-save the picture through a canvas-based tool such as our Image Compressor or Image Resizer, which redraw the pixels and do not copy EXIF tags into the new file. Then reopen the result here to confirm that camera details and GPS coordinates are gone.',
      },
      {
        q: 'Which image formats work in the metadata viewer?',
        a: 'The browser decodes PNG, JPEG, WebP, GIF, SVG, AVIF and BMP files for dimensions. EXIF parsing covers JPEG, TIFF, HEIC, AVIF and PNG files, while WebP, GIF and SVG almost never carry readable EXIF, so those show file facts only.',
      },
    ],
    related: ['image-compressor', 'image-resizer', 'image-to-base64', 'image-format-converter', 'favicon-generator'],
    fileSupport: ['JPEG', 'PNG', 'WebP', 'GIF', 'AVIF', 'HEIC', 'TIFF', 'SVG'],
    maxFileSizeMB: 30,
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'favicon-generator',
    name: 'Favicon Generator',
    category: 'image',
    title: buildToolTitle('Favicon Generator', 'image'),
    description:
      'Create a full favicon set with this free favicon generator: upload a logo or type a monogram, pick colours and download 16–512 px PNG icons plus HTML snippets.',
    nameHi: 'फ़ेविकॉन जेनरेटर',
    descriptionHi: 'इस मुफ़्त फ़ेविकॉन जेनरेटर से पूरा फ़ेविकॉन सेट बनाएँ: लोगो अपलोड करें या मोनोग्राम टाइप करें, रंग चुनें और 16–512 px PNG आइकन व HTML स्निपेट डाउनलोड करें।',
    keywords: ['favicon generator', 'favicon maker', 'create favicon from image', 'favicon from text', 'apple touch icon generator', 'favicon zip download'],
    primaryKeyword: 'favicon generator',
    intro:
      'Give a website a crisp icon in every browser with this free favicon generator. Upload a logo or type a letter or emoji monogram, choose colours and padding, and the tool draws six PNG files from 16 × 16 up to 512 × 512. Preview each size, download them individually or as one ZIP, and copy ready-made HTML link tags and manifest code.',
    about: [
      'Each icon is drawn on its own canvas at the target size: 16, 32 and 48 pixels for browser tabs, bookmarks and legacy shortcuts, 180 pixels for the apple-touch-icon, and 192 and 512 pixels for Android home screens and PWA install prompts. Uploaded PNG, JPEG, WebP or SVG logos are fitted with contain scaling inside a padded square, preserving aspect ratio without cropping. The monogram option paints a rounded tile in your background colour and sizes one or two characters or an emoji with measureText to fill it neatly.',
      'Every size is rasterised directly at native resolution rather than downscaled from the 512 pixel file, which keeps small tab icons clean. The padding slider leaves a margin around the artwork, helping a glyph stay legible at 16 pixels and keeping content inside the safe zone that maskable Android icons need. PNGs are exported with canvas.toBlob, and Download all packs them into a ZIP archive built in JavaScript with uncompressed store entries, CRC-32 checksums, local headers, a central directory and an end record.',
      'The HTML snippet lists matching link tags for all six files and the manifest, while the site.webmanifest snippet covers the app name, theme colour, background colour, 192 and 512 icons and standalone display; both assume the files sit in your site root, so adjust paths if you host them in a subfolder. Icons are rendered on your device, the page is cached at install and the generator’s code chunk is stored on first use, after which it works offline.',
    ],
    features: [
      'Six PNG sizes from one source: 16, 32, 48, 180, 192 and 512 pixels square',
      'Upload a PNG, JPEG, WebP or SVG logo up to 10 MB, or switch to a text or emoji monogram',
      'Background and foreground colour pickers, a rounded-square toggle and a 0–25% padding slider',
      'Monogram glyphs are measured and resized automatically to fit inside the tile',
      'Preview every size, download files individually or grab the set with Download all (.zip)',
      'Dependency-free ZIP writer with CRC-32 checksums that runs in your browser',
      'Copy-ready HTML link tags and site.webmanifest snippet, each downloadable on its own',
    ],
    howTo: [
      'Choose Text or emoji to design a monogram, or Upload image to start from a logo.',
      'For a monogram, type a letter, initials or an emoji and pick background and foreground colours; for an upload, drop in a PNG, JPEG, WebP or SVG.',
      'Adjust the Padding slider and, for monograms, tick or untick Rounded square until the previews look right.',
      'Wait for the six PNG previews, then download one size at a time or press Download all (.zip).',
      'Optionally enter a site name, then copy the HTML link tags and save the web manifest snippet beside your icons.',
    ],
    faq: [
      {
        q: 'Which favicon sizes do I actually need?',
        a: 'The 16 × 16 and 32 × 32 files cover tabs and bookmarks, 48 × 48 helps legacy Windows shortcuts, 180 × 180 is the Apple touch icon, 192 × 192 suits Android home screens and 512 × 512 covers PWA splash screens.',
      },
      {
        q: 'Should I generate a favicon from an image or a monogram?',
        a: 'Detailed logos often turn to mush at 16 pixels, while a bold letter, initials or a simple emoji stay readable. Many sites pair a monogram favicon for tabs with a fuller logo for the 180, 192 and 512 home-screen icons.',
      },
      {
        q: 'What does the padding slider change?',
        a: 'Padding adds empty space around the artwork on every side, from 0% (full bleed) to 25%. A little padding keeps letters and logos away from rounded corners and tab edges, while zero padding makes the mark as large as possible.',
      },
      {
        q: 'How is the ZIP file created without a server?',
        a: 'Your browser builds the archive in memory with a small JavaScript writer bundled in the page. Each PNG is stored uncompressed with its CRC-32 checksum and wrapped in local headers, a central directory and an end record that standard unzip tools understand.',
      },
      {
        q: 'Where do the files and HTML snippet go on my site?',
        a: 'Upload the six PNG files and the manifest to your site’s root folder, then paste the link tags inside the head element so icons resolve at paths like /favicon-32x32.png. If you host them in a subfolder, edit the href values to match.',
      },
      {
        q: 'Do the generated favicons keep transparent corners?',
        a: 'Yes. With Rounded square ticked, the area outside the rounded tile stays transparent in every PNG, and uploaded PNG or SVG artwork keeps its own transparency. Untick it for a full square tile; JPEG uploads are opaque and sit inside the padded area.',
      },
      {
        q: 'Can I use the favicon generator offline?',
        a: 'The tool page belongs to the installable app and is precached, while the icon-drawing code is saved on your first online visit. After that single visit, generating icons, zipping them and copying snippets all work without a network connection.',
      },
    ],
    related: ['image-resizer', 'image-compressor', 'color-picker', 'hex-to-rgb', 'image-format-converter'],
    fileSupport: ['PNG', 'JPEG', 'WebP', 'SVG'],
    maxFileSizeMB: 10,
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
