import { describe, expect, it } from 'vitest';
import {
  altFromFilename,
  buildCssBackground,
  buildImgTag,
  buildSnippet,
  dataUriStats,
  snippetFilename,
} from './image-to-base64';

const PNG_URI = 'data:image/png;base64,AAAA';

describe('dataUriStats', () => {
  it('measures a Base64 PNG data URI', () => {
    expect(dataUriStats(PNG_URI)).toEqual({
      isDataUri: true,
      mime: 'image/png',
      base64: 'AAAA',
      base64Length: 4,
      decodedBytes: 3,
      dataUriBytes: PNG_URI.length,
      isValidBase64: true,
    });
    expect(dataUriStats(PNG_URI).dataUriBytes).toBe(26);
  });

  it('accounts for Base64 padding when computing decoded bytes', () => {
    expect(dataUriStats('data:image/jpeg;base64,AA==').decodedBytes).toBe(1);
    expect(dataUriStats('data:image/jpeg;base64,AAA=').decodedBytes).toBe(2);
    expect(dataUriStats('data:image/webp;base64,AAAA').decodedBytes).toBe(3);
  });

  it('keeps MIME parameters out of the detected type', () => {
    const stats = dataUriStats('data:image/svg+xml;charset=utf-8;base64,PHN2Zy8+');
    expect(stats.mime).toBe('image/svg+xml');
    expect(stats.base64Length).toBe(8);
    expect(stats.decodedBytes).toBe(6);
    expect(stats.isValidBase64).toBe(true);
  });

  it('defaults to text/plain when the data URI omits a MIME type', () => {
    const stats = dataUriStats('data:;base64,AAAA');
    expect(stats.mime).toBe('text/plain');
    expect(stats.base64Length).toBe(4);
  });

  it('measures non-Base64 data URIs from the raw payload', () => {
    const stats = dataUriStats('data:text/plain,hello%20world');
    expect(stats.isDataUri).toBe(true);
    expect(stats.mime).toBe('text/plain');
    expect(stats.base64).toBe('');
    expect(stats.base64Length).toBe(0);
    expect(stats.decodedBytes).toBe(13);
    expect(stats.isValidBase64).toBe(true);
  });

  it('flags malformed Base64 payloads', () => {
    expect(dataUriStats('data:image/png;base64,A$AA').isValidBase64).toBe(false);
    expect(dataUriStats('data:image/png;base64,AAAAA').isValidBase64).toBe(false);
    expect(dataUriStats('data:image/png;base64,AA=A').isValidBase64).toBe(false);
  });

  it('returns zeroed stats for strings that are not data URIs', () => {
    for (const input of ['', 'not-a-data-uri', 'data:image/png', 'https://example.com/a.png']) {
      expect(dataUriStats(input)).toEqual({
        isDataUri: false,
        mime: '',
        base64: '',
        base64Length: 0,
        decodedBytes: 0,
        dataUriBytes: 0,
        isValidBase64: false,
      });
    }
  });
});

describe('buildImgTag', () => {
  it('builds a self-closing img tag with the data URI and alt text', () => {
    expect(buildImgTag(PNG_URI, 'Company logo')).toBe(`<img src="${PNG_URI}" alt="Company logo" />`);
  });

  it('falls back to "Image" when alt text is blank', () => {
    expect(buildImgTag(PNG_URI, '')).toBe(`<img src="${PNG_URI}" alt="Image" />`);
    expect(buildImgTag(PNG_URI, '   ')).toBe(`<img src="${PNG_URI}" alt="Image" />`);
  });

  it('escapes quotes, angle brackets and ampersands in alt text', () => {
    expect(buildImgTag(PNG_URI, 'He said "hi" & <bye>')).toBe(
      `<img src="${PNG_URI}" alt="He said &quot;hi&quot; &amp; &lt;bye&gt;" />`,
    );
  });
});

describe('buildCssBackground', () => {
  it('builds a CSS declaration with the data URI in double quotes', () => {
    expect(buildCssBackground(PNG_URI)).toBe(`background-image: url("${PNG_URI}");`);
  });

  it('escapes double quotes and strips line breaks', () => {
    expect(buildCssBackground('data:image/svg+xml,<svg id="a"/>\n')).toBe(
      'background-image: url("data:image/svg+xml,<svg id=%22a%22/>");',
    );
  });
});

describe('buildSnippet', () => {
  it('returns the raw data URI for "data-uri" mode', () => {
    expect(buildSnippet('data-uri', PNG_URI, 'Logo')).toBe(PNG_URI);
  });

  it('builds the img tag and CSS background for the other modes', () => {
    expect(buildSnippet('img', PNG_URI, 'Logo')).toBe(`<img src="${PNG_URI}" alt="Logo" />`);
    expect(buildSnippet('img', PNG_URI)).toBe(`<img src="${PNG_URI}" alt="Image" />`);
    expect(buildSnippet('css', PNG_URI)).toBe(`background-image: url("${PNG_URI}");`);
  });
});

describe('altFromFilename / snippetFilename', () => {
  it('turns separators in the file name into readable alt text', () => {
    expect(altFromFilename('sunset-over-lake.png')).toBe('sunset over lake');
    expect(altFromFilename('IMG_2048.JPG')).toBe('IMG 2048');
    expect(altFromFilename('photo')).toBe('photo');
    expect(altFromFilename('')).toBe('Image');
    expect(altFromFilename('___')).toBe('Image');
    expect(altFromFilename('.png')).toBe('Image');
  });

  it('builds the .txt download name', () => {
    expect(snippetFilename('photo.png')).toBe('photo-base64.txt');
    expect(snippetFilename('archive.tar.gz')).toBe('archive.tar-base64.txt');
    expect(snippetFilename('')).toBe('image-base64.txt');
    expect(snippetFilename('.png')).toBe('image-base64.txt');
  });
});
