/**
 * Google Analytics 4 (gtag.js) configuration helpers.
 *
 * The measurement ID is supplied at build time through NEXT_PUBLIC_GA_MEASUREMENT_ID
 * (the deploy workflow reads it from the GitHub Actions secret GA_MEASUREMENT_ID).
 * When it is absent or malformed, no Google script is ever requested and the site
 * behaves exactly as a no-analytics build.
 *
 * Pure helpers only — no DOM access — so they can be unit-tested and used from both
 * server (RootDocument) and client (GoogleAnalytics, analytics facade) code.
 */

/** GA4 measurement IDs look like "G-XXXXXXXXXX" (G- followed by 6–20 letters/digits). */
export const GA_MEASUREMENT_ID_RE = /^G-[A-Z0-9]{6,20}$/;

export function isValidGaMeasurementId(value: unknown): value is string {
  return typeof value === 'string' && GA_MEASUREMENT_ID_RE.test(value);
}

/** Trim, upper-case and validate a measurement ID; returns "" when unusable. */
export function normalizeGaMeasurementId(value: string | undefined | null): string {
  const normalized = String(value ?? '')
    .trim()
    .toUpperCase();
  return isValidGaMeasurementId(normalized) ? normalized : '';
}

/** Measurement ID baked into this build ("" when analytics is not configured). */
export function getGaMeasurementId(): string {
  return normalizeGaMeasurementId(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID);
}

/** URL of the gtag.js loader for a measurement ID. */
export function gaScriptUrl(measurementId: string): string {
  return `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
}

export interface PrivacySignalNavigator {
  globalPrivacyControl?: boolean;
  doNotTrack?: string | null;
  msDoNotTrack?: string | null;
}

/**
 * Honour Global Privacy Control and Do Not Track: when either signal is present the
 * Google Analytics script is not loaded at all (no cookies, no network request).
 */
export function shouldSkipAnalytics(nav: PrivacySignalNavigator | null | undefined): boolean {
  if (!nav) return false;
  if (nav.globalPrivacyControl === true) return true;
  const dnt = String(nav.doNotTrack ?? nav.msDoNotTrack ?? '')
    .trim()
    .toLowerCase();
  return dnt === '1' || dnt === 'yes';
}

/** Shape of the globals gtag.js (or our stub before it loads) uses on window. */
export interface GaWindow extends Window {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  __toolboxGaLoaded?: boolean;
  __toolboxGaSkipped?: boolean;
}
