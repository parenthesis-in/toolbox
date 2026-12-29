import { buildToolTitle } from '../../seo';
import type { ToolEntry } from '../../types';

export const tool: ToolEntry = {
  slug: 'json-diff',
  name: 'JSON Diff Checker',
  category: 'developer',
  title: buildToolTitle('JSON Diff Checker', 'developer'),
  description:
    'Compare two JSON documents with this free JSON diff checker. See added, removed and changed values by path, ignore array order — all in your browser.',
  nameHi: 'JSON डिफ़ चेकर',
  descriptionHi:
    'दो JSON दस्तावेज़ों की तुलना करें और हर जोड़े गए, हटाए गए या बदले गए मान को पाथ के साथ देखें। की क्रम अनदेखा करें या ऐरे क्रम अनदेखा करें — सब कुछ आपके ब्राउज़र में।',
  keywords: [
    'json diff',
    'json diff checker',
    'compare json online',
    'json compare tool',
    'json difference',
    'diff json files',
  ],
  primaryKeyword: 'json diff',
  intro:
    'Compare two JSON documents with this free JSON diff checker. The tool parses both inputs, ignores object key order, and lists every added, removed and changed value with a readable path and compact before/after values. Turn on “Ignore array order” to treat arrays as multisets, then copy the full change report as JSON. Everything runs locally in your browser, so payloads never leave your device.',
  about: [
    'The comparison is semantic: both documents are parsed with JSON.parse and walked together recursively. Objects are matched by key, so moving a property does not register as a difference, while arrays line up by index unless you enable unordered matching. Each difference carries a readable location such as $.owner.email or $["weird key"]["a.b"], where keys that are not plain identifiers are bracket-quoted with JSON escaping. Results are deterministic: keys appear in original order followed by newly added keys, and array indices run in ascending order.',
    'With “Ignore array order” switched on, each array is matched like a multiset. Equal items pair up regardless of position, duplicates are counted properly, and nested arrays follow the same rule. Leftovers are reported as removed at their original index or added at their updated index. Items that differ in one nested field do not pair up, so they appear as one removed value and one added value at the same index.',
    'Parse errors name the side that failed, with a line, column and offending source line, so a stray comma is quick to fix. Summary cards count added, removed and changed entries, and identical documents show a clear “No differences found” state. The change table clips long values visually, while copying or downloading the JSON report keeps every full value along with the summary. Nothing is uploaded, and the checker works offline once loaded.',
  ],
  features: [
    'Semantic diff of two JSON documents with line and column parse errors per side',
    'Readable paths like $.items[2].price, with quoted unusual keys',
    'Change kinds for added, removed and changed values, including type changes',
    'Ignore object key order, or switch on “Ignore array order” for multiset matching',
    'Summary cards for added, removed, changed and total counts, plus an identical state',
    'Copy or download the full JSON report; Swap A/B and sample buttons speed up checks',
  ],
  howTo: [
    'Paste the original document on the left and the updated document on the right; both start with sample JSON.',
    'Fix any parse error shown under a box — the message names the line, column and source snippet.',
    'Tick “Ignore array order” if equal array items should match regardless of position.',
    'Read the summary cards and scan the change rows for path, before and after values.',
    'Copy or download the JSON report as json-diff-report.json for your notes or tests.',
  ],
  faq: [
    {
      q: 'What does a JSON diff checker do?',
      a: 'It parses both JSON documents and reports where they differ: keys or indices added, removed or changed, with readable paths and before and after values. Use it to review API response changes, configuration edits or test fixtures before merging.',
    },
    {
      q: 'How are objects and arrays compared?',
      a: 'Objects are compared key by key and key order is ignored, so reordering properties produces no changes. Arrays compare by index by default; tick “Ignore array order” to match equal items as a multiset instead.',
    },
    {
      q: 'What does “Ignore array order” change in the report?',
      a: 'Equal items pair up regardless of where they sit, including duplicates and nested arrays. Unmatched original items are reported as removed at their original index, and unmatched updated items are added at their updated index. Objects that differ in a field appear as a removed entry plus an added entry.',
    },
    {
      q: 'How are paths formatted for unusual keys?',
      a: 'Simple identifier keys use dot notation such as $.user.name, and array positions use brackets such as $.items[2].price. Keys containing spaces, dots, brackets, quotes or leading digits are bracket-quoted with JSON escaping, for example $["weird key"]["a.b"].',
    },
    {
      q: 'What counts as a type change?',
      a: 'When the same path holds values of different JSON types, such as a number becoming a string, null becoming an object, or an object becoming an array, the entry is listed as changed with the complete original and updated values.',
    },
    {
      q: 'How do I get the full values when a row is clipped?',
      a: 'Long values are clipped to keep rows compact, and hovering shows the full compact JSON. Copy JSON report and the downloadable json-diff-report.json contain the complete change list, summary and identical flag.',
    },
    {
      q: 'Are both documents uploaded anywhere?',
      a: 'No. Both textareas are parsed and compared by JavaScript inside this browser tab, and nothing is sent to a server or saved. You can safely compare internal payloads, and the page works offline after your first visit.',
    },
  ],
  related: ['json-formatter', 'json-validator', 'json-viewer', 'diff-checker', 'json-to-yaml', 'jsonpath-tester'],
  phase: 5,
  offlineCapable: true,
  lastUpdated: '2026-12-29',
};
