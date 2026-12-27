/**
 * Privacy-safe analytics facade.
 *
 * - Never receives file contents, file names, or any user input.
 * - Only short primitive props are forwarded.
 * - Dispatches window CustomEvents so UI (install prompt, offline badge) can react.
 * - Adapters: window.plausible(name, {props}), window.toolboxAnalytics.track(name, props) and
 *   Google Analytics 4 (window.gtag, see lib/ga.ts + components/GoogleAnalytics.tsx) are used
 *   when present. Events are also buffered in sessionStorage (last 50) for local QA. Nothing
 *   is sent anywhere unless the operator configured an analytics provider (GA4 is loaded only
 *   when NEXT_PUBLIC_GA_MEASUREMENT_ID is set at build time and privacy signals allow it).
 */

export type AnalyticsEventName =
  | 'tool_used'
  | 'file_size_bucket'
  | 'error_occurred'
  | 'search_performed'
  | 'pwa_install_prompt_shown'
  | 'pwa_install_accepted'
  | 'pwa_install_dismissed'
  | 'pwa_installed'
  | 'offline_tool_used'
  | 'sw_updated';

export type AnalyticsProps = Record<string, string | number | boolean | undefined>;

type AnalyticsWindow = Window & {
  plausible?: (name: string, opts?: { props?: Record<string, string | number | boolean> }) => void;
  toolboxAnalytics?: { track?: (name: string, props?: Record<string, string | number | boolean>) => void };
  /** Google Analytics 4 (gtag.js or the dataLayer stub created by GoogleAnalytics). */
  gtag?: (...args: unknown[]) => void;
};

const MAX_STRING = 80;

function sanitize(props: AnalyticsProps): Record<string, string | number | boolean> {
  const clean: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined) continue;
    if (typeof value === 'string') clean[key] = value.slice(0, MAX_STRING);
    else if (typeof value === 'number' && Number.isFinite(value)) clean[key] = value;
    else if (typeof value === 'boolean') clean[key] = value;
  }
  return clean;
}

export function trackEvent(name: AnalyticsEventName, props: AnalyticsProps = {}): void {
  if (typeof window === 'undefined') return;
  const clean = sanitize(props);
  const w = window as AnalyticsWindow;
  try {
    if (typeof w.plausible === 'function') w.plausible(name, { props: clean });
    if (typeof w.toolboxAnalytics?.track === 'function') w.toolboxAnalytics.track(name, clean);
    if (typeof w.gtag === 'function') w.gtag('event', name, clean);
  } catch {
    /* analytics must never break a tool */
  }
  try {
    const raw = sessionStorage.getItem('toolbox:events');
    const buffer: unknown[] = raw ? JSON.parse(raw) : [];
    buffer.push({ e: name, t: Date.now(), ...clean });
    sessionStorage.setItem('toolbox:events', JSON.stringify(buffer.slice(-50)));
  } catch {
    /* storage may be unavailable (private mode) */
  }
  window.dispatchEvent(new CustomEvent('toolbox:analytics', { detail: { name, props: clean } }));
  if (name === 'tool_used') {
    window.dispatchEvent(new CustomEvent('toolbox:tool-used', { detail: clean }));
  }
}

const lastUsed = new Map<string, number>();

/**
 * Record that a tool produced a result. Debounced per tool (8s) so live-updating
 * tools do not flood analytics. Also wakes the "install after first tool use" banner.
 */
export function trackToolUsed(tool: string): void {
  if (typeof window === 'undefined') return;
  const now = Date.now();
  const prev = lastUsed.get(tool) ?? 0;
  if (now - prev < 8000) return;
  lastUsed.set(tool, now);
  const offline = typeof navigator !== 'undefined' && !navigator.onLine;
  trackEvent('tool_used', { tool, offline });
  if (offline) trackEvent('offline_tool_used', { tool });
}
