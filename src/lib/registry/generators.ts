import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * Generator tools (Phase 1 — 4 tools):
 * QR Code Generator, Password Generator, Random Number Generator, Color Palette Generator.
 */
export const generatorTools: ToolEntry[] = [
  /* ------------------------------------------------------------------ */
  /* QR Code Generator                                                   */
  /* ------------------------------------------------------------------ */
  {
    slug: 'qr-code-generator',
    name: 'QR Code Generator',
    category: 'generators',
    title: buildToolTitle('QR Code Generator', 'generators'),
    description:
      'Turn any link or text into a scannable QR code with this free QR code generator. Choose the size, colours, margin and error correction, then download the PNG.',
    nameHi: 'QR कोड जनरेटर',
    descriptionHi: 'इस मुफ़्त QR कोड जनरेटर से किसी भी लिंक या टेक्स्ट को स्कैन करने योग्य QR कोड बनाएँ। आकार, रंग, मार्जिन और एरर करेक्शन चुनें, फिर PNG डाउनलोड करें।',
    keywords: ['qr code generator', 'qr code maker', 'create qr code', 'qr code png download', 'custom qr code', 'free qr code'],
    primaryKeyword: 'qr code generator',
    intro:
      'This free QR code generator turns a web address, short message or Wi-Fi login string into a scannable square you can download as a PNG. Choose the output size, colours, quiet-zone margin and error correction level, and watch the preview rebuild as you adjust each setting. No account, watermark or expiry date is attached to the codes you make.',
    about: [
      'A QR code is a two-dimensional barcode that stores your text as a pattern of dark and light modules. The generator passes your string to the open-source qrcode library in this tab, which picks the smallest symbol version that fits at your chosen error correction level and renders a PNG. Because the destination sits inside the pattern, the image keeps working without Toolbox.',
      'Error correction adds redundant data so a code still scans when part of it is scratched, smudged or covered. Level L recovers about 7% of damaged modules, M 15%, Q 25% and H 30%. Higher levels survive more wear but hold less data: the byte-mode ceiling drops from 2,953 bytes at L to 1,273 bytes at H. Use M for screens and clean print, Q or H for scuffed labels.',
      'Scannability depends on contrast more than colour. The encoder expects dark modules on a lighter background; invert them, or pick shades with a contrast ratio under 3:1, and some phone cameras will struggle, so the tool warns you but still lets you experiment. For print, download at 512 pixels or more and test on two phones. The library is cached after first use, so later codes work offline.',
    ],
    features: [
      'Encodes links or text up to 2,953 bytes with a byte counter',
      'PNG sizes from 128 to 1,024 px with an instant preview',
      'Error correction levels L, M, Q and H',
      'Custom colours with contrast and inverted-code warnings',
      'Quiet-zone margin adjustable from 0 to 8 modules',
      'PNG download named after your link, with offline reuse after first load',
    ],
    howTo: [
      'Paste the URL or text to encode, or keep the sample link.',
      'Pick a PNG size and an error correction level.',
      'Set colours and a margin, watching for contrast warnings.',
      'Scan the preview with your phone to confirm the destination.',
      'Click “Download PNG” to save the image.',
    ],
    faq: [
      {
        q: 'Is this QR code generator free?',
        a: 'Yes. Create as many codes as you like without an account, watermark or trial limit. Nothing expires, because the information lives inside the pattern itself.',
      },
      {
        q: 'Do QR codes made here expire?',
        a: 'No. These are static QR codes: the complete URL or text is written into the pattern. With no redirect service in the middle, a code works as long as its destination exists.',
      },
      {
        q: 'Why does my QR code fail to scan?',
        a: 'Usually low contrast, light modules on a dark background, a tiny print or a cropped quiet zone. Keep dark shapes on a light background, leave four modules of margin and print at 512 pixels or wider.',
      },
      {
        q: 'Which error correction level should I choose?',
        a: 'Level M, which recovers about 15% damage, suits screens, flyers and most links. Choose Q or H for packaging or outdoor signs that might get scratched, accepting that less text fits.',
      },
      {
        q: 'How much text can a QR code hold?',
        a: 'At version 40 in byte mode, the limits are 2,953 bytes at level L, 2,331 at M, 1,663 at Q and 1,273 at H. Accented letters and emoji take several bytes each, so watch the byte counter.',
      },
      {
        q: 'Can I encode Wi-Fi details or a UPI string?',
        a: 'Yes. Any plain text works, including Wi-Fi join strings such as WIFI:T:WPA;S:MyNetwork;P:mysecret;; and UPI payment links. Text is encoded exactly as typed, so check punctuation before printing.',
      },
      {
        q: 'Does the QR code generator work offline?',
        a: 'After your first online visit, the page and the QR encoding library sit in the browser cache, so you can produce more codes offline. The PNG is drawn on your device.',
      },
    ],
    related: ['password-generator', 'color-palette-generator', 'url-encoder-decoder', 'base64-encoder-decoder', 'barcode-generator'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },

  /* ------------------------------------------------------------------ */
  /* Password Generator                                                  */
  /* ------------------------------------------------------------------ */
  {
    slug: 'password-generator',
    name: 'Password Generator',
    category: 'generators',
    title: buildToolTitle('Password Generator', 'generators'),
    description:
      'Generate strong, random passwords with this free password generator. Pick length, character types and symbols, then check entropy, strength and crack time.',
    nameHi: 'पासवर्ड जनरेटर',
    descriptionHi: 'इस मुफ़्त पासवर्ड जनरेटर से मज़बूत, रैंडम पासवर्ड बनाएँ। लंबाई, अक्षर प्रकार और सिंबल चुनें, फिर एन्ट्रॉपी, मज़बूती और क्रैक समय देखें।',
    keywords: ['password generator', 'strong password generator', 'random password generator', 'secure password creator', 'password strength checker', 'create strong password'],
    primaryKeyword: 'password generator',
    intro:
      'Create a long, unpredictable password with this free password generator. Choose the length, mix of letters, digits and symbols, and optionally drop look-alike characters, while a strength meter shows entropy in bits and an estimated offline crack time. Each password is built in your browser with the Web Crypto API and exists only on your screen.',
    about: [
      'Every character is drawn with crypto.getRandomValues, the cryptographically secure source browsers use for encryption keys. The generator maps random 32-bit values onto the allowed pool with rejection sampling, discarding out-of-range draws instead of a modulo that would favour the first characters. It guarantees one character from each enabled category, then shuffles the string with Fisher–Yates so the rule cannot be spotted from outside.',
      'Entropy equals password length multiplied by log2 of the pool size. A 20-character password mixing uppercase, lowercase, numbers and symbols draws from 90 characters, or 83 once ambiguous glyphs such as 0, O, o, 1, l, I and | are removed, roughly 128 bits either way. Labels group results into Weak below 45 bits, Fair up to 64, Strong up to 85 and Very strong above. Crack time assumes an attacker with the hash testing ten billion guesses per second on specialised hardware.',
      'Length contributes more than complexity, so prefer 16 characters or more and keep symbols on unless a service forbids them. The password never leaves this device and is not stored, so copy it into your password manager; if it is lost, generate a fresh one. It keeps working offline once Toolbox is installed.',
    ],
    features: [
      'Lengths from 8 to 64 characters with presets at 12, 16, 20, 24 and 32',
      'Independent toggles for uppercase, lowercase, numbers and symbols',
      'Optional removal of ambiguous characters: 0, O, o, 1, l, I and |',
      'Entropy in bits with a Weak, Fair, Strong or Very strong meter',
      'Estimated offline crack time at ten billion guesses per second',
      'One character from every enabled set, shuffled, ready for one-click copy',
    ],
    howTo: [
      'Drag the length slider or tap a preset; 16 characters or more suits important accounts.',
      'Toggle character types; exclude ambiguous characters if you will type the password by hand.',
      'Check the entropy, strength label and estimated crack time against the site’s rules.',
      'Press “Generate new”, then copy the password into your manager.',
    ],
    faq: [
      {
        q: 'Are passwords generated here safe to use?',
        a: 'Yes. Each password is built in your browser with crypto.getRandomValues, the secure generator in modern browsers. Nothing is transmitted, written to a cookie or stored, so nobody else can leak it.',
      },
      {
        q: 'How is password strength calculated?',
        a: 'Strength comes from entropy: length times log2 of the pool size. Twenty characters drawn from 90 has about 130 bits. Under 45 bits is Weak, 45–64 Fair, 65–85 Strong and above Very strong.',
      },
      {
        q: 'What does the crack time estimate assume?',
        a: 'It estimates how long an offline attacker holding your hash needs at ten billion guesses per second, searching half the keyspace on average. Online login attempts are far slower, so the estimate is conservative.',
      },
      {
        q: 'Should I exclude ambiguous characters?',
        a: 'Only if you must type or dictate it manually. Dropping 0, O, o, 1, l, I and | prevents mix-ups between look-alike glyphs, but shrinks the pool and trims roughly two bits of entropy.',
      },
      {
        q: 'Why must one character from each set appear?',
        a: 'Many sign-up forms reject passwords without an uppercase letter, a digit or a symbol. Placing one character from each enabled category before shuffling means the output passes those checks first time.',
      },
      {
        q: 'Does the tool store generated passwords?',
        a: 'No. There is no history panel, and nothing is saved in localStorage, sessionStorage or cookies. When you close or refresh the tab the password is gone, so copy it before navigating away.',
      },
      {
        q: 'Can I generate passwords while offline?',
        a: 'Yes. The generator is plain JavaScript with no external requests, so once Toolbox is installed it keeps producing passwords in airplane mode. Making a master password offline is a sensible habit.',
      },
    ],
    related: ['random-number-generator', 'uuid-generator', 'hash-generator', 'qr-code-generator'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },

  /* ------------------------------------------------------------------ */
  /* Random Number Generator                                             */
  /* ------------------------------------------------------------------ */
  {
    slug: 'random-number-generator',
    name: 'Random Number Generator',
    category: 'generators',
    title: buildToolTitle('Random Number Generator', 'generators'),
    description:
      'Draw fair random numbers from any range with this free random number generator. Pick how many to draw, allow or block repeats, sort, then copy or download.',
    nameHi: 'रैंडम नंबर जनरेटर',
    descriptionHi: 'इस मुफ़्त रैंडम नंबर जनरेटर से किसी भी रेंज में निष्पक्ष रैंडम संख्याएँ निकालें। कितनी संख्याएँ चाहिए चुनें, दोहराव की अनुमति दें या रोकें, क्रमबद्ध करें, फिर कॉपी या डाउनलोड करें।',
    keywords: ['random number generator', 'random number picker', 'number randomizer', 'pick random numbers', 'random integer generator', 'lottery number generator'],
    primaryKeyword: 'random number generator',
    intro:
      'Draw fair, unpredictable integers with this free random number generator. Set a minimum and maximum, choose how many numbers you need from 1 to 100, decide whether repeats are allowed and sort the results ascending or descending. Every value comes from your browser’s cryptographically secure random source, which suits giveaways, raffles, dice rolls and classroom draws.',
    about: [
      'Most quick pickers rely on Math.random, a fast pseudo-random generator that is fine for animations but not designed to be unpredictable. This tool reads 32-bit words from crypto.getRandomValues instead, then fits them to your range with rejection sampling: draws in the final incomplete slice of the 32-bit space are discarded and retried. That removes the slight bias towards lower numbers a plain modulo would introduce.',
      'When repeats are allowed, each number is drawn independently, so duplicates are normal — rolling two sixes with two dice is not a bug. Tick the unique option for a raffle or lottery draw without duplicates. Ranges of a million values or fewer use a partial Fisher–Yates shuffle, which stays unbiased even when you ask for nearly every value; larger ranges redraw collisions. Sorting happens afterwards and never affects fairness.',
      'Bounds can be any whole numbers from −9,007,199,254,740,991 to +9,007,199,254,740,991, with up to 100 numbers per click. Inputs are checked first: decimals, reversed bounds or too many unique values produce a clear message instead of a broken list. Because the arithmetic runs on your device, giveaway winners and exam question numbers stay out of server logs. Copy or download the list as plain text.',
    ],
    features: [
      'Crypto-backed draws with rejection sampling for an even distribution',
      'Inclusive bounds, including negatives and large safe integers',
      'Draw 1 to 100 numbers per click, with or without duplicates',
      'Sort results ascending, descending or keep draw order',
      'Copy the list or download a .txt file, one number per line',
      'Clear messages for reversed bounds, decimals and oversized unique counts',
    ],
    howTo: [
      'Enter the lowest and highest numbers; both ends count.',
      'Set how many to draw, up to 100, and tick “Unique numbers only” if needed.',
      'Pick an order: as generated, ascending or descending.',
      'Press “Generate” for a fresh set.',
      'Copy the results or download them as a text file.',
    ],
    faq: [
      {
        q: 'Is this random number generator truly random?',
        a: 'It reads from crypto.getRandomValues, a cryptographically secure generator seeded by the operating system. That is the same class of randomness used for encryption keys, unlike Math.random.',
      },
      {
        q: 'Can I pick several unique numbers at once?',
        a: 'Yes. Tick “Unique numbers only”, set how many numbers you need and press Generate. If you ask for more unique values than the range contains, the tool explains the problem instead of returning duplicates.',
      },
      {
        q: 'How do I roll dice or flip a coin?',
        a: 'For one die, use 1 to 6 with unique mode off. For a coin, use 1 and 2. Press Generate once per roll, or raise the count to roll several dice together.',
      },
      {
        q: 'Are the numbers fair for giveaways and raffles?',
        a: 'The draws are cryptographically random and free from anything you might accidentally influence, so they suit office raffles and classroom picks. For regulated lotteries or paid gambling, use the official certified draw.',
      },
      {
        q: 'What is the largest range I can use?',
        a: 'Bounds can be any safe integer from −9,007,199,254,740,991 to 9,007,199,254,740,991. Decimals are rejected because the generator works with whole numbers only.',
      },
      {
        q: 'Does sorting change how random the numbers are?',
        a: 'No. Sorting runs after the draw, so it only changes how the list reads. Five unique values from 1 to 50 are just as likely to be ascending as to appear in draw order.',
      },
      {
        q: 'Does it work offline?',
        a: 'Yes, from the first visit onward. The page and its scripts are stored by the service worker, and every draw is computed on your device, so the picker works in airplane mode.',
      },
    ],
    related: ['password-generator', 'uuid-generator', 'percentage-calculator', 'qr-code-generator'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },

  /* ------------------------------------------------------------------ */
  /* Color Palette Generator                                             */
  /* ------------------------------------------------------------------ */
  {
    slug: 'color-palette-generator',
    name: 'Color Palette Generator',
    category: 'generators',
    title: buildToolTitle('Color Palette Generator', 'generators'),
    description:
      'Create a five-colour palette from any hue with this free color palette generator. Try analogous, complementary, triadic and shade schemes, then export CSS.',
    nameHi: 'रंग पैलेट जनरेटर',
    descriptionHi: 'इस मुफ़्त रंग पैलेट जनरेटर से किसी भी ह्यू से पाँच रंगों का पैलेट बनाएँ। अनुरूप, पूरक, त्रिकोणीय और शेड योजनाएँ आज़माएँ, फिर CSS में निर्यात करें।',
    keywords: ['color palette generator', 'colour palette generator', 'color scheme generator', 'color palette maker', 'palette from hex', 'css color palette'],
    primaryKeyword: 'color palette generator',
    intro:
      'Start from a single colour and get five balanced swatches with this free color palette generator. Pick a base with the colour picker or type a HEX code, switch between analogous, complementary, triadic, split-complementary, monochromatic and shade schemes, then copy each swatch or export the palette as CSS variables, a Tailwind config, JSON or a plain hex list.',
    about: [
      'Each harmony applies a rule on the colour wheel using HSL, where hue is a 0°–360° angle. Analogous palettes step 15° to either side of the base for a calm, related feel. Complementary schemes jump 180° to the opposite hue for maximum contrast, while triadic picks hues 120° and 240° away. Split-complementary lands at 150° and 210° for contrast with less tension; monochromatic and shade schemes vary lightness instead.',
      'A single hue rarely fills an interface, so the generator adds tints and shades to reach five swatches. Tints mix the colour towards white by scaling the remaining lightness, and shades pull it towards black, keeping every swatch visibly related to the base. The base colour appears unchanged in every scheme except monochromatic, where near-black or near-white inputs are nudged inwards so all five steps stay visible.',
      'Labels on the swatches switch between white and near-black text using WCAG contrast, so hex codes stay legible on light and dark colours. The export tabs turn the palette into ready-to-use code: :root custom properties, a Tailwind theme extension, JSON with names, HEX, RGB and HSL values, or a plain hex list. Everything runs in the browser tab and keeps working offline after install.',
    ],
    features: [
      'Six schemes: analogous, complementary, triadic, split-complementary, monochromatic, shades',
      'HEX field and colour picker accepting #RGB and #RRGGBB',
      'Five swatches with HEX, RGB and HSL values plus one-click copy',
      'Automatic white or dark label text for contrast',
      'Random base colour button for exploring new directions',
      'Export CSS variables, Tailwind config, JSON or a plain hex list',
    ],
    howTo: [
      'Pick a base colour with the picker, the HEX field or “Random base colour”.',
      'Select a scheme; the five swatches redraw instantly.',
      'Read the HEX, RGB and HSL values and copy any swatch you like.',
      'Choose CSS variables, Tailwind config, JSON or a plain hex list to export.',
      'Copy or download the export for your project.',
    ],
    faq: [
      {
        q: 'What is a color palette generator?',
        a: 'It derives a coordinated set of colours from one starting colour using colour-wheel rules such as complementary or triadic harmony. This one returns five swatches with HEX, RGB and HSL values.',
      },
      {
        q: 'Are the palettes accessible for text?',
        a: 'Swatch labels pick black or white text for readability, but that covers only the label. For body text, aim for WCAG contrast of 4.5:1 at normal sizes and 3:1 at large.',
      },
      {
        q: 'How does the complementary scheme make five colours?',
        a: 'It pairs your base with its opposite hue, then adds a lighter tint and a darker shade of the base plus a lighter tint of the complement. The two hues sit 180° apart.',
      },
      {
        q: 'What is the difference between monochromatic and shades?',
        a: 'Monochromatic keeps your base hue and saturation, stepping lightness around it with the base as midpoint. Shades spreads the same hue over a wider dark-to-pale ladder and slots the base in by lightness.',
      },
      {
        q: 'Do I need to install anything to use the palettes?',
        a: 'No. Every export is plain text: paste CSS variables into a stylesheet, drop the Tailwind object into theme.extend.colors or save the JSON. No account is needed.',
      },
      {
        q: 'What happens if I enter an invalid hex code?',
        a: 'The HEX field accepts three-digit shorthand like #26E and six-digit codes like #2563EB. Invalid characters show a short error, and the swatches stay on the last valid colour until the code is fixed.',
      },
      {
        q: 'Does the palette generator work offline?',
        a: 'After your first visit, the page is cached by the service worker and runs without a network connection. Colours are computed on your device, so brand experiments are never transmitted to a server.',
      },
    ],
    related: ['color-picker', 'hex-to-rgb', 'qr-code-generator', 'password-generator'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
