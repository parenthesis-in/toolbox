'use client';

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';

/**
 * Client-side map from tool slug → lazily loaded tool UI.
 *
 * Every tool page statically renders its copy, headings and schema on the server;
 * only the interactive interface is a client chunk, loaded on demand (one chunk
 * per tool). Tool UI chunks are runtime-cached by the service worker on first use.
 * When adding a tool: create src/content/tools/{slug}.tsx and add it below.
 */

function ToolLoading() {
  return (
    <div className="tool-panel" role="status" aria-live="polite" aria-busy="true">
      <div className="h-5 w-36 animate-pulse rounded bg-slate-200" />
      <div className="mt-4 h-32 animate-pulse rounded-xl bg-slate-100" />
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-xl bg-slate-100" />
        ))}
      </div>
      <span className="sr-only">Loading tool…</span>
    </div>
  );
}

const load = (loader: () => Promise<{ default: ComponentType }>) => dynamic(loader, { loading: ToolLoading });

export const toolUi: Record<string, ComponentType> = {
  // Text (10)
  'word-counter': load(() => import('./tools/word-counter')),
  'character-counter': load(() => import('./tools/character-counter')),
  'case-converter': load(() => import('./tools/case-converter')),
  'text-reverser': load(() => import('./tools/text-reverser')),
  'remove-duplicate-lines': load(() => import('./tools/remove-duplicate-lines')),
  'text-sorter': load(() => import('./tools/text-sorter')),
  'find-and-replace': load(() => import('./tools/find-and-replace')),
  'slug-generator': load(() => import('./tools/slug-generator')),
  'line-counter': load(() => import('./tools/line-counter')),
  'lorem-ipsum-generator': load(() => import('./tools/lorem-ipsum-generator')),

  // Developer — data formats (6)
  'json-formatter': load(() => import('./tools/json-formatter')),
  'json-validator': load(() => import('./tools/json-validator')),
  'base64-encoder-decoder': load(() => import('./tools/base64-encoder-decoder')),
  'url-encoder-decoder': load(() => import('./tools/url-encoder-decoder')),
  'jwt-decoder': load(() => import('./tools/jwt-decoder')),
  'uuid-generator': load(() => import('./tools/uuid-generator')),

  // Developer — data & web utilities (6)
  'hash-generator': load(() => import('./tools/hash-generator')),
  'regex-tester': load(() => import('./tools/regex-tester')),
  'unix-timestamp-converter': load(() => import('./tools/unix-timestamp-converter')),
  'markdown-previewer': load(() => import('./tools/markdown-previewer')),
  'json-to-csv': load(() => import('./tools/json-to-csv')),
  'csv-to-json': load(() => import('./tools/csv-to-json')),

  // Image (6)
  'image-compressor': load(() => import('./tools/image-compressor')),
  'image-resizer': load(() => import('./tools/image-resizer')),
  'image-format-converter': load(() => import('./tools/image-format-converter')),
  'image-to-base64': load(() => import('./tools/image-to-base64')),
  'color-picker': load(() => import('./tools/color-picker')),
  'hex-to-rgb': load(() => import('./tools/hex-to-rgb')),

  // Calculators (8)
  'percentage-calculator': load(() => import('./tools/percentage-calculator')),
  'discount-calculator': load(() => import('./tools/discount-calculator')),
  'gst-calculator': load(() => import('./tools/gst-calculator')),
  'emi-calculator': load(() => import('./tools/emi-calculator')),
  'compound-interest-calculator': load(() => import('./tools/compound-interest-calculator')),
  'age-calculator': load(() => import('./tools/age-calculator')),
  'bmi-calculator': load(() => import('./tools/bmi-calculator')),
  'salary-calculator': load(() => import('./tools/salary-calculator')),

  // Generators (4)
  'qr-code-generator': load(() => import('./tools/qr-code-generator')),
  'password-generator': load(() => import('./tools/password-generator')),
  'random-number-generator': load(() => import('./tools/random-number-generator')),
  'color-palette-generator': load(() => import('./tools/color-palette-generator')),


  // ═══════════════════════════════════════════════════════════════════
  // Phase 2 (32 tools)
  // ═══════════════════════════════════════════════════════════════════

  // Text — Phase 2 (4)
  'diff-checker': load(() => import('./tools/diff-checker')),
  'word-frequency-counter': load(() => import('./tools/word-frequency-counter')),
  'remove-line-breaks': load(() => import('./tools/remove-line-breaks')),
  'morse-code-translator': load(() => import('./tools/morse-code-translator')),

  // Developer — Phase 2 (5)
  'html-entity-encoder-decoder': load(() => import('./tools/html-entity-encoder-decoder')),
  'yaml-to-json': load(() => import('./tools/yaml-to-json')),
  'json-to-typescript': load(() => import('./tools/json-to-typescript')),
  'hmac-generator': load(() => import('./tools/hmac-generator')),
  'url-parser': load(() => import('./tools/url-parser')),

  // Image — Phase 2 (4)
  'image-blur': load(() => import('./tools/image-blur')),
  'image-rotate': load(() => import('./tools/image-rotate')),
  'image-metadata-viewer': load(() => import('./tools/image-metadata-viewer')),
  'favicon-generator': load(() => import('./tools/favicon-generator')),

  // PDF — Phase 2 (5)
  'pdf-merge': load(() => import('./tools/pdf-merge')),
  'pdf-split': load(() => import('./tools/pdf-split')),
  'pdf-rotate': load(() => import('./tools/pdf-rotate')),
  'pdf-page-extractor': load(() => import('./tools/pdf-page-extractor')),
  'images-to-pdf': load(() => import('./tools/images-to-pdf')),

  // Calculators — Phase 2 (6)
  'simple-interest-calculator': load(() => import('./tools/simple-interest-calculator')),
  'profit-loss-calculator': load(() => import('./tools/profit-loss-calculator')),
  'ratio-calculator': load(() => import('./tools/ratio-calculator')),
  'average-calculator': load(() => import('./tools/average-calculator')),
  'tip-calculator': load(() => import('./tools/tip-calculator')),
  'date-difference-calculator': load(() => import('./tools/date-difference-calculator')),

  // Converters — Phase 2 (8)
  'length-converter': load(() => import('./tools/length-converter')),
  'weight-converter': load(() => import('./tools/weight-converter')),
  'temperature-converter': load(() => import('./tools/temperature-converter')),
  'area-converter': load(() => import('./tools/area-converter')),
  'volume-converter': load(() => import('./tools/volume-converter')),
  'speed-converter': load(() => import('./tools/speed-converter')),
  'time-converter': load(() => import('./tools/time-converter')),
  'data-storage-converter': load(() => import('./tools/data-storage-converter')),


  // ═══════════════════════════════════════════════════════════════════
  // Phase 3 (32 tools)
  // ═══════════════════════════════════════════════════════════════════

  // Text/Developer — Phase 3 CSS generators (3)
  'box-shadow-generator': load(() => import('./tools/box-shadow-generator')),
  'border-radius-generator': load(() => import('./tools/border-radius-generator')),
  'gradient-generator': load(() => import('./tools/gradient-generator')),

  // Developer — Phase 3 formatters (5)
  'xml-formatter': load(() => import('./tools/xml-formatter')),
  'html-formatter': load(() => import('./tools/html-formatter')),
  'css-formatter': load(() => import('./tools/css-formatter')),
  'js-formatter': load(() => import('./tools/js-formatter')),
  'sql-formatter': load(() => import('./tools/sql-formatter')),

  // PDF — Phase 3 (3)
  'pdf-to-images': load(() => import('./tools/pdf-to-images')),
  'pdf-page-counter': load(() => import('./tools/pdf-page-counter')),
  'pdf-metadata-viewer': load(() => import('./tools/pdf-metadata-viewer')),

  // Converters — Phase 3 (4)
  'pressure-converter': load(() => import('./tools/pressure-converter')),
  'energy-converter': load(() => import('./tools/energy-converter')),
  'power-converter': load(() => import('./tools/power-converter')),
  'frequency-converter': load(() => import('./tools/frequency-converter')),

  // Generators — Phase 3 (1)
  'barcode-generator': load(() => import('./tools/barcode-generator')),

  // Files — Phase 3 (7)
  'json-viewer': load(() => import('./tools/json-viewer')),
  'xml-viewer': load(() => import('./tools/xml-viewer')),
  'csv-viewer': load(() => import('./tools/csv-viewer')),
  'markdown-to-html': load(() => import('./tools/markdown-to-html')),
  'file-size-converter': load(() => import('./tools/file-size-converter')),
  'file-extension-lookup': load(() => import('./tools/file-extension-lookup')),
  'mime-type-lookup': load(() => import('./tools/mime-type-lookup')),

  // Date & Time — Phase 3 (9)
  'timezone-converter': load(() => import('./tools/timezone-converter')),
  'date-calculator': load(() => import('./tools/date-calculator')),
  'date-format-converter': load(() => import('./tools/date-format-converter')),
  'week-number-calculator': load(() => import('./tools/week-number-calculator')),
  'day-of-week-calculator': load(() => import('./tools/day-of-week-calculator')),
  'time-duration-calculator': load(() => import('./tools/time-duration-calculator')),
  'countdown-timer': load(() => import('./tools/countdown-timer')),
  'stopwatch': load(() => import('./tools/stopwatch')),
  'pomodoro-timer': load(() => import('./tools/pomodoro-timer')),

  // Developer — Phase 5 expansion (8)
  'cron-expression-generator': load(() => import('./tools/cron-expression-generator')),
  'json-to-yaml': load(() => import('./tools/json-to-yaml')),
  'json-schema-generator': load(() => import('./tools/json-schema-generator')),
  'json-diff': load(() => import('./tools/json-diff')),
  'jsonpath-tester': load(() => import('./tools/jsonpath-tester')),
  'number-base-converter': load(() => import('./tools/number-base-converter')),
  'http-status-codes': load(() => import('./tools/http-status-codes')),
  'color-contrast-checker': load(() => import('./tools/color-contrast-checker')),
};

export default function ToolMount({ slug, name }: { slug: string; name: string }) {
  const Component = toolUi[slug];
  if (!Component) {
    return (
      <div className="tool-panel">
        <p className="text-sm text-slate-600">
          The interactive interface for {name} could not be loaded. Please refresh the page and try again.
        </p>
      </div>
    );
  }
  return <Component />;
}
