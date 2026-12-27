import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * PDF tools, part B (Phase 2, 2 tools): PDF Page Extractor, Images to PDF Converter.
 *   - pdf-page-extractor
 *   - images-to-pdf
 */
export const pdfExtraTools: ToolEntry[] = [
  {
    slug: 'pdf-page-extractor',
    name: 'PDF Page Extractor',
    category: 'pdf',
    title: buildToolTitle('PDF Page Extractor', 'pdf'),
    description:
      'Pull selected pages from any PDF with this free PDF page extractor. Type ranges like 1-3, 5, 8, preview thumbnails and download the new file in your browser.',
    nameHi: 'PDF पेज एक्सट्रैक्टर',
    descriptionHi: 'इस मुफ़्त PDF पेज एक्सट्रैक्टर से किसी भी PDF के चुने हुए पेज निकालें। 1-3, 5, 8 जैसी रेंज टाइप करें, थंबनेल देखें और नई फ़ाइल ब्राउज़र में डाउनलोड करें।',
    keywords: [
      'pdf page extractor',
      'extract pages from pdf',
      'pdf page range extractor',
      'pull pages from pdf',
      'extract pdf pages online',
      'save selected pdf pages',
    ],
    primaryKeyword: 'pdf page extractor',
    intro:
      'Pull just the pages you need out of a long document with this free PDF page extractor. Choose a PDF up to 50 MB, type the pages or ranges you want in any order, and check the optional thumbnails before you start. A fresh file is assembled right in your browser and offered as a download.',
    about: [
      'Extraction is powered by pdf-lib, a JavaScript PDF library loaded on demand the first time you press Extract pages. The tool opens your file, reads its page tree and copies the chosen pages into a brand-new document with copyPages. Page content, fonts and images come across intact, and your original is never modified. Bookmarks, attachments and custom metadata are not rebuilt, and links aimed at pages you left behind may stop working.',
      'Selections are 1-based. Type single pages, closed ranges or an open-ended range such as 4- to run through the final page. Entries stay in the order you type them, so 5, 1-3 puts page 5 first, and a repeated page is included once. Page 0, backwards ranges like 7-4 and numbers past the end are rejected with a specific message.',
      'Thumbnails are optional. When Show page thumbnails is ticked, pdf.js draws the first 24 pages onto small canvases on your device so you can confirm numbering; if a file resists rendering, previews step aside without blocking extraction. Password-protected PDFs cannot be opened, so remove the protection first. The page is precached when you install Toolbox, while the pdf-lib and pdf.js chunks are saved on your first online extraction or preview; after that both work offline.',
    ],
    features: [
      'Pick single pages or ranges, including open-ended ones such as 4-',
      'Output follows your typed order, so 5, 1-3 starts the new file with page 5',
      'Repeated pages are dropped; page 0, backwards ranges and out-of-range numbers are explained',
      'Optional thumbnails of the first 24 pages, rendered locally by pdf.js',
      'Live stats for pages selected, pages kept and the new file size',
      'Download name appends -extracted-pages to the original file name',
      'Clear messages for encrypted, damaged or empty PDFs',
    ],
    howTo: [
      'Drop a PDF of up to 50 MB into the box above, or click it to browse.',
      'Wait while the tool reads the document and shows its page count.',
      'Type the pages you want, such as 1-3, 5, 8, or press All pages.',
      'Check the highlighted thumbnails if previews are on, then press Extract pages.',
      'Review the pages kept and file size, then click Download extracted PDF.',
    ],
    faq: [
      {
        q: 'How do I extract specific pages from a PDF?',
        a: 'Type the page numbers into the Pages to extract box, using commas for separate pages and a hyphen for ranges, like 1-3, 5, 8. Press Extract pages to build the new document immediately.',
      },
      {
        q: 'Can I change the order of pages in the extracted PDF?',
        a: 'Yes. Pages are copied in the order you type them, so 5, 1-3 produces a file starting with page 5, then pages 1, 2 and 3. Page numbers that appear twice are included only once.',
      },
      {
        q: 'What does an open-ended range like 4- mean?',
        a: 'It selects page 4 through the last page of the PDF. This is handy for pulling out a trailing chapter when you do not know the final page number, and it works alongside single pages and closed ranges.',
      },
      {
        q: 'Are my PDF pages uploaded to a server?',
        a: 'No. The file is opened inside this browser tab and the new document is assembled locally by pdf-lib. Nothing about the document, its pages or its name is transmitted or stored, so confidential contracts and scans stay private.',
      },
      {
        q: 'Why do I get a password-protected or encrypted error?',
        a: 'Encryption is switched on, which blocks pdf-lib from reading the pages. Open the document in a viewer that accepts the password, save or export an unprotected copy, then run that copy through this extractor.',
      },
      {
        q: 'What happens to bookmarks, forms and links in extracted pages?',
        a: 'Page content, fonts and images are copied into the new file. Bookmarks, attachments and custom metadata belong to the original document and are not recreated, while links aimed at pages outside your selection may no longer resolve.',
      },
      {
        q: 'Can the PDF page extractor work offline?',
        a: 'The tool page is precached when you install Toolbox, but pdf-lib and pdf.js are downloaded and cached on first use. Extract or preview one PDF online, and afterwards extraction and thumbnails run with no connection.',
      },
    ],
    related: ['pdf-merge', 'pdf-split', 'pdf-rotate', 'images-to-pdf', 'image-compressor'],
    fileSupport: ['PDF'],
    maxFileSizeMB: 50,
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'images-to-pdf',
    name: 'Images to PDF Converter',
    category: 'pdf',
    title: buildToolTitle('Images to PDF Converter', 'pdf'),
    description:
      'Combine JPG, PNG and WebP pictures into one document with this free images to PDF converter. Reorder pages, pick A4 margins or fit-to-image and download.',
    nameHi: 'इमेजेज़ से PDF कन्वर्टर',
    descriptionHi: 'JPG, PNG और WebP तस्वीरों को एक दस्तावेज़ में जोड़ें। पेज क्रम बदलें, A4 मार्जिन चुनें या फ़िट-टू-इमेज रखें और PDF डाउनलोड करें।',
    keywords: [
      'images to pdf',
      'images to pdf converter',
      'jpg to pdf',
      'png to pdf',
      'webp to pdf',
      'convert photos to pdf',
    ],
    primaryKeyword: 'images to pdf',
    intro:
      'Combine photos, scans and screenshots into a single document with this free images to PDF converter. Add JPG, PNG or WebP files, move them into the right order, then choose pages that match each picture exactly or sit on A4 paper with margins. One click embeds every image and hands you the finished file.',
    about: [
      'Each picture you add is decoded in the tab, and its thumbnail, dimensions and file size appear in the list. When you press Convert to PDF, pdf-lib loads on demand and builds a new document with one page per image. JPEG and PNG files are embedded directly at their original quality, while WebP files are redrawn through a canvas and stored as JPEG. Up to 50 images are accepted, each up to 25 MB, and your originals stay untouched.',
      'Two page layouts cover different jobs. Fit page to image sizes every page to the picture’s pixel box at 72 points per inch, so nothing is padded. A4 pages with margins uses sheets of 595.28 × 841.89 points, picks portrait or landscape to match each picture’s shape, and scales the image to fit inside your margins, centred and never cropped or stretched. The margin slider runs from 0 to 96 pt, where 72 pt equals one inch.',
      'Transparent areas in PNG or WebP files show the white PDF page underneath. Pictures that cannot be decoded, such as a renamed GIF or a truncated download, are reported by name so you can remove or re-save them. The page is precached at install, while the PDF engine is fetched and kept on your first online conversion; after one connected batch, later conversions run offline.',
    ],
    features: [
      'Add JPG, PNG and WebP images up to 25 MB each, up to 50 per PDF',
      'Every pick appends to the list; identical files with the same name and size are skipped',
      'Thumbnails, dimensions and file sizes, with Move up, Move down and Remove controls',
      'Fit page to image mode gives each page the picture’s exact pixel dimensions',
      'A4 mode picks portrait or landscape per picture and centres it inside your margins',
      'Margin slider from 0 to 96 pt with a live millimetre readout',
      'Result cards show images, pages and PDF size, then download images.pdf',
    ],
    howTo: [
      'Drop a JPG, PNG or WebP file into the Add images box above; repeat until every picture you need is listed.',
      'Check the thumbnails and dimensions, then use Move up, Move down or Remove to set the page order.',
      'Choose Fit page to image or A4 pages with margins, and set the margin slider if you picked A4.',
      'Press Convert to PDF and keep the tab open while each picture is embedded.',
      'Read the image count and file size, then click Download PDF to save images.pdf.',
    ],
    faq: [
      {
        q: 'How do I turn several images into one PDF?',
        a: 'Add each JPG, PNG or WebP file with the Add images box, arrange them with the Move up and Move down buttons, choose a page layout and press Convert to PDF. Every picture becomes one page in the order shown in the list.',
      },
      {
        q: 'Should I choose Fit page to image or A4 pages with margins?',
        a: 'Pick Fit page to image when you want each PDF page to match the picture’s pixel size with no border, which suits screens and digital sharing. Choose A4 for printing, because pictures are centred on standard paper with consistent margins.',
      },
      {
        q: 'Which image formats can I convert to PDF?',
        a: 'The converter accepts JPG, PNG and WebP files. JPEG and PNG data is embedded as-is, while WebP is drawn onto a canvas in your browser and stored as JPEG inside the PDF. Other formats such as GIF, SVG or HEIC are not supported.',
      },
      {
        q: 'Do transparent PNGs keep their transparency in the PDF?',
        a: 'PNG transparency is preserved when the image is embedded, and on a white PDF page it simply looks like a white background. WebP files are re-encoded as JPEG, so their transparent pixels are painted white before embedding.',
      },
      {
        q: 'Can I reorder or delete pictures after adding them?',
        a: 'Yes, while conversion has not started. Use Move up and Move down to shift an image one place, or Remove to take it out of the list. Any change clears the old result, so press Convert to PDF again.',
      },
      {
        q: 'Why did the converter reject one of my images?',
        a: 'A file may be corrupted, partially downloaded or actually a different format renamed with an image extension. The converter names the picture it could not decode. Remove it, re-save the original as PNG or JPG, and add it again.',
      },
      {
        q: 'Does the images to PDF converter work offline?',
        a: 'The page itself is cached when you install Toolbox, and pdf-lib is stored during your first online conversion. After that first batch, combining images and downloading the PDF keeps working without an internet connection.',
      },
    ],
    related: ['pdf-merge', 'pdf-split', 'pdf-rotate', 'pdf-page-extractor', 'image-resizer'],
    fileSupport: ['JPG', 'PNG', 'WebP'],
    maxFileSizeMB: 25,
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
