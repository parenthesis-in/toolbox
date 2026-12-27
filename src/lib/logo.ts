/**
 * Toolbox brand logo (2026 refresh): a blue toolbox with a white wrench, a navy
 * handle, three teal sparks and the navy/teal "Toolbox" wordmark.
 *
 * Single source of truth for the SVG artwork: the React `LogoMark` component
 * (header/footer), `public/favicon.svg`, the generated PWA/app icons and the
 * Open Graph cards / screenshots in `scripts/generate-images.ts` all render the
 * same glyph from here, so every surface stays in sync.
 *
 * Geometry is drawn in a 64 × 64 viewBox (content spans roughly x 6.5–58, y 4.6–52.5).
 */

export const LOGO_VIEWBOX = '0 0 64 64';

export const LOGO_COLORS = {
  /** "Tool" wordmark + toolbox handle + latch rim + separation line. */
  navy: '#0B1B3B',
  /** "box" wordmark. */
  teal: '#0DB9A8',
  /** The three spark strokes. */
  spark: '#1AC8B9',
  /** Toolbox body gradient. */
  bodyFrom: '#1B45E8',
  bodyTo: '#2F8BFF',
  /** Toolbox lid gradient. */
  lidFrom: '#1D4FF5',
  lidTo: '#36ACFF',
  /** "Simple Tools. Big Productivity." tagline. */
  tagline: '#56657C',
  /** Soft ice-blue app-icon tile. */
  tileFrom: '#FFFFFF',
  tileTo: '#E4EEFF',
  tileRing: '#D5E4FF',
} as const;

/** "Simple Tools. Big Productivity." — the English brand tagline. */
export const LOGO_TAGLINE = 'Simple Tools. Big Productivity.';

/** Legal owner line used in the footer copyright notice. */
export const COPYRIGHT_OWNER = 'Nook · Parenthesis India Tech Solutions';

/**
 * Inner SVG of the toolbox glyph (64 × 64 viewBox). Includes its gradients, whose
 * ids are derived from `idPrefix` so several marks can coexist in one document.
 */
export function toolboxGlyphSvg(idPrefix = 'tb-logo'): string {
  const bodyId = `${idPrefix}-body`;
  const lidId = `${idPrefix}-lid`;
  return `<defs>
    <linearGradient id="${bodyId}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${LOGO_COLORS.bodyFrom}"/><stop offset="1" stop-color="${LOGO_COLORS.bodyTo}"/></linearGradient>
    <linearGradient id="${lidId}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${LOGO_COLORS.lidFrom}"/><stop offset="1" stop-color="${LOGO_COLORS.lidTo}"/></linearGradient>
  </defs>
  <path d="M20.1 21.5v-4.3a6.8 6.8 0 0 1 6.8-6.8h4.2a6.8 6.8 0 0 1 6.8 6.8v4.3" fill="none" stroke="${LOGO_COLORS.navy}" stroke-width="5.2" stroke-linecap="round"/>
  <g fill="none" stroke="${LOGO_COLORS.spark}" stroke-width="2.9" stroke-linecap="round">
    <path d="M42.6 4.6 44.2 10.4"/>
    <path d="M48.6 8.4 53.8 12.6"/>
    <path d="M51.2 15.4 57.8 17.6"/>
  </g>
  <rect x="11" y="27" width="36" height="25.5" rx="5.4" fill="url(#${bodyId})"/>
  <rect x="11.4" y="26.6" width="35.2" height="2.6" rx="1.3" fill="${LOGO_COLORS.navy}"/>
  <rect x="6.5" y="16.6" width="45" height="11" rx="4.6" fill="url(#${lidId})"/>
  <rect x="23.4" y="21.6" width="11.2" height="11.6" rx="3.4" fill="${LOGO_COLORS.navy}"/>
  <rect x="24.3" y="22.4" width="9.4" height="9.7" rx="2.6" fill="#FFFFFF"/>
  <g transform="translate(30.8 40.4) rotate(-45) scale(0.92)">
    <rect x="-10.5" y="-2.05" width="16.4" height="4.1" rx="2.05" fill="#FFFFFF"/>
    <path fill="#FFFFFF" d="M12.31-4.01A5.4 5.4 0 1 0 12.31 4.01L10.69 1.67A2.6 2.6 0 1 1 10.69-1.67Z"/>
  </g>`;
}

/**
 * App-icon tile: soft ice-blue gradient rounded square with the toolbox glyph centred.
 * `maskable` produces a full-bleed tile with the glyph inside the 80% safe zone;
 * `plain` (apple-touch) keeps the full-bleed tile but uses the larger standard glyph size.
 */
export function appIconSvg(variant: 'standard' | 'maskable' | 'plain' = 'standard'): string {
  const maskable = variant === 'maskable';
  const rounded = variant === 'standard';
  // Glyph content centre in the 64-unit artwork space (bounds x 6.5–57.8, y 4.6–52.5).
  const cx = 32.15;
  const cy = 28.55;
  const scale = maskable ? 5.7 : variant === 'plain' ? 7.2 : 7.5;
  const tx = 256 - cx * scale;
  const ty = 256 - cy * scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <defs>
      <linearGradient id="tb-icon-tile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${LOGO_COLORS.tileFrom}"/><stop offset="1" stop-color="${LOGO_COLORS.tileTo}"/></linearGradient>
    </defs>
    <rect width="512" height="512" rx="${rounded ? 112 : 0}" fill="url(#tb-icon-tile)"/>
    ${rounded ? `<rect x="8" y="8" width="496" height="496" rx="105" fill="none" stroke="${LOGO_COLORS.tileRing}" stroke-width="10"/>` : ''}
    <g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${scale})">${toolboxGlyphSvg('tb-icon')}</g>
  </svg>`;
}

/** Complete standalone favicon (64 × 64): rounded ice-blue tile + toolbox glyph. */
export function faviconSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${LOGO_VIEWBOX}" width="64" height="64">
  <defs><linearGradient id="tb-favicon-tile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${LOGO_COLORS.tileFrom}"/><stop offset="1" stop-color="${LOGO_COLORS.tileTo}"/></linearGradient></defs>
  <rect width="64" height="64" rx="15" fill="url(#tb-favicon-tile)"/>
  <rect x="0.9" y="0.9" width="62.2" height="62.2" rx="14.3" fill="none" stroke="${LOGO_COLORS.tileRing}" stroke-width="1.8"/>
  ${toolboxGlyphSvg('tb-favicon')}
</svg>
`;
}
