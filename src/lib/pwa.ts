/**
 * PWA helpers: install-prompt store, display-mode detection, and storage keys.
 * Safe to import anywhere — all browser access is guarded.
 */
import { trackEvent } from './analytics';
import { withBase } from './site';

export const INSTALL_DISMISSED_KEY = 'toolbox:install-dismissed';
export const IOS_HINT_DISMISSED_KEY = 'toolbox:ios-hint-dismissed';
export const INSTALL_BANNER_SNOOZE_KEY = 'toolbox:install-banner-snoozed';
/** Only characters that are safe inside a cache-key query string. */
function sanitizeBuildId(value: string | undefined | null): string {
  return String(value ?? '')
    .trim()
    .replace(/[^A-Za-z0-9._-]/g, '')
    .slice(0, 80);
}

/**
 * Service worker script URL. The deploy workflow sets NEXT_PUBLIC_BUILD_ID to a unique
 * value per run (commit SHA + run id + attempt), so each deployment registers
 * `/sw.js?v=<build>`: CDNs in front of GitHub Pages that cache `.js` by URL (Cloudflare)
 * treat every deploy as a fresh object and never serve the previous worker for up to
 * their edge TTL. Local builds, CI and tests leave it unset → plain `/sw.js`.
 */
export function serviceWorkerUrl(path = '/sw.js', buildId: string | undefined = process.env.NEXT_PUBLIC_BUILD_ID): string {
  const url = withBase(path);
  const id = sanitizeBuildId(buildId);
  return id ? `${url}?v=${encodeURIComponent(id)}` : url;
}

/** Service worker URL and scope, prefixed with the deployment sub-path when there is one. */
export const SW_URL = serviceWorkerUrl();
export const SW_SCOPE = withBase('/');
export const OFFLINE_FALLBACK_URL = withBase('/offline/');

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface PwaState {
  /** Native install prompt is available (Chromium). */
  canInstall: boolean;
  /** App is running as an installed app (standalone / minimal-ui / window-controls-overlay). */
  isStandalone: boolean;
  /** iOS device in a non-installed browser tab (Share → Add to Home Screen flow). */
  isIos: boolean;
  /** User permanently dismissed install UI. */
  dismissed: boolean;
  /** iOS hint was dismissed. */
  iosHintDismissed: boolean;
  /** appinstalled fired or running standalone. */
  installed: boolean;
}

export const SERVER_PWA_STATE: PwaState = {
  canInstall: false,
  isStandalone: false,
  isIos: false,
  dismissed: false,
  iosHintDismissed: true,
  installed: false,
};

let state: PwaState = SERVER_PWA_STATE;
let deferredPrompt: BeforeInstallPromptEvent | null = null;
let initialized = false;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function readFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function writeFlag(key: string): void {
  try {
    localStorage.setItem(key, '1');
  } catch {
    /* ignore */
  }
}

export function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const mq =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: minimal-ui)').matches ||
    window.matchMedia?.('(display-mode: window-controls-overlay)').matches;
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return Boolean(mq || iosStandalone);
}

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const iOSLike = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const otherBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  return iOSLike && !otherBrowser;
}

/** Idempotent. Call once on the client (InstallPrompt does this on mount). */
export function initPwa(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  const standalone = isStandaloneMode();

  state = {
    canInstall: false,
    isStandalone: standalone,
    isIos: isIosDevice() && !standalone,
    dismissed: readFlag(INSTALL_DISMISSED_KEY),
    iosHintDismissed: readFlag(IOS_HINT_DISMISSED_KEY),
    installed: standalone,
  };
  emit();

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    state = { ...state, canInstall: true };
    emit();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    state = { ...state, canInstall: false, installed: true, isStandalone: true };
    emit();
    trackEvent('pwa_installed');
  });

  window.matchMedia?.('(display-mode: standalone)').addEventListener?.('change', () => {
    const nowStandalone = isStandaloneMode();
    state = { ...state, isStandalone: nowStandalone, isIos: isIosDevice() && !nowStandalone };
    emit();
  });
}

export function getPwaState(): PwaState {
  return state;
}

export function getServerPwaState(): PwaState {
  return SERVER_PWA_STATE;
}

export function subscribePwa(listener: () => void): () => void {
  initPwa();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** True while a native install prompt can be shown and the app is not installed. */
export function canPromptInstall(): boolean {
  return Boolean(deferredPrompt) && !state.installed && !state.isStandalone;
}

/**
 * Show the native install prompt. Marks the install UI as dismissed permanently
 * (PRD §11.5) whether or not the user accepts.
 */
export async function promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  initPwa();
  if (!deferredPrompt) return 'unavailable';
  const event = deferredPrompt;
  deferredPrompt = null;
  writeFlag(INSTALL_DISMISSED_KEY);
  state = { ...state, dismissed: true, canInstall: false };
  emit();
  try {
    await event.prompt();
    const choice = await event.userChoice;
    if (choice.outcome === 'accepted') {
      trackEvent('pwa_install_accepted');
      return 'accepted';
    }
    trackEvent('pwa_install_dismissed');
    return 'dismissed';
  } catch {
    return 'unavailable';
  }
}

export function dismissInstall(): void {
  initPwa();
  writeFlag(INSTALL_DISMISSED_KEY);
  state = { ...state, dismissed: true };
  emit();
  trackEvent('pwa_install_dismissed');
}

export function dismissIosHint(): void {
  initPwa();
  writeFlag(IOS_HINT_DISMISSED_KEY);
  state = { ...state, iosHintDismissed: true };
  emit();
  trackEvent('pwa_install_dismissed', { platform: 'ios-hint' });
}

export function markInstallPromptShown(surface: 'home' | 'tool'): void {
  trackEvent('pwa_install_prompt_shown', { surface });
}
