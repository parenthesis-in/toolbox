import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * Text tools (Phase 1 — 10 tools).
 * Authoring rules are enforced by scripts/validate.ts:
 *   title <= 60 chars (use buildToolTitle) · description 140–160 chars with primaryKeyword
 *   faq 5–8 · howTo 3–6 · features 4–8 · related 3–6 valid slugs
 *   prose (intro + about) >= 180 words · total page copy >= 420 words · offlineCapable: true
 */
export const textTools: ToolEntry[] = [
  {
    slug: 'word-counter',
    name: 'Word Counter',
    category: 'text',
    title: buildToolTitle('Word Counter', 'text'),
    description:
      'Free online word counter that counts words, characters, sentences, paragraphs and reading time instantly in your browser — no uploads, no sign-up.',
    nameHi: 'वर्ड काउंटर',
    descriptionHi: 'मुफ़्त ऑनलाइन वर्ड काउंटर जो शब्द, अक्षर, वाक्य, पैराग्राफ़ और पढ़ने का समय तुरंत आपके ब्राउज़र में गिनता है — कोई अपलोड या साइन-अप नहीं।',
    keywords: ['word counter', 'word count', 'character count', 'count words online', 'reading time calculator', 'text analysis'],
    primaryKeyword: 'word counter',
    intro:
      'Paste or type your text and this free word counter shows exactly how many words, characters, sentences and paragraphs it contains. Everything is calculated live in your browser, so drafts, essays and client copy never leave your device. Use it to hit an assignment limit, trim a social post or estimate how long a speech will take to deliver.',
    about: [
      'Word count matters in more places than people expect. Universities cap essays at a precise number of words, journalism style guides set ranges for headlines and standfirsts, ad platforms reject copy that runs one character too long, and a 500-word script reads very differently from a 900-word one. This tool gives you every count that usually matters in one view: total words, characters with and without spaces, sentences, paragraphs, lines and unique words. The statistics update on every keystroke, so you can trim a sentence and watch the numbers move instead of pasting into a document to check.',
      'Behind the scenes the counter splits your text on whitespace and treats runs of letters and numbers as words, keeping contractions such as “don’t” and hyphenated terms such as “long-term” together. That matches how Microsoft Word and Google Docs count in almost all everyday cases, with one deliberate difference: standalone punctuation is never counted as a word. Reading and speaking times are estimates based on silent reading at 200 words per minute and presenting at 130 words per minute; your own pace will vary, but they are a reliable way to compare drafts.',
      'Keyword frequency is handy for checking whether a page repeats a term too often or too rarely — it lists the five most common words of three or more letters, skipping filler words like “the” and “and”. Nothing is sent to a server, no account is needed, and the tool keeps working offline once Toolbox is installed.',
    ],
    features: [
      'Live counts for words, characters, characters without spaces, sentences, paragraphs and lines',
      'Reading time and speaking time estimates that update as you type',
      'Unique word count, longest word and a top-five keyword frequency list',
      'Understands contractions, hyphenated words and non-Latin scripts such as Hindi',
      'Your text is never uploaded, stored or logged — it stays in the browser tab',
      'Works offline after install, so you can edit on a plane or in a classroom',
    ],
    howTo: [
      'Type or paste your text into the editor. The statistics panel updates immediately.',
      'Check the headline numbers for words, characters, sentences and estimated reading time.',
      'Scroll the secondary stats for characters without spaces, paragraphs, lines, unique words and keyword frequency.',
      'Edit your draft in place until it meets your limit, then copy the text back to your document.',
    ],
    faq: [
      {
        q: 'How does the word counter count words?',
        a: 'It treats every run of letters or numbers as one word, keeping contractions like “don’t” and hyphenated terms like “long-term” together. Punctuation marks on their own are not counted, so “hello, world” is two words.',
      },
      {
        q: 'Is my text uploaded anywhere?',
        a: 'No. The counter runs entirely as JavaScript in your browser tab. Your text is never sent to a server, saved in localStorage or seen by anyone else, and it disappears when you close or refresh the page.',
      },
      {
        q: 'Does it match Microsoft Word or Google Docs counts?',
        a: 'For everyday prose the numbers are virtually identical. Minor differences can appear with symbols, numbers written with separators or text that is mostly punctuation, because the tool counts only letter and number sequences.',
      },
      {
        q: 'How is reading time calculated?',
        a: 'Reading time assumes a silent pace of 200 words per minute; speaking time assumes 130 words per minute, which is common for presentations and video scripts. Both are estimates and round to the nearest second.',
      },
      {
        q: 'Can I count words in Hindi or other languages?',
        a: 'Yes. The counter understands Unicode letters, so Devanagari, Arabic, Cyrillic, Chinese characters and other scripts are counted correctly alongside English.',
      },
      {
        q: 'Does it work offline?',
        a: 'Yes, once Toolbox has been installed or visited once online, this page is cached by the service worker and keeps working with no network connection.',
      },
    ],
    related: ['character-counter', 'line-counter', 'case-converter', 'remove-duplicate-lines', 'lorem-ipsum-generator', 'word-frequency-counter'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'character-counter',
    name: 'Character Counter',
    category: 'text',
    title: buildToolTitle('Character Counter', 'text'),
    description:
      'Count characters with and without spaces, plus letters, digits, words and sentences, using a free character counter that also checks text limits.',
    nameHi: 'कैरेक्टर काउंटर',
    descriptionHi: 'स्पेस सहित और बिना स्पेस के अक्षर गिनें, साथ ही अक्षर, अंक, शब्द और वाक्य देखें। यह मुफ़्त कैरेक्टर काउंटर टेक्स्ट की सीमा भी जाँचता है।',
    keywords: [
      'character counter',
      'count characters',
      'character count online',
      'character limit checker',
      'count letters and words',
      'unicode character counter',
    ],
    primaryKeyword: 'character counter',
    intro:
      'This free character counter breaks any passage into the numbers that matter: characters with and without spaces, letters, digits, punctuation, words, sentences and lines. Paste a social post, a meta description or an essay paragraph and every figure updates as you type. Add an optional character limit to see how much room is left.',
    about: [
      'Most character counts you meet online measure JavaScript string length, which stores every emoji as two UTF-16 units and quietly inflates the total. This character counter walks through the text one Unicode code point at a time instead, so a single emoji such as 🎉 adds 1 to the count rather than 2. Letters include combining marks, which keeps accented Latin letters and Devanagari, Arabic or Thai script readable, while digits, spaces, punctuation and symbols are tallied in their own columns. Whitespace such as tabs and line breaks is grouped under spaces, and emoji are reported as symbols.',
      'Platform limits are the reason most people reach for a character count in the first place. A classic post caps at 280 characters, a meta description is usually trimmed to roughly 160 characters and many SMS gateways split messages at 160 characters. Type your target into the limit box and the panel turns green while you have room left and red once you pass it, showing exactly how many characters to cut. Because the cap is checked against the same code-point total shown in the headline card, the gauge and the main figure always agree.',
      'Sentence counting looks for full stops, question marks, exclamation marks and ellipses followed by a space or the end of the text, so a decimal like 3.14 is not mistaken for a sentence break. Words follow the same rule as our word counter: runs of letters or numbers, with apostrophes and hyphens keeping contractions and compound words together. The whole analysis runs locally in your browser tab, so confidential drafts, legal clauses and unpublished articles can be checked without sending a single byte to a server. Once Toolbox is installed, the page even opens without an internet connection.',
    ],
    features: [
      'Counts characters with and without spaces using Unicode code points, so emoji count as one',
      'Separate tallies for letters, digits, spaces, punctuation and symbols',
      'Live word, sentence and line counts alongside the character total',
      'Optional character limit with a remaining count, over-limit warning and progress bar',
      'Handles non-Latin scripts, combining marks and contractions correctly',
      'Works offline and analyses text locally, with no upload or account',
    ],
    howTo: [
      'Paste or type your text into the box at the top.',
      'Read the headline cards for characters, words, sentences and lines.',
      'Check the breakdown row for characters without spaces, letters, digits, spaces and symbols.',
      'Enter an optional character limit, such as 280 or 160, to track remaining room.',
      'Edit the text until the limit panel shows the count you need.',
    ],
    faq: [
      {
        q: 'Are emoji counted as one character?',
        a: 'Yes. The counter steps through Unicode code points, so a single emoji such as 🎉 counts as one character instead of the two UTF-16 units that JavaScript reports. Multi-part emoji built with joiner characters span several code points and each of those is counted.',
      },
      {
        q: 'Why do other character counters show a different number?',
        a: 'Some tools use the raw string length, which counts one emoji as two characters, while others count grapheme clusters or ignore line breaks. The difference usually comes from emoji, accented letters written as two code points, or how trailing newlines are treated.',
      },
      {
        q: 'Does the counter include spaces?',
        a: 'The headline character total includes spaces, tabs and line breaks. Characters without spaces is listed separately in the breakdown row, and spaces have their own figure so you can see how much of the total is whitespace.',
      },
      {
        q: 'How are words and sentences counted?',
        a: 'Words are runs of letters or numbers, with apostrophes and hyphens keeping contractions and terms like well-known intact. Sentences end at a full stop, question mark, exclamation mark or ellipsis followed by a space or the end of the text, so decimals stay whole.',
      },
      {
        q: 'Is the character limit a hard cap?',
        a: 'No, the limit is a guide. It never truncates or edits your text; it simply shows how many characters remain or how many you are over, so you can decide what to trim before pasting the result into another app.',
      },
      {
        q: 'Can I use it for Hindi, Arabic or Chinese text?',
        a: 'Absolutely. Letters are matched with Unicode property escapes, so Devanagari, Arabic, Chinese, Cyrillic and other scripts count accurately. Combining vowel signs in scripts such as Hindi count as individual code points toward the character total.',
      },
      {
        q: 'Is my text stored or sent anywhere?',
        a: 'No. The counting code runs inside the page, your text is never transmitted, and nothing is saved between visits. Close or refresh the tab and the passage is gone. Installed copies of Toolbox keep working offline.',
      },
    ],
    related: ['word-counter', 'case-converter', 'text-sorter', 'remove-duplicate-lines'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'case-converter',
    name: 'Case Converter',
    category: 'text',
    title: buildToolTitle('Case Converter', 'text'),
    description:
      'Switch text between UPPERCASE, lowercase, Title Case, Sentence case, camelCase, PascalCase, snake_case and kebab-case with this free online case converter.',
    nameHi: 'टेक्स्ट केस कन्वर्टर',
    descriptionHi: 'इस मुफ़्त केस कन्वर्टर से टेक्स्ट को UPPERCASE, lowercase, Title Case, Sentence case, camelCase, PascalCase, snake_case और kebab-case में बदलें।',
    keywords: [
      'case converter',
      'convert case online',
      'uppercase to lowercase',
      'title case converter',
      'camelcase converter',
      'snake case converter',
    ],
    primaryKeyword: 'case converter',
    intro:
      'Switch any passage between eight letter cases with this free case converter. Turn shouted headings into Sentence case, format article titles in Title Case, or rename variables with camelCase, PascalCase, snake_case and kebab-case. Line breaks stay exactly where you put them, and the result is ready to copy or download.',
    about: [
      'The case converter works one line at a time, which is what keeps paragraphs, lists and code blocks readable after a conversion. UPPERCASE and lowercase simply map every cased letter, so punctuation and spacing survive untouched. Title Case is smarter: each word is lowercased and then capitalized, except short articles, conjunctions and prepositions of up to three letters, which stay lowercase unless they open a line, close a line or follow a colon, dash or full stop. That produces headings such as “A Tale of Two Cities: The Best of Times” instead of capitalizing every single word.',
      'Sentence case lowercases the whole line first, then capitalizes the first letter of the line and of each new sentence, including the pronoun “I” and its contractions. For the joined styles, the tool has to find word boundaries before rebuilding the text: spaces, underscores, hyphens and punctuation all separate words, and so do case changes inside existing identifiers. Running XMLHttpRequest through camelCase yields xmlHttpRequest, while API response becomes apiResponse and getHTTPResponseCode becomes getHttpResponseCode. Acronyms are deliberately normalized to title-style capitalization (Api, Http) so the results stay predictable.',
      'A line that contains no letters or digits, such as a row of dashes, becomes an empty line in the four joined styles because there is nothing to join; the other modes leave it as it is. Apostrophes inside words are dropped when joining (don’t stop becomes dontStop) and kept in Title and Sentence case. Every conversion happens locally in the browser tab, so drafts, code identifiers and client copy can be reformatted without handing them to a remote service. Download the output as a plain text file or copy it with one click.',
    ],
    features: [
      'Eight styles: UPPERCASE, lowercase, Title Case, Sentence case, camelCase, PascalCase, snake_case and kebab-case',
      'Line breaks are preserved, and each line is formatted independently',
      'Title Case follows AP style, keeping short joining words lowercase',
      'Detects existing camelCase, PascalCase and acronym boundaries before rebuilding words',
      'Copy or download the converted text as a .txt file',
      'Live character and word counts for both input and output',
    ],
    howTo: [
      'Paste the text you want to change into the original text box.',
      'Choose one of the eight case styles from the selector.',
      'Compare the converted result on the right and switch styles until it fits.',
      'Use the word and character counts to check the output length.',
      'Copy the converted text or download it as converted-text.txt.',
    ],
    faq: [
      {
        q: 'Which words stay lowercase in Title Case?',
        a: 'Short articles, conjunctions and prepositions of up to three letters, such as a, an, the, and, of, to and for, stay lowercase in the middle of a line. Longer words like over and with are capitalized, while any minor word that opens or closes a line appears in capitals.',
      },
      {
        q: 'What happens to acronyms like API or HTTP?',
        a: 'Acronyms are treated like ordinary words in the joined styles, so API response becomes apiResponse or ApiResponse. In Title Case, API becomes Api. Normalizing acronyms keeps round trips predictable and prevents odd results such as APiResponse.',
      },
      {
        q: 'How is Sentence case different from lowercase?',
        a: 'Lowercase changes every letter to its small form. Sentence case does that too, then capitalizes the first letter of each line and each sentence after a full stop, question mark, exclamation mark or ellipsis, and also capitalizes the pronoun I.',
      },
      {
        q: 'Does the converter keep my line breaks?',
        a: 'Yes. The text is split at every line break, each line is converted on its own and the breaks are rejoined. For the joined styles, that means every line becomes its own camelCase or snake_case phrase instead of running into the next one.',
      },
      {
        q: 'What counts as a word boundary in camelCase?',
        a: 'Spaces, punctuation, underscores and hyphens split words, and so do capital letters inside an existing identifier. For example, XMLHttpRequest is split into XML, Http and Request, and each part is then lowercased or capitalized for the chosen style.',
      },
      {
        q: 'Why did a punctuation-only line disappear in camelCase?',
        a: 'Joined styles strip everything that is not a letter or number because camelCase, PascalCase, snake_case and kebab-case cannot contain dashes, commas or brackets. A line with no letters or digits has nothing left, so it becomes blank.',
      },
      {
        q: 'Is the text I paste sent to a server?',
        a: 'No. Conversion runs as local JavaScript inside the tab, so titles, code and unpublished copy never leave your computer. The page is cached after the first visit and keeps converting offline.',
      },
    ],
    related: ['character-counter', 'text-reverser', 'slug-generator', 'word-counter'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'text-reverser',
    name: 'Text Reverser',
    category: 'text',
    title: buildToolTitle('Text Reverser', 'text'),
    description:
      'Reverse text by characters, words or lines with a free text reverser. Flip a string backwards, reorder words or invert a list, then copy or download the result.',
    nameHi: 'टेक्स्ट रिवर्सर',
    descriptionHi: 'मुफ़्त टेक्स्ट रिवर्सर से अक्षरों, शब्दों या पंक्तियों के हिसाब से टेक्स्ट उल्टा करें। स्ट्रिंग पीछे की ओर करें, शब्दों का क्रम बदलें या सूची पलटें, फिर परिणाम कॉपी या डाउनलोड करें।',
    keywords: [
      'text reverser',
      'reverse text',
      'reverse string online',
      'backwards text generator',
      'reverse words',
      'reverse lines',
    ],
    primaryKeyword: 'text reverser',
    intro:
      'Turn any passage backwards with this free text reverser. Flip text by characters, reverse the order of words, or invert a list line by line. The output updates as you type and can be copied or downloaded straight away.',
    about: [
      'Each mode handles a different unit of text. Reversing by characters mirrors every line from its last character to its first, which is handy for word puzzles, checking palindromes such as “Never odd or even”, or creating backwards text for a quiz. The reverser reads text as Unicode code points rather than UTF-16 units, so an emoji like 🎉 stays whole instead of splitting into two broken halves. Multi-code-point sequences such as flags or family emoji are still made of several code points, and those will be reordered like any other characters.',
      'Reversing by words keeps every space, tab and punctuation mark attached to the word beside it while swapping the words around. Extra spacing is left in its original slots, so a double space before a word still sits before whatever word moves into that position. Reversing by lines flips the whole list so the last line is printed first, which is useful for undoing an accidentally inverted column, turning a chronological log upside down or checking the last item of a checklist first.',
      'The characters and words modes work line by line by default, so a multi-line note keeps its shape and each line is reversed in place. Tick “Reverse line order as well” when you want the lines flipped top to bottom too; the lines mode always does this. Reversing twice in characters mode always restores the original text, which makes it easy to decode a message someone sent you in mirror writing. All of this happens inside the browser tab, so private notes and puzzle answers never need to touch a server, and the page works offline once installed.',
    ],
    features: [
      'Three modes: reverse characters, reverse words or reverse lines',
      'Code-point awareness keeps surrogate-pair emoji intact when reversing',
      'Optional line-order flip for character and word reversal',
      'Whitespace runs stay in place when reversing words',
      'Copy the result or download it as reversed-text.txt',
      'Live input and output counts for lines, words and characters',
    ],
    howTo: [
      'Paste or type the text you want to flip into the input box.',
      'Choose Characters, Words or Lines under Reverse by.',
      'For characters or words, optionally tick Reverse line order as well to flip the lines top to bottom.',
      'Check the reversed text in the output panel and adjust the mode if needed.',
      'Copy the result or download it as a text file.',
    ],
    faq: [
      {
        q: 'What is the difference between reversing characters and reversing words?',
        a: 'Reversing characters reads each line from right to left, so hello becomes olleh. Reversing words keeps every word spelled normally but swaps their positions, so hello world becomes world hello.',
      },
      {
        q: 'Will emoji break when I reverse my text?',
        a: 'Single emoji such as 🎉 are stored as a surrogate pair and are treated as one code point, so they stay intact. Compound emoji made from several code points, such as flags, skin-tone variants or family sequences, may split apart because each code point is reversed separately.',
      },
      {
        q: 'Does reversing words change my spacing?',
        a: 'No. The reverser splits a line into words and whitespace runs, reverses only the words and drops them back into the original word slots. Leading indentation, double spaces and tabs all stay where they were.',
      },
      {
        q: 'How do I reverse the order of lines in a list?',
        a: 'Select the Lines mode. The last line becomes the first and the first becomes the last, with punctuation and spacing inside each line left untouched. Blank lines count as lines, so a trailing newline moves to the top.',
      },
      {
        q: 'Can I reverse every line without swapping the lines around?',
        a: 'Yes. Stay in Characters or Words mode and leave Reverse line order as well unchecked. Each line is then flipped on its own and the lines stay in their original order. Tick the box to flip the order of the lines too.',
      },
      {
        q: 'Which mode should I use for mirror writing?',
        a: 'Characters mode produces the classic right-to-left mirrored text. If the phrase must still be read left to right, use a line reversal as well, since truly mirrored glyphs are a font or design effect rather than plain text.',
      },
      {
        q: 'Is reversed text processed on a server?',
        a: 'Never. The reversal runs as plain JavaScript in your browser, so there is no upload, no log and no copy kept after you leave. Install Toolbox and the reverser continues to work with no connection.',
      },
    ],
    related: ['case-converter', 'character-counter', 'word-counter', 'remove-duplicate-lines', 'morse-code-translator'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'remove-duplicate-lines',
    name: 'Remove Duplicate Lines',
    category: 'text',
    title: buildToolTitle('Remove Duplicate Lines', 'text'),
    description:
      'Clean up any list with this free remove duplicate lines tool. Ignore letter case or extra spaces, drop blank rows and export the unique lines as a text file.',
    nameHi: 'डुप्लिकेट लाइनें हटाएँ',
    descriptionHi: 'इस मुफ़्त टूल से सूची में दोहराई गई पंक्तियाँ हटाएँ। अक्षरों का केस या अतिरिक्त स्पेस अनदेखा करें, खाली पंक्तियाँ छोड़ें और बची अनोखी पंक्तियाँ टेक्स्ट फ़ाइल में सेव करें।',
    keywords: [
      'remove duplicate lines',
      'delete duplicate lines',
      'dedupe list online',
      'remove repeated lines',
      'unique lines tool',
      'clean up text list',
    ],
    primaryKeyword: 'remove duplicate lines',
    intro:
      'Strip repeated rows from any list with this free remove duplicate lines tool. Paste the list, choose whether matching ignores letter case, extra spaces or blank rows, and the first copy of every line is kept in its original order. Duplicate counts are shown alongside so you can see exactly what was removed.',
    about: [
      'De-duplication sounds trivial until a real list arrives: a column copied from a spreadsheet, a merged email export, a log file or three versions of a guest list pasted together. This tool reads the input line by line, keeps the first occurrence of each value and drops everything that matches it later. Matching can ignore letter case, leading and trailing whitespace, or both, and when trimming is enabled the trimmed version is what gets written to the output.',
      'Blank rows get separate treatment. By default, repeated empty lines collapse into one blank line just like any other duplicate. Turn on “Remove empty lines” and blank rows, including rows that hold only spaces or tabs once trimming is active, are dropped before comparison and reported separately from true duplicates. The summary cards split the numbers: input lines, output lines, duplicate occurrences removed, blank lines dropped and how many distinct values were repeated. A chip list underneath shows each repeated value with its count, most frequent first, so you can spot a typo such as “Apple” versus “apple” before cleaning it up.',
      'Order is preserved: the output follows the first appearance of each line, which matters when rows carry a sequence such as dates, priorities or IDs. Output line breaks are normalized to Unix newlines, and the first copy of a line keeps its original capitalization even when case-insensitive matching is on, so “Apple” stays “Apple” rather than being lowercased. Everything runs client-side in the browser tab, which means customer lists and internal exports never leave your computer, and the tool keeps working offline once Toolbox is installed.',
    ],
    features: [
      'Keeps the first copy of each line in its original position',
      'Case-insensitive matching that preserves the capitalization of the first copy',
      'Optional trimming of leading and trailing whitespace before comparing',
      'Optional removal of blank and whitespace-only lines',
      'Repeated values listed with their counts, highest first',
      'Copy or download the unique lines as a text file',
    ],
    howTo: [
      'Paste your list into the input box, with one item per line.',
      'Tick case-insensitive, trim whitespace or remove empty lines as needed.',
      'Review the unique lines in the output panel.',
      'Check the repeated lines list to see which values appeared more than once and how often.',
      'Copy the cleaned list or download it as unique-lines.txt.',
    ],
    faq: [
      {
        q: 'Which copy of a duplicate line is kept?',
        a: 'The first one. Lines are written to the output in the order they first appear, and the first version keeps its original spelling. Later copies are discarded, even when case-insensitive matching treats them as equal.',
      },
      {
        q: 'What does case-insensitive matching do to my output?',
        a: 'With the option on, Apple, apple and APPLE count as the same line, so only the first of them survives. The surviving line is not changed, so its original capitalization stays exactly as you pasted it.',
      },
      {
        q: 'How is trimming different from removing empty lines?',
        a: 'Trimming strips spaces and tabs from both ends of each line before comparing, so padded and unpadded copies of a value match. Removing empty lines drops blank rows entirely, including rows that only contain whitespace once trimming is active.',
      },
      {
        q: 'Can I remove more than one type of duplicate at once?',
        a: 'Yes. The three options combine freely: case-insensitive plus trim whitespace catches “ Banana” and “banana”, and adding remove empty lines also clears blank separators. The stats update immediately to show each kind of removal separately.',
      },
      {
        q: 'Are duplicates listed with counts?',
        a: 'The Repeated lines list shows every value that appeared more than once, together with how many times it occurred, sorted from most frequent to least frequent. The list is capped at 40 entries so very large files stay responsive.',
      },
      {
        q: 'Does it work with large lists?',
        a: 'It handles thousands of lines comfortably because matching uses a hash map and runs in linear time inside your browser. For extremely large exports, paste in chunks of a few thousand lines to keep the interface snappy on older phones.',
      },
      {
        q: 'Where does my list go when I paste it?',
        a: 'Nowhere. The comparison is done by JavaScript on your own device, nothing is uploaded or logged, and the text disappears when you close or reload the tab. A cached copy of the page works offline.',
      },
    ],
    related: ['text-sorter', 'line-counter', 'character-counter', 'json-formatter'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'text-sorter',
    name: 'Text Sorter',
    category: 'text',
    title: buildToolTitle('Text Sorter', 'text'),
    description:
      'Order lines A to Z or Z to A with this free text sorter. Sort numerically, ignore case, remove blank lines or duplicates, and copy or download the sorted list.',
    nameHi: 'टेक्स्ट सॉर्टर',
    descriptionHi: 'इस मुफ़्त टेक्स्ट सॉर्टर से पंक्तियों को A से Z या Z से A क्रम में लगाएँ। संख्यात्मक क्रम अपनाएँ, केस अनदेखा करें, खाली या डुप्लिकेट पंक्तियाँ हटाएँ और सूची कॉपी या डाउनलोड करें।',
    keywords: [
      'text sorter',
      'sort lines alphabetically',
      'alphabetical order tool',
      'sort list online',
      'numeric line sorter',
      'sort a to z',
    ],
    primaryKeyword: 'text sorter',
    intro:
      'Put any list in order with this free text sorter. Paste one item per line, then arrange them alphabetically from A to Z or Z to A, switch on numeric sorting so item 2 beats item 10, and clear out blank rows or duplicates. The sorted list appears instantly and is ready to copy or download.',
    about: [
      'The sorter compares lines using locale-aware collation with English rules, so lowercase and accented letters behave the way a reader expects rather than the raw character-code order of a programming language. With case-insensitive sorting on, “Apple” and “apple” compare as equal and keep their relative order, while a mixed list such as banana, Apple, cherry lands as Apple, banana, cherry. With it off, letter case breaks ties, which is useful when names and codes must follow strict character ordering.',
      'Numeric sort changes how digit runs inside a line are compared: “item 2” comes before “item 10” instead of after it, and plain number lists such as 1, 2, 10 are ordered by value. The behavior applies to any digits embedded in text, so chapter 3 and chapter 12 sort correctly too. Sorting is stable, meaning items that compare equal never jump around, and descending order simply reverses the comparison instead of reversing the list, so ties keep their input order.',
      'Before sorting, the tool can strip blank lines and remove duplicates. Duplicate detection follows the case-insensitive checkbox, so “Apple” and “apple” count as one entry when case is ignored and as two when it is not; the first occurrence is the one that survives. Original spelling, punctuation and capitals inside each line are never rewritten. The line count cards report input lines, output lines and how many empty or duplicate rows were dropped. All processing is local to your browser tab, no data is transmitted during a sort, and the page works offline once installed.',
    ],
    features: [
      'Ascending A → Z or descending Z → A order',
      'Case-insensitive option for natural alphabetical sorting',
      'Numeric sort that puts item 2 before item 10',
      'Optional removal of empty lines and duplicate entries',
      'Live stats for input lines, output lines and removed rows',
      'Copy or download the sorted list as sorted-lines.txt',
    ],
    howTo: [
      'Paste your list into the input box, one entry per line.',
      'Pick Ascending or Descending under Sort order.',
      'Toggle case-insensitive, numeric sort, remove empty lines or remove duplicates.',
      'Review the sorted list in the output panel and adjust options if needed.',
      'Copy the sorted lines or download them as a text file.',
    ],
    faq: [
      {
        q: 'How does case-insensitive sorting change the result?',
        a: 'It ignores capital letters while comparing, so Apple and apple are treated as equal and stay in the order you pasted them. Turn it off when capitalization matters, for example when sorting codes or names where uppercase and lowercase entries are distinct.',
      },
      {
        q: 'What does numeric sort do?',
        a: 'Numeric sort compares runs of digits by their value instead of one character at a time. Without it, 10 sorts before 2 because 1 comes before 2; with it, 2 comes first. It also works inside text, so item 2 precedes item 10.',
      },
      {
        q: 'Are duplicate lines detected before or after sorting?',
        a: 'Duplicates are removed before sorting, keeping the first occurrence in your original list. With case-insensitive enabled, Apple and apple count as duplicates; with it disabled, they are kept as separate entries and sorted by letter case.',
      },
      {
        q: 'Does the sorter keep my lines exactly as written?',
        a: 'Yes. The tool only reorders and filters lines; it never trims spaces, changes capitalization or rewrites punctuation. Blank lines are kept unless you enable remove empty lines, and whitespace-only rows count as empty.',
      },
      {
        q: 'Is the sort stable for equal items?',
        a: 'Yes. Items that compare as equal, such as Apple and apple with case-insensitive sorting on, keep their original relative order in both ascending and descending modes, so running the sort twice never shuffles your ties.',
      },
      {
        q: 'Can I sort a list of numbers from highest to lowest?',
        a: 'Choose Descending, switch on numeric sort for value-based ordering and leave remove empty lines on if your list contains blank rows. The result places the largest number first and the smallest last, whether the list is plain digits or text such as scores.',
      },
      {
        q: 'Does sorting happen on a server?',
        a: 'No. The list is sorted by JavaScript running in your browser, so names, prices and internal lists are never transmitted or saved. After your first visit the page is cached and sorts work offline.',
      },
    ],
    related: ['remove-duplicate-lines', 'case-converter', 'line-counter', 'word-counter'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
