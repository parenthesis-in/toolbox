import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * Generators, part B (Phase 3, 1 tool, category generators): Barcode Generator.
 *   - barcode-generator
 */
export const generatorP3Tools: ToolEntry[] = [
  /* ------------------------------------------------------------------ */
  /* Barcode Generator                                                   */
  /* ------------------------------------------------------------------ */
  {
    slug: 'barcode-generator',
    name: 'Barcode Generator',
    category: 'generators',
    title: buildToolTitle('Barcode Generator', 'generators'),
    description:
      'Create print-ready barcodes with this free barcode generator. Encode CODE128, CODE39, EAN-13, EAN-8, UPC-A or ITF-14, then download an SVG or PNG.',
    nameHi: 'बारकोड जनरेटर',
    descriptionHi: 'इस मुफ़्त बारकोड जनरेटर से प्रिंट-रेडी बारकोड बनाएँ। CODE128, CODE39, EAN-13, EAN-8, UPC-A या ITF-14 एन्कोड करें, फिर SVG या PNG डाउनलोड करें।',
    keywords: [
      'barcode generator',
      'ean-13 barcode generator',
      'code128 barcode',
      'upc barcode generator',
      'itf-14 barcode',
      'barcode maker svg',
    ],
    primaryKeyword: 'barcode generator',
    intro:
      'Turn numbers or text into a scannable symbol with this free barcode generator. Choose CODE128, CODE39, EAN-13, EAN-8, UPC-A or ITF-14, enter your value, and let check digits be calculated and verified for you. Style the bars, preview the result, then download it as a vector SVG or a 2× PNG.',
    about: [
      'Each symbology has its own rules, and the tool checks your input before drawing anything. CODE128 accepts any printable ASCII text up to 80 characters here, while CODE39 allows uppercase letters, digits, spaces and the symbols - . $ / + %; lowercase CODE39 input is raised to uppercase automatically. The retail and logistics formats — EAN-13, EAN-8, UPC-A and ITF-14 — accept digits only, ignoring spaces and dashes, and reject letters or stray punctuation with a specific message.',
      'EAN, UPC and ITF-14 numbers carry a mod-10 check digit computed with alternating weights of 3 and 1 from the right. Enter the payload (12 digits for EAN-13, 7 for EAN-8, 11 for UPC-A, 13 for ITF-14) and the final digit is appended for you; enter the full length and the digit is verified, with the error naming the correct code. For instance, 400638133393 becomes 4006381333931.',
      'Bars are drawn by the JsBarcode library, fetched the first time you generate a barcode and cached afterwards by the browser. The result is serialised as an SVG image, so you can download crisp vector artwork for labels or a raster PNG rendered at twice the natural size for reports and slides. Width, height, value text, bar colour and background are all adjustable, and the preview, file names and download buttons stay in step with the encoded value.',
    ],
    features: [
      'Six symbologies: CODE128, CODE39, EAN-13, EAN-8, UPC-A and ITF-14',
      'Automatic check digit calculation and verification for EAN, UPC and ITF-14 values',
      'Plain-language validation messages for wrong lengths, letters and unsupported symbols',
      'Adjustable bar width (1–4 px) and height (40–160 px)',
      'Optional value text plus custom bar and background colours',
      'Download a vector SVG or a PNG rasterised at 2×',
      'File names generated from the format and the encoded number or text',
    ],
    howTo: [
      'Pick a symbology from the format menu; CODE128 is selected by default.',
      'Type the value to encode, or press “Example” to load a valid sample for that format.',
      'For EAN, UPC and ITF-14, enter the digits without the check digit and it is added for you.',
      'Adjust bar width, height, value text and colours until the preview suits your label.',
      'Download the SVG for print or the 2× PNG for documents and slides.',
    ],
    faq: [
      {
        q: 'Which barcode format should I choose?',
        a: 'CODE128 is the safest default for text and short identifiers because it is compact and accepts printable ASCII. Use EAN-13 or EAN-8 for retail products, UPC-A for North American retail, ITF-14 for shipping cartons and CODE39 only when a legacy system demands it.',
      },
      {
        q: 'Why did my 13-digit EAN number get rejected?',
        a: 'EAN-13 numbers end with a check digit derived from the first twelve digits. If the thirteenth digit does not match, the tool reports the correct complete number. Enter just the first twelve digits and the check digit is appended automatically.',
      },
      {
        q: 'Can I encode letters in an EAN or UPC barcode?',
        a: 'No. EAN-13, EAN-8, UPC-A and ITF-14 are numeric symbologies that hold digits only. If your identifier contains letters or punctuation, switch to CODE128, which supports the full printable ASCII set.',
      },
      {
        q: 'Does the barcode generator add a check digit to ITF-14?',
        a: 'Yes. Enter 13 digits and the fourteenth check digit is calculated with the same 3-and-1 weighting used for EAN and UPC. A complete 14-digit value is accepted only when its final digit is correct.',
      },
      {
        q: 'Are the downloaded barcodes print-ready?',
        a: 'The SVG scales without blur to any label size and is the best choice for printing. The PNG is rasterised at twice the displayed size, which suits screens, documents and test prints. Always scan a printed sample before a full run.',
      },
      {
        q: 'Will my barcodes work offline?',
        a: 'The validation and export code loads with the page, while the JsBarcode drawing library is cached the first time you generate a symbol. After that first online generation, later barcodes render and download without a connection.',
      },
      {
        q: 'Can I use these barcodes for retail products?',
        a: 'You can generate symbols for any code you are entitled to use, but a valid check digit does not grant a manufacturer prefix. GS1 membership supplies the company prefix for EAN and UPC numbers, and retailers usually expect it for shelf products.',
      },
    ],
    related: ['qr-code-generator', 'color-palette-generator', 'password-generator', 'random-number-generator'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
