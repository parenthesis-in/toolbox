import type { Category, ToolEntry } from './types';

export interface CategoryMeta {
  slug: Category;
  /** Plural display name used for hub headings, e.g. "Calculators". */
  name: string;
  /** Short label used inside SEO titles, e.g. "Calculator". */
  label: string;
  /** Short label used in the header navigation. */
  nav: string;
  /** One-line description for cards and meta descriptions. */
  tagline: string;
  /** 100–150 word unique introduction for the category hub. */
  intro: string;
  /** Tailwind classes for the icon tile. */
  accent: string;
}

export const CATEGORIES: Record<Category, CategoryMeta> = {
  text: {
    slug: 'text',
    nav: 'Text',
    name: 'Text Tools',
    label: 'Text',
    tagline: 'Count, clean, convert and reshape text without leaving your browser.',
    accent: 'bg-sky-50 text-sky-700 ring-sky-200',
    intro:
      'Text is the most common thing people bring to a utility site, and it is also the most sensitive. Draft emails, messy CSV exports, keyword lists and half-finished articles rarely belong on a stranger’s server. These text tools run entirely inside your browser tab: paste or type your content, and every count, sort and replacement happens on your own device. Count words and characters for essays or social posts, switch between sentence case and camelCase, strip duplicate lines from a list, sort entries alphabetically or numerically, or generate placeholder copy for a mock-up. Each tool updates live as you type, needs no sign-up, and keeps working offline once Toolbox is installed as an app. Nothing you paste is uploaded, logged or stored after you close the tab.',
  },
  developer: {
    slug: 'developer',
    nav: 'Developer',
    name: 'Developer Tools',
    label: 'Developer',
    tagline: 'Format, validate, encode, hash and decode — all client-side.',
    accent: 'bg-violet-50 text-violet-700 ring-violet-200',
    intro:
      'Developer utilities often see the most confidential material on a laptop: API tokens, JWTs, production JSON payloads and customer exports. Pasting those into a random web form is a habit worth breaking. Every developer tool in Toolbox is a static page that processes your input locally using JavaScript and the Web Crypto API. Format or validate JSON with precise error positions, encode and decode Base64 or URLs, inspect JWT headers and claims without sending the token anywhere, generate UUIDs, hash text with SHA-256, test regular expressions, convert timestamps, preview Markdown, and move data between JSON and CSV. The interfaces are keyboard-friendly, the outputs are copy-ready, and once the page has loaded it works without a network connection — handy on flights, in server rooms and behind restrictive firewalls.',
  },
  image: {
    slug: 'image',
    nav: 'Image',
    name: 'Image Tools',
    label: 'Image',
    tagline: 'Compress, resize and convert images locally — no uploads, ever.',
    accent: 'bg-rose-50 text-rose-700 ring-rose-200',
    intro:
      'Most online image editors ask you to upload a photo before they do anything, which means your pictures, screenshots or product shots sit on someone else’s disk. Toolbox takes the opposite approach. These image utilities open your file directly in the browser using the Canvas API and browser-image-compression, so a 6 MB phone photo can shrink to a few hundred kilobytes for a website or email attachment without ever crossing the network. Compress JPEG, PNG and WebP files, resize to exact dimensions or a percentage while locking the aspect ratio, convert between formats, turn an image into a Base64 data URI, or pick and convert colours between HEX, RGB and HSL. Processing happens on your device, so large or private images stay private. Once a tool has been used once, its code is cached and the tool keeps working offline.',
  },
  calculators: {
    slug: 'calculators',
    nav: 'Calculators',
    name: 'Calculators',
    label: 'Calculator',
    tagline: 'Everyday money, health and date maths — with India-friendly GST, EMI and salary tools.',
    accent: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    intro:
      'Numbers feel personal: salaries, EMIs, medical reports and exam scores are not things anyone wants to hand to an unknown website. These calculators run the arithmetic on your own device and show their working, so you can check the formula as well as the answer. Work out percentages and discounts, add or remove GST with the correct CGST and SGST split, estimate a loan EMI, project compound interest with monthly contributions, calculate exact age in years, months and days, check BMI with healthy-weight ranges, and break down a salary into PF, professional tax and income-tax deductions under the new regime. Results update as you type, each tool explains its assumptions, and everything keeps working offline after you install Toolbox. Free, no sign-up, no data collected.',
  },
  generators: {
    slug: 'generators',
    nav: 'Generators',
    name: 'Generators',
    label: 'Generator',
    tagline: 'Create QR codes, strong passwords, random numbers and colour palettes.',
    accent: 'bg-amber-50 text-amber-700 ring-amber-200',
    intro:
      'Sometimes you need something new rather than a calculation: a QR code for a shop counter, a password that is actually random, a fair dice roll for a giveaway, or a five-colour palette for a side project. These generators create that material right inside your browser using cryptographically secure randomness where it matters and the Canvas API for images. Build QR codes for links, UPI text or Wi-Fi details, generate long passwords with a strength meter and entropy readout, draw random numbers within any range without repeats, and explore colour schemes with one-click HEX and CSS export. Because nothing is generated on a server, there is no log of your passwords, your QR destinations or your giveaway winners. Install Toolbox once and every generator continues to work offline.',
  },
  pdf: {
    slug: 'pdf',
    nav: 'PDF',
    name: 'PDF Tools',
    label: 'PDF',
    tagline: 'Merge, split and edit PDFs privately in your browser. Coming in Phase 2.',
    accent: 'bg-orange-50 text-orange-700 ring-orange-200',
    intro:
      'PDF tools are coming soon.',
  },
  converters: {
    slug: 'converters',
    nav: 'Converters',
    name: 'Converters',
    label: 'Converter',
    tagline: 'Unit and measurement converters. Coming in Phase 2.',
    accent: 'bg-cyan-50 text-cyan-700 ring-cyan-200',
    intro: 'Converters are coming soon.',
  },
  files: {
    slug: 'files',
    nav: 'Files',
    name: 'File Tools',
    label: 'File',
    tagline: 'File viewers and inspectors. Coming in Phase 3.',
    accent: 'bg-slate-100 text-slate-700 ring-slate-200',
    intro: 'File tools are coming soon.',
  },
  'date-time': {
    slug: 'date-time',
    nav: 'Date & Time',
    name: 'Date & Time Tools',
    label: 'Date & Time',
    tagline: 'Date and time calculators. Coming in Phase 3.',
    accent: 'bg-teal-50 text-teal-700 ring-teal-200',
    intro: 'Date and time tools are coming soon.',
  },
};

export const CATEGORY_ORDER: Category[] = [
  'text',
  'developer',
  'image',
  'calculators',
  'generators',
  'pdf',
  'converters',
  'files',
  'date-time',
];

export function isCategory(value: string): value is Category {
  return (CATEGORY_ORDER as string[]).includes(value);
}

export function getCategoryMeta(category: Category): CategoryMeta {
  return CATEGORIES[category];
}

/** Categories that currently have at least one published tool. */
export function getActiveCategories(tools: ToolEntry[]): CategoryMeta[] {
  const present = new Set(tools.map((t) => t.category));
  return CATEGORY_ORDER.filter((c) => present.has(c)).map((c) => CATEGORIES[c]);
}

export function countByCategory(tools: ToolEntry[]): Record<Category, number> {
  const counts = Object.fromEntries(CATEGORY_ORDER.map((c) => [c, 0])) as Record<Category, number>;
  for (const t of tools) counts[t.category] += 1;
  return counts;
}
