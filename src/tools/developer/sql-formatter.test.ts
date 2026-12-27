import { describe, expect, it } from 'vitest';
import {
  SQL_DIALECTS,
  SQL_SAMPLE,
  buildSqlFormatterOptions,
  countLines,
  countSqlStatements,
  describeSizeChange,
  dialectLabel,
  indentFromValue,
  isSqlDialect,
  isSqlKeywordCase,
  outputFilename,
  percentChange,
  summarizeSqlError,
  utf8ByteLength,
} from './sql-formatter';

describe('SQL option helpers', () => {
  it('offers the seven requested dialects with readable labels', () => {
    expect(SQL_DIALECTS.map((dialect) => dialect.value)).toEqual([
      'sql',
      'postgresql',
      'mysql',
      'sqlite',
      'transactsql',
      'bigquery',
      'plsql',
    ]);
    expect(SQL_DIALECTS.map((dialect) => dialect.label)).toEqual([
      'Standard SQL',
      'PostgreSQL',
      'MySQL',
      'SQLite',
      'SQL Server (T-SQL)',
      'BigQuery',
      'PL/SQL',
    ]);
  });

  it('guards dialect and keyword-case values', () => {
    expect(isSqlDialect('postgresql')).toBe(true);
    expect(isSqlDialect('transactsql')).toBe(true);
    expect(isSqlDialect('oracle')).toBe(false);
    expect(isSqlKeywordCase('upper')).toBe(true);
    expect(isSqlKeywordCase('lower')).toBe(true);
    expect(isSqlKeywordCase('preserve')).toBe(true);
    expect(isSqlKeywordCase('mixed')).toBe(false);
    expect(indentFromValue('2')).toBe(2);
    expect(indentFromValue('4')).toBe(4);
    expect(indentFromValue('tab')).toBe(2);
    expect(dialectLabel('plsql')).toBe('PL/SQL');
  });

  it('builds sql-formatter options with two or four space indentation', () => {
    expect(buildSqlFormatterOptions({ dialect: 'postgresql', keywordCase: 'upper', indent: 2 })).toEqual({
      language: 'postgresql',
      keywordCase: 'upper',
      tabWidth: 2,
      useTabs: false,
      linesBetweenQueries: 1,
    });
    expect(buildSqlFormatterOptions({ dialect: 'bigquery', keywordCase: 'preserve', indent: 4 })).toEqual({
      language: 'bigquery',
      keywordCase: 'preserve',
      tabWidth: 4,
      useTabs: false,
      linesBetweenQueries: 1,
    });
    expect(outputFilename()).toBe('formatted.sql');
  });
});

describe('SQL sample', () => {
  it('contains a multi-clause SELECT with JOIN, WHERE, GROUP BY, HAVING and ORDER BY', () => {
    for (const clause of ['select', 'left join', 'where', 'group by', 'having', 'order by', 'limit']) {
      expect(SQL_SAMPLE).toContain(clause);
    }
    expect(SQL_SAMPLE).toContain("'completed'");
    expect(SQL_SAMPLE.trim().endsWith(';')).toBe(true);
  });
});

describe('summarizeSqlError', () => {
  it('rewords an unterminated string error and drops dialect advice', () => {
    const raw = `Parse error: Unexpected "'untermina" at line 1 column 8.
This likely happens because you're using the default "sql" dialect.
If possible, please select a more specific dialect (like sqlite, postgresql, etc).`;
    expect(summarizeSqlError(new Error(raw))).toBe('Unexpected "\'untermina" at line 1, column 8.');
  });

  it('explains an unexpected end of query instead of listing every expected token', () => {
    const raw =
      'Parse error at token: «EOF» at line 1 column 28\nUnexpected EOF token: {"type":"EOF","raw":"«EOF»"}. Instead, I was expecting to see one of the following:\nA ")" based on:';
    const message = summarizeSqlError(new Error(raw));
    expect(message).toBe(
      'The query ends unexpectedly at line 1, column 28. Check for an unclosed parenthesis, string literal, or comment, then try again.',
    );
    expect(message).not.toContain('EOF token');
  });

  it('formats a stray token error', () => {
    const raw = 'Parse error at token: ) at line 1 column 27\nUnexpected CLOSE_PAREN token: {"type":"CLOSE_PAREN"}';
    expect(summarizeSqlError(new Error(raw))).toBe(
      'Unexpected token ) at line 1, column 27. Check for a missing comma, parenthesis, or keyword near that spot.',
    );
  });

  it('handles empty and non-Error values with a generic fallback', () => {
    expect(summarizeSqlError(new Error(''))).toContain('could not be parsed');
    expect(summarizeSqlError(undefined)).toContain('could not be parsed');
    expect(summarizeSqlError('Custom parser failure').startsWith('Custom parser failure')).toBe(true);
  });

  it('clips very long messages', () => {
    const long = summarizeSqlError(new Error(`Parse error: ${'x'.repeat(500)} at line 3 column 9.`));
    expect(long.length).toBeLessThanOrEqual(220);
    expect(long).toContain('… at line 3, column 9.');
    expect(long.endsWith('at line 3, column 9.')).toBe(true);
  });
});

describe('countSqlStatements', () => {
  it('counts statements separated by semicolons', () => {
    expect(countSqlStatements('')).toBe(0);
    expect(countSqlStatements('   \n ')).toBe(0);
    expect(countSqlStatements('select 1;')).toBe(1);
    expect(countSqlStatements('select 1; select 2;')).toBe(2);
    expect(countSqlStatements('select 1; select 2')).toBe(2);
    expect(countSqlStatements('select 1;;select 2;')).toBe(2);
  });

  it('ignores semicolons in strings, quoted identifiers and comments', () => {
    expect(countSqlStatements("select ';' as semi from t;")).toBe(1);
    expect(countSqlStatements("select 'it''s; fine' from t")).toBe(1);
    expect(countSqlStatements('select "a;b" from t; -- trailing; comment')).toBe(1);
    expect(countSqlStatements('select 1; /* block; comment; */ select 2;')).toBe(2);
    expect(countSqlStatements("select 'unterminated; still one")).toBe(1);
  });

  it('treats comment-only input as zero statements', () => {
    expect(countSqlStatements('-- just a note; really\n/* and; another */')).toBe(0);
  });
});

describe('SQL statistics', () => {
  it('counts lines and UTF-8 bytes', () => {
    expect(countLines('')).toBe(0);
    expect(countLines('select 1;')).toBe(1);
    expect(countLines('select\n  1;\n')).toBe(2);
    expect(utf8ByteLength('naïve')).toBe(6);
  });

  it('describes size changes as percentages', () => {
    expect(percentChange(100, 130)).toBe(30);
    expect(percentChange(100, 100)).toBe(0);
    expect(percentChange(0, 10)).toBeNull();
    expect(describeSizeChange(100, 130)).toBe('30% larger than input');
    expect(describeSizeChange(100, 90)).toBe('10% smaller than input');
    expect(describeSizeChange(0, 10)).toBe('Input was empty');
  });
});
