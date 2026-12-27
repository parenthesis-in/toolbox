import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * Image tools (Phase 1 — 6 tools):
 * Image Compressor, Image Resizer, Image Format Converter, Image to Base64 Converter,
 * Color Picker, HEX to RGB Converter.
 */
export const imageTools: ToolEntry[] = [
  {
    slug: 'image-compressor',
    name: 'Image Compressor',
    category: 'image',
    title: buildToolTitle('Image Compressor', 'image'),
    description:
      'Free online image compressor that shrinks PNG, JPEG and WebP files on your device. Adjust quality or dimensions, compare sizes and download — nothing uploaded.',
    nameHi: 'इमेज कंप्रेसर',
    descriptionHi: 'मुफ़्त ऑनलाइन इमेज कंप्रेसर जो आपके डिवाइस पर ही PNG, JPEG और WebP फ़ाइलों का आकार घटाता है। क्वालिटी या डाइमेंशन बदलें, आकार की तुलना करें और डाउनलोड करें—कुछ भी अपलोड नहीं होता।',
    keywords: ['image compressor', 'compress image online', 'reduce image size', 'compress jpeg', 'compress png', 'compress webp'],
    primaryKeyword: 'image compressor',
    intro:
      'Shrink photos, screenshots and product images with this free image compressor. Pick a PNG, JPEG or WebP file up to 20 MB, slide the quality control or set a maximum dimension, and the tool re-encodes the picture right in your browser tab. You see the before and after sizes side by side and keep whichever file is smaller.',
    about: [
      'Compression is handled by browser-image-compression, a JavaScript library bundled with this site that draws your picture onto a canvas, re-encodes it at the quality level you choose and keeps the original width and height unless you enter a maximum dimension. Encoding runs on your own device with no third-party worker or CDN involved. The page shell is precached at install, while the compression engine is fetched and cached on your first online compression; after that, it works without a connection. Very large images can briefly keep the tab busy while they encode, so compress one big photo at a time on older phones.',
      'Results depend heavily on the file you start with. Photos saved as PNG often shrink dramatically when recompressed at 70–80% quality, whereas a PNG screenshot or graphic with sharp edges may grow, since photographic quality settings do not suit flat artwork. If the recompressed copy comes out larger than the original, the tool tells you so and hands you the untouched original for download instead. Transparency is retained for PNG and WebP, while lowering the quality slider trades fine detail for smaller files.',
      'Typical uses include getting a phone photo under an email attachment limit, preparing blog images that load quickly, or trimming a screenshot for a support ticket. The picture is decoded and re-encoded locally, so client photos and internal screenshots are never sent to a server, and no file names or pixels are recorded anywhere.',
    ],
    features: [
      'Drag in a PNG, JPEG or WebP image up to 20 MB and compress it without an upload',
      'Quality slider from 30% to 95% for balancing file size against visible detail',
      'Optional maximum width or height in pixels, keeping the original resolution when left empty',
      'Progress bar that tracks your browser re-encoding the picture locally',
      'Original size, compressed size and percentage saved shown side by side',
      'Automatically hands you the original file when compression would make it bigger',
    ],
    howTo: [
      'Drop your PNG, JPEG or WebP file into the box above, or click it to browse for a picture.',
      'Set a quality level between 30% and 95%, and optionally type a maximum width or height in pixels.',
      'Wait for the progress bar to finish; compression starts on its own and reruns whenever you change an option.',
      'Compare the original and compressed sizes. If the copy grew, the download switches to your original file.',
      'Click Download compressed to save the smaller file, named like photo-compressed.jpg.',
    ],
    faq: [
      {
        q: 'How much can an image compressor reduce file size?',
        a: 'It varies by picture. Photographic JPEGs and WebPs commonly drop by half or more at 70–80% quality, while flat PNG screenshots or already optimised files may barely move or even grow. The tool always shows the real before and after figures.',
      },
      {
        q: 'Why did my PNG get larger after compressing?',
        a: 'PNG is lossless, and the compressor has to re-encode every pixel. Flat graphics, logos and text screenshots can end up bigger, which is why the tool detects that case and offers your original file for download instead.',
      },
      {
        q: 'Does compressing remove transparency?',
        a: 'No. PNG and WebP keep their transparent pixels through the canvas re-encode, so logos and cut-out product shots stay transparent. Only choose a JPEG source if you do not need an alpha channel.',
      },
      {
        q: 'What does the maximum width or height setting do?',
        a: 'It scales the longest side of the image down to the number you enter, keeping the aspect ratio, before compression. Leaving the field empty tells the encoder to keep the original resolution.',
      },
      {
        q: 'Will my photos be uploaded to a server?',
        a: 'No. The file is read with browser APIs and compressed by code running inside the tab. Nothing is transmitted, so private pictures, unreleased designs and customer screenshots stay on your device.',
      },
      {
        q: 'Can I use the image compressor offline?',
        a: 'The page is precached when you install Toolbox, but the compression engine is downloaded and cached on your first online compression. After that first run, compressing photos works with no network connection.',
      },
      {
        q: 'Which browsers handle compression best?',
        a: 'Encoding happens through your browser’s own canvas engine, so colour handling and metadata behaviour follow the browser you are using. Most current Chrome, Edge, Firefox and Safari releases produce reliable results for all three supported formats.',
      },
    ],
    related: ['image-resizer', 'image-format-converter', 'image-to-base64', 'word-counter'],
    fileSupport: ['PNG', 'JPEG', 'WebP'],
    maxFileSizeMB: 20,
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'image-resizer',
    name: 'Image Resizer',
    category: 'image',
    title: buildToolTitle('Image Resizer', 'image'),
    description:
      'Free online image resizer for PNG, JPEG and WebP pictures. Set exact width and height, lock the aspect ratio, use 25–100% presets and download privately.',
    nameHi: 'इमेज रीसाइज़र',
    descriptionHi: 'PNG, JPEG और WebP तस्वीरों के लिए मुफ़्त ऑनलाइन इमेज रीसाइज़र। सटीक चौड़ाई और ऊँचाई तय करें, आस्पेक्ट रेशियो लॉक रखें, 25–100% प्रीसेट चुनें और निजी तौर पर डाउनलोड करें।',
    keywords: ['image resizer', 'resize image online', 'resize image in pixels', 'scale image proportionally', 'resize png', 'resize jpeg'],
    primaryKeyword: 'image resizer',
    intro:
      'Change the pixel dimensions of any PNG, JPEG or WebP picture with this free image resizer. Type a target width or height, keep the aspect ratio locked so nothing looks stretched, or apply a 25%, 50%, 75% or 100% preset. The canvas re-renders your picture on the fly and offers a download link without sending a single byte to a server.',
    about: [
      'When you choose a file, the resizer reads its natural width and height from a hidden image element, seeds both input boxes with those values and draws a scaled copy onto an off-screen canvas. High-quality smoothing keeps downscaled photos clean. Changing either dimension re-renders after a short debounce, so you can type a number and see the new file size and preview almost immediately.',
      'The aspect lock works like a ratio constraint: edit one side and the other follows. Turn it off for an exact non-proportional size such as a banner or profile thumbnail. Enlarging a small image adds pixels but no real detail. Output can be PNG, JPEG or WebP; the lossy formats expose a quality slider from 50% to 95%, and transparent areas are filled with white when exporting to JPEG because it has no alpha channel. If your browser cannot encode the chosen format from its canvas, the tool says so and suggests PNG or JPEG.',
      'Because decoding, scaling and re-encoding all happen through the browser’s Canvas API, original files and their metadata never travel over the network. The page is cached at install, while the interactive resizing code is stored on first online use, so later sessions work on a plane or in a locked-down office.',
    ],
    features: [
      'Resize PNG, JPEG and WebP images up to 20 MB inside your browser',
      'Exact width and height inputs with an aspect-ratio lock that is on by default',
      'One-click presets for 25%, 50%, 75% and 100% of the original size',
      'Output as PNG, JPEG or WebP with a quality slider for the lossy formats',
      'Live preview, output dimensions and file size after every change',
      'White background fill when exporting transparent images to JPEG',
      'Clear error message if your browser cannot encode the selected format',
    ],
    howTo: [
      'Add a PNG, JPEG or WebP image by dragging it into the drop zone or clicking to browse.',
      'Type a new width or height, or press a percentage preset; with the aspect lock on, the other side updates automatically.',
      'Pick PNG, JPEG or WebP as the output format and adjust the quality slider if you chose a lossy format.',
      'Check the preview and the output dimensions, then wait for the download button to finish updating.',
      'Download the resized file, which is named like portrait-resized.webp.',
    ],
    faq: [
      {
        q: 'How do I resize an image without stretching it?',
        a: 'Leave the Lock aspect ratio box ticked. When you change width, the height is recalculated from the original proportions, and when you change height, the width follows, so faces and circles keep their shape.',
      },
      {
        q: 'What do the 25%, 50%, 75% and 100% presets do?',
        a: 'They multiply both original dimensions by that percentage and round to whole pixels. The 100% button restores the source size, which is handy after you have tried a smaller draft.',
      },
      {
        q: 'Can I resize an image to exact dimensions like 1200 by 630?',
        a: 'Yes. Untick Lock aspect ratio, enter 1200 in the width field and 630 in the height field. The image is drawn to fill the new canvas exactly, so expect some horizontal or vertical stretch if the ratios differ.',
      },
      {
        q: 'Does the image resizer work with transparent PNGs?',
        a: 'Yes. Transparency survives when the output format is PNG or WebP. If you export to JPEG instead, transparent pixels are painted white first, because the JPEG format cannot store an alpha channel.',
      },
      {
        q: 'What happens if my browser cannot export WebP?',
        a: 'Some older browser engines cannot encode WebP from a canvas and either return nothing or quietly produce a PNG. The tool checks the actual output type, stops, and asks you to export PNG or JPEG instead.',
      },
      {
        q: 'Will resizing make a blurry photo sharp?',
        a: 'No. Scaling down usually makes pictures look crisper on screen, but enlarging beyond the original pixels can only interpolate existing detail. Start from the largest version you have for the best result.',
      },
      {
        q: 'Can I resize images offline?',
        a: 'The page belongs to the installable Toolbox app and is precached at install time, but the resizing interface itself is stored on your first online visit. Once that has happened, resizing and downloading work without a connection.',
      },
    ],
    related: ['image-compressor', 'image-format-converter', 'image-to-base64', 'qr-code-generator'],
    fileSupport: ['PNG', 'JPEG', 'WebP'],
    maxFileSizeMB: 20,
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'image-format-converter',
    name: 'Image Format Converter',
    category: 'image',
    title: buildToolTitle('Image Format Converter', 'image'),
    description:
      'Convert PNG, JPEG and WebP images with this free image format converter. Pick a target format, adjust quality and download the result — all on your device.',
    nameHi: 'इमेज फ़ॉर्मेट कन्वर्टर',
    descriptionHi: 'इस मुफ़्त इमेज फ़ॉर्मेट कन्वर्टर से PNG, JPEG और WebP इमेज बदलें। लक्ष्य फ़ॉर्मेट चुनें, क्वालिटी समायोजित करें और नतीजा डाउनलोड करें—सब कुछ आपके डिवाइस पर ही।',
    keywords: ['image format converter', 'convert png to jpg', 'convert jpg to webp', 'png to webp converter', 'convert image format online', 'jpeg to png'],
    primaryKeyword: 'image format converter',
    intro:
      'Switch pictures between PNG, JPEG and WebP using this free image format converter. Choose a PNG, JPEG or WebP file up to 20 MB, select the format you need and the browser redraws it on a canvas, shows the resulting file size and offers a download. Nothing is uploaded, so conversion finishes in seconds even for private images.',
    about: [
      'The converter decodes your file with the browser’s built-in image loader and paints it onto a full-size canvas at its original width and height. The canvas then exports a fresh file in the target format: PNG is written losslessly, while JPEG and WebP use the quality slider, defaulting to 90%, to decide how aggressively to discard detail. The canvas pipeline is standardised across browsers, so colours stay consistent.',
      'Each format has a personality. PNG keeps hard edges and transparency, making it the right pick for logos, icons and screenshots, though photographic PNGs are large. JPEG produces small files for photographs but has no alpha channel; any transparent region is filled white before export so it does not turn black. WebP usually beats JPEG on size at similar quality and keeps transparency, which suits modern websites, though a few older desktop programs cannot open it. Converting a file that is already in the target format re-encodes it, so the size may change. If your browser lacks an encoder, the tool reports the problem instead of saving a mislabelled file.',
      'The whole conversion happens locally through JavaScript and the Canvas API. Format changes are cached for offline use the first time you convert something online, while the HTML page is precached on install, so a laptop without Wi-Fi can still prepare images for a client deck.',
    ],
    features: [
      'Convert PNG, JPEG and WebP images up to 20 MB to any of the three formats',
      'Quality slider from 50% to 95% for JPEG and WebP output',
      'Automatic white background when exporting transparent images as JPEG',
      'Source and target type, along with the new file size, shown after each conversion',
      'Detects browsers that cannot encode the chosen format instead of saving a wrong file',
      'Preview and download with a corrected extension such as photo.webp',
    ],
    howTo: [
      'Drag your PNG, JPEG or WebP file into the upload area, or click it to pick a file from your device.',
      'Choose PNG, JPEG or WebP in the Convert to list; the suggested format switches to WebP unless your file is already WebP.',
      'Adjust the quality slider if you selected JPEG or WebP, and watch the preview and output size update.',
      'Check the source type, target type and output size cards to confirm the result.',
      'Press Download to save the converted picture, for example photo.webp.',
    ],
    faq: [
      {
        q: 'Which image format should I choose?',
        a: 'Use PNG for logos, screenshots and anything with transparency. Choose JPEG for photographs that will be shared or printed where compatibility matters. Pick WebP for websites when you want the smallest file with transparency support.',
      },
      {
        q: 'Why did my transparent PNG turn white in the JPEG?',
        a: 'JPEG cannot store transparent pixels. Before drawing your image, the converter fills the canvas with white so see-through areas become white rather than the black that some tools produce. Export to PNG or WebP if you need to keep transparency.',
      },
      {
        q: 'Is converting PNG to JPEG lossy?',
        a: 'Yes. JPEG compression discards some colour detail, and the quality slider controls how much. The default of 90% looks close to the original for most photos while cutting file size considerably; lower values produce visibly softer edges.',
      },
      {
        q: 'Can I convert WebP to JPEG or PNG here?',
        a: 'Yes, both directions work as long as your browser can decode the source file. Every current major browser reads WebP, so you can turn a downloaded WebP image into a JPEG or PNG that older software will open.',
      },
      {
        q: 'What happens if my browser cannot encode WebP?',
        a: 'When the canvas cannot produce the requested type, it may return nothing or silently fall back to PNG. The converter compares the real output type with the target and shows an error asking you to pick PNG or JPEG instead.',
      },
      {
        q: 'Are my images uploaded when converting?',
        a: 'No. Files are opened through a temporary in-browser reference and processed purely in the tab with canvas drawing. No image data or file names reach a server, which makes the tool safe for confidential material.',
      },
      {
        q: 'Does the converter work without internet?',
        a: 'The tool page is precached when you install Toolbox, but the conversion code is cached on your first online use. Once you have converted one image while connected, later conversions work offline.',
      },
    ],
    related: ['image-compressor', 'image-resizer', 'image-to-base64', 'color-picker'],
    fileSupport: ['PNG', 'JPEG', 'WebP'],
    maxFileSizeMB: 20,
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'image-to-base64',
    name: 'Image to Base64 Converter',
    category: 'image',
    title: buildToolTitle('Image to Base64 Converter', 'image'),
    description:
      'Turn any image into Base64 with this free image to base64 converter. Get a data URI, HTML img tag or CSS background, then copy or download it as text.',
    nameHi: 'इमेज से Base64 कन्वर्टर',
    descriptionHi: 'किसी भी इमेज को Base64 में बदलें। डेटा URI, HTML img टैग या CSS बैकग्राउंड पाएँ, फिर उसे कॉपी करें या टेक्स्ट फ़ाइल के रूप में डाउनलोड करें।',
    keywords: ['image to base64', 'image to base64 converter', 'convert image to base64', 'png to base64', 'image data uri generator', 'base64 encode image'],
    primaryKeyword: 'image to base64',
    intro:
      'Encode a picture as text with this free image to base64 converter. Drop in a PNG, JPEG, WebP, GIF, SVG, BMP or AVIF file, and the tool produces a complete data URI ready to paste into HTML, CSS or a JSON payload. Switch between three snippet styles, copy the result in one click and download it as a plain text file.',
    about: [
      'A Base64 data URI packs a file into the same URL string as its type, letting a small image travel inside a stylesheet, an email template or a single-file HTML document without a separate request. This converter reads your image with FileReader, which returns a string beginning with data:, the detected MIME type and a base64 marker before the encoded bytes. The Data URI option shows that raw string; HTML img wraps it in an img tag with editable alt text, and CSS background writes a background-image rule.',
      'Base64 makes data roughly a third larger than the binary file it represents, so a 30 KB PNG becomes about 40 KB of text before the prefix. That is why the tool reports both sizes: inline encoding is ideal for icons, logos, placeholders and tiny thumbnails, while large photos belong in separate files that browsers can cache. SVG files work well because they are already text, but check the MIME type in the stats if a decoded image fails to display.',
      'Encoding is performed by the browser; the bytes of your screenshot or scanned document never leave the tab. After you use the converter online once, its code is kept by the service worker, so the page continues to encode images with no network. A 10 MB per-file limit applies, generous for inline use.',
    ],
    features: [
      'Convert PNG, JPEG, WebP, GIF, SVG, BMP and AVIF images up to 10 MB into Base64',
      'Output as a raw data URI, an HTML img tag with editable alt text, or a CSS background rule',
      'Copy the snippet instantly or download it as a .txt file named after your image',
      'Statistics for MIME type, Base64 character count, data URI size and original file size',
      'Escapes quotes, ampersands and angle brackets in generated HTML attributes',
      'Thumbnail preview, with clear errors for non-image files or failed reads',
    ],
    howTo: [
      'Drop an image into the drop zone, or click it to browse for a PNG, JPEG, WebP, GIF, SVG, BMP or AVIF file.',
      'Pick Data URI, HTML <img> or CSS background under Output format.',
      'For the HTML img option, edit the alt text to describe the picture; the default comes from the file name.',
      'Copy the snippet with the Copy button, or download it as a .txt file.',
      'Check the MIME type and size statistics to confirm the encoding matches your needs.',
    ],
    faq: [
      {
        q: 'What is an image to base64 conversion?',
        a: 'It rewrites the bytes of an image using the Base64 alphabet, producing plain text that can travel inside a data URI. The prefix data:image/png;base64, tells a browser what the data is and how to decode it back into a picture.',
      },
      {
        q: 'When should I embed an image as Base64?',
        a: 'Inline encoding shines for small, frequently reused assets such as icons, email signatures, SVG logos and loading placeholders because it removes an extra network request. It is a poor fit for large photographs, since the text is about 33% bigger and cannot be cached separately.',
      },
      {
        q: 'Why is the Base64 string larger than my image?',
        a: 'Base64 represents every three bytes of binary data with four ASCII characters. The 33% expansion is the cost of keeping data in text form, and the data URI prefix and MIME type add a few more characters on top.',
      },
      {
        q: 'Can I use the data URI directly in CSS or HTML?',
        a: 'Yes. Paste the data URI into a src attribute, or choose the CSS background tab and drop the generated background-image rule into your stylesheet. Both snippets are valid and work in every modern browser.',
      },
      {
        q: 'Does this tool work with SVG files?',
        a: 'Yes. SVG images are read and returned as Base64-encoded image/svg+xml data, which is useful for inline icons. Keep in mind that raw, unminified SVG code is often smaller than its Base64 equivalent.',
      },
      {
        q: 'Is my image sent anywhere during conversion?',
        a: 'Never. FileReader runs in your browser and turns the chosen file into text locally. Nothing is uploaded, logged or stored after you close the tab, so identity documents and unreleased artwork stay private.',
      },
      {
        q: 'Can I convert images to Base64 offline?',
        a: 'The page is precached when you install Toolbox, and the conversion interface is cached the first time you open it online. From then on, FileReader handles encoding locally without needing a connection.',
      },
    ],
    related: ['base64-encoder-decoder', 'image-compressor', 'image-resizer', 'image-format-converter'],
    fileSupport: ['PNG', 'JPEG', 'WebP', 'GIF', 'SVG', 'BMP', 'AVIF'],
    maxFileSizeMB: 10,
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'color-picker',
    name: 'Color Picker',
    category: 'image',
    title: buildToolTitle('Color Picker', 'image'),
    description:
      'Pick any colour with this free color picker: native colour dialog, RGB and HSL sliders, screen eyedropper, HEX/RGB/HSL copy cards and WCAG contrast checks.',
    nameHi: 'कलर पिकर',
    descriptionHi: 'इस मुफ़्त कलर पिकर से कोई भी रंग चुनें: नेटिव कलर डायलॉग, RGB और HSL स्लाइडर, स्क्रीन आईड्रॉपर, HEX/RGB/HSL कॉपी कार्ड और WCAG कंट्रास्ट जाँच।',
    keywords: ['color picker', 'color picker online', 'hex color picker', 'rgb color picker', 'hsl color picker', 'color contrast checker'],
    primaryKeyword: 'color picker',
    intro:
      'Choose a colour visually or type a value with this free color picker. The native colour dialog, RGB and HSL sliders, and the HEX box all stay in sync, while copy-ready HEX, RGB and HSL cards update on every change. A large swatch shows sample text in the most readable colour and reports WCAG contrast ratios against white and black.',
    about: [
      'The picker keeps a single normalised hex value as its source of truth. Every control writes to that value: the RGB sliders rebuild the hex from three 0–255 channels, the HSL sliders convert hue, saturation and lightness through the shared colour library, and the HEX field accepts hex codes as well as rgb() and hsl() notation. On each render the hex is converted back into RGB and HSL for display, so the three readouts can never disagree.',
      'If your browser exposes the EyeDropper API, as Chromium-based desktop browsers do, a Pick from screen button appears and lets you sample a pixel from anywhere on your display. The contrast panel compares the chosen colour with pure white and pure black using the WCAG relative luminance formula and grades each result on the WCAG scale, from Fail through AA Large to AAA. The sample text on the swatch automatically switches between white and dark navy, so you can judge readability before committing a colour to a design.',
      'No colour you try is sent anywhere; conversions and contrast maths run in JavaScript on your device. The colour engine is tiny, so the page is cached quickly and keeps working offline after you load it once.',
    ],
    features: [
      'Native colour dialog plus RGB (0–255) and HSL (hue, saturation, lightness) sliders that stay in sync',
      'HEX input that also understands rgb() and hsl() values, validated when you leave the field',
      'Copy buttons for HEX, RGB and HSL formats',
      'Large swatch preview using readable white or dark text automatically',
      'WCAG contrast ratio and grade against both white and black',
      'Pick from screen with the EyeDropper API where the browser supports it',
      'Random colour button backed by secure browser randomness',
    ],
    howTo: [
      'Open the system colour dialog or drag the Red, Green, Blue, Hue, Saturation and Lightness sliders to shape a colour.',
      'Alternatively, type a hex code, rgb() triplet or hsl() value into the HEX field and press Enter.',
      'Check the large swatch to see how sample text reads on the colour.',
      'Copy the HEX, RGB or HSL value from its card.',
      'Review the contrast cards for white and black text, or press Pick from screen on supported browsers.',
    ],
    faq: [
      {
        q: 'How do I use the color picker online?',
        a: 'Click the System picker box to open your browser colour dialog, drag the RGB or HSL sliders, or type a value such as #4F46E5 or rgb(79, 70, 229) in the HEX field. Every readout and the swatch update immediately.',
      },
      {
        q: 'What does the Pick from screen button do?',
        a: 'On browsers that support the EyeDropper API, mostly Chromium-based desktop browsers, it turns your cursor into a magnifier so you can click any pixel on screen and copy that colour into the picker. Press Escape to cancel.',
      },
      {
        q: 'How is the contrast ratio calculated?',
        a: 'The tool follows the WCAG formula: each channel is linearised, combined into relative luminance, and compared with white and black. A ratio of 4.5 to 1 earns AA for body text, 3 to 1 earns AA for large text, and 7 to 1 earns AAA.',
      },
      {
        q: 'Can I paste rgb() or hsl() values into the HEX field?',
        a: 'Yes. Besides three- and six-digit hex codes, the field accepts rgb(79, 70, 229), rgba(), hsl(243, 75%, 59%) and hsla() strings. Valid values are converted to hex on the spot; invalid ones show a hint when you leave the field.',
      },
      {
        q: 'Why does the best text colour switch between white and dark navy?',
        a: 'It picks whichever option has the higher contrast ratio against the current background, so labels stay legible on both pale pastels and deep shades without you calculating anything.',
      },
      {
        q: 'Are my colour choices stored or uploaded?',
        a: 'No. Every conversion happens inside the tab and nothing is saved to a server or to local storage. Refreshing the page simply returns the picker to its default indigo.',
      },
      {
        q: 'Does the color picker work offline?',
        a: 'Once the page has loaded or been cached by the Toolbox service worker, all sliders, conversions and contrast checks continue to work without a connection. Only the screen eyedropper depends on the browser itself.',
      },
    ],
    related: ['hex-to-rgb', 'color-palette-generator', 'image-to-base64', 'qr-code-generator'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'hex-to-rgb',
    name: 'HEX to RGB Converter',
    category: 'image',
    title: buildToolTitle('HEX to RGB Converter', 'image'),
    description:
      'Convert any hex colour to RGB and HSL with this free hex to rgb converter. Type a 3- or 6-digit code with or without # for live values and one-click copy.',
    nameHi: 'HEX से RGB कन्वर्टर',
    descriptionHi: 'किसी भी हेक्स रंग को RGB और HSL में बदलें। 3 या 6 अंकों का कोड # के साथ या बिना टाइप करें और लाइव मान पाएँ, एक क्लिक में कॉपी करें।',
    keywords: ['hex to rgb', 'hex to rgb converter', 'convert hex to rgb', 'hex to hsl', 'hex color converter', 'rgb converter'],
    primaryKeyword: 'hex to rgb',
    intro:
      'Translate a hex colour code into RGB and HSL values with this free hex to rgb converter. Enter a three- or six-digit code, with or without the hash symbol, and the equivalent rgb() and hsl() strings appear instantly alongside a live colour swatch. Each value has its own copy button, making it quick to move a brand colour into code or design software.',
    about: [
      'Hexadecimal colours encode red, green and blue as three pairs of digits. The converter expands shorthand values such as #ABC to #AABBCC, reads each pair as a number from 0 to 255, then derives hue, saturation and lightness using the standard RGB-to-HSL formula. Because both the RGB and HSL strings are generated from the same parsed colour, the cards always describe exactly the same shade, and the rounded HSL percentages match what design tools show.',
      'Web developers reach for this conversion constantly: CSS accepts hex, rgb() and hsl() for the same colour, but each notation is convenient in a different situation. Hex is compact in stylesheets, rgb() is easy to animate or manipulate channel by channel in JavaScript, and hsl() lets you build lighter or darker variants by adjusting one number. The swatch uses automatic text contrast, so you can see at a glance whether the shade is light or dark. If an entry contains a typo, the tool explains what a valid code looks like instead of failing silently.',
      'Conversion runs entirely in your browser tab, so brand palettes and unreleased theme colours stay private. The page is a static file that the service worker caches, which means it opens and converts offline after one visit.',
    ],
    features: [
      'Converts 3-digit and 6-digit hex codes, uppercase or lowercase, with or without #',
      'Live RGB and HSL values as you type, including copy-ready rgb() and hsl() strings',
      'Colour swatch with automatic contrast and a channel-by-channel hint under each card',
      'One-click copy buttons for HEX, RGB and HSL',
      'Helpful validation message for typos and unsupported characters',
      'Random colour button for exploring palettes quickly',
    ],
    howTo: [
      'Type or paste a hex code such as #4F46E5, 4f46e5 or #ABC into the input box.',
      'Read the equivalent HEX, RGB and HSL values on the three cards as they update.',
      'Check the swatch to confirm the colour looks right.',
      'Copy any value with its Copy button, or press Random colour for inspiration.',
    ],
    faq: [
      {
        q: 'How do I convert a hex colour to RGB manually?',
        a: 'Split the six digits into three pairs, then read each pair as a hexadecimal number. For example, #4F46E5 becomes 4F (79), 46 (70) and E5 (229), giving rgb(79, 70, 229). The tool does this instantly for any valid code.',
      },
      {
        q: 'Does the converter accept hex codes without the # symbol?',
        a: 'Yes. Both #4F46E5 and 4F46E5 work, and three-digit shorthand such as #ABC or ABC is expanded to six digits before conversion. Upper and lower case letters are treated the same.',
      },
      {
        q: 'How is HSL calculated from RGB?',
        a: 'The maximum and minimum channel values give lightness and saturation, while which channel dominates determines the hue angle between 0 and 360 degrees. The displayed HSL string is rounded to whole numbers, but the underlying conversion uses full precision before rounding.',
      },
      {
        q: 'Why does my invalid hex code show an error?',
        a: 'Hex colours only use the digits 0–9 and the letters A–F. Anything else, or a code with four, five or more than six digits, cannot be read as a colour, so the cards pause on a dash and an error explains the accepted formats.',
      },
      {
        q: 'What is the difference between RGB and HSL?',
        a: 'RGB mixes red, green and blue light and maps closely to how screens produce colour. HSL describes the same shade as a hue angle plus saturation and lightness percentages, which is often easier when you want to tweak a colour systematically.',
      },
      {
        q: 'Is this hex to rgb converter free to use?',
        a: 'Yes, it is free with no account, no usage limits and no pop-ups blocking the result. Use it as often as you like for client projects, study or everyday CSS work.',
      },
      {
        q: 'Does the conversion happen on a server?',
        a: 'No. The maths is performed by JavaScript inside your browser, so the codes you try are not transmitted or logged. Once cached, the page even works with Wi-Fi switched off.',
      },
    ],
    related: ['color-picker', 'color-palette-generator', 'image-format-converter', 'base64-encoder-decoder'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
