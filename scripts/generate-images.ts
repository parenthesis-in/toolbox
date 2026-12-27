/**
 * Generates every raster PWA/SEO asset from SVG using sharp:
 *   public/icons/icon-{48..512}.png, maskable-{192,512}.png, apple-touch-icon.png,
 *   shortcut-{json,word,image}.png, public/favicon.svg,
 *   public/og/default.png, public/og/category-{slug}.png, public/og/{tool}.png,
 *   public/screenshots/wide-1280x720.png, narrow-720x1280.png
 *
 * Run with: npm run assets   (re-run after adding or renaming tools)
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { CATEGORIES, getActiveCategories } from '../src/lib/categories';
import { tools } from '../src/lib/registry';
import type { Category } from '../src/lib/types';

const root = process.cwd();
const pub = path.join(root, 'public');
const FONT = "'Helvetica Neue', Helvetica, Arial, sans-serif";

/* ------------------------------------------------------------------ */
/* Colour + glyph helpers                                              */
/* ------------------------------------------------------------------ */

const CATEGORY_COLORS: Record<Category, { from: string; to: string; tint: string; ink: string }> = {
  text: { from: '#0ea5e9', to: '#0369a1', tint: '#e0f2fe', ink: '#0369a1' },
  developer: { from: '#8b5cf6', to: '#5b21b6', tint: '#ede9fe', ink: '#5b21b6' },
  image: { from: '#f43f5e', to: '#be123c', tint: '#ffe4e6', ink: '#be123c' },
  calculators: { from: '#10b981', to: '#047857', tint: '#d1fae5', ink: '#047857' },
  generators: { from: '#f59e0b', to: '#b45309', tint: '#fef3c7', ink: '#b45309' },
  pdf: { from: '#f97316', to: '#c2410c', tint: '#ffedd5', ink: '#c2410c' },
  converters: { from: '#06b6d4', to: '#0e7490', tint: '#cffafe', ink: '#0e7490' },
  files: { from: '#64748b', to: '#334155', tint: '#e2e8f0', ink: '#334155' },
  'date-time': { from: '#14b8a6', to: '#0f766e', tint: '#ccfbf1', ink: '#0f766e' },
};

function esc(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function wrap(text: string, maxChars: number, maxLines = 2): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxChars) current = next;
    else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = `${kept[maxLines - 1].replace(/[,.;:\s]+$/, '')}…`;
    return kept;
  }
  return lines;
}

/** The Toolbox mark (toolbox glyph) drawn inside a 40×40 box at (x, y). */
function logoMark(x: number, y: number, size: number, rounded = true, radius = 11): string {
  const s = size / 40;
  return `<g transform="translate(${x},${y}) scale(${s})">
    <rect width="40" height="40" rx="${rounded ? radius : 0}" fill="url(#logoGrad)"/>
    <path d="M15 16v-2.4A2.6 2.6 0 0 1 17.6 11h4.8a2.6 2.6 0 0 1 2.6 2.6V16" stroke="#ffffff" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <rect x="9" y="16" width="22" height="14" rx="3" fill="#ffffff"/>
    <rect x="9" y="20.6" width="22" height="2.6" fill="#c7d2fe"/>
    <rect x="17" y="19.4" width="6" height="5.2" rx="1.4" fill="#4338ca"/>
  </g>`;
}

const LOGO_DEFS = `<linearGradient id="logoGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#818cf8"/><stop offset="1" stop-color="#4338ca"/></linearGradient>`;

/** Category glyph drawn in a 24×24 box, scaled to `size` and placed at (x, y). */
function categoryGlyph(category: Category, x: number, y: number, size: number, color: string, strokeWidth = 1.9): string {
  const paths: Record<string, string> = {
    text: '<path d="M4 6V4h16v2"/><path d="M12 4v16"/><path d="M9 20h6"/>',
    developer: '<path d="m8 7-5 5 5 5"/><path d="m16 7 5 5-5 5"/><path d="m13.5 5-3 14"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="m21 15-4.5-4.5L7 20"/>',
    calculators: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7.5h7"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" stroke-width="2.6"/>',
    generators: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/><circle cx="12" cy="12" r="3.2"/>',
    pdf: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 15h8M8 18h5"/>',
    converters: '<path d="M4 8h14M14 4l4 4-4 4"/><path d="M20 16H6M10 12l-4 4 4 4"/>',
    files: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    'date-time': '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  };
  const s = size / 24;
  return `<g transform="translate(${x},${y}) scale(${s})" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${paths[category]}</g>`;
}

async function render(svg: string, outFile: string, width: number, height: number): Promise<void> {
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  await sharp(Buffer.from(svg)).resize(width, height).png({ compressionLevel: 9 }).toFile(outFile);
}

/* ------------------------------------------------------------------ */
/* Icons                                                               */
/* ------------------------------------------------------------------ */

function iconSvg(maskable: boolean): string {
  const rounded = !maskable;
  const radius = 9.2; // in 40-unit space → ~23% corner radius
  // Glyph is centred in the 40-unit canvas. Maskable icons stay inside the 80% safe zone.
  const scale = maskable ? 10.6 : 12.6;
  const tx = 20 - 20 * scale;
  const ty = 20 - 20.6 * scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#6366f1"/>
        <stop offset="0.55" stop-color="#4f46e5"/>
        <stop offset="1" stop-color="#312e81"/>
      </linearGradient>
      <radialGradient id="glow" cx="0.25" cy="0.15" r="0.8">
        <stop offset="0" stop-color="#a5b4fc" stop-opacity="0.55"/>
        <stop offset="1" stop-color="#a5b4fc" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="512" height="512" rx="${rounded ? radius : 0}" fill="url(#bg)"/>
    <rect width="512" height="512" rx="${rounded ? radius : 0}" fill="url(#glow)"/>
    <g transform="translate(${(tx * 512) / 40},${(ty * 512) / 40}) scale(${(scale * 512) / 40})">
      <path d="M15 16v-2.4A2.6 2.6 0 0 1 17.6 11h4.8a2.6 2.6 0 0 1 2.6 2.6V16" stroke="#ffffff" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <rect x="9" y="16" width="22" height="14" rx="3" fill="#ffffff"/>
      <rect x="9" y="20.6" width="22" height="2.6" fill="#c7d2fe"/>
      <rect x="17" y="19.4" width="6" height="5.2" rx="1.4" fill="#4338ca"/>
    </g>
  </svg>`;
}

const SHORTCUTS: Array<{ file: string; from: string; to: string; glyph: string }> = [
  {
    file: 'shortcut-word.png',
    from: '#0ea5e9',
    to: '#0369a1',
    glyph: '<rect x="5.5" y="5" width="13" height="2.8" rx="1.4" fill="#fff"/><rect x="10.6" y="5" width="2.8" height="14" rx="1.4" fill="#fff"/>',
  },
  {
    file: 'shortcut-json.png',
    from: '#8b5cf6',
    to: '#5b21b6',
    glyph:
      '<path d="M9.5 4.5c-2 0-2.6 1.1-2.6 3v1.8c0 1.3-.7 2.1-2.1 2.7 1.4.6 2.1 1.4 2.1 2.7v1.8c0 1.9.6 3 2.6 3" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><path d="M14.5 4.5c2 0 2.6 1.1 2.6 3v1.8c0 1.3.7 2.1 2.1 2.7-1.4.6-2.1 1.4-2.1 2.7v1.8c0 1.9-.6 3-2.6 3" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="12" r="1.5" fill="#fff"/>',
  },
  {
    file: 'shortcut-image.png',
    from: '#f43f5e',
    to: '#be123c',
    glyph:
      '<rect x="4" y="5.5" width="16" height="13" rx="2.6" fill="none" stroke="#fff" stroke-width="2.2"/><circle cx="8.6" cy="10" r="1.5" fill="#fff"/><path d="m5 17 4.8-4.6 3.1 3 2.5-2.3L19 16.7" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
];

function shortcutSvg(from: string, to: string, glyph: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>
    <rect width="24" height="24" rx="5.4" fill="url(#g)"/>
    ${glyph}
  </svg>`;
}

/* ------------------------------------------------------------------ */
/* Open Graph cards (1200×630)                                         */
/* ------------------------------------------------------------------ */

function ogFrame(inner: string, bg = '#0f172a'): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <defs>
      ${LOGO_DEFS}
      <pattern id="grid" width="44" height="44" patternUnits="userSpaceOnUse">
        <path d="M44 0H0V44" fill="none" stroke="#ffffff" stroke-opacity="0.045" stroke-width="1"/>
      </pattern>
    </defs>
    <rect width="1200" height="630" fill="${bg}"/>
    ${inner}
  </svg>`;
}

function defaultOgSvg(toolCount: number): string {
  const cards = [
    { name: 'JSON Formatter', cat: 'developer' as Category, y: 150, x: 826 },
    { name: 'Image Compressor', cat: 'image' as Category, y: 264, x: 842 },
    { name: 'GST Calculator', cat: 'calculators' as Category, y: 378, x: 826 },
  ];
  const cardSvg = cards
    .map((card) => {
      const c = CATEGORY_COLORS[card.cat];
      return `<g>
        <rect x="${card.x}" y="${card.y}" width="330" height="88" rx="20" fill="#ffffff" fill-opacity="0.97"/>
        <rect x="${card.x + 18}" y="${card.y + 18}" width="52" height="52" rx="14" fill="${c.tint}"/>
        ${categoryGlyph(card.cat, card.x + 31, card.y + 31, 26, c.ink, 2)}
        <text x="${card.x + 88}" y="${card.y + 52}" font-family="${FONT}" font-size="25" font-weight="700" fill="#0f172a">${esc(card.name)}</text>
      </g>`;
    })
    .join('');

  return ogFrame(`
    <rect width="1200" height="630" fill="url(#grid)"/>
    <rect width="1200" height="630" fill="url(#glow)"/>
    <defs>
      <radialGradient id="glow" cx="0.18" cy="0.05" r="0.85">
        <stop offset="0" stop-color="#6366f1" stop-opacity="0.55"/>
        <stop offset="1" stop-color="#6366f1" stop-opacity="0"/>
      </radialGradient>
    </defs>
    ${logoMark(72, 64, 60)}
    <text x="148" y="106" font-family="${FONT}" font-size="36" font-weight="800" fill="#ffffff">Toolbox</text>
    <rect x="72" y="186" width="470" height="44" rx="22" fill="#ffffff" fill-opacity="0.08" stroke="#ffffff" stroke-opacity="0.14"/>
    <circle cx="98" cy="208" r="6" fill="#34d399"/>
    <text x="116" y="216" font-family="${FONT}" font-size="20" font-weight="600" fill="#c7d2fe">${toolCount} free tools · 0 bytes uploaded</text>
    <text x="72" y="316" font-family="${FONT}" font-size="64" font-weight="800" fill="#ffffff" letter-spacing="-2">Free online tools that</text>
    <text x="72" y="390" font-family="${FONT}" font-size="64" font-weight="800" fill="#a5b4fc" letter-spacing="-2">never upload your files.</text>
    <text x="72" y="462" font-family="${FONT}" font-size="27" fill="#cbd5e1">Private by design · Works offline · No sign-up</text>
    <g font-family="${FONT}" font-size="21" font-weight="600" fill="#e2e8f0">
      <rect x="72" y="524" width="150" height="46" rx="23" fill="#ffffff" fill-opacity="0.08"/><text x="147" y="554" text-anchor="middle">No upload</text>
      <rect x="236" y="524" width="176" height="46" rx="23" fill="#ffffff" fill-opacity="0.08"/><text x="324" y="554" text-anchor="middle">Installable PWA</text>
      <rect x="426" y="524" width="176" height="46" rx="23" fill="#ffffff" fill-opacity="0.08"/><text x="514" y="554" text-anchor="middle">Works offline</text>
    </g>
    ${cardSvg}
  `);
}

function toolOgSvg(name: string, description: string, category: Category): string {
  const c = CATEGORY_COLORS[category];
  const label = CATEGORIES[category].label.toUpperCase();
  const nameLines = wrap(name, name.length > 24 ? 20 : 24, 2);
  const nameSize = nameLines.length > 1 ? 68 : 78;
  const descLines = wrap(description, 74, 3);
  const pillWidth = 64 + label.length * 15;

  const nameTspans = nameLines
    .map((line, i) => `<text x="80" y="${248 + i * (nameSize + 6)}" font-family="${FONT}" font-size="${nameSize}" font-weight="800" fill="#0f172a" letter-spacing="-2.5">${esc(line)}</text>`)
    .join('');
  const descTop = 248 + nameLines.length * (nameSize + 6) + 34;
  const descTspans = descLines
    .map((line, i) => `<text x="80" y="${descTop + i * 42}" font-family="${FONT}" font-size="27" fill="#475569">${esc(line)}</text>`)
    .join('');

  return ogFrame(
    `
    <defs>
      <radialGradient id="catGlow" cx="0.92" cy="0.08" r="0.75">
        <stop offset="0" stop-color="${c.from}" stop-opacity="0.28"/>
        <stop offset="1" stop-color="${c.from}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#catGlow)"/>
    <rect x="0" y="0" width="14" height="630" fill="${c.from}"/>
    <rect x="80" y="84" width="${pillWidth}" height="48" rx="24" fill="${c.tint}"/>
    ${categoryGlyph(category, 98, 97, 22, c.ink, 2)}
    <text x="130" y="116" font-family="${FONT}" font-size="21" font-weight="700" fill="${c.ink}" letter-spacing="2">${esc(label)}</text>
    ${nameTspans}
    ${descTspans}
    <rect x="80" y="540" width="1040" height="1.5" fill="#e2e8f0"/>
    ${logoMark(80, 562, 44)}
    <text x="136" y="592" font-family="${FONT}" font-size="24" font-weight="800" fill="#0f172a">Toolbox</text>
    <text x="232" y="592" font-family="${FONT}" font-size="23" fill="#64748b">· Free browser-based tool · No upload · Works offline</text>
    <g transform="translate(1020,468)">
      <rect width="100" height="100" rx="26" fill="${c.tint}"/>
      ${categoryGlyph(category, 24, 24, 52, c.ink, 1.8)}
    </g>
  `,
    '#f8fafc',
  );
}

function categoryOgSvg(name: string, tagline: string, count: number, category: Category): string {
  const c = CATEGORY_COLORS[category];
  const slugLine = `${count} free ${count === 1 ? 'tool' : 'tools'} · works offline · no uploads`;
  const taglineLines = wrap(tagline, 56, 2);
  return ogFrame(`
    <defs>
      <radialGradient id="catGlow" cx="0.85" cy="0.1" r="0.8">
        <stop offset="0" stop-color="${c.from}" stop-opacity="0.55"/>
        <stop offset="1" stop-color="${c.from}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#grid)"/>
    <rect width="1200" height="630" fill="url(#catGlow)"/>
    <rect x="80" y="86" width="150" height="48" rx="24" fill="#ffffff" fill-opacity="0.1"/>
    <text x="155" y="118" text-anchor="middle" font-family="${FONT}" font-size="20" font-weight="700" fill="#e0e7ff" letter-spacing="2">CATEGORY</text>
    <text x="80" y="280" font-family="${FONT}" font-size="88" font-weight="800" fill="#ffffff" letter-spacing="-3">${esc(name)}</text>
    ${taglineLines.map((line, i) => `<text x="80" y="${352 + i * 40}" font-family="${FONT}" font-size="28" fill="#cbd5e1">${esc(line)}</text>`).join('')}
    <rect x="80" y="432" width="${slugLine.length * 13.2 + 48}" height="52" rx="26" fill="${c.from}"/>
    <text x="104" y="466" font-family="${FONT}" font-size="23" font-weight="700" fill="#ffffff">${esc(slugLine)}</text>
    ${logoMark(80, 536, 46)}
    <text x="140" y="568" font-family="${FONT}" font-size="26" font-weight="800" fill="#ffffff">Toolbox</text>
    <text x="256" y="568" font-family="${FONT}" font-size="24" fill="#94a3b8">· Your files never leave your device</text>
    <g transform="translate(930,120)">
      <rect width="200" height="200" rx="52" fill="#ffffff" fill-opacity="0.07" stroke="#ffffff" stroke-opacity="0.12" stroke-width="2"/>
      ${categoryGlyph(category, 46, 46, 108, '#ffffff', 1.6)}
    </g>
  `);
}

/* ------------------------------------------------------------------ */
/* PWA screenshots                                                     */
/* ------------------------------------------------------------------ */

function toolCard(name: string, desc: string, category: Category, x: number, y: number, w: number, h: number): string {
  const c = CATEGORY_COLORS[category];
  const lines = wrap(desc, Math.floor((w - 48) / 8.2), 2);
  return `<g>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>
    <rect x="${x + 24}" y="${y + 24}" width="52" height="52" rx="14" fill="${c.tint}"/>
    ${categoryGlyph(category, x + 37, y + 37, 26, c.ink, 2)}
    <text x="${x + 24}" y="${y + 112}" font-family="${FONT}" font-size="24" font-weight="700" fill="#0f172a">${esc(name)}</text>
    ${lines.map((line, i) => `<text x="${x + 24}" y="${y + 142 + i * 25}" font-family="${FONT}" font-size="16.5" fill="#64748b">${esc(line)}</text>`).join('')}
    <text x="${x + 24}" y="${y + h - 22}" font-family="${FONT}" font-size="13" font-weight="700" fill="#94a3b8" letter-spacing="1.5">${esc(CATEGORIES[category].label.toUpperCase())}</text>
  </g>`;
}

function wideScreenshotSvg(toolCount: number): string {
  const cards = [
    { name: 'Word Counter', desc: 'Count words, characters, sentences and reading time as you type.', cat: 'text' as Category },
    { name: 'JSON Formatter', desc: 'Beautify, minify and validate JSON with exact error positions.', cat: 'developer' as Category },
    { name: 'Image Compressor', desc: 'Shrink JPEG, PNG and WebP images right inside your browser.', cat: 'image' as Category },
    { name: 'GST Calculator', desc: 'Add or remove GST with the correct CGST and SGST split.', cat: 'calculators' as Category },
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
    <defs>
      ${LOGO_DEFS}
      <radialGradient id="heroGlow" cx="0.5" cy="0" r="0.75">
        <stop offset="0" stop-color="#6366f1" stop-opacity="0.55"/>
        <stop offset="1" stop-color="#6366f1" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1280" height="720" fill="#f8fafc"/>
    <!-- Header -->
    <rect width="1280" height="70" fill="#ffffff"/>
    <rect y="69" width="1280" height="1.5" fill="#e2e8f0"/>
    ${logoMark(48, 15, 40)}
    <text x="98" y="44" font-family="${FONT}" font-size="25" font-weight="800" fill="#0f172a">Toolbox</text>
    <g font-family="${FONT}" font-size="16" font-weight="600" fill="#475569">
      <text x="590" y="42">Text</text><text x="648" y="42">Developer</text><text x="742" y="42">Image</text>
      <text x="806" y="42">Calculators</text><text x="906" y="42">Generators</text>
    </g>
    <rect x="1024" y="19" width="150" height="34" rx="17" fill="#ecfdf5" stroke="#a7f3d0"/>
    <circle cx="1044" cy="36" r="4.5" fill="#10b981"/>
    <text x="1056" y="41" font-family="${FONT}" font-size="14" font-weight="700" fill="#047857">Works offline</text>
    <!-- Hero -->
    <rect y="70" width="1280" height="330" fill="#0f172a"/>
    <rect y="70" width="1280" height="330" fill="url(#heroGlow)"/>
    <rect x="470" y="100" width="340" height="34" rx="17" fill="#ffffff" fill-opacity="0.08"/>
    <circle cx="494" cy="117" r="4.5" fill="#34d399"/>
    <text x="508" y="122" font-family="${FONT}" font-size="14" font-weight="600" fill="#c7d2fe">${toolCount} free tools · 0 bytes uploaded</text>
    <text x="640" y="192" text-anchor="middle" font-family="${FONT}" font-size="44" font-weight="800" fill="#ffffff" letter-spacing="-1.2">Free Online Tools That <tspan fill="#a5b4fc">Never Upload</tspan></text>
    <text x="640" y="244" text-anchor="middle" font-family="${FONT}" font-size="44" font-weight="800" fill="#ffffff" letter-spacing="-1.2">Your Files — Installable Offline</text>
    <rect x="310" y="284" width="660" height="58" rx="18" fill="#ffffff"/>
    <circle cx="344" cy="313" r="8" fill="none" stroke="#94a3b8" stroke-width="2.5"/>
    <path d="m350 319 6 6" stroke="#94a3b8" stroke-width="2.5" stroke-linecap="round"/>
    <text x="370" y="320" font-family="${FONT}" font-size="18" fill="#94a3b8">Search tools — try “JSON”, “GST”, “compress image”…</text>
    <rect x="852" y="292" width="108" height="42" rx="12" fill="#4f46e5"/>
    <text x="906" y="319" text-anchor="middle" font-family="${FONT}" font-size="16" font-weight="700" fill="#ffffff">Search</text>
    <text x="640" y="378" text-anchor="middle" font-family="${FONT}" font-size="15" font-weight="600" fill="#94a3b8">100% browser-based · No upload · No server · Works offline</text>
    <!-- Cards -->
    ${cards.map((card, i) => toolCard(card.name, card.desc, card.cat, 48 + i * 302, 438, 282, 236)).join('')}
  </svg>`;
}

function narrowScreenshotSvg(toolCount: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280" viewBox="0 0 720 1280">
    <defs>
      ${LOGO_DEFS}
      <radialGradient id="heroGlow" cx="0.5" cy="0" r="0.8">
        <stop offset="0" stop-color="#6366f1" stop-opacity="0.6"/>
        <stop offset="1" stop-color="#6366f1" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="720" height="1280" fill="#f8fafc"/>
    <!-- Header -->
    <rect width="720" height="84" fill="#ffffff"/>
    <rect y="83" width="720" height="1.5" fill="#e2e8f0"/>
    ${logoMark(32, 20, 44)}
    <text x="86" y="52" font-family="${FONT}" font-size="28" font-weight="800" fill="#0f172a">Toolbox</text>
    <rect x="612" y="20" width="76" height="44" rx="12" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>
    <path d="M630 35h40M630 42h40M630 49h40" stroke="#475569" stroke-width="2.6" stroke-linecap="round"/>
    <!-- Hero -->
    <rect y="84" width="720" height="560" fill="#0f172a"/>
    <rect y="84" width="720" height="560" fill="url(#heroGlow)"/>
    <rect x="150" y="122" width="420" height="42" rx="21" fill="#ffffff" fill-opacity="0.08"/>
    <circle cx="178" cy="143" r="5.5" fill="#34d399"/>
    <text x="194" y="149" font-family="${FONT}" font-size="17" font-weight="600" fill="#c7d2fe">${toolCount} free tools · 0 bytes uploaded</text>
    <text x="360" y="232" text-anchor="middle" font-family="${FONT}" font-size="46" font-weight="800" fill="#ffffff" letter-spacing="-1.4">Free Online Tools</text>
    <text x="360" y="288" text-anchor="middle" font-family="${FONT}" font-size="46" font-weight="800" fill="#ffffff" letter-spacing="-1.4">That <tspan fill="#a5b4fc">Never Upload</tspan></text>
    <text x="360" y="344" text-anchor="middle" font-family="${FONT}" font-size="46" font-weight="800" fill="#ffffff" letter-spacing="-1.4">Your Files</text>
    <text x="360" y="392" text-anchor="middle" font-family="${FONT}" font-size="24" font-weight="600" fill="#94a3b8">Installable. Offline. Private.</text>
    <rect x="40" y="430" width="640" height="76" rx="22" fill="#ffffff"/>
    <circle cx="84" cy="468" r="10" fill="none" stroke="#94a3b8" stroke-width="3"/>
    <path d="m91 475 8 8" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/>
    <text x="116" y="475" font-family="${FONT}" font-size="21" fill="#94a3b8">Search 40 tools…</text>
    <text x="360" y="558" text-anchor="middle" font-family="${FONT}" font-size="18" font-weight="600" fill="#cbd5e1">100% browser-based · No upload · No server</text>
    <rect x="220" y="584" width="280" height="34" rx="17" fill="#10b981" fill-opacity="0.18"/>
    <text x="360" y="607" text-anchor="middle" font-family="${FONT}" font-size="17" font-weight="700" fill="#6ee7b7">Works offline after install</text>
    <!-- Cards -->
    ${toolCard('Word Counter', 'Count words, characters and reading time as you type.', 'text', 32, 680, 656, 152)}
    ${toolCard('JSON Formatter', 'Beautify, minify and validate JSON with error positions.', 'developer', 32, 850, 656, 152)}
    ${toolCard('Image Compressor', 'Shrink JPEG, PNG and WebP images inside your browser.', 'image', 32, 1020, 656, 152)}
    <rect x="32" y="1196" width="656" height="52" rx="18" fill="#0f172a"/>
    <text x="360" y="1229" text-anchor="middle" font-family="${FONT}" font-size="19" font-weight="700" fill="#ffffff">Your files never leave your device</text>
  </svg>`;
}

/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */

async function main(): Promise<void> {
  const iconsDir = path.join(pub, 'icons');
  fs.mkdirSync(iconsDir, { recursive: true });

  // Standard "any" icons
  const anySvg = iconSvg(false);
  for (const size of [48, 72, 96, 128, 144, 192, 256, 384, 512]) {
    await render(anySvg, path.join(iconsDir, `icon-${size}.png`), size, size);
  }
  // Maskable icons + apple touch icon (full-bleed, glyph inside the safe zone)
  const maskSvg = iconSvg(true);
  await render(maskSvg, path.join(iconsDir, 'maskable-192.png'), 192, 192);
  await render(maskSvg, path.join(iconsDir, 'maskable-512.png'), 512, 512);
  await render(maskSvg, path.join(iconsDir, 'apple-touch-icon.png'), 180, 180);

  // Shortcut icons (96×96)
  for (const shortcut of SHORTCUTS) {
    await render(shortcutSvg(shortcut.from, shortcut.to, shortcut.glyph), path.join(iconsDir, shortcut.file), 96, 96);
  }

  // favicon.svg
  fs.writeFileSync(
    path.join(pub, 'favicon.svg'),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6366f1"/><stop offset="1" stop-color="#4338ca"/></linearGradient></defs>
  <rect width="40" height="40" rx="10" fill="url(#g)"/>
  <path d="M15 16v-2.4A2.6 2.6 0 0 1 17.6 11h4.8a2.6 2.6 0 0 1 2.6 2.6V16" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <rect x="9" y="16" width="22" height="14" rx="3" fill="#fff"/>
  <rect x="9" y="20.6" width="22" height="2.6" fill="#c7d2fe"/>
  <rect x="17" y="19.4" width="6" height="5.2" rx="1.4" fill="#4338ca"/>
</svg>
`,
    'utf8',
  );

  // Open Graph images
  const ogDir = path.join(pub, 'og');
  fs.mkdirSync(ogDir, { recursive: true });
  await render(defaultOgSvg(tools.length), path.join(ogDir, 'default.png'), 1200, 630);
  for (const category of getActiveCategories(tools)) {
    const count = tools.filter((t) => t.category === category.slug).length;
    await render(categoryOgSvg(category.name, category.tagline, count, category.slug), path.join(ogDir, `category-${category.slug}.png`), 1200, 630);
  }
  for (const tool of tools) {
    await render(toolOgSvg(tool.name, tool.description, tool.category), path.join(ogDir, `${tool.slug}.png`), 1200, 630);
  }

  // PWA screenshots
  const shotsDir = path.join(pub, 'screenshots');
  fs.mkdirSync(shotsDir, { recursive: true });
  await render(wideScreenshotSvg(getActiveCount()), path.join(shotsDir, 'wide-1280x720.png'), 1280, 720);
  await render(narrowScreenshotSvg(getActiveCount()), path.join(shotsDir, 'narrow-720x1280.png'), 720, 1280);

  console.log(
    `Generated ${9 + 3 + SHORTCUTS.length} icons, favicon.svg, ${1 + getActiveCategories(tools).length + tools.length} OG images and 2 screenshots.`,
  );
}

function getActiveCount(): number {
  return tools.filter((t) => t.phase === 1).length;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
