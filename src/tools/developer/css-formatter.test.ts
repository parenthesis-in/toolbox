import { describe, expect, it } from 'vitest';
import {
  CSS_SAMPLE,
  buildCssBeautifyOptions,
  countCssRules,
  countLines,
  describeCssFailure,
  describeSizeChange,
  fileExtensionFor,
  indentFromValue,
  indentSettings,
  isCssMode,
  minifyCss,
  outputFilename,
  percentChange,
  utf8ByteLength,
} from './css-formatter';

describe('CSS option helpers', () => {
  it('maps indentation values and builds js-beautify CSS options', () => {
    expect(indentFromValue('2')).toBe(2);
    expect(indentFromValue('4')).toBe(4);
    expect(indentFromValue('tab')).toBe('tab');
    expect(indentFromValue('nope')).toBe(2);
    expect(indentSettings('tab')).toEqual({ indent_size: 1, indent_char: '\t', indent_with_tabs: true });
    expect(buildCssBeautifyOptions(4)).toEqual({
      indent_size: 4,
      indent_char: ' ',
      indent_with_tabs: false,
      newline_between_rules: true,
      end_with_newline: false,
      preserve_newlines: true,
      max_preserve_newlines: 1,
    });
  });

  it('recognises modes and names download files', () => {
    expect(isCssMode('format')).toBe(true);
    expect(isCssMode('minify')).toBe(true);
    expect(isCssMode('compress')).toBe(false);
    expect(fileExtensionFor('format')).toBe('css');
    expect(fileExtensionFor('minify')).toBe('min.css');
    expect(outputFilename('format')).toBe('styles.css');
    expect(outputFilename('minify')).toBe('styles.min.css');
  });
});

describe('minifyCss', () => {
  it('strips comments, collapses whitespace and drops the final semicolon in a block', () => {
    expect(minifyCss('/* reset */\nbody {\n  color: red;\n  margin: 0 auto;\n}')).toBe('body{color:red;margin:0 auto}');
    expect(minifyCss('.a { color: blue; } /* trailing */')).toBe('.a{color:blue}');
    expect(minifyCss('   ')).toBe('');
    expect(minifyCss('')).toBe('');
  });

  it('keeps punctuation and comment markers inside quoted strings intact', () => {
    const css = '.a::after { content: "a > b; { } /* not a comment */"; font-family: \'Open Sans\', sans-serif; }';
    expect(minifyCss(css)).toBe('.a::after{content:"a > b; { } /* not a comment */";font-family:\'Open Sans\',sans-serif}');
    expect(minifyCss('.a::before{content:"say \\"hi\\";"}')).toBe('.a::before{content:"say \\"hi\\";"}');
  });

  it('preserves required spaces inside calc() while tightening combinators outside parentheses', () => {
    const css = '.a { width: calc(100% - 20px); height: calc(100% + 10px); } nav > ul + p ~ span { color: red; }';
    expect(minifyCss(css)).toBe('.a{width:calc(100% - 20px);height:calc(100% + 10px)}nav>ul+p~span{color:red}');
    expect(minifyCss('.grid { gap: calc(1rem + 4px); padding: calc( 2rem - 1px ); }')).toBe(
      '.grid{gap:calc(1rem + 4px);padding:calc(2rem - 1px)}',
    );
  });

  it('drops spaces before colons in declarations but keeps descendant pseudo-class selectors', () => {
    expect(minifyCss('.card :hover { color : red; }')).toBe('.card :hover{color:red}');
    expect(minifyCss('.card:hover > .title::before { color: red; }')).toBe('.card:hover>.title::before{color:red}');
    expect(minifyCss('li:nth-child(2n + 1) { color: red; }')).toBe('li:nth-child(2n + 1){color:red}');
  });

  it('handles at-rules, nested rules and keyframes', () => {
    expect(minifyCss('@media (min-width: 768px) {\n  .a {\n    padding: 1rem;\n  }\n}')).toBe(
      '@media (min-width:768px){.a{padding:1rem}}',
    );
    expect(minifyCss('@supports (display: grid) { .g { display: grid; } }')).toBe(
      '@supports (display:grid){.g{display:grid}}',
    );
    expect(minifyCss('@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }')).toBe(
      '@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}',
    );
    expect(minifyCss('@font-face { font-family: "Demo"; src: url(demo.woff2) format("woff2"); }')).toBe(
      '@font-face{font-family:"Demo";src:url(demo.woff2) format("woff2")}',
    );
    expect(minifyCss('.a { color: red; &:hover { color: blue; } }')).toBe('.a{color:red;&:hover{color:blue}}');
  });

  it('keeps unquoted data URIs verbatim', () => {
    const css = '.icon { background: url(data:image/svg+xml;charset=utf8,%3Csvg%20viewBox=%220%200%2010%2010%22%3E%3C/svg%3E) no-repeat; }';
    expect(minifyCss(css)).toBe(
      '.icon{background:url(data:image/svg+xml;charset=utf8,%3Csvg%20viewBox=%220%200%2010%2010%22%3E%3C/svg%3E) no-repeat}',
    );
    const quoted = '.icon { background-image: url("data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\'></svg>"); }';
    expect(minifyCss(quoted)).toBe(
      '.icon{background-image:url("data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\'></svg>")}',
    );
  });

  it('tightens !important and keeps tokens separated by removed comments', () => {
    expect(minifyCss('.a { color : red !important ; }')).toBe('.a{color:red!important}');
    expect(minifyCss('a/* gap */b { color: red; }')).toBe('a b{color:red}');
    expect(minifyCss('div/* x */.card { color: red; }')).toBe('div.card{color:red}');
    expect(minifyCss('div /* x */ .card { color: red; }')).toBe('div .card{color:red}');
  });

  it('supports options to keep comments and final semicolons', () => {
    expect(minifyCss('.a { color: red; /* keep */ }', { removeComments: false })).toBe('.a{color:red;/* keep */}');
    expect(minifyCss('.a { color: red; }', { removeLastSemicolon: false })).toBe('.a{color:red;}');
    expect(minifyCss('.a { color: red; }', { removeComments: false, removeLastSemicolon: false })).toBe(
      '.a{color:red;}',
    );
    expect(minifyCss('.a { /* note */ color: red; }', { removeComments: false })).toBe('.a{/* note */ color:red}');
  });

  it('is idempotent and shrinks the bundled sample', () => {
    const once = minifyCss(CSS_SAMPLE);
    expect(minifyCss(once)).toBe(once);
    expect(once.length).toBeLessThan(CSS_SAMPLE.length);
    expect(once).not.toContain('/*');
    expect(once).toContain('@media (min-width:768px){');
    expect(once).toContain('gap:calc(1rem + 4px)');
  });
});

describe('CSS statistics', () => {
  it('counts rule blocks while ignoring braces in strings, comments and url()', () => {
    expect(countCssRules(CSS_SAMPLE)).toBe(10);
    expect(countCssRules('.a{content:"{"}/* { */ .b{color:red}')).toBe(2);
    expect(countCssRules('.a{background:url(data:image/svg+xml,%7B%7D)}')).toBe(1);
  });

  it('summarises processing failures in plain language', () => {
    expect(describeCssFailure(new Error('boom'))).toBe('The CSS could not be processed: boom');
    expect(describeCssFailure('')).toContain('unclosed comment');
    expect(describeCssFailure('w'.repeat(400)).endsWith('…')).toBe(true);
  });

  it('counts lines, bytes and size difference', () => {
    expect(countLines('')).toBe(0);
    expect(countLines('.a{color:red}')).toBe(1);
    expect(countLines('.a {\n  color: red;\n}\n')).toBe(3);
    expect(utf8ByteLength('é')).toBe(2);
    expect(percentChange(100, 40)).toBe(-60);
    expect(percentChange(0, 40)).toBeNull();
    expect(describeSizeChange(100, 40)).toBe('60% smaller than input');
    expect(describeSizeChange(50, 50)).toBe('Same size as input');
    expect(percentChange(100, 100)).toBe(0);
  });
});
