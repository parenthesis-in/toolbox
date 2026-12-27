import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * Advanced PDF tools (Phase 3, 3 tools): PDF to Images Converter, PDF Page Counter, PDF Metadata Viewer.
 *   - pdf-to-images
 *   - pdf-page-counter
 *   - pdf-metadata-viewer
 */
export const pdfP3Tools: ToolEntry[] = [
  {
    slug: 'pdf-to-images',
    name: 'PDF to Images Converter',
    category: 'pdf',
    title: buildToolTitle('PDF to Images Converter', 'pdf'),
    description:
      'Convert PDF to images in your browser as PNG, JPEG or WebP at 72, 150 or 300 DPI. Pick pages, preview thumbnails and download one ZIP — no upload.',
    nameHi: 'PDF से इमेजेज़ कन्वर्टर',
    descriptionHi: 'PDF को ब्राउज़र में PNG, JPEG या WebP में 72, 150 या 300 DPI पर बदलें। पेज चुनें, थंबनेल प्रीव्यू देखें और एक ZIP डाउनलोड करें—बिना अपलोड।',
    keywords: ['pdf to images', 'convert pdf to images', 'pdf to png', 'pdf to jpg', 'pdf to webp', 'pdf page to image'],
    primaryKeyword: 'pdf to images',
    intro:
      'Turn document pages into pictures with this free PDF to images converter. Choose a file up to 50 MB, pick PNG, JPEG or WebP at 72, 150 or 300 DPI, and render all pages or a range like 1-3, 5. Each page appears as a thumbnail with its own download button, plus one ZIP holding every image.',
    about: [
      'Rendering runs on pdf.js, a JavaScript PDF viewer that is downloaded the first time you press Convert to images. Each chosen page is drawn onto a hidden canvas at the scale you selected (DPI divided by 72), painted onto a white background so transparent areas never turn black, and then encoded by the browser as PNG, JPEG or WebP at your quality setting. pdf-lib is loaded first only to confirm the page count and reject locked files before any drawing starts.',
      'A run handles at most 50 pages, keeping memory use predictable on phones and older laptops; a longer selection renders its first 50 pages, and the rest can follow in a second pass. Pages come out in the order typed, so 5, 1-3 begins with page 5, and repeats are included once. Very large sheets, such as posters at 300 DPI, are scaled down just enough to stay within browser canvas limits. The ZIP archive is assembled in the tab after the final page and stores the images uncompressed, so it opens quickly and matches the individual downloads exactly.',
      'Page images suit slide decks, previews for a website, thumbnails for a catalogue or a quick visual check of a scan that will not open in another app. Decoding, drawing and encoding all happen inside this tab: the document and the pictures made from it are never transmitted, logged or saved to a server. Because the interface is precached and the PDF engines are stored after first use, converting works offline once you have completed one online run.',
    ],
    features: [
      'Convert PDF to images as PNG, JPEG or WebP at 72, 150 or 300 DPI',
      'Render every page or a typed selection such as 1-3, 5, 8, in your chosen order',
      'Quality slider for JPEG and WebP output, adjustable from 40% to 100%',
      'Thumbnail grid with per-page downloads named like report-page-03.png',
      'One-click Download all (.zip) packs every rendered page into a single archive',
      'Progress readout and a Cancel button for long documents, capped at 50 pages per run',
      'Plain-language messages for password-protected, damaged or non-PDF files',
    ],
    howTo: [
      'Drop a PDF of up to 50 MB onto the upload box, or click it to browse for one.',
      'Wait while the tool counts the pages and shows the rendering settings.',
      'Choose PNG, JPEG or WebP, then pick 72, 150 or 300 DPI and adjust quality for lossy formats.',
      'Leave Pages to render empty for all pages, or type a list such as 1-3, 5, 8.',
      'Press Convert to images and watch the progress line as each page is drawn.',
      'Download pictures one by one from the result grid, or grab every page together as a ZIP.',
    ],
    faq: [
      {
        q: 'How do I convert a PDF to images for free?',
        a: 'Open the PDF in the box above, choose PNG, JPEG or WebP, and press Convert to images. Every selected page is rendered in your browser and offered as an individual download plus one ZIP archive, with no account or watermark.',
      },
      {
        q: 'What DPI should I choose when converting PDF to images?',
        a: 'Use 72 DPI for quick previews that match the page size on screen, 150 DPI for slides and everyday printing, and 300 DPI when you need crisp text for print or archiving. Higher DPI means larger image files and slower rendering.',
      },
      {
        q: 'Can I convert only certain pages of a PDF?',
        a: 'Yes. Type page numbers or ranges into Pages to render, for example 1-3, 5, 8, or leave the box empty for every page. Pages are output in the order you type them, and a single run renders up to 50 pages.',
      },
      {
        q: 'Why is the Download all button disabled while pages are rendering?',
        a: 'The ZIP archive is built in your browser after the last selected page has been encoded, so the button activates once the run finishes. Individual images appear in the grid and can be downloaded as soon as each one is ready.',
      },
      {
        q: 'Does the PDF to images converter upload my document?',
        a: 'No. The file is read into this tab, drawn onto local canvases by pdf.js and encoded by the browser’s own image tools. Neither the PDF nor the resulting pictures are sent to a server, and nothing is stored after you close the page.',
      },
      {
        q: 'Why do I get an error for a password-protected PDF?',
        a: 'Encrypted documents must be unlocked before their pages can be drawn. Open the file in a PDF reader, enter its password, save or print an unprotected copy, then convert that copy here.',
      },
      {
        q: 'Can I use the converter offline?',
        a: 'The page itself is cached when you install Toolbox. pdf.js, its worker and pdf-lib download on your first online conversion and are kept in the browser cache, so later runs render pages with no network connection.',
      },
    ],
    related: ['pdf-page-counter', 'pdf-metadata-viewer', 'pdf-split', 'pdf-page-extractor', 'images-to-pdf'],
    fileSupport: ['PDF'],
    maxFileSizeMB: 50,
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'pdf-page-counter',
    name: 'PDF Page Counter',
    category: 'pdf',
    title: buildToolTitle('PDF Page Counter', 'pdf'),
    description:
      'Count pages across several PDFs at once with this free PDF page counter. Add up to 50 files, see each page total and a combined sum — all inside your browser.',
    nameHi: 'PDF पेज काउंटर',
    descriptionHi: 'एक साथ कई PDF के पेज गिनें। 50 फ़ाइलों तक जोड़ें, हर फ़ाइल का पेज टोटल और संयुक्त योग देखें—सब कुछ आपके ब्राउज़र के अंदर।',
    keywords: [
      'pdf page counter',
      'count pdf pages',
      'pdf page count',
      'how many pages in pdf',
      'count pages in multiple pdfs',
      'pdf total pages',
    ],
    primaryKeyword: 'pdf page counter',
    intro:
      'Add several documents to this free PDF page counter and see how many pages they hold together. Pick PDFs one at a time, up to 50 files of 100 MB each, and each row reports its own page count while the summary cards keep a running total for pages, files, failures and combined size. Nothing is uploaded while the numbers are worked out.',
    about: [
      'Every file you add is read with pdf-lib, a JavaScript PDF library fetched on demand the first time a document lands in the list. The library parses the file’s cross-reference table and page tree, then reports the leaf count; it never renders pages, so counting a text-heavy report and a scanned bundle takes about the same effort. Each file is handled in its own try/catch block, which means one damaged upload cannot break the totals for the rest of your list.',
      'The list accepts up to 50 documents, each no larger than 100 MB, and skips a pick whose name and byte size already match an existing row. Rows can be removed individually, or wiped together with Clear all, while a fresh count is always possible by adding the file again. Password-protected PDFs are opened with pdf-lib’s encryption flag ignored, so many locked files still reveal a page count; those that truly cannot be parsed are marked Could not read with a short reason, listed separately as failed files, and left out of the page total.',
      'Knowing the combined length of a batch is useful before printing a pack of invoices, splitting a course reader into weekly chunks or quoting a scanning job. Because the documents are opened inside the tab and released as soon as their page tree has been inspected, confidential files never travel over the network. The page shell is precached for offline use, and once pdf-lib has been saved on your first online count, further lists are processed without a connection.',
    ],
    features: [
      'Add up to 50 PDF files of 100 MB each to one running list',
      'Individual page counts beside every file, with combined totals in summary cards',
      'Duplicate picks with the same name and size are skipped automatically',
      'Failed files are flagged with a plain reason, such as encryption or damage',
      'Remove single documents or clear the whole list at any time',
      'Totals update as each PDF finishes reading, with a pending indicator in between',
    ],
    howTo: [
      'Open the Add PDF files box above and choose a PDF of up to 100 MB.',
      'Watch the row switch from Counting pages to its page count, usually within a second.',
      'Repeat with more documents; the file list, page total and combined size grow with each one.',
      'Use Remove on any row you no longer need, or Clear all to start over.',
      'Read the Total pages card for the sum across every document that was counted.',
    ],
    faq: [
      {
        q: 'How do I count pages in several PDFs at once?',
        a: 'Add each document through the Add PDF files box. Every row shows its own page count, and the Total pages card adds them together while the Files counted card shows how many were read successfully.',
      },
      {
        q: 'How many PDFs can I count in one list?',
        a: 'The list holds up to 50 documents, each up to 100 MB. There is no limit on the number of pages inside them, although very large files take a little longer to parse in the browser.',
      },
      {
        q: 'Why does a file say Could not read?',
        a: 'pdf-lib could not parse the file’s page tree. The upload may be damaged, empty, or not a real PDF even if its name ends in .pdf. Encrypted files that still refuse to open get their own note.',
      },
      {
        q: 'Are password-protected PDFs included in the total?',
        a: 'Many are. The counter asks pdf-lib to ignore encryption when loading, so files with owner restrictions often reveal their page count. Files that require a password to open the page tree are marked as failed instead.',
      },
      {
        q: 'What happens if I add the same PDF twice?',
        a: 'A file whose name and byte size match a row already in the list is skipped, so the totals are not inflated by an accidental second pick. Remove the first row if you genuinely need to count it again.',
      },
      {
        q: 'Is my PDF uploaded to count its pages?',
        a: 'No. Each file stays in the memory of this browser tab while pdf-lib reads its page structure, and the bytes are discarded as soon as the count appears. No document, name or total is sent anywhere.',
      },
      {
        q: 'Does the PDF page counter work offline?',
        a: 'The tool page is saved when you install Toolbox, and the pdf-lib engine is cached during your first online count. After that one download, adding more PDFs and reading their totals works without a network connection.',
      },
    ],
    related: ['pdf-to-images', 'pdf-metadata-viewer', 'pdf-split', 'pdf-merge', 'pdf-page-extractor'],
    fileSupport: ['PDF'],
    maxFileSizeMB: 100,
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'pdf-metadata-viewer',
    name: 'PDF Metadata Viewer',
    category: 'pdf',
    title: buildToolTitle('PDF Metadata Viewer', 'pdf'),
    description:
      'Inspect title, author, dates, creator and page sizes with this free PDF metadata viewer. See the PDF version and file facts right in your browser — no upload.',
    nameHi: 'PDF मेटाडेटा व्यूअर',
    descriptionHi: 'इस मुफ़्त PDF मेटाडेटा व्यूअर से शीर्षक, लेखक, तारीखें, क्रिएटर और पेज साइज़ जाँचें। PDF वर्शन और फ़ाइल विवरण सीधे ब्राउज़र में देखें—बिना अपलोड।',
    keywords: [
      'pdf metadata viewer',
      'view pdf metadata',
      'pdf properties viewer',
      'check pdf author',
      'pdf creation date',
      'pdf document properties',
    ],
    primaryKeyword: 'pdf metadata viewer',
    intro:
      'Look inside a document’s hidden details with this free PDF metadata viewer. Drop in a file up to 50 MB to see its title, author, subject, keywords, creator, producer and creation or modification dates, together with the PDF version, page count and a breakdown of page sizes. Every field is read locally in your browser.',
    about: [
      'Document properties are pulled out with pdf-lib, which is loaded on demand once you choose a file. The library exposes the information dictionary stored in the PDF trailer, where producers write the title, author, subject, keywords, creator, producer and two timestamps. Each getter runs inside its own guard, so a malformed date or an unexpected value type leaves that single field reading Not set rather than breaking the whole report. The version string, such as 1.7 or 2.0, is read directly from the percent-PDF header in the first kilobyte of the file.',
      'The Page sizes section groups every media box into distinct dimensions with a count and percentage. Sizes within six points of A4, US Letter or Legal are labelled with the paper name and marked portrait or landscape, while anything else is described in millimetres and points. This quickly exposes mixed scans, for example a report that is mostly A4 with a few Letter inserts, or pages accidentally exported as a long banner.',
      'Metadata is only what the creating software chose to record, so fields can be missing, stale or inherited from a template; the viewer shows them exactly as written and never edits them. Files protected by a password are refused with a clear explanation because pdf-lib will not open encrypted documents. Reading happens entirely on your device: the PDF never leaves the tab, and after one online visit the cached libraries let you check properties with no connection.',
    ],
    features: [
      'Read title, author, subject, keywords, creator and producer in one report',
      'Created and modified timestamps shown in clear UTC form',
      'PDF version detected from the %PDF- header, including 2.0 files',
      'Page count plus a page-size breakdown that recognises A4, Letter and Legal',
      'Copy metadata button puts the whole report on your clipboard as plain text',
      'Missing fields are marked Not set; locked or damaged files get a plain explanation',
      'Files stay in the browser tab; no document data is uploaded or logged',
    ],
    howTo: [
      'Drop a PDF of up to 50 MB into the box above, or click it to choose a file.',
      'Wait a moment while the properties are read on your device.',
      'Review Document properties for the title, author, keywords and timestamps.',
      'Check File details and Page sizes for the version, page count and paper dimensions.',
      'Press Copy metadata to paste the full summary into an email, ticket or spreadsheet.',
    ],
    faq: [
      {
        q: 'How do I view the metadata of a PDF?',
        a: 'Open the PDF above. The viewer reads the document information dictionary and shows the title, author, subject, keywords, creator, producer, creation date and modification date, plus the PDF version, page count and page sizes.',
      },
      {
        q: 'Why do some fields say Not set?',
        a: 'A PDF only contains the properties its authoring software wrote. Scans, exports from simple apps and stripped files often leave fields blank, and the viewer reports those gaps honestly instead of inventing values.',
      },
      {
        q: 'Which dates does the PDF metadata viewer show?',
        a: 'It displays the CreationDate and ModDate entries when they hold a valid PDF date string, converted to a readable UTC timestamp. Missing or malformed dates appear as Not set, and the viewer never changes the stored values.',
      },
      {
        q: 'How are page sizes identified?',
        a: 'Each page’s media box is measured in points and grouped by identical dimensions. Sizes within six points of A4, US Letter or Legal receive that paper name and an orientation; every other size is listed in millimetres and points.',
      },
      {
        q: 'Why can’t I inspect a password-protected PDF?',
        a: 'Encrypted documents are rejected by pdf-lib before any properties are read, which avoids showing partial or scrambled values. Open the file with its password, save an unprotected copy, and view that copy here instead.',
      },
      {
        q: 'Does the viewer change my PDF or upload it?',
        a: 'Neither. The file is read into this browser tab, inspected in memory and then forgotten when you clear it or leave the page. No bytes, file names or metadata values are transmitted to any server.',
      },
      {
        q: 'Can I check PDF metadata offline?',
        a: 'Yes, after the first online use. The page is pre-cached at install and pdf-lib is stored in the browser cache once it has loaded, so later inspections work without an internet connection, for example on a flight.',
      },
    ],
    related: ['pdf-to-images', 'pdf-page-counter', 'pdf-page-extractor', 'pdf-rotate', 'image-metadata-viewer'],
    fileSupport: ['PDF'],
    maxFileSizeMB: 50,
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
