import { describe, expect, it } from 'vitest';
import {
  MORSE_CHART_DIGITS,
  MORSE_CHART_LETTERS,
  MORSE_CHART_SYMBOLS,
  MORSE_CODE,
  MORSE_LETTER_SEPARATOR,
  MORSE_REVERSE,
  MORSE_WORD_SEPARATOR,
  morseToText,
  textToMorse,
} from './morse-code-translator';

describe('MORSE_CODE table', () => {
  it('contains 26 letters, 10 digits and 18 punctuation marks', () => {
    expect(MORSE_CHART_LETTERS).toHaveLength(26);
    expect(MORSE_CHART_DIGITS).toHaveLength(10);
    expect(MORSE_CHART_SYMBOLS).toHaveLength(18);
    expect(Object.keys(MORSE_CODE)).toHaveLength(54);
    expect(MORSE_LETTER_SEPARATOR).toBe(' ');
    expect(MORSE_WORD_SEPARATOR).toBe(' / ');
  });

  it('maps every character to a unique dot-dash pattern that decodes back to it', () => {
    const seen = new Set<string>();
    for (const [char, code] of Object.entries(MORSE_CODE)) {
      expect(code).toMatch(/^[.-]+$/);
      expect(seen.has(code)).toBe(false);
      seen.add(code);
      expect(MORSE_REVERSE[code]).toBe(char);
      expect(morseToText(code)).toEqual({ output: char, invalid: [] });
    }
  });

  it('uses the standard International Morse Code patterns', () => {
    expect(MORSE_CODE.A).toBe('.-');
    expect(MORSE_CODE.E).toBe('.');
    expect(MORSE_CODE.T).toBe('-');
    expect(MORSE_CODE.Z).toBe('--..');
    expect(MORSE_CODE['0']).toBe('-----');
    expect(MORSE_CODE['9']).toBe('----.');
    expect(MORSE_CODE['.']).toBe('.-.-.-');
    expect(MORSE_CODE[',']).toBe('--..--');
    expect(MORSE_CODE['?']).toBe('..--..');
    expect(MORSE_CODE["'"]).toBe('.----.');
    expect(MORSE_CODE['!']).toBe('-.-.--');
    expect(MORSE_CODE['/']).toBe('-..-.');
    expect(MORSE_CODE['(']).toBe('-.--.');
    expect(MORSE_CODE[')']).toBe('-.--.-');
    expect(MORSE_CODE['&']).toBe('.-...');
    expect(MORSE_CODE[':']).toBe('---...');
    expect(MORSE_CODE[';']).toBe('-.-.-.');
    expect(MORSE_CODE['=']).toBe('-...-');
    expect(MORSE_CODE['+']).toBe('.-.-.');
    expect(MORSE_CODE['-']).toBe('-....-');
    expect(MORSE_CODE['_']).toBe('..--.-');
    expect(MORSE_CODE['"']).toBe('.-..-.');
    expect(MORSE_CODE['$']).toBe('...-..-');
    expect(MORSE_CODE['@']).toBe('.--.-.');
  });

  it('lists punctuation and symbols for the reference chart', () => {
    expect(MORSE_CHART_SYMBOLS).toContain('@');
    expect(MORSE_CHART_SYMBOLS).toContain('?');
    expect(MORSE_CHART_SYMBOLS).not.toContain('A');
    expect(MORSE_CHART_SYMBOLS).not.toContain('7');
  });
});

describe('textToMorse', () => {
  it('encodes SOS', () => {
    expect(textToMorse('SOS')).toEqual({ output: '... --- ...', unsupported: [], skipped: 0 });
  });

  it('encodes hello world with a slash between words', () => {
    expect(textToMorse('hello world')).toEqual({
      output: '.... . .-.. .-.. --- / .-- --- .-. .-.. -..',
      unsupported: [],
      skipped: 0,
    });
  });

  it('ignores letter case', () => {
    expect(textToMorse('HeLLo WoRLD')).toEqual(textToMorse('hello world'));
  });

  it('encodes digits', () => {
    expect(textToMorse('2026')).toEqual({ output: '..--- ----- ..--- -....', unsupported: [], skipped: 0 });
    expect(textToMorse('Call 911').output).toBe('-.-. .- .-.. .-.. / ----. .---- .----');
  });

  it('encodes punctuation attached to words', () => {
    const result = textToMorse('Hi, there! (ok?)');
    expect(result.output).toBe(
      '.... .. --..-- / - .... . .-. . -.-.-- / -.--. --- -.- ..--.. -.--.-',
    );
    expect(result.unsupported).toEqual([]);
    expect(result.skipped).toBe(0);
  });

  it('encodes every supported punctuation mark', () => {
    const punctuation = ".,?!'/()&:;=+-_\"$@";
    const result = textToMorse(punctuation);
    expect(result.unsupported).toEqual([]);
    expect(result.skipped).toBe(0);
    expect(result.output.split(' ')).toHaveLength(18);
    expect(morseToText(result.output).output).toBe(punctuation);
  });

  it('treats any run of whitespace as a word boundary and trims the edges', () => {
    expect(textToMorse('  a\n\nb\tc  ').output).toBe('.- / -... / -.-.');
  });

  it('reports unsupported characters and leaves them out of the output', () => {
    expect(textToMorse('café 🚀')).toEqual({
      output: '-.-. .- ..-.',
      unsupported: ['é', '🚀'],
      skipped: 2,
    });
  });

  it('lists each unsupported character once but counts every occurrence as skipped', () => {
    expect(textToMorse('éé é')).toEqual({ output: '', unsupported: ['é'], skipped: 3 });
    expect(textToMorse('résumé résumé')).toEqual({
      output: '.-. ... ..- -- / .-. ... ..- --',
      unsupported: ['é'],
      skipped: 4,
    });
  });

  it('keeps a word together when an unsupported character sits inside it', () => {
    expect(textToMorse('a🚀b')).toEqual({ output: '.- -...', unsupported: ['🚀'], skipped: 1 });
  });

  it('drops words made only of unsupported characters without adding extra separators', () => {
    expect(textToMorse('hi 🚀 there')).toEqual({
      output: '.... .. / - .... . .-. .',
      unsupported: ['🚀'],
      skipped: 1,
    });
  });

  it('returns an empty result for empty or blank input', () => {
    expect(textToMorse('')).toEqual({ output: '', unsupported: [], skipped: 0 });
    expect(textToMorse('   \n\t ')).toEqual({ output: '', unsupported: [], skipped: 0 });
  });
});

describe('morseToText', () => {
  it('decodes SOS and hello world', () => {
    expect(morseToText('... --- ...')).toEqual({ output: 'SOS', invalid: [] });
    expect(morseToText('.... . .-.. .-.. --- / .-- --- .-. .-.. -..')).toEqual({
      output: 'HELLO WORLD',
      invalid: [],
    });
  });

  it('accepts tabs, newlines, extra spaces and repeated word separators', () => {
    expect(morseToText('  ....   ..  //  - .... . .-. .  ')).toEqual({ output: 'HI THERE', invalid: [] });
    expect(morseToText('...\t---\n...')).toEqual({ output: 'SOS', invalid: [] });
  });

  it('does not require spaces around the word separator', () => {
    expect(morseToText('.-/-.../-.-.')).toEqual({ output: 'A B C', invalid: [] });
    expect(morseToText('.----/..---/...')).toEqual({ output: '1 2 S', invalid: [] });
  });

  it('decodes digits and punctuation', () => {
    expect(morseToText('..--- ----- ..--- -....')).toEqual({ output: '2026', invalid: [] });
    expect(morseToText('.--.-. / .--.-.')).toEqual({ output: '@ @', invalid: [] });
  });

  it('reports invalid tokens, skips them and still decodes the rest', () => {
    expect(morseToText('... ..-- --- ...')).toEqual({ output: 'SOS', invalid: ['..--'] });
    expect(morseToText('.- -... / -.-. -.-.-')).toEqual({ output: 'AB C', invalid: ['-.-.-'] });
  });

  it('lists each invalid token once and drops words that contain no valid tokens', () => {
    expect(morseToText('... / ..-- ..-- / ---')).toEqual({ output: 'S O', invalid: ['..--'] });
    expect(morseToText('.... .. / ..-- / .-')).toEqual({ output: 'HI A', invalid: ['..--'] });
  });

  it('treats letters such as the vertical bar as invalid tokens', () => {
    expect(morseToText('... | ---')).toEqual({ output: 'SO', invalid: ['|'] });
  });

  it('returns an empty result for empty input or only separators', () => {
    expect(morseToText('')).toEqual({ output: '', invalid: [] });
    expect(morseToText('   ')).toEqual({ output: '', invalid: [] });
    expect(morseToText(' / / ')).toEqual({ output: '', invalid: [] });
  });

  it('reports every token when the input is not Morse at all', () => {
    expect(morseToText('hello world')).toEqual({ output: '', invalid: ['hello', 'world'] });
  });
});

describe('round trip', () => {
  it('decodes what it encoded for a mixed sentence', () => {
    const original = 'THE QUICK BROWN FOX JUMPS OVER 2 LAZY DOGS! (REALLY?)';
    const encoded = textToMorse(original);
    expect(encoded.unsupported).toEqual([]);
    expect(encoded.skipped).toBe(0);
    expect(morseToText(encoded.output)).toEqual({ output: original, invalid: [] });
  });

  it('round-trips letters, digits and punctuation together', () => {
    const original = 'HELLO, WORLD! 2026: A/B (TEST) @HOME; $5 + 3 = 8?';
    const encoded = textToMorse(original);
    expect(encoded.unsupported).toEqual([]);
    const decoded = morseToText(encoded.output);
    expect(decoded.invalid).toEqual([]);
    expect(decoded.output).toBe(original);
  });

  it('normalizes whitespace and letter case when round-tripping plain text', () => {
    const encoded = textToMorse('  meet   me\nat 10:30 ');
    expect(morseToText(encoded.output).output).toBe('MEET ME AT 10:30');
  });
});
