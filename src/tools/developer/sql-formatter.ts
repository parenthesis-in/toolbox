/**
 * Pure helpers for the SQL Formatter tool.
 *
 * sql-formatter is imported dynamically inside the UI component; this module owns the dialect
 * and option lists, the option builder, the sample query, error-message cleanup and statistics.
 */

export type SqlDialect = 'sql' | 'postgresql' | 'mysql' | 'sqlite' | 'transactsql' | 'bigquery' | 'plsql';
export type SqlKeywordCase = 'upper' | 'lower' | 'preserve';
export type SqlIndent = 2 | 4;

export const SQL_DIALECTS: Array<{ value: SqlDialect; label: string }> = [
  { value: 'sql', label: 'Standard SQL' },
  { value: 'postgresql', label: 'PostgreSQL' },
  { value: 'mysql', label: 'MySQL' },
  { value: 'sqlite', label: 'SQLite' },
  { value: 'transactsql', label: 'SQL Server (T-SQL)' },
  { value: 'bigquery', label: 'BigQuery' },
  { value: 'plsql', label: 'PL/SQL' },
];

export const SQL_KEYWORD_CASE_OPTIONS: Array<{ value: SqlKeywordCase; label: string }> = [
  { value: 'upper', label: 'UPPERCASE' },
  { value: 'lower', label: 'lowercase' },
  { value: 'preserve', label: 'Preserve' },
];

export const SQL_INDENT_OPTIONS: Array<{ value: '2' | '4'; label: string }> = [
  { value: '2', label: '2 spaces' },
  { value: '4', label: '4 spaces' },
];

export interface SqlFormatSettings {
  dialect: SqlDialect;
  keywordCase: SqlKeywordCase;
  indent: SqlIndent;
}

/** The subset of sql-formatter's FormatOptionsWithLanguage that this tool passes along. */
export interface SqlFormatterOptions {
  language: SqlDialect;
  keywordCase: SqlKeywordCase;
  tabWidth: number;
  useTabs: boolean;
  linesBetweenQueries: number;
}

/** Multi-clause query with a comment, a JOIN, IN list, GROUP BY, HAVING and ORDER BY. */
export const SQL_SAMPLE = `-- Top customers by completed order value
select c.id, c.name, count(o.id) as order_count, sum(o.total) as lifetime_value
from customers c
left join orders o on o.customer_id = c.id and o.status = 'completed'
where c.created_at >= '2026-01-01' and c.country in ('IN', 'US', 'GB')
group by c.id, c.name
having sum(o.total) > 500
order by lifetime_value desc, c.name asc
limit 25;`;

export function isSqlDialect(value: string): value is SqlDialect {
  return SQL_DIALECTS.some((dialect) => dialect.value === value);
}

export function isSqlKeywordCase(value: string): value is SqlKeywordCase {
  return value === 'upper' || value === 'lower' || value === 'preserve';
}

export function indentFromValue(value: string): SqlIndent {
  return value === '4' ? 4 : 2;
}

export function dialectLabel(dialect: SqlDialect): string {
  return SQL_DIALECTS.find((item) => item.value === dialect)?.label ?? 'Standard SQL';
}

export function buildSqlFormatterOptions(settings: SqlFormatSettings): SqlFormatterOptions {
  return {
    language: settings.dialect,
    keywordCase: settings.keywordCase,
    tabWidth: settings.indent,
    useTabs: false,
    linesBetweenQueries: 1,
  };
}

export function outputFilename(): string {
  return 'formatted.sql';
}

function clipMessage(text: string, max = 220): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/** Clip the parser's message but always keep the "at line X, column Y." suffix visible. */
function withPosition(core: string, position: RegExpExecArray | null): string {
  const trimmed = core.trim().replace(/\.+$/, '');
  const clipped = trimmed.length > 180 ? `${trimmed.slice(0, 179).trimEnd()}…` : trimmed;
  if (!position) return `${clipped}.`;
  return `${clipped} at line ${position[1]}, column ${position[2]}.`;
}

/**
 * Convert the verbose multi-line errors thrown by sql-formatter into a single friendly sentence.
 * The parser appends dialect advice and huge "expected one of…" token lists, which are dropped;
 * the first line with its 1-based line and column is kept and reworded.
 */
export function summarizeSqlError(error: unknown): string {
  const raw = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  const firstLine = raw.split(/\r?\n/, 1)[0]?.trim() ?? '';
  if (!firstLine) {
    return 'This query could not be parsed. Check the syntax around each clause and try again.';
  }

  const position = /at line (\d+) column (\d+)/i.exec(firstLine);
  const where = position ? ` at line ${position[1]}, column ${position[2]}` : '';

  if (/«EOF»/.test(firstLine) || /Unexpected EOF/i.test(raw)) {
    return clipMessage(
      `The query ends unexpectedly${where}. Check for an unclosed parenthesis, string literal, or comment, then try again.`,
    );
  }

  const tokenMatch = /^Parse error at token:\s*(.*)$/i.exec(firstLine);
  if (tokenMatch) {
    const core = tokenMatch[1].replace(/\s+at line \d+ column \d+\.?$/i, '').trim();
    return clipMessage(
      `${withPosition(`Unexpected token ${core}`, position)} Check for a missing comma, parenthesis, or keyword near that spot.`,
    );
  }

  const body = firstLine.replace(/^Parse error:\s*/i, '').replace(/\s+at line \d+ column \d+\.?$/i, '').trim();
  return clipMessage(body ? withPosition(body, position) : firstLine);
}

/**
 * Count statements by semicolons that sit outside string literals, quoted identifiers and
 * comments. Trailing content without a final semicolon counts as one more statement.
 */
export function countSqlStatements(sql: string): number {
  const length = sql.length;
  let i = 0;
  let statements = 0;
  let hasContent = false;

  const endStatement = () => {
    if (hasContent) {
      statements += 1;
      hasContent = false;
    }
  };

  while (i < length) {
    const ch = sql[i];
    const next = sql[i + 1];

    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === '-' && next === '-') {
      const end = sql.indexOf('\n', i + 2);
      i = end === -1 ? length : end + 1;
      continue;
    }
    if (ch === '/' && next === '*') {
      const end = sql.indexOf('*/', i + 2);
      i = end === -1 ? length : end + 2;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      hasContent = true;
      const quote = ch;
      i += 1;
      while (i < length) {
        if (sql[i] === '\\' && quote !== '"') {
          i += 2;
          continue;
        }
        if (sql[i] === quote) {
          if (sql[i + 1] === quote) {
            i += 2;
            continue;
          }
          i += 1;
          break;
        }
        i += 1;
      }
      continue;
    }
    if (ch === ';') {
      endStatement();
      i += 1;
      continue;
    }
    hasContent = true;
    i += 1;
  }

  endStatement();
  return statements;
}

export function utf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

/** Number of lines; a trailing newline does not count as an extra line. */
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
