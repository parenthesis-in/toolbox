import Link from 'next/link';
import { LOGO_COLORS, toolboxGlyphSvg } from '@/lib/logo';

/**
 * Toolbox mark (2026 refresh): a blue toolbox with a white wrench, navy handle and
 * three teal sparks — see src/lib/logo.ts for the artwork shared with the favicon,
 * app icons and Open Graph cards. Pass a distinct `idPrefix` when several marks are
 * rendered on the same page (header + footer) so their gradient ids stay unique.
 */
export function LogoMark({
  className = 'h-9 w-9',
  idPrefix = 'tb-logo',
}: {
  className?: string;
  idPrefix?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: toolboxGlyphSvg(idPrefix) }}
    />
  );
}

export default function Logo({
  tone = 'light',
  className,
  href = '/',
  ariaLabel = 'Toolbox — home',
}: {
  tone?: 'light' | 'dark';
  className?: string;
  href?: string;
  ariaLabel?: string;
}) {
  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className={`inline-flex items-center gap-2 rounded-lg ${className ?? ''}`}
    >
      <LogoMark className="h-9 w-9 shrink-0" idPrefix="tb-logo-header" />
      <span className="text-xl font-extrabold leading-none tracking-tight">
        <span style={{ color: tone === 'dark' ? '#ffffff' : LOGO_COLORS.navy }}>Tool</span>
        <span style={{ color: LOGO_COLORS.teal }}>box</span>
      </span>
    </Link>
  );
}
