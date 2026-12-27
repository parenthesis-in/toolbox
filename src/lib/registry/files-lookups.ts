import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * File lookups and size tools (Phase 3, 3 tools, category files): File Size Converter, File Extension Lookup, MIME Type Lookup.
 *   - file-size-converter
 *   - file-extension-lookup
 *   - mime-type-lookup
 */
export const fileLookupTools: ToolEntry[] = [
  {
    slug: 'file-size-converter',
    name: 'File Size Converter',
    category: 'files',
    title: buildToolTitle('File Size Converter', 'files'),
    description:
      'Convert any file size between decimal KB, MB, GB, TB, PB and binary KiB, MiB, GiB, TiB, PiB with this file size converter, plus download times.',
    nameHi: 'फ़ाइल साइज़ कन्वर्टर',
    descriptionHi: 'किसी भी फ़ाइल साइज़ को दशमलव KB, MB, GB, TB, PB और बाइनरी KiB, MiB, GiB, TiB, PiB के बीच बदलें, साथ ही डाउनलोड समय का अनुमान पाएँ।',
    keywords: [
      'file size converter',
      'mb to gb',
      'gb to mib',
      'kb to kib',
      'file transfer time calculator',
      'download time estimator',
    ],
    primaryKeyword: 'file size converter',
    intro:
      'This file size converter switches a number between decimal units (B, KB, MB, GB, TB, PB) and binary units (KiB, MiB, GiB, TiB, PiB), then estimates how long that file takes to download at 5 Mbps to 1 Gbps. Type a size once to see every unit side by side, a worked equation and a transfer-time table for common connection speeds.',
    about: [
      'A decimal kilobyte is exactly 1,000 bytes and each larger SI unit multiplies by another thousand, so 1 GB is 1,000,000,000 bytes. Binary IEC prefixes work in powers of 1,024 instead: 1 KiB is 1,024 bytes, 1 MiB is 1,048,576 bytes and 1 PiB is 1,125,899,906,842,624 bytes. Each step widens the gap, which is why a 1 TB drive shows as about 931 GiB in systems that count in binary.',
      'Transfer estimates treat a byte as eight bits on the wire. One gigabyte is 8,000,000,000 bits, so at 25 Mbps it needs 320 seconds (5 min 20 s), while a 100 Mbps link finishes in 80 seconds. Link speeds are decimal megabits: 1 Mbps means exactly 1,000,000 bits per second, never 1,048,576.',
      'The table assumes a perfectly saturated line and omits TCP/IP and TLS headers, per-packet acknowledgements, Wi-Fi retries and disk or server limits, so treat the figures as a best case; real transfers usually run at roughly 90–95% of the quoted rate. Arithmetic stays inside this browser tab and never reports the numbers you enter.',
    ],
    features: [
      'Eleven units from B to PB in decimal SI and KiB to PiB in binary IEC',
      'Grouped unit pickers with a Swap button',
      'Transfer times for 5 Mbps, 25 Mbps, 50 Mbps, 100 Mbps, 500 Mbps and 1 Gbps',
      'Worked equation showing both byte factors, ready to copy',
      'All-units table with From and To rows highlighted, plus summary cards',
      'Offline-ready and private: sizes stay inside the browser tab',
    ],
    howTo: [
      'Enter a file size in the File size box; decimals and negatives are accepted.',
      'Choose the source unit under From unit, decimal SI or binary IEC.',
      'Choose the target unit under To unit to update the result and tables.',
      'Check the transfer-time table to compare speeds from 5 Mbps to 1 Gbps.',
      'Use Swap, Clear or Reset sample as needed.',
    ],
    faq: [
      {
        q: 'How many MB are in 1 GB?',
        a: 'In decimal SI units there are exactly 1,000 MB in 1 GB. In binary units, 1 GiB equals 1,024 MiB, and 1 GB equals about 953.67 MiB.',
      },
      {
        q: 'Why does my 1 TB drive show as 931 GiB?',
        a: 'Manufacturers sell a terabyte as 1,000,000,000,000 bytes, while many operating systems divide by 1,024 three times. That gives 931.32 GiB, about 7% less than the drive label.',
      },
      {
        q: 'How is the download time calculated?',
        a: 'Each estimate converts bytes to bits by multiplying by eight, then divides by the line rate in bits per second. A 1 GB file takes 80 seconds at 100 Mbps, or 8 seconds at 1 Gbps.',
      },
      {
        q: 'Why do real downloads take longer than the estimate?',
        a: 'The estimate assumes the full line rate from the first byte. Real transfers lose capacity to TCP/IP and TLS overhead, Wi-Fi interference, server limits and slow disks, so expect roughly 90–95% efficiency.',
      },
      {
        q: 'What is the difference between KB and KiB?',
        a: 'A kilobyte (KB) is 1,000 bytes and a kibibyte (KiB) is 1,024 bytes, a gap of 2.4%. The gap compounds: 1 GB is 1,000,000,000 bytes, while 1 GiB is 1,073,741,824 bytes.',
      },
      {
        q: 'Can I convert decimal or very large file sizes?',
        a: 'Yes. The converter accepts decimals such as 1.5 or 0.25 and values up to petabytes, including scientific notation like 2e12. Results show eight significant digits, while whole byte counts keep every digit.',
      },
    ],
    related: ['data-storage-converter', 'image-compressor', 'pdf-merge', 'time-duration-calculator'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'file-extension-lookup',
    name: 'File Extension Lookup',
    category: 'files',
    title: buildToolTitle('File Extension Lookup', 'files'),
    description:
      'Use this file extension lookup to identify 170+ formats: check the MIME type, category and description for .pdf, .png, .docx, .webp, .zip and many more.',
    nameHi: 'फ़ाइल एक्सटेंशन लुकअप',
    descriptionHi: '170+ फ़ॉर्मेट पहचानने के लिए फ़ाइल एक्सटेंशन लुकअप: .pdf, .png, .docx, .webp, .zip आदि का MIME टाइप, श्रेणी और विवरण देखें।',
    keywords: [
      'file extension lookup',
      'file extension list',
      'file type identifier',
      'common file extensions',
      'what is a .webp file',
      'extension search',
    ],
    primaryKeyword: 'file extension lookup',
    intro:
      'Use this file extension lookup to search more than 170 common formats by extension, type name, MIME type or description. Type a fragment such as pdf, .png, image or archive to see what the file holds, which MIME type it usually carries and where it belongs; clear the box to browse the full A–Z reference table.',
    about: [
      'A file extension is the short suffix after the last dot in a filename, like .docx or .mp4. Operating systems use it to pick a default application, so a .csv file opens a spreadsheet and a .zip opens an archive tool. It is only a naming convention, though: renaming notes.txt to notes.pdf does not make it a PDF.',
      'MIME types are the label that travels with a file over the web. The Internet Assigned Numbers Authority keeps the official registry, listing types such as application/pdf and image/webp, while browsers also recognise many unregistered x- and vnd. names used in practice. The same extension can map to several types, so each row pairs it with the MIME type most tools report.',
      'The catalogue groups 173 extensions into twelve categories such as Documents, Images, Code and 3D & CAD, and each entry adds a one-line note on what the format stores. Search happens as you type, with exact extension matches pinned to the top, and category chips narrow a long list further. It helps when checking an unfamiliar attachment, writing server config or settling a debate about .webp versus .png. Lookups run entirely on your device, so nothing about your search is uploaded.',
    ],
    features: [
      'Searchable reference of 173 file extensions across twelve categories',
      'Matches pdf, .PDF, image, archive, font/ and partial words like photo',
      'Exact extension matches first, then other hits alphabetically',
      'Category filter chips with counts for all twelve groups, including Fonts, 3D & CAD and Web',
      'Each row shows extension, file type, MIME type, category badge and description',
      'Helpful empty state with clear button; instant filtering with no network requests',
    ],
    howTo: [
      'Type an extension, file name, MIME type or keyword into the search box.',
      'A leading dot is optional, so pdf and .pdf find the same entries.',
      'Click a category chip to narrow results to Images, Archives or another group.',
      'Read each row for the extension, file type, MIME type, category and description.',
      'Use Clear search to return to the full alphabetical table.',
    ],
    faq: [
      {
        q: 'How do I look up a file extension?',
        a: 'Type the suffix into the search box with or without its dot, such as .webp or webp. The table lists the extension, type name, MIME type, category and description, with exact matches first.',
      },
      {
        q: 'What does a file extension tell you?',
        a: 'An extension hints at the format a file should contain and which program opens it. It is not proof, because anyone can rename a file or hide malware behind double extensions like invoice.pdf.exe.',
      },
      {
        q: 'How many file extensions are in the reference?',
        a: 'The table covers 173 common extensions in twelve categories, from .pdf, .docx and .xlsx to .woff2, .glb and .dwg. Every entry has a MIME type, category and description, and the whole list ships with the page.',
      },
      {
        q: 'Why can one extension have more than one MIME type?',
        a: 'Extensions are informal while MIME types come from a registry with aliases, so several labels can describe one suffix. A .ts file is officially video/mp2t for transport streams yet text/typescript for TypeScript code.',
      },
      {
        q: 'Are .jpg and .jpeg different formats?',
        a: 'No. Both suffixes mean the same JPEG image format and both use image/jpeg. The longer spelling is a legacy habit from systems that allowed only three-character extensions, and software treats the files identically.',
      },
      {
        q: 'Does the lookup work offline?',
        a: 'Yes. The complete extension list ships with the page, so searching keeps working after the first visit or after installing Toolbox as an app. Your query is matched locally and never sent to a server.',
      },
    ],
    related: ['mime-type-lookup', 'file-size-converter', 'image-format-converter', 'base64-encoder-decoder'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'mime-type-lookup',
    name: 'MIME Type Lookup',
    category: 'files',
    title: buildToolTitle('MIME Type Lookup', 'files'),
    description:
      'Find any media type with this MIME type lookup: search 110+ types by name, extension or keyword and see class, common extensions and what each one is used for.',
    nameHi: 'MIME टाइप लुकअप',
    descriptionHi: 'नाम, एक्सटेंशन या कीवर्ड से 110+ मीडिया टाइप खोजें और हर टाइप की श्रेणी, सामान्य एक्सटेंशन और उपयोग देखें।',
    keywords: [
      'mime type lookup',
      'mime type list',
      'media type finder',
      'what is a mime type',
      'content-type header',
      'mime type for extension',
    ],
    primaryKeyword: 'mime type lookup',
    intro:
      'This MIME type lookup lets you search more than 110 media types by full name, type prefix, file extension or keyword. Enter image/png, text/, .svg or spreadsheet to see each type’s class, type and subtype, common extensions and what it is used for. The reference covers web, office, media, font, archive, form and email types.',
    about: [
      'A MIME type, also called a media type, is a two-part label in the form type/subtype that describes the format of a file or HTTP body. The first part names the broad family, such as text, image, audio, video, font or application, and the second names the specific format, like html, png or json. The Internet Assigned Numbers Authority maintains the official registry, while browsers and servers also use many unregistered x- and vnd. names.',
      'Servers send the label in a Content-Type header so browsers know whether to display a response or download it. HTML forms use application/x-www-form-urlencoded for plain submissions and multipart/form-data when files are attached, while email relies on message/rfc822 and multipart/mixed. Extensions are only a hint: a server can add parameters like charset=utf-8 or fall back to application/octet-stream, and browsers may sniff the bytes when the header is vague.',
      'Each row here pairs a type with the extensions usually mapped to it and a note on what it carries. Exact type matches appear first, then prefix, extension, substring and keyword hits, so json reaches application/json before application/ld+json. Parameters such as ; charset=utf-8 are not part of the type itself. Searches run locally in this tab, so the tool works offline too.',
    ],
    features: [
      '113 MIME types spanning text, image, audio, video, font, application, multipart and message',
      'Search by full type, prefix, extension or keyword — image/png, text/, .svg, spreadsheet',
      'Coloured class badges with the split type and subtype for every entry',
      'Common extensions shown as chips, plus a plain-language description',
      'Relevance ordering: exact MIME, prefix, extension, substring, then keyword',
      'Example chips, clear button and instant offline filtering',
    ],
    howTo: [
      'Enter a MIME type such as image/png, a prefix like text/, an extension like woff2, or a keyword.',
      'Or click an example chip to run a ready-made search.',
      'Read the table: class, MIME type, type and subtype, common extensions and description.',
      'Full MIME matches appear first, followed by extension and keyword hits.',
      'Edit or clear the search to browse all 113 types.',
    ],
    faq: [
      {
        q: 'What is a MIME type in simple terms?',
        a: 'A MIME type is a label that tells software what kind of data it is, such as text/html for a web page or image/png for a picture. It pairs a type and subtype.',
      },
      {
        q: 'How do I find the MIME type of a file extension?',
        a: 'Type the extension into the search box, with or without a dot, for example .woff2 or png. The lookup returns the matching MIME types with their class, description and related extensions.',
      },
      {
        q: 'Which MIME type should I use for JSON?',
        a: 'Use application/json for ordinary JSON data. Structured variants exist for specific purposes, including application/ld+json for JSON-LD, application/geo+json for GeoJSON and application/manifest+json for web app manifests.',
      },
      {
        q: 'What is the difference between MIME type and file extension?',
        a: 'An extension is part of a filename that suggests a format, while a MIME type is a label sent with content over HTTP or email. Servers normally map one to the other, but headers can differ.',
      },
      {
        q: 'Why do some types start with x- or vnd.?',
        a: 'The x- prefix marks unregistered or experimental names such as application/x-rpm or audio/x-ms-wma, while vnd. marks vendor-specific formats like application/vnd.rar. They remain common because software adopted them before official registration.',
      },
      {
        q: 'What is multipart/form-data used for?',
        a: 'It is the format browsers use when an HTML form uploads files. The body is split into parts with boundaries, each carrying headers, so text fields and attachments travel in one request.',
      },
    ],
    related: ['file-extension-lookup', 'file-size-converter', 'url-encoder-decoder', 'image-format-converter'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
