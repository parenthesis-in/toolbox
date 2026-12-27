import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * Text tools, part B (Phase 1, 4 tools):
 * Find and Replace, Slug Generator, Line Counter, Lorem Ipsum Generator.
 */
export const textExtraTools: ToolEntry[] = [
  {
    slug: 'find-and-replace',
    name: 'Find and Replace',
    category: 'text',
    title: buildToolTitle('Find and Replace', 'text'),
    description:
      'Free online find and replace tool: swap words, phrases or regex patterns across your text in seconds, with case, whole-word and capture options.',
    nameHi: 'फाइंड एंड रिप्लेस',
    descriptionHi: 'मुफ़्त ऑनलाइन फाइंड एंड रिप्लेस टूल: सेकंडों में शब्द, वाक्यांश या रेगेक्स पैटर्न बदलें, केस, पूरे शब्द और कैप्चर समूह के विकल्पों के साथ।',
    keywords: [
      'find and replace',
      'search and replace',
      'replace text online',
      'regex replace',
      'bulk find and replace',
      'text replacement tool',
    ],
    primaryKeyword: 'find and replace',
    intro:
      'Use this free find and replace tool to swap words, phrases or patterns across any block of text. Turn on case sensitivity, whole-word matching or regular expressions to handle everything from a simple rename to a structured cleanup. The replacement runs live in your browser and the result can be copied or downloaded in one click.',
    about: [
      'Search-and-replace is the quickest way to fix a repeated mistake, rename a product across dozens of lines, or update a term throughout a draft. This find and replace tool rewrites every occurrence in one pass and reports the exact number of matches, so you can confirm that ten instances became ten replacements before pasting the text back into your document, CMS or code editor.',
      'Three switches change how the search behaves. Case sensitive treats “Cat” and “cat” as different terms. Whole word only accepts matches that are not touching another letter or number, so searching for “cat” leaves “catalog” untouched, even with accented words like “café”. Regex mode hands the pattern to JavaScript’s regular expression engine, unlocking character classes, anchors, optional groups and capture references like $1 and $2 in the replacement. In literal modes, punctuation is matched exactly and $ or & in the replacement are inserted as-is.',
      'If a pattern cannot be compiled, the tool explains the problem instead of throwing away your text, and an empty search box leaves the input unchanged. Typical uses include switching date formats, reordering “Last, First” names with a capture group, or removing banned words. Every keystroke is processed locally, so confidential copy and drafts never leave the tab.',
    ],
    features: [
      'Replaces every match in one pass and counts matches live',
      'Literal mode escapes regex characters so punctuation matches exactly',
      'Unicode-aware whole-word matching that works with accented letters',
      'Regex mode supports capture references like $1 and $2',
      'Clear error message when a regular expression is invalid',
      'Copy or download the edited text with no uploads',
    ],
    howTo: [
      'Paste your text or press Load sample to try an example.',
      'Enter the word, phrase or pattern in Find and the new text in Replace with.',
      'Switch on Case sensitive, Whole word or Regex mode as needed.',
      'Check the match count and any error, then review the result.',
      'Press Copy or Download to save the finished text.',
    ],
    faq: [
      {
        q: 'What is the difference between literal mode and regex mode?',
        a: 'Literal mode looks for the exact characters you type, so a dot matches a dot. Regex mode treats the search box as a JavaScript regular expression with wildcards and capture groups.',
      },
      {
        q: 'How do I use capture groups like $1 in the replacement?',
        a: 'Turn on Regex mode and wrap the parts you want to keep in parentheses, for example (\\w+)@(\\w+)\\.com. Then $1 and $2 in the replacement insert the first and second captured groups.',
      },
      {
        q: 'Does whole word matching work with non-English letters?',
        a: 'Yes. Literal whole-word matching uses Unicode letter and number properties, not ASCII-only boundaries, so “café” will not match inside “cafés” and Hindi words behave the same way.',
      },
      {
        q: 'Is the search case sensitive by default?',
        a: 'No. Matching ignores case until you tick the Case sensitive box. In regex mode the same switch controls the i flag, so “Error” and “error” count as one term by default.',
      },
      {
        q: 'What happens if my regular expression is invalid?',
        a: 'The tool skips the replacement, keeps your original text intact and shows the engine’s explanation of the syntax problem, such as an unclosed group, so you can fix the pattern.',
      },
      {
        q: 'Can I replace text with nothing to delete matches?',
        a: 'Yes. Leave the Replace with box empty and every match is removed. Use it for stripping tags, dropping a prefix or deleting extra spaces matched by a pattern like \\s{2,}.',
      },
      {
        q: 'Is my text uploaded to a server?',
        a: 'No. Search, replacement and error checking run in the page’s own JavaScript. Your text never leaves the browser tab, which suits confidential drafts, internal documents and client material.',
      },
    ],
    related: ['slug-generator', 'line-counter', 'regex-tester', 'case-converter', 'word-counter'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'slug-generator',
    name: 'Slug Generator',
    category: 'text',
    title: buildToolTitle('Slug Generator', 'text'),
    description:
      'Turn any title or headline into a clean, URL-friendly slug with this free slug generator. Choose hyphen or underscore, trim stop words and strip accents.',
    nameHi: 'स्लग जनरेटर',
    descriptionHi: 'इस मुफ़्त स्लग जनरेटर से किसी भी शीर्षक को साफ़, URL-अनुकूल स्लग में बदलें। हाइफ़न या अंडरस्कोर चुनें, स्टॉप शब्द हटाएँ और एक्सेंट हटाएँ।',
    keywords: [
      'slug generator',
      'url slug generator',
      'slugify online',
      'text to slug',
      'url friendly text',
      'permalink generator',
    ],
    primaryKeyword: 'slug generator',
    intro:
      'This free slug generator converts a headline, product name or file title into a clean, URL-friendly slug as you type. Pick hyphens or underscores, optionally drop filler words, cap the length and transliterate accents such as é to e. Copy the finished slug straight into your CMS, route or permalink field.',
    about: [
      'A slug is the readable part of a web address that identifies a page, such as the “slug-generator” portion of this URL. Good slugs stay short, lowercase and limited to letters, numbers and a single repeated separator, which keeps links easy to share and avoids percent-encoding. This slug generator lowercases the input, removes apostrophes, swaps every run of spaces or punctuation for your separator and collapses stray duplicates.',
      'Accent handling is where many simple tools fall short. By default the generator normalizes text with Unicode NFD decomposition, strips combining diacritical marks and maps letters that do not decompose, so “Café Crème Brûlée” becomes cafe-creme-brulee and “Straße” becomes strasse. Switch transliteration off to keep native-script characters as written. Stop-word removal drops English glue words such as a, an, the, and, of, to, in and with, turning “The Best Guide to the City” into best-guide-city.',
      'Length limits protect layouts, messaging apps and database columns that truncate long URLs. When you set a maximum length, the slug generator trims at a word boundary so it never ends halfway through a word; only a single word longer than the whole limit is cut to fit. Empty input, emoji-only titles and strings made entirely of stop words return an empty slug. The transformation runs on your device and keeps working offline.',
    ],
    features: [
      'Generate a live URL slug from any title or heading',
      'Hyphen or underscore separators with automatic deduplication',
      'Optional stop-word removal for shorter, keyword-focused slugs',
      'Accent stripping plus special mappings such as ß to ss',
      'Maximum length option that trims at a word boundary',
      'Copy or download the slug; it all runs on your device',
    ],
    howTo: [
      'Type or paste your title into the box; the slug appears immediately.',
      'Choose a hyphen or underscore as the separator between words.',
      'Optionally enable stop-word removal, accent transliteration or a maximum length.',
      'Review the generated slug and its character count below the output.',
      'Press Copy slug to place it on your clipboard.',
    ],
    faq: [
      {
        q: 'What is a URL slug?',
        a: 'A slug is the readable section of a web address that identifies a page, like “slug-generator” in this site’s URL. Good slugs use lowercase letters, numbers and hyphens, and stay short.',
      },
      {
        q: 'How are accented characters handled?',
        a: 'With transliteration on, accented letters are decomposed and stripped to their base form, so é becomes e and ç becomes c. Letters that do not decompose are mapped explicitly, like ß to ss.',
      },
      {
        q: 'What does strip stop words do?',
        a: 'It removes common English filler words such as a, an, the, and, of, for, to, in, on and with. “The Best Guide to the City” becomes best-guide-city. Titles with only filler words return an empty slug.',
      },
      {
        q: 'How is the maximum length applied?',
        a: 'When the slug exceeds your limit, whole words are added until the next would overflow, so the result ends on a complete word. Only a single word longer than the limit is cut.',
      },
      {
        q: 'Should I use hyphens or underscores?',
        a: 'Hyphens are the usual choice for pages, posts and news URLs, and Google treats them as word separators. Underscores remain common in file names and analytics labels, so both are supported.',
      },
      {
        q: 'Why did my slug come out empty?',
        a: 'An empty result means nothing URL-safe survived. That happens with emoji-only or punctuation-only input, or when every word is removed by the stop-word option. Add a regular word or turn that option off.',
      },
      {
        q: 'Can I keep non-English characters in the slug?',
        a: 'Yes. Untick transliteration and the generator keeps Unicode letters and digits, so “Café Crème” stays café-crème and Hindi text remains intact. Most browsers and CMS platforms accept such internationalized slugs.',
      },
    ],
    related: ['find-and-replace', 'url-encoder-decoder', 'word-counter', 'character-counter'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'line-counter',
    name: 'Line Counter',
    category: 'text',
    title: buildToolTitle('Line Counter', 'text'),
    description:
      'Free line counter for text and lists. Count total, non-empty, empty and unique lines, find the longest line, and copy a numbered version instantly.',
    nameHi: 'लाइन काउंटर',
    descriptionHi: 'टेक्स्ट और सूचियों के लिए मुफ़्त लाइन काउंटर। कुल, खाली और अनोखी पंक्तियाँ गिनें, सबसे लंबी पंक्ति खोजें और नंबर वाला संस्करण तुरंत कॉपी करें।',
    keywords: [
      'line counter',
      'count lines',
      'number of lines',
      'count lines online',
      'numbered lines',
      'text line counter',
    ],
    primaryKeyword: 'line counter',
    intro:
      'Paste any list, log file or draft into this line counter to see how many lines it contains and how they break down. The tool reports non-empty, empty, unique and duplicate lines, the longest line and the average line length while you type. You can also switch on line numbering and copy or download the result.',
    about: [
      'Line counts look trivial until a file refuses to import because one row is blank, or a ticket arrives with a list pasted three times. This line counter reads the text one line at a time and reports the numbers that expose those problems: total, non-empty, empty, unique and duplicate lines. Whitespace-only rows count as empty, and uniqueness ignores surrounding spaces while staying case-sensitive, so “Apple” and “apple” stay apart.',
      'Line endings are normalised before anything is measured. Windows CRLF pairs, classic Mac carriage returns and Unix newlines all split lines the same way, and a trailing line break produces one final empty line, matching how editors usually behave. The longest line is measured after trimming and reported with a one-based line number. Average length covers non-empty trimmed lines, and the character total counts every code point including line breaks, so emoji are not double-counted.',
      'Switch on line numbering when you need to reference a specific row in a code review, a subtitle pass, a legal redline or a dataset import. You can skip blank lines so items renumber consecutively, or keep them as numbered empty rows, then copy or download the numbered output as plain text. The counting and numbering run entirely inside the browser tab and keep working without a connection.',
    ],
    features: [
      'Live counts for total, non-empty, empty, unique and duplicate lines',
      'Longest line length with its line number and preview text',
      'Average line length, total characters and total word count',
      'Handles LF, CRLF and CR line endings, including trailing newlines',
      'Optional numbered-lines output with a skip-empty-lines mode',
      'Copy or download numbered lines; all analysis happens on your device',
    ],
    howTo: [
      'Paste or type your text into the box, or load the sample.',
      'Read the cards for total, non-empty, empty and unique lines.',
      'Check the longest line, average line length and character totals underneath.',
      'Tick Number lines to generate a numbered copy, with optional skipping of empty lines.',
      'Copy or download the numbered output as a plain text file.',
    ],
    faq: [
      {
        q: 'How is a trailing newline counted?',
        a: 'A line break at the very end of the text starts a new, empty line, so “one” plus a newline counts as two lines: one non-empty and one empty.',
      },
      {
        q: 'Do blank or whitespace-only lines count as empty?',
        a: 'Yes. A line containing only spaces, tabs or other invisible characters is treated as empty and excluded from the non-empty count, the longest-line search and the average length calculation.',
      },
      {
        q: 'How are unique lines counted?',
        a: 'Each non-empty line is trimmed of surrounding spaces and compared exactly, including letter case. “apple” and “apple ” count as one line, while “Apple” and “apple” count as two.',
      },
      {
        q: 'Is average line length based on all lines?',
        a: 'No. The average covers non-empty trimmed lines only, so a block of blank rows does not drag the figure toward zero. The longest line is also measured after trimming, at its original position.',
      },
      {
        q: 'Does the character count include line breaks?',
        a: 'Yes. Total characters counts every code point in the text, including carriage returns and newlines, so it can differ from the sum of individual line lengths. Emoji are counted once.',
      },
      {
        q: 'What does the numbered lines option do?',
        a: 'It prefixes every line with a consecutive number and a colon, such as “1: first item”. With Skip empty lines enabled, blank rows are omitted and the numbering closes the gaps.',
      },
      {
        q: 'Can I use it on large log files?',
        a: 'Files of a few thousand lines are processed instantly. Very large files may feel slower because every keystroke recalculates the totals, so paste just the section you need or pause typing.',
      },
    ],
    related: ['remove-duplicate-lines', 'find-and-replace', 'word-counter', 'text-sorter'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'lorem-ipsum-generator',
    name: 'Lorem Ipsum Generator',
    category: 'text',
    title: buildToolTitle('Lorem Ipsum Generator', 'text'),
    description:
      'Free lorem ipsum generator for classic placeholder text by paragraph, sentence or exact word count. Pick the opening line, then copy or download the filler.',
    nameHi: 'Lorem Ipsum जनरेटर',
    descriptionHi: 'पैराग्राफ़, वाक्य या सटीक शब्द संख्या के अनुसार क्लासिक प्लेसहोल्डर टेक्स्ट बनाने वाला मुफ़्त Lorem Ipsum जनरेटर। शुरुआती पंक्ति चुनें और टेक्स्ट कॉपी या डाउनलोड करें।',
    keywords: [
      'lorem ipsum generator',
      'lorem ipsum',
      'placeholder text generator',
      'filler text',
      'dummy text generator',
      'lorem ipsum text',
    ],
    primaryKeyword: 'lorem ipsum generator',
    intro:
      'This free lorem ipsum generator creates classic placeholder text for mockups, wireframes, templates and test records. Choose paragraphs, sentences or an exact word count, decide whether to open with the familiar “Lorem ipsum dolor sit amet” line, and regenerate until the length feels right. Copy or download the result straight from the page.',
    about: [
      'Placeholder copy exists so design conversations can focus on layout, hierarchy and rhythm instead of the words themselves. This lorem ipsum generator draws from the Latin-derived passage that printers have used for dummy pages since the 1500s, keeping the word length and cadence that make a mockup look real. Paragraph mode builds blocks of three to six sentences separated by blank lines, sentence mode returns exactly the number requested, and word mode counts literally.',
      'The opening paragraph or sentence can begin with the full classic line, “Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.” When you generate by words and ask for fewer than nineteen, the opener is trimmed cleanly without a dangling comma; ask for nineteen or more and it appears in full. With the checkbox off, output never starts with those famous words, because “lorem” and “ipsum” are left out of the random pool.',
      'Requests are clamped to sensible limits: 1 to 20 paragraphs, 1 to 50 sentences and 1 to 200 words, so a mistyped number cannot freeze the tab. Randomness comes from a small injectable function, which keeps the generator testable and makes every press of Regenerate produce a fresh variation. The word pool is built in, so the generator remains available offline.',
    ],
    features: [
      'Generate placeholder text by paragraph, sentence or word count',
      'Optional classic opener, cleanly trimmed for short word counts',
      'Regenerate for fresh variations without changing settings',
      'Paragraph mode builds blocks of three to six sentences',
      'Copy or download the output as a plain text file',
      'Works offline with a built-in Latin word bank',
    ],
    howTo: [
      'Pick Paragraphs, Sentences or Words in the unit selector.',
      'Move the count slider to the amount of text you need.',
      'Tick the checkbox to begin with “Lorem ipsum dolor sit amet…”.',
      'Press Regenerate to reshuffle, or change a setting to refresh.',
      'Use Copy or Download to move the text into your mockup.',
    ],
    faq: [
      {
        q: 'What is lorem ipsum text?',
        a: 'Lorem ipsum is scrambled Latin derived from Cicero’s De Finibus Bonorum et Malorum. Typesetters have used it since the 1500s because its letter distribution resembles ordinary prose without distracting readers.',
      },
      {
        q: 'How many words are in the classic opening line?',
        a: 'The full classic sentence, from “Lorem ipsum dolor sit amet” through “ut labore et dolore magna aliqua”, has nineteen words. Requesting fewer words with the opener on gives just its opening words.',
      },
      {
        q: 'Why does the text change when I press Regenerate?',
        a: 'Paragraph and sentence modes pick randomly from fourteen classic lorem sentences, while word mode draws from dozens of Latin words. Each regeneration rolls again, so the wording changes while the structure holds.',
      },
      {
        q: 'Can I generate one sentence or an exact word count?',
        a: 'Yes. Set the unit selector to Sentences or Words to get exactly the count you ask for. Paragraph mode is the only option that chooses a variable number of sentences internally.',
      },
      {
        q: 'What are the minimum and maximum counts?',
        a: 'You can request 1 to 20 paragraphs, 1 to 50 sentences or 1 to 200 words. Out-of-range values are clamped to the nearest limit, and the slider offers only valid choices.',
      },
      {
        q: 'Is the generated text safe to use in client work?',
        a: 'Yes. Lorem ipsum is public-domain-style filler with no copyright restrictions and no hidden tracking or links. It suits drafts and mockups, not final published content, since it carries no meaning.',
      },
      {
        q: 'Does the generator send my settings anywhere?',
        a: 'No. Unit, count and opening-line choices stay in the browser tab, and every word comes from a built-in local pool. No server requests, accounts or cookies are involved.',
      },
    ],
    related: ['word-counter', 'character-counter', 'slug-generator', 'random-number-generator'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
