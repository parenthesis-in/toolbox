import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * PDF tools, part A (Phase 2, 3 tools): Merge PDF, Split PDF, Rotate PDF.
 *   - pdf-merge
 *   - pdf-split
 *   - pdf-rotate
 */
export const pdfTools: ToolEntry[] = [
  {
    slug: 'pdf-merge',
    name: 'Merge PDF',
    category: 'pdf',
    title: buildToolTitle('Merge PDF', 'pdf'),
    description:
      'Merge PDF files right in your browser. Add up to 20 documents, arrange them in any order and download one combined PDF — no upload, no sign-up.',
    nameHi: 'PDF मर्ज',
    descriptionHi: 'PDF फ़ाइलों को सीधे अपने ब्राउज़र में मर्ज करें। 20 दस्तावेज़ तक जोड़ें, किसी भी क्रम में लगाएँ और एक संयुक्त PDF डाउनलोड करें—बिना अपलोड, बिना साइन-अप।',
    keywords: ['merge pdf', 'merge pdf files', 'combine pdf', 'join pdf files', 'merge pdf online', 'pdf combiner'],
    primaryKeyword: 'merge pdf',
    intro:
      'Combine several documents into a single file with this free merge PDF tool. Add up to 20 PDFs of 50 MB each, put them in the order you want, review page counts and total size, then download one merged document called merged.pdf. Every byte is processed inside your browser tab.',
    about: [
      'When you press Merge PDFs, the page assembles a brand-new document with pdf-lib, a JavaScript PDF library that runs entirely in the tab. Each source file is opened, its pages are copied across in list order, and the finished file is written out for download. Your original PDFs are only read, never modified. Page counts appear beside each file as soon as its page table can be parsed, so you can confirm the order first.',
      'Merging copies pages as they are, so text stays selectable, vector drawings remain sharp and existing page rotation is respected. Document-level extras live outside individual pages and are not carried into the new file: bookmarks and outlines, tags, attachments, form-field logic and the original metadata are dropped, while the combined file receives fresh producer details.',
      'Password-protected PDFs are refused by pdf-lib, and the tool explains this instead of writing a broken file; remove the protection in your PDF reader and add the document again. Files are capped at 50 MB each and 20 per merge to keep memory use reasonable on phones. Selected documents never travel to a server; after the pdf-lib engine has been fetched once online, it is cached for offline merges.',
    ],
    features: [
      'Add up to 20 PDF files of up to 50 MB each and combine them in one pass',
      'Append documents to one list and reorder them with Up and Down buttons',
      'Per-file page counts and sizes plus a running total before you merge',
      'Duplicate guard ignores a file with the same name and size',
      'Clear messages for password-protected, damaged or non-PDF files',
      'Downloads merged.pdf with page count and final file size',
    ],
    howTo: [
      'Drop a PDF onto Add PDF files or browse for one; repeat until every document is listed.',
      'Use Up and Down to arrange files in the order the pages should appear.',
      'Check the file count, total pages and total size in the summary cards.',
      'Press Merge PDFs and keep the tab open while pdf-lib writes the combined file.',
      'Download merged.pdf and check the page total in the result panel.',
    ],
    faq: [
      {
        q: 'How do I merge PDF files without uploading them?',
        a: 'Add your documents to the list above, arrange their order and press Merge PDFs. The pdf-lib library joins the pages inside your browser tab and offers merged.pdf as a download. Nothing is sent to a server.',
      },
      {
        q: 'How many PDFs can I combine in one go?',
        a: 'Up to 20 documents per merge, each no larger than 50 MB. For bigger collections, combine them in two or three batches and merge the results.',
      },
      {
        q: 'Will merging keep bookmarks, forms and metadata?',
        a: 'Pages keep their visible content, fonts, vector graphics and rotation, but pdf-lib does not carry over outlines, tags, attachments or form logic. Metadata is regenerated for the merged file, so keep the sources if you need those.',
      },
      {
        q: 'Why does the tool say my PDF is password-protected?',
        a: 'pdf-lib refuses to open encrypted documents, including some that only restrict printing or copying. Open the file in your PDF reader, remove its password or restrictions, save a fresh copy and add that.',
      },
      {
        q: 'Can I merge the same PDF twice?',
        a: 'The duplicate check skips a second file with the same name and byte size, so one document cannot be added twice by accident. If you really need duplicate pages, save a renamed copy and add that.',
      },
      {
        q: 'Does Merge PDF work offline?',
        a: 'The page is cached when you install Toolbox, and the pdf-lib engine is stored on your first online merge. After that single download, merging works with no internet connection.',
      },
    ],
    related: ['pdf-split', 'pdf-rotate', 'pdf-page-extractor', 'images-to-pdf'],
    fileSupport: ['PDF'],
    maxFileSizeMB: 50,
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'pdf-split',
    name: 'Split PDF',
    category: 'pdf',
    title: buildToolTitle('Split PDF', 'pdf'),
    description:
      'Split PDF files into documents by page ranges, every N pages or one page per file. See page previews and download each part — processed in your browser.',
    nameHi: 'PDF स्प्लिट',
    descriptionHi: 'PDF को पेज रेंज, हर N पेज या प्रति पेज एक फ़ाइल के हिसाब से अलग करें। पेज प्रीव्यू देखें और हर भाग को डाउनलोड करें—प्रोसेसिंग आपके ब्राउज़र में।',
    keywords: ['split pdf', 'split pdf files', 'pdf splitter', 'split pdf by page range', 'divide pdf', 'extract pdf pages'],
    primaryKeyword: 'split pdf',
    intro:
      'Break a long document into smaller files with this free split PDF tool. Choose a PDF up to 50 MB, see page thumbnails rendered on your device, then divide it by custom ranges such as 1-3, 4-6, 8, by every N pages, or into single-page files. Each output downloads separately.',
    about: [
      'Splitting starts by opening your file with pdf-lib to read its page count and check that it is not encrypted. The preview grid is drawn separately by pdf.js, which paints the first 24 pages onto local canvases. When you press Split PDF, pdf-lib builds a fresh document for every range, copies only the requested pages into it and offers each result for download.',
      'Page ranges are 1-based and inclusive: 1-3 gives you pages 1, 2 and 3, a lone 8 gives page 8 alone, and an open-ended 5- runs to the final page. Ranges are processed in the order typed, so 8, 1-3 puts the page 8 file first, and overlapping entries duplicate shared pages. One run is capped at 100 output files.',
      'Every output is generated on your own device, so confidential invoices and contracts are never transmitted; the original remains untouched on disk. Thumbnails are a convenience and never block splitting if painting one fails. After your first online split, cached pdf-lib and pdf.js code lets the tool run offline.',
    ],
    features: [
      'Split one PDF of up to 50 MB into as many as 100 files',
      'Ranges accept single pages, spans like 1-3 and open-ended entries like 5-',
      'Three modes: Ranges, Every N pages and Each page separately',
      'Page thumbnails for the first 24 pages, rendered locally',
      'Live validation names the exact page or range that is out of bounds',
      'Every output gets its own page span, size and Download button',
    ],
    howTo: [
      'Choose a PDF up to 50 MB and wait for its page count and previews to appear.',
      'Pick Ranges, Every N pages or Each page separately as the split mode.',
      'Type ranges like 1-3, 4-6, 8, or set how many pages each chunk should hold.',
      'Fix any range flagged by the inline error, then press Split PDF.',
      'Download each result from its own card, named like report-1-pages-1-3.pdf.',
    ],
    faq: [
      {
        q: 'How do I split a PDF into separate files?',
        a: 'Load your PDF above, pick a mode and press Split PDF. Ranges accepts entries like 1-3, 4-6, 8, Every N pages cuts fixed chunks, and Each page separately creates one file per page, each with a download button.',
      },
      {
        q: 'What does a range like 5- or 1-3, 8 mean?',
        a: 'A hyphen joins a start and end page, both included, so 1-3 contains pages 1, 2 and 3. Writing 5- leaves the end open and runs to the last page, while a bare 8 selects page 8 only.',
      },
      {
        q: 'Why was my page range rejected?',
        a: 'Page numbers must exist in your document and counting starts at 1. Zero, negative values, reversed ranges like 5-2 and pages past the last one are refused, with a message naming the offending number.',
      },
      {
        q: 'Is there a limit on how many files one split can create?',
        a: 'A single run produces at most 100 PDFs, which keeps the tab from running out of memory. For very long documents, raise the Every N pages chunk size or split across two runs.',
      },
      {
        q: 'Are my PDF pages uploaded when splitting?',
        a: 'No. The file is read from your disk into browser memory, pages are copied inside the tab and previews are painted on local canvases. Nothing about the document leaves your computer.',
      },
      {
        q: 'Does Split PDF work without internet?',
        a: 'The page is precached at install, while pdf-lib and pdf.js are saved the first time you split a file online. Once cached, later splits and previews run offline.',
      },
    ],
    related: ['pdf-merge', 'pdf-rotate', 'pdf-page-extractor', 'images-to-pdf'],
    fileSupport: ['PDF'],
    maxFileSizeMB: 50,
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'pdf-rotate',
    name: 'Rotate PDF',
    category: 'pdf',
    title: buildToolTitle('Rotate PDF', 'pdf'),
    description:
      'Rotate PDF pages 90° clockwise, 180° or 90° counter-clockwise. Turn all pages or selected ones like 1, 3-5, preview the result and download the new file.',
    nameHi: 'PDF रोटेट',
    descriptionHi: 'PDF पेजों को 90° दक्षिणावर्त, 180° या 90° वामावर्त घुमाएँ। सभी पेज या 1, 3-5 जैसे चुने हुए पेज घुमाएँ, नतीजा देखें और नई फ़ाइल डाउनलोड करें।',
    keywords: ['rotate pdf', 'rotate pdf pages', 'rotate pdf online', 'fix pdf orientation', 'rotate pdf 90 degrees', 'turn pdf sideways'],
    primaryKeyword: 'rotate pdf',
    intro:
      'Fix sideways scans and upside-down pages with this free rotate PDF tool. Load a document up to 50 MB, choose a quarter turn or a half turn, and apply it to every page or only the pages you name, such as 1, 3-5. The rotated copy downloads as rotated.pdf while your original stays untouched.',
    about: [
      'Rotation is applied with pdf-lib, which edits each targeted page’s stored rotation tag instead of redrawing its content. Text stays selectable, images keep their quality, and every standard PDF viewer shows the change. A 90° delta turns clockwise, 270° turns counter-clockwise, and repeated runs stack: two 90° turns leave a page at 180°.',
      'By default every page is turned. Switch to Selected pages to type a list such as 1, 3-5 or 5-, validated against the real page count before anything is written. Thumbnails of the first 24 pages are rendered by pdf.js and tilted on screen by your chosen angle, while unselected pages stay upright.',
      'Your original document is never modified; the tool writes a new file in memory and offers it as rotated.pdf. Decoding, rotation and rewriting happen inside your browser, so contracts, exam papers and internal reports are not uploaded anywhere. Once pdf-lib and pdf.js are cached after your first online visit, rotating works offline too.',
    ],
    features: [
      'Rotate every page or a list such as 1, 3-5 or 5- in a PDF up to 50 MB',
      'Three turns: 90° clockwise, 180° and 90° counter-clockwise',
      'Tilted page thumbnails preview the result before you apply it',
      'Non-destructive rotation keeps text selectable and images sharp',
      'Repeated turns add up and wrap at 360°, so 90° plus 270° is upright again',
      'Downloads rotated.pdf with a summary of how many pages changed',
    ],
    howTo: [
      'Drop in the PDF whose orientation you want to fix, up to 50 MB.',
      'Pick 90° clockwise, 180° or 90° counter-clockwise as the turn.',
      'Keep All pages, or choose Selected pages and type numbers like 1, 3-5.',
      'Check the thumbnail preview, where highlighted pages tilt to their new angle.',
      'Press Rotate PDF, then download rotated.pdf from the result panel.',
    ],
    faq: [
      {
        q: 'How do I rotate a PDF and save the result?',
        a: 'Open the file above, select the angle and the pages to turn, then press Rotate PDF. The adjusted document is built in your browser and offered as a rotated.pdf download; the original stays as it was.',
      },
      {
        q: 'Can I rotate only some pages of a PDF?',
        a: 'Yes. Choose Selected pages and type a list such as 1, 3-5 or 5-. Single pages, inclusive spans and open-ended ranges work, duplicates are removed, and pages you leave out keep their orientation.',
      },
      {
        q: 'What is the difference between 90° clockwise and 90° counter-clockwise?',
        a: 'Clockwise turns the top of the page toward the right edge, which suits a scan that appears sideways. Counter-clockwise turns the top toward the left edge, and 180° flips a page that is upside down.',
      },
      {
        q: 'Will rotating a PDF reduce its quality or break text?',
        a: 'No. The tool changes the rotation value stored on each page instead of re-rendering it, so characters stay selectable and pictures keep their original resolution. Viewers and printers read that value when displaying the document.',
      },
      {
        q: 'Why do my thumbnails look different from the original page?',
        a: 'Thumbnails are small pdf.js previews that already include rotation saved in the file, then tilt by your chosen angle. They are only a visual aid; colours and fonts in rotated.pdf come from your original document.',
      },
      {
        q: 'Can I rotate a PDF offline, and are my files private?',
        a: 'Processing happens entirely inside the tab, so nothing is uploaded. The page is cached when Toolbox is installed and the engines are stored after your first online rotation; afterwards you can rotate documents with no connection.',
      },
    ],
    related: ['pdf-merge', 'pdf-split', 'pdf-page-extractor', 'image-rotate'],
    fileSupport: ['PDF'],
    maxFileSizeMB: 50,
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
