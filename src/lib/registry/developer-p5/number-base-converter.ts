import { buildToolTitle } from '../../seo';
import type { ToolEntry } from '../../types';

export const tool: ToolEntry = {
  slug: 'number-base-converter',
  name: 'Number Base Converter',
  category: 'developer',
  title: buildToolTitle('Number Base Converter', 'developer'),
  description:
    'Convert integers between binary, octal, decimal, hex and any base from 2 to 36 with this free number base converter. Exact BigInt math, offline.',
  nameHi: 'नंबर बेस कनवर्टर',
  descriptionHi:
    'मुफ़्त नंबर बेस कनवर्टर से पूर्णांकों को बाइनरी, ऑक्टल, दशमलव, हेक्स और 2 से 36 तक किसी भी बेस में बदलें। BigInt से सटीक परिणाम, ब्राउज़र में ऑफ़लाइन।',
  keywords: [
    'number base converter',
    'base converter',
    'binary to decimal converter',
    'decimal to binary converter',
    'hex converter',
    'base 36 converter',
    'radix converter',
  ],
  primaryKeyword: 'number base converter',
  intro:
    'Convert whole numbers between binary, octal, decimal, hexadecimal and any base from 2 to 36 with this free number base converter. BigInt arithmetic keeps every digit exact, prefixes and grouping separators are handled automatically, and everything runs inside your browser.',
  about: [
    'The converter reads your input one digit at a time and multiplies a running BigInt by the source base, sidestepping the 53-bit ceiling where ordinary JavaScript numbers start rounding. Input may start with a plus or minus sign, and commas, underscores or spaces can group digits; separators are removed before parsing, while errors still quote positions from your original text. A leading 0x, 0b or 0o marker overrides the selected source base when prefix detection is on, and the base actually used is always shown.',
    'Results cover six everyday bases — binary, octal, decimal, hexadecimal, base 32 and base 36 — alongside whichever target base you pick. Display grouping follows each base’s habits: binary in nibbles of four, octal in threes, decimal with thousands commas and hexadecimal in fours. Copy never includes those separators; it gives plain uppercase digits with any minus sign kept, ready for code, a shell command or a database query. Bit length, byte width and digit counts describe the magnitude, with the sign reported separately.',
    'Typical uses include checking bit masks in hex, reading IPv6 words or MAC identifiers, translating octal Unix permission modes, inspecting Base32 and Base36 identifiers from URLs, and confirming test vectors above the safe integer range. Validation is specific: an unsupported base, decimal point, empty field or character outside the alphabet each produces a message naming the character and its 1-based position. Input is capped at 4,096 characters, and nothing you enter is uploaded or stored.',
  ],
  features: [
    'Convert integers between binary, octal, decimal, hexadecimal, base 32, base 36 and any base from 2 to 36',
    'Exact BigInt arithmetic handles values far beyond Number.MAX_SAFE_INTEGER',
    'Accepts optional signs, leading zeros, and spaces, underscores or commas as grouping separators',
    'Detects 0x, 0b and 0o prefixes and reports which base was actually used',
    'Copies ungrouped, code-ready values from any result row, including the collapsible 2–36 list',
    'Shows bit length, byte width and digit counts, and pinpoints invalid characters by position',
  ],
  howTo: [
    'Type or paste a whole number, or start from the sample 1,048,576.',
    'Pick a From base using the Binary, Octal, Decimal or Hex shortcut, or the 2–36 dropdown.',
    'Leave prefix detection ticked to let 0x, 0b and 0o override the chosen source base.',
    'Choose a To base — binary by default — and review the result, statistics and common-base table.',
    'Press Copy on a row, or expand “All bases 2–36” for the complete breakdown.',
  ],
  faq: [
    {
      q: 'What is a number base converter used for?',
      a: 'It rewrites the same whole number in another radix, helpful when a config uses hexadecimal, a Unix mask uses octal or a protocol field is binary. Paste one value and see bases 2 through 36 together.',
    },
    {
      q: 'How large a number can I convert?',
      a: 'Any integer within the 4,096-character input limit. Parsing and printing use BigInt, so values above 9,007,199,254,740,991 stay exact, including binary strings thousands of bits long.',
    },
    {
      q: 'Does a 0x, 0b or 0o prefix change the base?',
      a: 'Yes. While prefix detection is ticked, a leading 0x is read as hexadecimal, 0b as binary and 0o as octal, even if another From base is selected. Untick the box to treat those letters as digits.',
    },
    {
      q: 'Are commas, spaces and underscores ignored?',
      a: 'They are stripped before parsing, so 1,048,576, 1_048_576 and 1 048 576 all mean the same value. Decimal points differ: they are rejected because only whole integers are supported.',
    },
    {
      q: 'Is the copied output grouped like the table?',
      a: 'No. Formatting such as 1111 1111 or 1,048,576 is only for on-screen readability. Copy produces plain ungrouped digits, uppercase above base ten, with a leading minus sign kept for negatives.',
    },
    {
      q: 'What happens if I type an invalid digit?',
      a: 'The tool names the character and its 1-based position in your original text, then lists the digits allowed for the active base. For example, typing G in decimal is flagged at that exact spot.',
    },
    {
      q: 'Is my input sent anywhere when converting?',
      a: 'No. Parsing, BigInt arithmetic and formatting all run as JavaScript in this browser tab. The page keeps working offline once loaded, and the numbers you type are never transmitted or saved.',
    },
  ],
  related: ['hex-to-rgb', 'data-storage-converter', 'unix-timestamp-converter', 'hash-generator', 'base64-encoder-decoder'],
  phase: 5,
  offlineCapable: true,
  lastUpdated: '2026-12-29',
};
