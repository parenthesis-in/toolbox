import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * Text tools, part C (Phase 2, 4 tools): Diff Checker, Word Frequency Counter, Remove Line Breaks, Morse Code Translator.
 *   - diff-checker
 *   - word-frequency-counter
 *   - remove-line-breaks
 *   - morse-code-translator
 */
export const textP2Tools: ToolEntry[] = [
  {
    slug: 'diff-checker',
    name: 'Diff Checker',
    category: 'text',
    title: buildToolTitle('Diff Checker', 'text'),
    description:
      'Compare two versions of any text with this free online diff checker. See added, removed and unchanged lines, similarity stats and a downloadable .diff file.',
    nameHi: 'टेक्स्ट डिफ़ चेकर',
    descriptionHi: 'इस मुफ़्त डिफ़ चेकर से किसी भी टेक्स्ट के दो संस्करणों की तुलना करें। जोड़ी, हटाई और अपरिवर्तित पंक्तियाँ, समानता आँकड़े और डाउनलोड करने योग्य .diff फ़ाइल देखें।',
    keywords: ['diff checker', 'text diff', 'compare text online', 'line diff', 'file difference checker', 'compare two texts'],
    primaryKeyword: 'diff checker',
    intro:
      'Paste two versions of a document into this free diff checker to see exactly which lines were added, removed or left untouched. The comparison highlights every change in colour, reports a similarity score and exports a standard diff file. It runs entirely in your browser, so drafts and contracts stay on your device.',
    about: [
      'Spotting a single changed clause by rereading two drafts is slow and error-prone. This diff checker aligns the original and changed texts with a longest-common-subsequence algorithm, the same technique behind the Unix diff command, so repeated or moved lines pair with their best counterpart. Every line is tagged as unchanged, removed or added, with old and new line numbers beside each row. The stats strip totals each kind and converts them into a similarity percentage.',
      'A few rules keep results predictable. Windows CRLF and classic Mac CR endings are normalised first, and one trailing newline at the end of either text is ignored, so different editors do not create phantom edits. Blank lines and trailing spaces count as content. Because the algorithm needs memory proportional to the product of both line counts, comparison stops at 1,500 lines per side or four million line pairs, with a clear message instead of a frozen tab.',
      'Copy the result as unified diff text or download it as a .diff file in the familiar ---, +++ and @@ layout. Writers audit revisions, students check essay drafts and developers review configuration edits. Nothing is uploaded: the comparison runs locally and works offline once Toolbox is installed.',
    ],
    features: [
      'Line-by-line comparison with old and new line numbers on every row',
      'Green additions, red removals and neutral unchanged lines',
      'Summary cards for added, removed, unchanged lines and similarity percentage',
      'Copy as unified diff or download a .diff file',
      'Understands CRLF, CR and LF endings and ignores one trailing newline',
      'Size limits guard the tab, with a Compare now button for large edits',
    ],
    howTo: [
      'Paste the original version into the Original text box.',
      'Paste the revision into Changed text; the diff updates after a short pause.',
      'Read the rows: red lines were removed and green lines were added.',
      'Check the summary cards for change counts and similarity.',
      'Use Copy unified diff or Download .diff to save the comparison.',
    ],
    faq: [
      {
        q: 'How does the diff checker decide which lines changed?',
        a: 'It finds the longest common subsequence of lines between both texts. Lines outside that shared sequence are marked as removed from the original or added in the changed version, keeping untouched lines aligned.',
      },
      {
        q: 'What does the similarity percentage mean?',
        a: 'Similarity is the share of diff rows that are unchanged, rounded to one decimal place. Matching texts score 100%, while passages with nothing in common score 0%.',
      },
      {
        q: 'Can I compare files with different line endings?',
        a: 'Yes. Windows CRLF and classic Mac CR endings are converted to Unix line breaks before comparing, and one final newline is ignored, so those formatting differences never appear as edits.',
      },
      {
        q: 'Why do I get a message on very large texts?',
        a: 'A precise line diff needs memory proportional to the product of both line counts. To keep the page responsive, comparisons stop at 1,500 lines per side or four million line pairs.',
      },
      {
        q: 'Is the exported .diff file compatible with patch tools?',
        a: 'Yes. The download uses the standard unified diff layout with --- and +++ headers, one @@ hunk header and a prefix character per line, just like diff -u output accepted by common patch utilities.',
      },
      {
        q: 'Are my texts uploaded when I compare them?',
        a: 'No. Every comparison happens inside your browser tab using local JavaScript. The texts are never transmitted, saved to a server or logged, and the page still runs offline after installing Toolbox.',
      },
      {
        q: 'Does the checker ignore trailing whitespace?',
        a: 'No, spaces and tabs at the ends of lines count as content, so a line that only gained trailing spaces appears as removed and re-added. That strictness catches accidental edits but looks noisy in sloppy documents.',
      },
    ],
    related: ['find-and-replace', 'remove-duplicate-lines', 'word-counter', 'line-counter', 'remove-line-breaks'],
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'word-frequency-counter',
    name: 'Word Frequency Counter',
    category: 'text',
    title: buildToolTitle('Word Frequency Counter', 'text'),
    description:
      'Find out which words dominate your text with this free word frequency counter. It ranks every word, shows density and exports clean CSV or JSON data.',
    nameHi: 'शब्द आवृत्ति काउंटर',
    descriptionHi: 'इस मुफ़्त शब्द आवृत्ति काउंटर से जानें कि आपके टेक्स्ट में कौन से शब्द सबसे ज़्यादा हैं। यह हर शब्द को क्रमबद्ध करता है, घनत्व दिखाता है और CSV या JSON डेटा निर्यात करता है।',
    keywords: ['word frequency counter', 'word frequency', 'keyword density checker', 'count word occurrences', 'most frequent words', 'word usage analyzer'],
    primaryKeyword: 'word frequency counter',
    intro:
      'Paste any passage into this word frequency counter to see how often each word appears and what share of the text it represents. Filter out short words or English stop words, sort by frequency or alphabetically, and export the table as CSV or JSON. Counting happens as you type, right in your browser.',
    about: [
      'The counter scans for words: runs of Unicode letters, digits and combining marks that may contain apostrophes or hyphens. Keeping marks attached leaves Hindi, Arabic and accented scripts intact, and NFC normalisation makes café count the same however its accent was typed. Curly apostrophes are straightened, and with Ignore case on, The and the become one lower-case entry. Density is a count divided by the words that passed your filters, times 100, so the percentages total 100%.',
      'Two filters shape the list. Exclude common stop words drops about 150 English function words such as the, and, of and is, which helps content words stand out. Minimum word length accepts 1 to 6 characters; at the default of 2, single letters like a and I stay out. Results sort by count with alphabetical tie-breaking, or A to Z. The table renders the top 100 rows, while downloads contain the full list.',
      'Search marketers check keyword density, editors spot overused crutches, teachers analyse essays, and researchers skim transcripts for recurring themes. Numbers such as 2026 count like any other token. Nothing you paste is uploaded or logged; the analysis runs in the page and works offline after Toolbox is installed.',
    ],
    features: [
      'Ranks every word by frequency or alphabetically from A to Z',
      'Shows count, density percentage and a proportional share bar',
      'Optional stop-word filter removes common English filler words',
      'Minimum word length adjustable from 1 to 6 characters',
      'Case-insensitive by default, with curly apostrophes normalised',
      'Exports the full list as CSV or JSON, even beyond the top 100 rows',
      'Handles accented and non-Latin scripts and works offline',
    ],
    howTo: [
      'Paste your article, script, transcript or keyword list into the text box.',
      'Tick Ignore case or Exclude common stop words to change what gets counted.',
      'Choose a minimum word length and a sort order.',
      'Review the summary cards and the table of counts, densities and bars.',
      'Download the complete data as CSV or JSON.',
    ],
    faq: [
      {
        q: 'How is word density calculated?',
        a: 'Density is a word’s count divided by the number of words that passed your filters, multiplied by 100. Filtered-out words are excluded from the total, so the percentages add up to 100%.',
      },
      {
        q: 'Which words are treated as stop words?',
        a: 'The list covers roughly 150 common English function words such as the, a, and, of, is, to and with, plus contractions like don’t. It removes grammar words so content words stand out.',
      },
      {
        q: 'How are contractions and hyphenated words counted?',
        a: 'Runs of letters or numbers joined by an apostrophe or hyphen stay together, so don’t, well-known and twenty-one each count as one word. Curly apostrophes are normalised and case is merged unless you untick Ignore case.',
      },
      {
        q: 'Why does the table stop at 100 words?',
        a: 'Long documents can contain thousands of distinct words, so the on-screen table lists the top 100 to stay quick to scan. CSV and JSON downloads always contain every counted word.',
      },
      {
        q: 'Does the counter work with Hindi or other non-English text?',
        a: 'Yes. Words are matched using Unicode letter, number and combining-mark properties, so Devanagari, Arabic, Cyrillic and accented Latin text are counted as whole words. The stop-word list applies only to English.',
      },
      {
        q: 'Are numbers counted as words?',
        a: 'Yes. A standalone number such as 2026 counts as a word, while a decimal like 3.14 splits at the dot into two numeric tokens. Ignore or filter the numeric rows if you only care about vocabulary.',
      },
      {
        q: 'Is the text I paste sent anywhere?',
        a: 'No. The analysis runs entirely in your browser tab, so drafts, interview notes and unreleased copy are never uploaded, stored on a server or shared. The tool keeps working offline once loaded.',
      },
    ],
    related: ['word-counter', 'character-counter', 'case-converter', 'remove-duplicate-lines', 'diff-checker'],
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'remove-line-breaks',
    name: 'Remove Line Breaks',
    category: 'text',
    title: buildToolTitle('Remove Line Breaks', 'text'),
    description:
      'Remove line breaks from copied text in one click. Replace newlines with spaces, nothing or commas, or keep paragraph breaks — free and no sign-up.',
    nameHi: 'लाइन ब्रेक हटाएँ',
    descriptionHi: 'कॉपी किए गए टेक्स्ट से एक क्लिक में लाइन ब्रेक हटाएँ। न्यूलाइन को स्पेस, खाली या कॉमा से बदलें, या पैराग्राफ़ ब्रेक बनाए रखें — मुफ़्त और बिना साइन-अप।',
    keywords: ['remove line breaks', 'line break remover', 'remove newlines from text', 'delete line breaks online', 'join lines into paragraph', 'clean copied text'],
    primaryKeyword: 'remove line breaks',
    intro:
      'Copy text out of a PDF, email or spreadsheet and it often arrives chopped into short lines that rewrap badly. This free remove line breaks tool joins those lines back together in your browser: choose spaces, nothing, comma separators or preserved paragraph breaks, and watch the line and character counts update live.',
    about: [
      'Four modes cover the usual cleanup jobs. Replace with space turns each break into one space so a passage reads as one continuous line. Replace with nothing deletes breaks outright, suiting text hard-wrapped mid-sentence. Replace with comma + space builds an inline list from a column of items. Keep paragraph breaks is gentler: newlines inside a paragraph become spaces while runs of blank lines collapse to one blank line. In the three flat modes, blank and whitespace-only lines are dropped so they never leave double spaces or stray commas.',
      'Windows CRLF pairs, classic Mac CR characters and Unix LF endings are all recognised, even when mixed in one paste. Collapse repeated spaces and Trim lines start enabled: the first turns runs of spaces and tabs into a single space, the second strips indentation picked up from a PDF or spreadsheet cell. Switch either off when spacing matters. Counters report lines and characters before and after, counting emoji once.',
      'People use it after copying PDF paragraphs, fixing OCR text, tidying subtitles or preparing a CSV field that must not wrap. Everything happens on your own device, so internal memos and unpublished work stay private, and the page works offline after installing Toolbox.',
    ],
    features: [
      'Four modes: spaces, nothing, comma plus space, or keep paragraph breaks',
      'Collapse repeated spaces and trim lines with two switches',
      'Live stats for lines, line breaks removed and characters',
      'Handles CRLF, CR and LF line endings, even when mixed',
      'Copy or download the joined text as a plain .txt file',
      'Unicode-aware counts, so emoji and accented letters count once',
    ],
    howTo: [
      'Paste the text with unwanted line breaks into the box.',
      'Pick space, nothing, comma plus space or paragraph breaks.',
      'Toggle Collapse repeated spaces or Trim lines to match your source.',
      'Check the line and character counts and review the result.',
      'Press Copy or Download to reuse the cleaned text.',
    ],
    faq: [
      {
        q: 'What is the difference between the four modes?',
        a: 'Replace with space turns each break into one space, Replace with nothing deletes breaks, Replace with comma + space builds a comma-separated list, and Keep paragraph breaks joins lines within a paragraph.',
      },
      {
        q: 'Does paragraph mode remove my blank lines?',
        a: 'No. Single breaks inside a paragraph become spaces, and a run of one or more blank lines stays as exactly one blank line between paragraphs. Leading and trailing blank lines are dropped for a clean start and finish.',
      },
      {
        q: 'Will line endings from Windows or old Mac files work?',
        a: 'Yes. CRLF pairs from Windows and lone CR characters from classic Mac files are treated as line breaks, just like Unix LF. Mixed endings in the same paste are handled too.',
      },
      {
        q: 'Why do empty lines disappear in the space, nothing and comma modes?',
        a: 'Those modes squash everything onto one line, so blank lines have nothing to contribute. Dropping them prevents double spaces, double commas or other stray separators in the joined output.',
      },
      {
        q: 'What do the Collapse repeated spaces and Trim lines options do?',
        a: 'Trim lines removes leading and trailing spaces and tabs from every line, clearing indentation from PDFs. Collapse repeated spaces turns runs of spaces and tabs into one space, including where lines are joined.',
      },
      {
        q: 'How are lines and characters counted?',
        a: 'Lines are counted by splitting on line breaks, so three short lines joined into one report 3 before and 1 after. Characters are Unicode code points, so an emoji counts once.',
      },
      {
        q: 'Is the pasted text kept private?',
        a: 'Absolutely. Line joining happens inside your page using your device’s own JavaScript; no copy is sent to a server, written to storage or attached to an account. It also works offline after installing Toolbox.',
      },
    ],
    related: ['word-counter', 'find-and-replace', 'remove-duplicate-lines', 'line-counter', 'diff-checker'],
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'morse-code-translator',
    name: 'Morse Code Translator',
    category: 'text',
    title: buildToolTitle('Morse Code Translator', 'text'),
    description:
      'Translate text to Morse code and Morse code back to text with this free Morse code translator. Covers A–Z, 0–9 and punctuation, plus a reference chart.',
    nameHi: 'मोर्स कोड ट्रांसलेटर',
    descriptionHi: 'इस मुफ़्त मोर्स कोड ट्रांसलेटर से टेक्स्ट को मोर्स कोड में और मोर्स कोड को वापस टेक्स्ट में बदलें। इसमें A–Z, 0–9 और विराम चिह्न शामिल हैं, साथ में संदर्भ चार्ट भी।',
    keywords: ['morse code translator', 'morse code converter', 'text to morse code', 'morse code to text', 'morse code decoder', 'morse alphabet'],
    primaryKeyword: 'morse code translator',
    intro:
      'Turn plain words into dots and dashes, or decode a Morse message back into readable letters with this free Morse code translator. It handles A–Z, digits 0–9 and common punctuation, flags any characters it cannot encode and includes a reference chart for quick lookups. Everything runs instantly in your browser.',
    about: [
      'The translator follows International Morse Code, the standard defined by the ITU and used in amateur radio, aviation and maritime signalling. Each character is looked up in a fixed table: letters are separated by a single space, words by a forward slash with a space on each side, and any run of spaces, tabs or line breaks starts a new word. For instance, “Hello, World!” ends with -.-.-- for the exclamation mark. Morse → Text reverses the process, splitting on slashes for words and whitespace for letters, and returns capital letters.',
      'Real messages are rarely spotless, so both directions are forgiving. When encoding, characters outside the table, such as é, emoji or #, are skipped and reported with a count and a list. When decoding, tokens that are not valid Morse patterns, like five dots or a stray letter, are skipped and listed while surrounding valid groups still decode. Words made only of skipped characters are ignored.',
      'Punctuation support runs to eighteen marks, from period and comma to $ and @. Use the translator for scout and amateur radio practice, puzzle hunts, classroom activities or themed invitations, with a compact reference chart underneath. Everything runs locally with no audio, so the page keeps working offline once cached.',
    ],
    features: [
      'Two-way translation between plain text and International Morse code',
      'Covers A–Z, digits 0–9 and 18 punctuation marks including @, $ and ?',
      'Standard layout: one space between letters, a slash between words',
      'Reports skipped unsupported characters and invalid Morse tokens',
      'Expandable reference chart for letters, digits and punctuation',
      'Copy or download the result; no audio or network needed',
    ],
    howTo: [
      'Choose Text → Morse or Morse → Text at the top.',
      'Type or paste your text, or press Load sample.',
      'Read the translated result and check any skipped-character note.',
      'Switch direction to decode a message back into capital letters.',
      'Press Copy or Download to keep the Morse code or decoded text.',
    ],
    faq: [
      {
        q: 'Which characters does the translator support?',
        a: 'It supports the 26 letters A–Z in any case, digits 0–9 and eighteen punctuation marks, including period, comma, question mark, apostrophe, exclamation mark, slash, parentheses, ampersand and @.',
      },
      {
        q: 'How are letters and words separated in Morse code?',
        a: 'Dots and dashes inside a letter have no spaces, letters are separated by one space, and words by a forward slash with spaces either side, like so: .... . .-.. .-.. --- / .-- --- .-. .-.. -..',
      },
      {
        q: 'Why were some characters skipped when encoding?',
        a: 'Accented letters such as é, emoji and symbols outside the International Morse Code table have no pattern. The translator converts everything else, then tells you how many characters it skipped and lists them.',
      },
      {
        q: 'What happens if I paste Morse code containing a typo?',
        a: 'Any token that is not a valid Morse pattern, such as five dots or a stray letter, is skipped and listed in a warning. Valid tokens around it still decode, so you can spot and fix the typo.',
      },
      {
        q: 'Does Morse → Text handle extra spaces or line breaks?',
        a: 'Yes. The decoder splits words on slashes and letters on any run of spaces, tabs or newlines, ignores repeated slashes and trims the ends. Messages pasted from notes apps or wrapped lines decode without cleanup.',
      },
      {
        q: 'Is this the same as American Morse code?',
        a: 'No. The chart follows International Morse Code, the standard for amateur radio, aviation and maritime signalling, and what most puzzles expect. American Morse used different timing and several different letter patterns.',
      },
      {
        q: 'Can I use the translator without an internet connection?',
        a: 'Yes. The whole translation table lives in the page’s JavaScript, so after your first visit it keeps working offline, including inside the installed Toolbox app. Nothing you type is sent across the network.',
      },
    ],
    related: ['word-counter', 'character-counter', 'case-converter', 'text-reverser', 'remove-line-breaks'],
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
