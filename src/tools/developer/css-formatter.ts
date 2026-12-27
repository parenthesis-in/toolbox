/**
 * Pure helpers for the CSS Formatter tool, including a small dependency-free CSS minifier.
 *
 * Formatting is delegated to js-beautify inside the UI component (loaded dynamically). Minifying
 * is handled here by a tokenizer that understands strings, comments, unquoted url() values,
 * nested blocks (media queries, @supports, @keyframes) and the whitespace rules of calc().
 */

export type CssIndent = 2 | 4 | 'tab';
export type CssMode = 'format' | 'minify';

export const CSS_INDENT_OPTIONS: Array<{ value: '2' | '4' | 'tab'; label: string }> = [
  { value: '2', label: '2 spaces' },
  { value: '4', label: '4 spaces' },
  { value: 'tab', label: 'Tab' },
];

export const CSS_MODE_OPTIONS: Array<{ value: CssMode; label: string }> = [
  { value: 'format', label: 'Format' },
  { value: 'minify', label: 'Minify' },
];

/** Compact stylesheet with comments, custom properties, combinators, a string, calc() and at-rules. */
export const CSS_SAMPLE = `/* Toolbox — component styles */
:root{--brand:#2563eb;--radius:10px}
.card{display:flex;flex-direction:column;gap:12px;padding:16px 20px;border:1px solid #e2e8f0;border-radius:var(--radius);background:#fff}
.card>.card-title{font-size:1.125rem;font-weight:600;color:#0f172a}
.card a:hover,.card a:focus-visible{color:var(--brand);text-decoration:underline}
.card::after{content:" — read more";font-size:.875rem}
@media (min-width: 768px){.card{flex-direction:row;align-items:center}.card>.card-title{flex:1 1 auto}}
@supports (display: grid){.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:calc(1rem + 4px)}}`;

export interface CssBeautifyOptions {
  indent_size: number;
  indent_char: string;
  indent_with_tabs: boolean;
  newline_between_rules: boolean;
  end_with_newline: boolean;
  preserve_newlines: boolean;
  max_preserve_newlines: number;
}

export interface CssMinifyOptions {
  /** Remove every `/* … *\/` comment. Defaults to true. */
  removeComments?: boolean;
  /** Drop the last semicolon before a closing brace, e.g. `a{color:red;}` → `a{color:red}`. Defaults to true. */
  removeLastSemicolon?: boolean;
}

export function indentFromValue(value: string): CssIndent {
  if (value === 'tab') return 'tab';
  if (value === '4') return 4;
  return 2;
}

export function isCssMode(value: string): value is CssMode {
  return value === 'format' || value === 'minify';
}

/** Indentation fields shared by the js-beautify formatters (tabs use indent_size 1 and a tab char). */
export function indentSettings(indent: CssIndent): { indent_size: number; indent_char: string; indent_with_tabs: boolean } {
  if (indent === 'tab') return { indent_size: 1, indent_char: '\t', indent_with_tabs: true };
  return { indent_size: indent, indent_char: ' ', indent_with_tabs: false };
}

export function buildCssBeautifyOptions(indent: CssIndent): CssBeautifyOptions {
  return {
    ...indentSettings(indent),
    newline_between_rules: true,
    end_with_newline: false,
    preserve_newlines: true,
    max_preserve_newlines: 1,
  };
}

/** `css` for formatted output, `min.css` for minified output. */
export function fileExtensionFor(mode: CssMode): string {
  return mode === 'minify' ? 'min.css' : 'css';
}

export function outputFilename(mode: CssMode): string {
  return `styles.${fileExtensionFor(mode)}`;
}

/* ------------------------------------------------------------------ */
/* CSS minifier                                                        */
/* ------------------------------------------------------------------ */

type CssTokenKind = 'string' | 'comment' | 'space' | 'punct' | 'text';

interface CssToken {
  kind: CssTokenKind;
  value: string;
  /** Nesting depth of parentheses at the moment the token starts. */
  parenDepth: number;
}

const PUNCTUATION = new Set(['{', '}', ':', ';', ',', '>', '+', '~', '!', '(', ')']);

function startsUrlFunction(css: string, index: number): boolean {
  if (css.slice(index, index + 4).toLowerCase() !== 'url(') return false;
  const prev = index > 0 ? css[index - 1] : '';
  return !/[A-Za-z0-9_-]/.test(prev);
}

function isSpecialAt(css: string, index: number): boolean {
  const ch = css[index];
  if (ch === undefined) return false;
  if (ch === '"' || ch === "'") return true;
  if (ch === '/' && css[index + 1] === '*') return true;
  if (/\s/.test(ch)) return true;
  if (PUNCTUATION.has(ch)) return true;
  return startsUrlFunction(css, index);
}

function tokenizeCss(css: string): CssToken[] {
  const tokens: CssToken[] = [];
  const length = css.length;
  let i = 0;
  let parenDepth = 0;

  while (i < length) {
    const ch = css[i];

    // Comment: /* … */ (an unterminated comment runs to the end of the input).
    if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      const stop = end === -1 ? length : end + 2;
      tokens.push({ kind: 'comment', value: css.slice(i, stop), parenDepth });
      i = stop;
      continue;
    }

    // Quoted string: keeps punctuation, spaces and comment markers inside it.
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      while (j < length) {
        const current = css[j];
        if (current === '\\') {
          j += 2;
          continue;
        }
        if (current === quote) {
          j += 1;
          break;
        }
        j += 1;
      }
      const stop = Math.min(j, length);
      tokens.push({ kind: 'string', value: css.slice(i, stop), parenDepth });
      i = stop;
      continue;
    }

    // Unquoted url(...) is copied verbatim so data URIs survive untouched.
    if (startsUrlFunction(css, i)) {
      let j = i + 4;
      let quote: string | null = null;
      while (j < length) {
        const current = css[j];
        if (quote) {
          if (current === '\\') {
            j += 2;
            continue;
          }
          if (current === quote) quote = null;
        } else if (current === '"' || current === "'") {
          quote = current;
        } else if (current === ')') {
          j += 1;
          break;
        }
        j += 1;
      }
      const stop = Math.min(j, length);
      tokens.push({ kind: 'text', value: css.slice(i, stop), parenDepth });
      i = stop;
      continue;
    }

    if (/\s/.test(ch)) {
      let j = i + 1;
      while (j < length && /\s/.test(css[j])) j += 1;
      tokens.push({ kind: 'space', value: ' ', parenDepth });
      i = j;
      continue;
    }

    if (ch === '(') {
      parenDepth += 1;
      tokens.push({ kind: 'punct', value: ch, parenDepth });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ kind: 'punct', value: ch, parenDepth });
      parenDepth = Math.max(0, parenDepth - 1);
      i += 1;
      continue;
    }
    if (PUNCTUATION.has(ch)) {
      tokens.push({ kind: 'punct', value: ch, parenDepth });
      i += 1;
      continue;
    }

    let j = i + 1;
    while (j < length && !isSpecialAt(css, j)) j += 1;
    tokens.push({ kind: 'text', value: css.slice(i, j), parenDepth });
    i = j;
  }

  return tokens;
}

type CssBlockMode = 'rules' | 'decls';

const GROUP_AT_RULE = /^@(?:media|supports|document|layer|container|scope|starting-style|(?:-[a-z]+-)?keyframes)\b/i;

/**
 * A block holds nested rules when its prelude starts with a conditional or keyframes at-rule;
 * every other block (style rules, @font-face, @page, keyframe steps, nested style rules) holds
 * declarations. The distinction lets the minifier drop spaces before `:` in declarations while
 * keeping the descendant combinator in selectors like `.card :hover`.
 */
function blockModeForPrelude(prelude: string): CssBlockMode {
  return GROUP_AT_RULE.test(prelude.trim()) ? 'rules' : 'decls';
}

/**
 * Minify a stylesheet without parsing it into an AST.
 *
 * - Comments are removed (unless `removeComments` is false) while strings and url() stay intact.
 * - Runs of whitespace collapse to one space and are removed around `{ } : ; , > ~ !`, around
 *   `(` and before `)`.
 * - Spaces around `+` are removed only outside parentheses so `calc(100% + 1rem)` stays valid.
 * - Spaces before `:` are removed inside declaration blocks, so `.card :hover` keeps its meaning.
 * - The last semicolon in a block is dropped (unless `removeLastSemicolon` is false).
 */
export function minifyCss(css: string, options: CssMinifyOptions = {}): string {
  const removeComments = options.removeComments ?? true;
  const removeLastSemicolon = options.removeLastSemicolon ?? true;
  const tokens = tokenizeCss(css);

  let out = '';
  let pendingSpace = false;
  let suppressSpaceAfter = false;
  let prelude = '';
  const blockModes: CssBlockMode[] = ['rules'];

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];

    if (token.kind === 'space') {
      if (out !== '' && !suppressSpaceAfter) pendingSpace = true;
      continue;
    }

    if (token.kind === 'comment') {
      if (removeComments) {
        // Comments separate tokens: `a/* x */b` must not merge into `ab`, while
        // `div/* x */.class` stays compound because the next token starts with punctuation.
        let next: CssToken | undefined;
        for (let look = index + 1; look < tokens.length; look += 1) {
          const candidate = tokens[look];
          const skip = candidate.kind === 'space' || (candidate.kind === 'comment' && removeComments);
          if (!skip) {
            next = candidate;
            break;
          }
        }
        const previous = out[out.length - 1] ?? '';
        const following = next?.value[0] ?? '';
        if (/[\w-]/.test(previous) && /[\w-]/.test(following)) pendingSpace = true;
        continue;
      }
      if (pendingSpace && !suppressSpaceAfter) out += ' ';
      pendingSpace = false;
      out += token.value;
      suppressSpaceAfter = false;
      continue;
    }

    if (token.kind === 'string' || token.kind === 'text') {
      if (pendingSpace && !suppressSpaceAfter) out += ' ';
      pendingSpace = false;
      out += token.value;
      suppressSpaceAfter = false;
      prelude += token.value;
      continue;
    }

    const punct = token.value;
    const mode = blockModes[blockModes.length - 1];
    let dropBefore = false;
    let dropAfter = false;

    switch (punct) {
      case '{':
      case '}':
      case ';':
      case ',':
      case '>':
      case '~':
      case '!':
      case ')':
        dropBefore = true;
        dropAfter = true;
        break;
      case ':':
        dropBefore = mode === 'decls';
        dropAfter = true;
        break;
      case '(':
        dropAfter = true;
        break;
      case '+':
        dropBefore = token.parenDepth === 0;
        dropAfter = token.parenDepth === 0;
        break;
      default:
        break;
    }

    if (pendingSpace && !suppressSpaceAfter && !dropBefore) out += ' ';
    pendingSpace = false;

    if (punct === '{') {
      blockModes.push(blockModeForPrelude(prelude));
      prelude = '';
    } else if (punct === '}') {
      if (removeLastSemicolon && out.endsWith(';')) out = out.slice(0, -1);
      if (blockModes.length > 1) blockModes.pop();
      prelude = '';
    } else if (punct === ';') {
      prelude = '';
    } else {
      prelude += punct;
    }

    out += punct;
    suppressSpaceAfter = dropAfter;
  }

  return out;
}

export function describeCssFailure(error: unknown): string {
  const raw = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (!clean) return 'The CSS could not be processed. Check for an unclosed comment or block and try again.';
  const clipped = clean.length > 200 ? `${clean.slice(0, 197)}…` : clean;
  return `The CSS could not be processed: ${clipped}`;
}

/** Count rule blocks by their opening braces, ignoring braces inside strings, comments and url(). */
export function countCssRules(css: string): number {
  return tokenizeCss(css).filter((token) => token.kind === 'punct' && token.value === '{').length;
}

export function utf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

export function countLines(text: string): number {
  if (text === '') return 0;
  const normalized = text.replace(/\r\n?/g, '\n').replace(/\n$/, '');
  if (normalized === '') return text.length > 0 ? 1 : 0;
  return normalized.split('\n').length;
}

export function percentChange(before: number, after: number): number | null {
  if (before <= 0) return null;
  return Math.round(((after - before) / before) * 100);
}

export function describeSizeChange(before: number, after: number): string {
  const change = percentChange(before, after);
  if (change === null) return 'Input was empty';
  if (change === 0) return 'Same size as input';
  if (change < 0) return `${Math.abs(change)}% smaller than input`;
  return `${change}% larger than input`;
}
